import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { User, Session, SiteContent } from "../src/models.js";

let db, app, uploads, adminToken, memberToken;
const secret = "test-secret-which-is-longer-than-32-characters";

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
    SiteContent.init(),
  ]);

  await SiteContent.create({
    key: "site",
    content: {
      brand: {
        name: "Agni Rural Welfare Society",
        motto: "Bravery, Unity & Discipline",
        govtRegd: "Govt. Regd. No. : S/1L/55059",
      },
    },
  });

  uploads = await fs.mkdtemp(path.join(os.tmpdir(), "epfo-sec-tests-"));
  app = createApp({
    secret,
    jwtSecret: secret,
    uploadDir: uploads,
    origin: "http://127.0.0.1:5173",
    production: false,
  });

  // Create an admin user and generate JWT
  const admin = await User.create({
    fullName: "Security Test Admin",
    username: "admin.sec",
    email: "admin.sec@agniruralwelfare.org",
    role: "admin",
    passwordHash: "hash-sec-admin",
    status: "accepted",
  });
  adminToken = jwt.sign(
    { sub: admin._id.toString(), role: "admin", ver: 0 },
    secret,
    { issuer: "agni-demo", audience: "agni-client" }
  );

  // Create a standard member user and generate JWT
  const member = await User.create({
    fullName: "Security Test Member",
    username: "member.sec",
    email: "member.sec@agniruralwelfare.org",
    role: "member",
    passwordHash: "hash-sec-member",
    status: "accepted",
  });
  memberToken = jwt.sign(
    { sub: member._id.toString(), role: "member", ver: 0 },
    secret,
    { issuer: "agni-demo", audience: "agni-client" }
  );
});

after(async () => {
  await mongoose.disconnect();
  if (db) await db.stop();
  if (uploads) await fs.rm(uploads, { recursive: true, force: true }).catch(() => {});
});

test("EPFO API Security: Public unauthenticated requests to /api/epfo routes return HTTP 401", async () => {
  // 1. /api/epfo/calculate
  const calcRes = await request(app)
    .post("/api/epfo/calculate")
    .send({ basicSalary: 15000 });
  assert.equal(calcRes.status, 401, "Public calculate request must be rejected with 401");

  // 2. /api/epfo/assistance
  const assistRes = await request(app)
    .post("/api/epfo/assistance")
    .send({ fullName: "Public User", mobile: "9876543210" });
  assert.equal(assistRes.status, 401, "Public assistance request must be rejected with 401");

  // 3. /api/epfo/dashboard/mine
  const dashRes = await request(app)
    .get("/api/epfo/dashboard/mine");
  assert.equal(dashRes.status, 401, "Public dashboard access must be rejected with 401");

  // 4. /api/epfo/apply
  const applyRes = await request(app)
    .post("/api/epfo/apply")
    .field("data", JSON.stringify({ fullName: "Unauthenticated Applicant" }));
  assert.equal(applyRes.status, 401, "Public apply request must be rejected with 401");

  // 5. /api/epfo/payment/initiate
  const payRes = await request(app)
    .post("/api/epfo/payment/initiate")
    .send({ amount: 100 });
  assert.equal(payRes.status, 401, "Public payment initiation must be rejected with 401");
});

test("EPFO API Security: Authenticated standard users (non-admin) are rejected with HTTP 403 Forbidden", async () => {
  // Member attempting to calculate PF via admin-only endpoint
  const calcRes = await request(app)
    .post("/api/epfo/calculate")
    .set("Authorization", `Bearer ${memberToken}`)
    .send({ basicSalary: 15000 });
  assert.equal(calcRes.status, 403, "Non-admin user must be rejected with 403 Forbidden");

  // Member attempting to access /api/epfo/dashboard/mine
  const dashRes = await request(app)
    .get("/api/epfo/dashboard/mine")
    .set("Authorization", `Bearer ${memberToken}`);
  assert.equal(dashRes.status, 403, "Non-admin user dashboard must be rejected with 403 Forbidden");

  // Member attempting to submit /api/epfo/apply
  const applyRes = await request(app)
    .post("/api/epfo/apply")
    .set("Authorization", `Bearer ${memberToken}`)
    .field("data", JSON.stringify({ fullName: "Member User" }));
  assert.equal(applyRes.status, 403, "Non-admin apply must be rejected with 403 Forbidden");
});

test("EPFO API Security: Authenticated Admin is permitted and can compute PF & access EPFO features", async () => {
  const calcRes = await request(app)
    .post("/api/epfo/calculate")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ basicSalary: 15000, dearnessAllowance: 0 });

  assert.equal(calcRes.status, 200, "Admin must be permitted with HTTP 200");
  assert.equal(calcRes.body.status, "success");
  assert.equal(calcRes.body.data.employeePf, 1800, "12% of 15000 = 1800");
  assert.equal(calcRes.body.data.employerPf, 550, "3.67% of 15000 = 550");
  assert.equal(calcRes.body.data.eps, 1250, "8.33% of 15000 = 1250");
});
