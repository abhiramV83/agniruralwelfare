import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";
import { createHmac, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { User, SiteContent, Pledge } from "../src/models.js";
import {
  EmployeeWelfareContribution,
  UANAssistanceRequest,
} from "../src/modules/welfare/welfare.models.js";
import { PaymentReceipt } from "../src/modules/receipt/receipt.models.js";

let db, app, uploads, adminToken;
const secret = "test-secret-which-is-longer-than-32-characters";
const encryptionKey = randomBytes(32).toString("hex");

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
    SiteContent.init(),
    Pledge.init(),
    EmployeeWelfareContribution.init(),
    UANAssistanceRequest.init(),
    PaymentReceipt.init(),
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

  uploads = await fs.mkdtemp(path.join(os.tmpdir(), "welfare-tests-"));
  app = createApp({
    secret,
    jwtSecret: secret,
    encryptionKey,
    uploadDir: uploads,
    origin: "http://127.0.0.1:5173",
  });

  const admin = await User.create({
    fullName: "Welfare Admin",
    username: "welfare.admin",
    email: "welfare.admin@agniruralwelfare.org",
    role: "admin",
    passwordHash: "placeholder",
    status: "accepted",
  });
  adminToken = jwt.sign(
    { sub: admin._id.toString(), role: "admin", ver: 0 },
    secret,
    { issuer: "agni-demo", audience: "agni-client" }
  );
});

after(async () => {
  await mongoose.disconnect();
  if (db) await db.stop();
  if (uploads) await fs.rm(uploads, { recursive: true, force: true }).catch(() => {});
});

test("POST /api/welfare-contributions/initiate rejects <=0 and non-integer amounts", async () => {
  const basePayload = {
    fullName: "Test Donor",
    email: "donor@example.com",
    mobile: "9876543210",
    address: "12 Park Street",
    state: "West Bengal",
    district: "Kolkata",
    pinCode: "700016",
    purpose: "Employee Welfare Initiatives",
    consent: true,
  };

  const zeroRes = await request(app)
    .post("/api/welfare-contributions/initiate")
    .send({ ...basePayload, amount: 0 });
  assert.equal(zeroRes.status, 400);
  assert.equal(zeroRes.body.field, "amount");

  const decRes = await request(app)
    .post("/api/welfare-contributions/initiate")
    .send({ ...basePayload, amount: 100.5 });
  assert.equal(decRes.status, 400);
  assert.equal(decRes.body.field, "amount");
});

test("Welfare contribution initiate saves PENDING without Dynamic UPI QR and refuses fake payment when Razorpay is unconfigured", async () => {
  const payload = {
    fullName: "Subrata Roy",
    email: "subrata@example.com",
    mobile: "9876543211",
    address: "45 Gandhi Road",
    state: "West Bengal",
    district: "Hooghly",
    pinCode: "712101",
    purpose: "Education Support",
    consent: true,
    amount: 100,
    idempotencyKey: "idem-welfare-100-abc",
  };

  const res1 = await request(app).post("/api/welfare-contributions/initiate").send(payload);
  assert.equal(res1.status, 201);
  assert.equal(res1.body.amount, "100.00");
  assert.equal(res1.body.paymentStatus, "PENDING");
  assert.equal(res1.body.razorpayConfigured, false);
  assert.equal(res1.body.qrDataUrl, undefined);
  assert.equal(res1.body.upiString, undefined);

  // Duplicate submission with same idempotencyKey reuses pending record
  const res2 = await request(app).post("/api/welfare-contributions/initiate").send(payload);
  assert.equal(res2.status, 200);
  assert.equal(res2.body.reused, true);
  assert.equal(res2.body.reference, res1.body.reference);

  // Cannot fake payment verification when Razorpay is unconfigured
  const verifyRes = await request(app)
    .post("/api/welfare-contributions/verify")
    .send({
      reference: res1.body.reference,
      transactionId: "fake_tx_12345",
      amount: 100,
    });
  assert.equal(verifyRes.status, 503);
  assert.equal(verifyRes.body.success, false);
  assert.equal(verifyRes.body.razorpayConfigured, false);

  const stored = await EmployeeWelfareContribution.findOne({ contributionReference: res1.body.reference }).lean();
  assert.equal(stored.paymentStatus, "PENDING");
  assert.equal(stored.receiptNumber || "", "");
});

