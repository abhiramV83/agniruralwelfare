import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import bcrypt from "bcrypt";
import { createApp } from "../src/app.js";
import { User, Session, PasswordReset, SiteContent } from "../src/models.js";
import { forgotPasswordSchema, resetPasswordSchema } from "../src/validation.js";

let db, app, uploads;
const secret = "test-secret-which-is-longer-than-32-characters";
const testEmail = "reset.user@example.com";
const initialPassword = "OldSecurePassword2026!";
const newPassword = "NewStrongPassword2026@!";

before(async () => {
  process.env.MONGOMS_DOWNLOAD_DIR = path.resolve("./node_modules/.cache/mongodb-memory-server");
  db = await MongoMemoryServer.create({
    binary: {
      version: "7.0.24",
      downloadDir: process.env.MONGOMS_DOWNLOAD_DIR,
    },
  });
  await mongoose.connect(db.getUri());
  await Promise.all([
    User.init(),
    Session.init(),
    PasswordReset.init(),
    SiteContent.init(),
  ]);

  await SiteContent.create({
    key: "site",
    content: {
      organization: "AGNI Rural Welfare Society",
      regNo: "ARWS/2026/01",
      contactEmail: "contact@agnirural.org",
    },
  });

  uploads = await fs.mkdtemp(path.join(os.tmpdir(), "agni-test-reset-"));
  app = createApp({
    secret,
    origin: "http://127.0.0.1:5173",
    uploads,
    production: false,
    skipRateLimit: true,
  });
});

after(async () => {
  await mongoose.disconnect();
  if (db) await db.stop();
  if (uploads) {
    const resolved = path.resolve(uploads);
    await fs.rm(resolved, { recursive: true, force: true });
  }
});

beforeEach(async () => {
  await User.deleteMany({});
  await Session.deleteMany({});
  await PasswordReset.deleteMany({});

  const passwordHash = await bcrypt.hash(initialPassword, 12);
  await User.create({
    fullName: "Reset Test User",
    username: "resetuser",
    email: testEmail,
    passwordHash,
    role: "member",
    status: "approved",
  });
});

test("Validation: forgotPasswordSchema validates email correctly", () => {
  assert.equal(forgotPasswordSchema.safeParse({ email: "user@domain.com" }).success, true);
  assert.equal(forgotPasswordSchema.safeParse({ email: "  user@domain.com  " }).success, true);
  assert.equal(forgotPasswordSchema.safeParse({ email: "invalid-email" }).success, false);
  assert.equal(forgotPasswordSchema.safeParse({ email: "" }).success, false);
});

test("Validation: resetPasswordSchema enforces password complexity and matching confirmation", () => {
  const validToken = crypto.randomBytes(32).toString("hex");

  // Valid
  const valid = resetPasswordSchema.safeParse({
    token: validToken,
    password: "ValidPassword123!",
    confirmPassword: "ValidPassword123!",
  });
  assert.equal(valid.success, true);

  // Short token
  const shortToken = resetPasswordSchema.safeParse({
    token: "short",
    password: "ValidPassword123!",
    confirmPassword: "ValidPassword123!",
  });
  assert.equal(shortToken.success, false);

  // Weak password (no number or special)
  const weakPass = resetPasswordSchema.safeParse({
    token: validToken,
    password: "PasswordOnly",
    confirmPassword: "PasswordOnly",
  });
  assert.equal(weakPass.success, false);

  // Mismatch
  const mismatch = resetPasswordSchema.safeParse({
    token: validToken,
    password: "ValidPassword123!",
    confirmPassword: "DifferentPassword123!",
  });
  assert.equal(mismatch.success, false);
  assert.ok(mismatch.error.issues.some((i) => i.message.includes("match")));
});

test("POST /api/auth/forgot-password: sends reset token for existing registered user", async () => {
  const res = await request(app)
    .post("/api/auth/forgot-password")
    .send({ email: testEmail });

  assert.equal(res.status, 200);
  assert.ok(res.body.message.includes("password reset instructions have been sent"));

  // Check database for created PasswordReset record
  const resetRecord = await PasswordReset.findOne({ email: testEmail });
  assert.ok(resetRecord);
  assert.equal(resetRecord.used, false);
  assert.ok(resetRecord.tokenHash);
  assert.ok(resetRecord.expiresAt > new Date());
});

test("POST /api/auth/forgot-password: returns same generic response for non-existent email (enumeration protection)", async () => {
  const res = await request(app)
    .post("/api/auth/forgot-password")
    .send({ email: "nonexistent@example.com" });

  assert.equal(res.status, 200);
  assert.ok(res.body.message.includes("password reset instructions have been sent"));

  // Verify no record was created for nonexistent user
  const resetRecord = await PasswordReset.findOne({ email: "nonexistent@example.com" });
  assert.equal(resetRecord, null);
});

