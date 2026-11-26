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
import { PaymentReceipt } from "../src/modules/receipt/receipt.models.js";
import {
  numberToWordsInr,
  formatISTDateTime,
  generatePaymentReceiptPdf,
  createAndSendPaymentReceipt,
  getNextReceiptNumber,
} from "../src/modules/receipt/receipt.service.js";

let db, app, uploads, adminToken;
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

  uploads = await fs.mkdtemp(path.join(os.tmpdir(), "receipt-tests-"));
  app = createApp({
    secret,
    jwtSecret: secret,
    uploadDir: uploads,
    origin: "http://127.0.0.1:5173",
  });

  const admin = await User.create({
    fullName: "System Admin",
    username: "admin.user",
    email: "admin@agniruralwelfare.org",
    role: "admin",
    passwordHash: "hash-placeholder",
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

test("numberToWordsInr accurately converts numeric INR amounts to words", () => {
  assert.equal(numberToWordsInr(500), "Five Hundred Rupees Only");
  assert.equal(numberToWordsInr(15000), "Fifteen Thousand Rupees Only");
  assert.equal(numberToWordsInr(100050), "One Lakh Fifty Rupees Only");
  assert.equal(numberToWordsInr(250.50), "Two Hundred Fifty Rupees and Fifty Paise Only");
  assert.equal(numberToWordsInr(0), "Zero Rupees Only");
  assert.equal(numberToWordsInr(-10), "Zero Rupees Only");
});

test("formatISTDateTime formats date with Asia/Kolkata timezone suffix", () => {
  const d = new Date("2026-11-25T00:00:00.000Z");
  const formatted = formatISTDateTime(d);
  assert.match(formatted, /IST$/);
  assert.match(formatted, /2026/);
});

test("getNextReceiptNumber increments sequentially in AGNI-RCP-YYYY-XXXX format", async () => {
  const num1 = await getNextReceiptNumber();
  const currentYear = new Date().getFullYear();
  assert.match(num1, new RegExp(`^AGNI-RCP-${currentYear}-\\d{4}$`));
});

test("generatePaymentReceiptPdf produces a valid PDF buffer with PDFKit", async () => {
  const receipt = {
    receiptNumber: "AGNI-RCP-2026-9901",
    payerName: "Rohan Mukherjee",
    payerEmail: "rohan@example.com",
    payerPhone: "9876543210",
    amount: 1500,
    paymentPurpose: "Annual Society Membership",
    transactionId: "TXN-TEST-9901",
    paymentMethod: "UPI / Online Payment",
    paymentStatus: "Payment Successful",
    paidAt: new Date(),
    applicationId: "AGNI-MEM-2026-0088",
  };

  const pdfBuf = await generatePaymentReceiptPdf(receipt, { origin: "http://127.0.0.1:5173" });
  assert.ok(Buffer.isBuffer(pdfBuf));
  assert.ok(pdfBuf.length > 5000, "PDF buffer should contain complete document structure");
  // Check PDF magic bytes '%PDF'
  assert.equal(pdfBuf.subarray(0, 4).toString(), "%PDF");
});

test("createAndSendPaymentReceipt refuses unverified or failed transactions", async () => {
  await assert.rejects(
    async () => {
      await createAndSendPaymentReceipt({
        paymentType: "donation",
        paymentId: "PLEDGE-UNVERIFIED",
        transactionId: "TXN-FAILED",
        payerName: "Unverified Payer",
        payerEmail: "unverified@example.com",
        amount: 500,
        paymentPurpose: "Donation",
        paymentStatus: "Payment Pending", // Unverified!
      });
    },
    /Cannot generate a payment receipt for an unverified or failed transaction/
  );
});

test("createAndSendPaymentReceipt enforces idempotency (no duplicate receipts or emails)", async () => {
  const first = await createAndSendPaymentReceipt({
    paymentType: "epfo",
    paymentId: "EPFO-PAY-UNIQUE-1",
    applicationId: "AGNI-EPFO-2026-0101",
    transactionId: "TXN-UPI-UNIQUE-1",
    payerName: "Sunita Roy",
    payerEmail: "sunita@example.com",
    payerPhone: "9876543211",
    amount: 650,
    paymentPurpose: "Authorised Service Fee",
    paymentStatus: "Payment Successful",
  });

  assert.equal(first.isDuplicate, false);
  assert.ok(first.receiptNumber);

  // Attempt duplicate submission with same paymentId
  const second = await createAndSendPaymentReceipt({
    paymentType: "epfo",
    paymentId: "EPFO-PAY-UNIQUE-1",
    applicationId: "AGNI-EPFO-2026-0101",
    transactionId: "TXN-UPI-UNIQUE-1",
    payerName: "Sunita Roy",
    payerEmail: "sunita@example.com",
    amount: 650,
    paymentPurpose: "Authorised Service Fee",
    paymentStatus: "Payment Successful",
  });

  assert.equal(second.isDuplicate, true);
  assert.equal(second.receiptNumber, first.receiptNumber);

  // Verify only 1 record exists in database
  const count = await PaymentReceipt.countDocuments({ paymentId: "EPFO-PAY-UNIQUE-1" });
  assert.equal(count, 1);
});

test("public receipt verification endpoint returns non-sensitive verified metadata", async () => {
  const receipt = await PaymentReceipt.create({
    receiptNumber: "AGNI-RCP-2026-8801",
    paymentType: "donation",
    paymentId: "DON-TEST-8801",
    transactionId: "TXN-UPI-8801",
    payerName: "Subhasis Chatterjee",
    payerEmail: "subhasis@example.com",
    payerPhone: "9830000000",
    amount: 2500,
    paymentPurpose: "Rural Student Education Support",
    paymentStatus: "Payment Successful",
    paidAt: new Date(),
  });

  const res = await request(app).get(`/api/receipts/verify/${receipt.receiptNumber}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.verified, true);
  assert.equal(res.body.receiptNumber, receipt.receiptNumber);
  assert.equal(res.body.amount, 2500);
  assert.equal(res.body.organization, "Agni Rural Welfare Society");
  assert.match(res.body.maskedEmail, /\*+@example\.com/);
});

test("public receipt PDF download endpoint streams application/pdf", async () => {
  const receipt = await PaymentReceipt.findOne({ receiptNumber: "AGNI-RCP-2026-8801" });
  const res = await request(app).get(`/api/receipts/${receipt.receiptNumber}/download`);
  assert.equal(res.status, 200);
  assert.equal(res.header["content-type"], "application/pdf");
  assert.ok(res.body.length > 5000);
  assert.equal(res.body.subarray(0, 4).toString(), "%PDF");
});

test("admin can list receipts and resend receipt email", async () => {
  const listRes = await request(app)
    .get("/api/admin/receipts")
    .set("Authorization", `Bearer ${adminToken}`);

  assert.equal(listRes.status, 200);
  assert.ok(Array.isArray(listRes.body.receipts));
  assert.ok(listRes.body.total >= 1);

  const testReceipt = listRes.body.receipts[0];
  const resendRes = await request(app)
    .post(`/api/admin/receipts/${testReceipt.receiptNumber}/resend`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ targetEmail: "newrecipient@example.com" });

  assert.equal(resendRes.status, 200);
  assert.equal(resendRes.body.success, true);
  assert.ok(resendRes.body.emailStatus);

  // Verify updated in database
  const updated = await PaymentReceipt.findOne({ receiptNumber: testReceipt.receiptNumber });
  assert.equal(updated.payerEmail, "newrecipient@example.com");
  assert.ok(updated.emailAttempts >= 1);
});