test("Donations initiate saves Pending for all categories without Dynamic UPI and refuses fake verify when Razorpay unconfigured", async () => {
  const smRes = await request(app).post("/api/donations/initiate").send({
    amount: 1000,
    fullName: "Society Member Tester",
    email: "member.tester@example.com",
    phone: "9876543210",
    kind: "Membership",
    membershipType: "general",
    membershipSubType: "society-membership",
    dob: "1995-05-10",
    address: "10 Sector V",
    city: "Kolkata",
    state: "West Bengal",
    pinCode: "700091",
    occupation: "Educator",
    membershipCategory: "Annual General Member",
    purpose: "Active Community Welfare & Society Governance",
    consent: true,
  });
  assert.equal(smRes.status, 200);
  assert.equal(smRes.body.paymentStatus, "Pending");
  assert.equal(smRes.body.razorpayConfigured, false);
  assert.equal(smRes.body.qrDataUrl, undefined);

  const verifyRes = await request(app).post("/api/donations/verify").send({
    reference: smRes.body.reference,
    transactionId: "TXN-FAKE-1",
    amount: 1000,
    email: "member.tester@example.com",
  });
  assert.equal(verifyRes.status, 503);
  assert.equal(verifyRes.body.success, false);

  const storedPledge = await Pledge.findOne({ reference: smRes.body.reference }).lean();
  assert.equal(storedPledge.verified, false);
  assert.equal(storedPledge.paymentStatus, "Pending");
  assert.equal(storedPledge.city, "Kolkata");
});

test("POST /api/welfare-contributions/webhook verifies HMAC signature", async () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_unit_test_secret";
  const body = { event: "payment.captured", payload: { payment: { entity: { order_id: "order_nonexistent", id: "pay_1" } } } };
  const sig = createHmac("sha256", "whsec_unit_test_secret").update(JSON.stringify(body)).digest("hex");

  const badRes = await request(app)
    .post("/api/welfare-contributions/webhook")
    .set("X-Razorpay-Signature", "0".repeat(64))
    .send(body);
  assert.equal(badRes.status, 400);

  const okRes = await request(app)
    .post("/api/welfare-contributions/webhook")
    .set("X-Razorpay-Signature", sig)
    .send(body);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.body.received, true);
  delete process.env.RAZORPAY_WEBHOOK_SECRET;
});

test("POST /api/uan-assistance mandates Aadhaar and PAN, rejects empty IDs, and encrypts/masks stored values", async () => {
  const missingIdsRes = await request(app).post("/api/uan-assistance").send({
    fullName: "Ananya Sen",
    email: "ananya@example.com",
    mobile: "9876543299",
    message: "Need UAN help",
    consent: true,
  });
  assert.equal(missingIdsRes.status, 400);
  assert.equal(missingIdsRes.body.field, "aadhaar");

  const missingPanRes = await request(app).post("/api/uan-assistance").send({
    fullName: "Ananya Sen",
    email: "ananya@example.com",
    mobile: "9876543299",
    aadhaar: "123456789012",
    message: "Need UAN help",
    consent: true,
  });
  assert.equal(missingPanRes.status, 400);
  assert.equal(missingPanRes.body.field, "pan");

  const res = await request(app).post("/api/uan-assistance").send({
    fullName: "Ananya Sen",
    email: "ananya@example.com",
    mobile: "9876543299",
    uan: "100123456789",
    aadhaar: "1234 5678 9012",
    pan: "abcde1234f",
    documentConsent: true,
    message: "Unable to locate UAN on portal",
    consent: true,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.equal(res.body.aadhaarMasked, "XXXX-XXXX-9012");
  assert.equal(res.body.panMasked, "XXXXXX234F");

  // Raw values must never appear in DB plaintext or admin list response
  const stored = await UANAssistanceRequest.findOne({ requestId: res.body.requestId }).lean();
  assert.ok(stored.aadhaarEncrypted.startsWith("enc:v1:"));
  assert.ok(stored.panEncrypted.startsWith("enc:v1:"));
  assert.equal(stored.aadhaarMasked, "XXXX-XXXX-9012");
  assert.equal(stored.panMasked, "XXXXXX234F");

  const adminList = await request(app)
    .get("/api/admin/uan-assistance")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(adminList.status, 200);
  const found = adminList.body.items.find((i) => i.requestId === res.body.requestId);
  assert.ok(found);
  assert.equal(found.aadhaarEncrypted, undefined);
  assert.equal(found.panEncrypted, undefined);
  assert.equal(found.aadhaarMasked, "XXXX-XXXX-9012");
});