test("POST /api/auth/forgot-password: rejects malformed or empty email", async () => {
  const res = await request(app)
    .post("/api/auth/forgot-password")
    .send({ email: "not-an-email" });

  assert.equal(res.status, 400);
});

test("GET /api/auth/verify-reset-token/:token: confirms valid unexpired token", async () => {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const user = await User.findOne({ email: testEmail });

  await PasswordReset.create({
    userId: user._id,
    email: testEmail,
    tokenHash,
    expiresAt: new Date(Date.now() + 20 * 60 * 1000),
    used: false,
  });

  const res = await request(app).get(`/api/auth/verify-reset-token/${rawToken}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.valid, true);
});

test("GET /api/auth/verify-reset-token/:token: rejects unknown or altered token", async () => {
  const res = await request(app).get("/api/auth/verify-reset-token/unknownfakedtoken12345678901234567890");
  assert.equal(res.status, 400);
  assert.equal(res.body.valid, false);
});

test("GET /api/auth/verify-reset-token/:token: rejects expired token", async () => {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const user = await User.findOne({ email: testEmail });

  await PasswordReset.create({
    userId: user._id,
    email: testEmail,
    tokenHash,
    expiresAt: new Date(Date.now() - 5000), // expired 5 seconds ago
    used: false,
  });

  const res = await request(app).get(`/api/auth/verify-reset-token/${rawToken}`);
  assert.equal(res.status, 400);
  assert.equal(res.body.valid, false);
  assert.ok(res.body.message.includes("expired"));
});

test("GET /api/auth/verify-reset-token/:token: rejects already used token", async () => {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const user = await User.findOne({ email: testEmail });

  await PasswordReset.create({
    userId: user._id,
    email: testEmail,
    tokenHash,
    expiresAt: new Date(Date.now() + 20 * 60 * 1000),
    used: true,
    usedAt: new Date(),
  });

  const res = await request(app).get(`/api/auth/verify-reset-token/${rawToken}`);
  assert.equal(res.status, 400);
  assert.equal(res.body.valid, false);
  assert.ok(res.body.message.includes("already been used"));
});

test("POST /api/auth/reset-password: resets password, invalidates sessions, and enforces single use", async () => {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const user = await User.findOne({ email: testEmail });

  // Create an active session for this user to test session invalidation
  await Session.create({
    user: user._id,
    tokenHash: "session-hash-12345",
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  assert.equal(await Session.countDocuments({ user: user._id }), 1);

  await PasswordReset.create({
    userId: user._id,
    email: testEmail,
    tokenHash,
    expiresAt: new Date(Date.now() + 20 * 60 * 1000),
    used: false,
  });

  // Execute password reset
  const res = await request(app)
    .post("/api/auth/reset-password")
    .send({
      token: rawToken,
      password: newPassword,
      confirmPassword: newPassword,
    });

  assert.equal(res.status, 200);
  assert.ok(res.body.message.includes("successfully"));

  // 1. Verify token is marked as used
  const resetRecord = await PasswordReset.findOne({ tokenHash });
  assert.equal(resetRecord.used, true);
  assert.ok(resetRecord.usedAt);

  // 2. Verify all active sessions were invalidated
  const sessionCount = await Session.countDocuments({ user: user._id });
  assert.equal(sessionCount, 0);

  // 3. Verify user's password was updated in DB
  const updatedUser = await User.findById(user._id).select("+passwordHash");
  const oldPasswordMatches = await bcrypt.compare(initialPassword, updatedUser.passwordHash);
  const newPasswordMatches = await bcrypt.compare(newPassword, updatedUser.passwordHash);
  assert.equal(oldPasswordMatches, false, "Old password should no longer work");
  assert.equal(newPasswordMatches, true, "New password should match the bcrypt hash");

  // 4. Verify single-use: Reusing the same token should fail
  const secondAttempt = await request(app)
    .post("/api/auth/reset-password")
    .send({
      token: rawToken,
      password: "AnotherPassword123#",
      confirmPassword: "AnotherPassword123#",
    });
  assert.equal(secondAttempt.status, 400);

  // 5. Verify user can now log in with the new password
  const loginRes = await request(app)
    .post("/api/auth/login")
    .send({
      username: "resetuser",
      password: newPassword,
    });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.accessToken);
  assert.equal(loginRes.body.user.username, "resetuser");

  // 6. Verify user cannot log in with the old password
  const oldLoginRes = await request(app)
    .post("/api/auth/login")
    .send({
      username: "resetuser",
      password: initialPassword,
    });
  assert.equal(oldLoginRes.status, 401);
});
