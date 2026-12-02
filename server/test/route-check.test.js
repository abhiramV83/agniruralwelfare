import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import bcrypt from "bcrypt";
import { createApp } from "../src/app.js";
import { User, Session, Cadet, Internship, Pledge, SiteContent } from "../src/models.js";

let db, prodApp, memberCookie, adminCookie, memberToken, adminToken;
const secret = "route-check-secret-which-is-longer-than-32-characters";

before(async () => {
  process.env.MONGOMS_DOWNLOAD_DIR = path.resolve("./node_modules/.cache/mongodb-memory-server");
  db = await MongoMemoryServer.create({
    binary: { version: "7.0.24", downloadDir: process.env.MONGOMS_DOWNLOAD_DIR },
  });
  await mongoose.connect(db.getUri());
  await Promise.all([User.init(), Session.init(), Cadet.init(), Internship.init(), Pledge.init(), SiteContent.init()]);
  await SiteContent.create({ key: "site", content: { organization: "Agni Rural Welfare Society" } });

  const pwHash = await bcrypt.hash("RouteTest2026!", 10);
  await User.create({
    fullName: "Route Member",
    username: "route.member",
    email: "route.member@example.com",
    passwordHash: pwHash,
    role: "member",
    status: "approved",
  });
  await User.create({
    fullName: "Route Admin",
    username: "route.admin",
    email: "route.admin@example.com",
    passwordHash: pwHash,
    role: "admin",
    status: "approved",
  });

  prodApp = createApp({
    secret,
    origin: "https://agnirural.example.org",
    clientOrigins: ["https://agnirural.example.org"],
    production: true,
    test: true,
    rateLimitMax: 5000,
  });

  const mRes = await request(prodApp)
    .post("/api/auth/login")
    .set("Origin", "https://agnirural.example.org")
    .send({ username: "route.member", password: "RouteTest2026!" });
  memberToken = mRes.body.accessToken;
  memberCookie = mRes.headers["set-cookie"];

  const aRes = await request(prodApp)
    .post("/api/auth/admin-login")
    .set("Origin", "https://agnirural.example.org")
    .send({ username: "route.admin", password: "RouteTest2026!" });
  adminToken = aRes.body.accessToken;
  adminCookie = aRes.headers["set-cookie"];
});

after(async () => {
  await mongoose.disconnect();
  if (db) await db.stop();
});

test("public endpoints return expected status codes without auth", async () => {
  const h = await request(prodApp).get("/api/health");
  assert.equal(h.status, 200);
  const s = await request(prodApp).get("/api/site-content");
  assert.equal(s.status, 200);
  const g = await request(prodApp).get("/api/gallery");
  assert.equal(g.status, 200);
  const v = await request(prodApp).get("/api/verify/nonexistent-id");
  assert.equal(v.status, 404);
  const u = await request(prodApp).get("/api/nonexistent-endpoint");
  assert.equal(u.status, 404);
});

test("protected and admin endpoints enforce 401 and 403 strictly", async () => {
  const noAuthMe = await request(prodApp).get("/api/auth/me");
  assert.equal(noAuthMe.status, 401);

  const noAuthAdmin = await request(prodApp).get("/api/admin/stats");
  assert.equal(noAuthAdmin.status, 401);

  const memberAdmin = await request(prodApp)
    .get("/api/admin/stats")
    .set("Authorization", `Bearer ${memberToken}`);
  assert.equal(memberAdmin.status, 403);

  const adminStats = await request(prodApp)
    .get("/api/admin/stats")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(adminStats.status, 200);

  const adminApps = await request(prodApp)
    .get("/api/admin/applications")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(adminApps.status, 200);
});

test("invalid payloads return 400 and never 500", async () => {
  const badPledge = await request(prodApp)
    .post("/api/pledges")
    .set("Origin", "https://agnirural.example.org")
    .send({ amount: -5 });
  assert.equal(badPledge.status, 400);

  const badContact = await request(prodApp)
    .post("/api/contact")
    .set("Origin", "https://agnirural.example.org")
    .send({ fullName: "" });
  assert.equal(badContact.status, 400);
});

test("CORS preflight allows configured production origin and blocks hostile/dev origins", async () => {
  const allowed = await request(prodApp)
    .options("/api/auth/login")
    .set("Origin", "https://agnirural.example.org")
    .set("Access-Control-Request-Method", "POST");
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers["access-control-allow-origin"], "https://agnirural.example.org");
  assert.equal(allowed.headers["access-control-allow-credentials"], "true");

  const hostile = await request(prodApp)
    .options("/api/auth/login")
    .set("Origin", "https://evil.example.com")
    .set("Access-Control-Request-Method", "POST");
  assert.equal(hostile.headers["access-control-allow-origin"], undefined);

  const devOriginInProd = await request(prodApp)
    .options("/api/auth/login")
    .set("Origin", "http://localhost:5173")
    .set("Access-Control-Request-Method", "POST");
  assert.equal(devOriginInProd.headers["access-control-allow-origin"], undefined);
});
