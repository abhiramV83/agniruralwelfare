import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  EPFOApplication,
  PFContribution,
  EPFOPaymentRecord,
  EPFOAssistanceRequest,
  EPFOAuditLog,
} from "./epfo.models.js";
import { createAndSendPaymentReceipt } from "../receipt/receipt.service.js";

/**
 * Generates the next sequential EPFO Application ID in the current calendar year.
 * Example: AGNI-EPFO-2026-0001
 */
export async function getNextEpfoApplicationId() {
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^AGNI-EPFO-${year}-(\\d+)$`, "i");

  const apps = await EPFOApplication.find({ applicationId: pattern })
    .select("applicationId")
    .lean();

  let maxNum = 0;
  for (const app of apps) {
    const match = String(app.applicationId || "").match(pattern);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }

  const nextSeq = String(maxNum + 1).padStart(4, "0");
  return `AGNI-EPFO-${year}-${nextSeq}`;
}

/**
 * Calculates statutory EPF contribution breakdown based on applicable EPF rules.
 * Standard statutory rates:
 * - Employee PF: 12% of PF wage
 * - Employer EPS (Pension): 8.33% of PF wage (statutory cap of ₹1,250 on ₹15,000 ceiling)
 * - Employer EPF: 3.67% of PF wage (difference between 12% employer share and EPS)
 */
export function calculatePfContributions(rawPfWage) {
  const pfWage = Math.max(0, Number(rawPfWage) || 0);
  const employeePf = Math.round(pfWage * 0.12);
  const cappedEpsWage = Math.min(pfWage, 15000);
  const eps = Math.min(1250, Math.round(cappedEpsWage * 0.0833));
  const employerPf = Math.max(0, Math.round(pfWage * 0.12) - eps);
  const totalContribution = employeePf + employerPf + eps;

  return {
    pfWage,
    employeePf,
    employerPf,
    eps,
    totalContribution,
  };
}

/**
 * Generates a dynamic QR payment intent for the exact entered amount.
 */
export async function initiateDynamicPayment({
  applicationId,
  amount,
  purpose = "Authorised Service Fee",
  employeeName = "",
  email = "",
}) {
  const validAmount = Number(amount);
  if (!validAmount || validAmount <= 0 || Number.isNaN(validAmount)) {
    throw new Error("Please enter a valid payment amount greater than zero.");
  }
  if (validAmount > 50000) {
    throw new Error("Entered amount exceeds the maximum permissible limit of ₹50,000.");
  }

  const safeAppId = applicationId || (await getNextEpfoApplicationId());
  const paymentRecord = await EPFOPaymentRecord.create({
    applicationId: safeAppId,
    employeeName: String(employeeName || "").trim(),
    email: String(email || "").trim().toLowerCase(),
    paymentPurpose: purpose,
    amount: parseFloat(validAmount.toFixed(2)),
    paymentStatus: "Pending Verification",
  });

  const upiId = process.env.AGNI_UPI_ID || "agniruralsociety@sbi";
  const merchantName = "Agni Rural Welfare Society";
  const note = `EPFO ${purpose} - ${safeAppId}`;
  const upiString = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&am=${validAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}&tr=${paymentRecord.paymentId}`;

  const qrDataUrl = await QRCode.toDataURL(upiString, {
    width: 280,
    margin: 1,
    color: { dark: "#0a5c53", light: "#ffffff" },
  });

  paymentRecord.qrData = upiString;
  paymentRecord.qrDataUrl = qrDataUrl;
  await paymentRecord.save();

  return {
    paymentId: paymentRecord.paymentId,
    applicationId: safeAppId,
    amount: validAmount.toFixed(2),
    purpose,
    upiId,
    qrDataUrl,
    upiString,
    paymentStatus: paymentRecord.paymentStatus,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  };
}

/**
 * Verifies or simulates verification of an authorized payment transaction.
 */
export async function verifyPaymentRecord(paymentId, transactionId = null, adminUser = null, cfg = {}) {
  const record = await EPFOPaymentRecord.findOne({ paymentId });
  if (!record) {
    throw new Error("Payment record not found.");
  }

  const txId = transactionId || `TXN-UPI-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  record.paymentStatus = "Payment Successful";
  record.transactionId = txId;
  record.paidAt = new Date();
  record.verifiedAt = new Date();
  if (adminUser) record.verifiedBy = adminUser.fullName || adminUser.username || "Administrator";
  await record.save();

  // Also update associated EPFO application if exists
  await EPFOApplication.updateOne(
    { applicationId: record.applicationId },
    {
      $set: {
        "payment.status": "Payment Successful",
        "payment.paymentId": record.paymentId,
        "payment.transactionId": txId,
        "payment.paidAt": record.paidAt,
      },
    }
  );

  // AUTOMATIC PAYMENT RECEIPT GENERATION & EMAIL DISPATCH
  let receiptResult = null;
  try {
    receiptResult = await createAndSendPaymentReceipt({
      paymentType: "epfo",
      paymentId: record.paymentId,
      applicationId: record.applicationId,
      transactionId: txId,
      payerName: record.employeeName || "Valued Employee",
      payerEmail: record.email,
      amount: record.amount,
      paymentPurpose: record.paymentPurpose || "Authorised Service Fee",
      paymentMethod: "UPI / QR Online Payment",
      paymentStatus: "Payment Successful",
      paidAt: record.paidAt,
      verifiedAt: record.verifiedAt,
      verifiedBy: record.verifiedBy || "Automated Gateway",
      cfg,
    });
  } catch (receiptErr) {
    console.error("[RECEIPT] Automatic receipt generation failed:", receiptErr.message);
  }

  return {
    ...record.toObject(),
    receipt: receiptResult?.receipt || null,
    receiptNumber: receiptResult?.receiptNumber || null,
    emailStatus: receiptResult?.emailStatus || "pending",
  };
}

/**
 * Generates an official, print-ready PDF Acknowledgement Receipt.
 */
export async function generateEpfoAcknowledgementPdf(app, cfg = {}) {
  const brandName = "Agni Rural Welfare Society";
  const govtRegd = "Govt. Regd. No. : S/1L/55059";

  const logoPath = fs.existsSync(fileURLToPath(new URL("../../assets/logo.png", import.meta.url)))
    ? fileURLToPath(new URL("../../assets/logo.png", import.meta.url))
    : fs.existsSync(fileURLToPath(new URL("../../../client/public/assets/logo.png", import.meta.url)))
      ? fileURLToPath(new URL("../../../client/public/assets/logo.png", import.meta.url))
      : null;

  const qrBase = cfg?.origin || process.env.CLIENT_ORIGIN || "https://agniruralwelfare.org";
  const qrUrl = `${qrBase}/epfo?verify=${encodeURIComponent(app.applicationId)}`;
  const qrBuffer = await QRCode.toBuffer(qrUrl, {
    width: 140,
    margin: 1,
    color: { dark: "#0f172a", light: "#ffffff" },
  });

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 40 });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const green = "#0a5c53";
      const darkInk = "#0f172a";
      const lightBg = "#f8fafc";
      const borderCol = "#cbd5e1";

      // Outer border frame
      doc.roundedRect(25, 25, 545, 792, 6).lineWidth(1.5).strokeColor(green).stroke();
      doc.roundedRect(29, 29, 537, 784, 4).lineWidth(0.6).strokeColor(borderCol).stroke();

      // Top Header
      if (logoPath) {
        try {
          doc.image(logoPath, 45, 45, { fit: [60, 60] });
        } catch {}
      }

      const hX = 115, hW = 430;
      doc.fillColor(green).font("Helvetica-Bold").fontSize(19).text(brandName.toUpperCase(), hX, 44, { width: hW });
      doc.fillColor("#475569").font("Helvetica").fontSize(10).text(govtRegd, hX, 68, { width: hW });
      doc.fillColor("#64748b").font("Helvetica-Oblique").fontSize(9.5).text("Dedicated to Rural Welfare, Youth Development & Employee Welfare Facilitation", hX, 83, { width: hW });

      // Title Banner
      doc.save().fillColor(green).roundedRect(40, 115, 515, 28, 4).fill().restore();
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(12).text("EPFO & EMPLOYEE PF APPLICATION ACKNOWLEDGEMENT", 40, 123, { width: 515, align: "center", characterSpacing: 0.5 });

      // Primary Meta Table
      doc.save().fillColor(lightBg).roundedRect(40, 155, 515, 55, 4).fill().strokeColor(borderCol).lineWidth(0.8).stroke().restore();
      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(9.5).text("Application ID :", 52, 165);
      doc.fillColor(green).font("Helvetica-Bold").fontSize(11).text(app.applicationId, 140, 164);

      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(9.5).text("Submission Date :", 320, 165);
      const subDate = new Date(app.submittedAt || app.createdAt || Date.now()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
      doc.fillColor(darkInk).font("Helvetica").fontSize(9.5).text(subDate, 415, 165);

      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(9.5).text("Current Status :", 52, 188);
      doc.fillColor(app.status === "Approved" ? "#059669" : "#d97706").font("Helvetica-Bold").fontSize(10).text((app.status || "Pending").toUpperCase(), 140, 188);

      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(9.5).text("Payment Status :", 320, 188);
      doc.fillColor(app.payment?.status === "Payment Successful" ? "#059669" : "#64748b").font("Helvetica-Bold").fontSize(9.5).text(app.payment?.status || "Not Applicable", 415, 188);

      let curY = 225;

      // Section Helper
      const drawSection = (title, rows) => {
        doc.save().fillColor("#f1f5f9").roundedRect(40, curY, 515, 20, 3).fill().restore();
        doc.fillColor(green).font("Helvetica-Bold").fontSize(10).text(title, 48, curY + 5);
        curY += 26;

        for (let i = 0; i < rows.length; i += 2) {
          const item1 = rows[i];
          const item2 = rows[i + 1];

          if (item1) {
            doc.fillColor("#64748b").font("Helvetica-Bold").fontSize(8.5).text(item1[0] + " :", 48, curY);
            doc.fillColor(darkInk).font("Helvetica").fontSize(9).text(String(item1[1] || "—"), 150, curY, { width: 150, height: 14, ellipsis: true });
          }
          if (item2) {
            doc.fillColor("#64748b").font("Helvetica-Bold").fontSize(8.5).text(item2[0] + " :", 310, curY);
            doc.fillColor(darkInk).font("Helvetica").fontSize(9).text(String(item2[1] || "—"), 410, curY, { width: 140, height: 14, ellipsis: true });
          }
          curY += 18;
        }
        curY += 6;
      };

      // 1. Personal Information
      drawSection("1. PERSONAL DETAILS", [
        ["Full Name", app.personal?.fullName],
        ["Date of Birth", app.personal?.dob],
        ["Gender", app.personal?.gender],
        ["Mobile Number", app.personal?.mobile],
        ["Email Address", app.personal?.email],
        ["District, State", `${app.personal?.district || ""}, ${app.personal?.state || ""}`],
      ]);

      // 2. Employment Information
      drawSection("2. EMPLOYMENT DETAILS", [
        ["Employee ID", app.employment?.employeeId],
        ["Department", app.employment?.department],
        ["Designation", app.employment?.designation],
        ["Employee Category", app.employment?.employeeCategory],
        ["Employment Type", app.employment?.employmentType],
        ["Date of Joining", app.employment?.dateOfJoining],
      ]);

      // 3. EPFO & KYC Information
      drawSection("3. EPFO ACCOUNT & KYC STATUS", [
        ["UAN Number", app.epfo?.uan || (app.epfo?.hasUan === false ? "Not Allotted" : "—")],
        ["PF Member ID", app.epfo?.pfMemberId],
        ["EPF Membership", app.epfo?.epfMembershipStatus],
        ["Bank Name", app.kyc?.bankName],
        ["Aadhaar KYC", app.kyc?.aadhaarKycStatus],
        ["PAN KYC", app.kyc?.panKycStatus],
      ]);

      // 4. Payment Receipt Section (if paid)
      if (app.payment?.amount && app.payment?.amount > 0) {
        drawSection("4. PAYMENT TRANSACTION DETAILS", [
          ["Payment Purpose", app.payment?.purpose],
          ["Amount Paid", `₹${Number(app.payment?.amount).toLocaleString("en-IN")}`],
          ["Payment Reference", app.payment?.paymentId],
          ["Transaction ID", app.payment?.transactionId || "Verified"],
        ]);
      }

      // Disclaimer & Verification Footer Box
      const footerY = 660;
      doc.save().strokeColor(borderCol).lineWidth(0.8).roundedRect(40, footerY, 515, 115, 4).stroke().restore();

      // QR Code
      doc.image(qrBuffer, 50, footerY + 10, { width: 85 });
      doc.fillColor("#64748b").font("Helvetica").fontSize(7.5).text("Scan to verify official record", 45, footerY + 100, { width: 95, align: "center" });

      // Official Disclaimers
      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(9).text("IMPORTANT NOTICE & DECLARATION", 155, footerY + 12);
      doc.fillColor("#475569").font("Helvetica").fontSize(7.5).text(
        "• This document confirms submission of the EPFO employee record and assistance request with Agni Rural Welfare Society.\n" +
        "• This is an internal NGO employee record & facilitation service and does not constitute an official government EPFO passbook.\n" +
        "• All statutory EPFO claims, transfers, and passbook operations remain subject to official verification on the EPFO Member Portal (unifiedportal-mem.epfindia.gov.in).\n" +
        "• For queries or assistance, contact: agniruralsociety@gmail.com | Helpline: +91 94331 23456.",
        155,
        footerY + 28,
        { width: 240, lineGap: 2.5 }
      );

      // Seal & Signature
      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(8.5).text("Authorized Signatory", 420, footerY + 80, { width: 120, align: "center" });
      doc.fillColor(green).font("Helvetica").fontSize(8).text("Agni Rural Welfare Society", 420, footerY + 93, { width: 120, align: "center" });
      doc.save().strokeColor("#94a3b8").lineWidth(0.8).moveTo(420, footerY + 74).lineTo(540, footerY + 74).stroke().restore();

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
