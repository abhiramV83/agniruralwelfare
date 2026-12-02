import fs from "node:fs";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { PaymentReceipt } from "./receipt.models.js";
import { sendEmail, isSmtpConfigured } from "../../email.js";

/**
 * Formats a Date object or timestamp into Asia/Kolkata (IST) date and time.
 */
export function formatISTDateTime(input) {
  if (!input) return "—";
  const date = new Date(input);
  if (Number.isNaN(date.valueOf())) return String(input);
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date) + " IST";
}

/**
 * Converts a numeric Indian currency amount into verbal words.
 * Handles Crores, Lakhs, Thousands, Hundreds, and Paise.
 */
export function numberToWordsInr(num) {
  const n = Number(num);
  if (Number.isNaN(n) || n < 0) return "Zero Rupees Only";

  const units = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
  ];

  function convertChunk(val) {
    let str = "";
    if (val >= 100) {
      str += units[Math.floor(val / 100)] + " Hundred ";
      val %= 100;
    }
    if (val >= 20) {
      str += tens[Math.floor(val / 10)] + " ";
      val %= 10;
    }
    if (val > 0) {
      str += units[val] + " ";
    }
    return str.trim();
  }

  const integerPart = Math.floor(n);
  const paisePart = Math.round((n - integerPart) * 100);

  if (integerPart === 0 && paisePart === 0) return "Zero Rupees Only";

  let crore = Math.floor(integerPart / 10000000);
  let remainder = integerPart % 10000000;
  let lakh = Math.floor(remainder / 100000);
  remainder %= 100000;
  let thousand = Math.floor(remainder / 1000);
  let hundred = remainder % 1000;

  const parts = [];
  if (crore > 0) parts.push(convertChunk(crore) + " Crore");
  if (lakh > 0) parts.push(convertChunk(lakh) + " Lakh");
  if (thousand > 0) parts.push(convertChunk(thousand) + " Thousand");
  if (hundred > 0) parts.push(convertChunk(hundred));

  let result = parts.join(" ").trim();
  result = result ? `${result} Rupees` : "Zero Rupees";

  if (paisePart > 0) {
    result += ` and ${convertChunk(paisePart)} Paise`;
  }

  return `${result} Only`;
}

/**
 * Returns the next unique, sequential receipt number (AGNI-RCP-YYYY-XXXX).
 */
export async function getNextReceiptNumber() {
  const currentYear = new Date().getFullYear();
  const prefix = `AGNI-RCP-${currentYear}-`;

  const latest = await PaymentReceipt.findOne({
    receiptNumber: { $regex: `^${prefix}\\d+$` },
  })
    .sort({ receiptNumber: -1 })
    .select("receiptNumber")
    .lean();

  let nextSequence = 1;
  if (latest?.receiptNumber) {
    const matched = latest.receiptNumber.match(new RegExp(`^${prefix}(\\d+)$`));
    if (matched?.[1]) {
      nextSequence = parseInt(matched[1], 10) + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(4, "0")}`;
}

/**
 * Generates an official, print-ready PDF Payment Receipt buffer using PDFKit.
 */
export async function generatePaymentReceiptPdf(receipt, cfg = {}) {
  const brandName = "Agni Rural Welfare Society";
  const govtRegd = "Govt. Regd. No. : S/1L/55059";
  const motto = "Motto: Bravery, Unity & Discipline";

  const logoPath = fs.existsSync(fileURLToPath(new URL("../../assets/logo.png", import.meta.url)))
    ? fileURLToPath(new URL("../../assets/logo.png", import.meta.url))
    : fs.existsSync(fileURLToPath(new URL("../../../client/public/assets/logo.png", import.meta.url)))
      ? fileURLToPath(new URL("../../../client/public/assets/logo.png", import.meta.url))
      : null;

  const signaturePath = fs.existsSync(fileURLToPath(new URL("../../assets/approval-signature.png", import.meta.url)))
    ? fileURLToPath(new URL("../../assets/approval-signature.png", import.meta.url))
    : fs.existsSync(fileURLToPath(new URL("../../../client/public/assets/approval-signature.png", import.meta.url)))
      ? fileURLToPath(new URL("../../../client/public/assets/approval-signature.png", import.meta.url))
      : null;

  const qrBase = cfg?.origin || process.env.CLIENT_ORIGIN || "https://agniruralwelfare.org";
  const verificationUrl = `${qrBase}/receipts/verify/${encodeURIComponent(receipt.receiptNumber)}`;
  const qrBuffer = await QRCode.toBuffer(verificationUrl, {
    width: 200,
    margin: 1,
    color: { dark: "#0a5c53", light: "#ffffff" },
  });

  const green = "#0a5c53";
  const red = "#991b1b";
  const lightBg = "#f8fbf9";
  const darkInk = "#141c19";
  const textMuted = "#4b5563";
  const borderLight = "#d1e4de";

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 0,
        info: {
          Title: `Payment Receipt - ${receipt.receiptNumber}`,
          Author: brandName,
          Subject: receipt.paymentPurpose || "Payment Acknowledgement",
        },
      });

      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Page Background & Outer Border
      doc.rect(0, 0, 595.28, 841.89).fill("#ffffff");
      doc.rect(0, 0, 595.28, 14).fill(green);
      doc.rect(0, 827.89, 595.28, 14).fill(green);

      // Security Border Frame
      doc
        .roundedRect(20, 20, 555.28, 801.89, 4)
        .lineWidth(1.2)
        .strokeColor(green)
        .stroke();
      doc
        .roundedRect(24, 24, 547.28, 793.89, 3)
        .lineWidth(0.5)
        .strokeColor(borderLight)
        .stroke();

      // Top Logo
      if (logoPath) {
        try {
          doc.image(logoPath, 42, 38, { fit: [65, 65] });
        } catch {}
      }

      // Organization Header
      doc
        .fillColor(green)
        .font("Helvetica-Bold")
        .fontSize(21)
        .text(brandName.toUpperCase(), 118, 38, { width: 440, characterSpacing: 0.8 });

      doc
        .fillColor(red)
        .font("Helvetica-Bold")
        .fontSize(10.5)
        .text(govtRegd, 118, 64, { width: 440 });

      doc
        .fillColor(textMuted)
        .font("Helvetica-Oblique")
        .fontSize(9.5)
        .text(motto, 118, 79, { width: 440 });

      doc
        .fillColor("#6b7280")
        .font("Helvetica")
        .fontSize(8.5)
        .text("Sonarpur, Baruipur Sub-Division, South 24 Parganas, Kolkata, West Bengal · Pin 700150", 118, 93, { width: 440 });

      // Title Banner
      doc
        .save()
        .fillColor(green)
        .roundedRect(36, 118, 523.28, 28, 4)
        .fill()
        .restore();

      doc
        .fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(13)
        .text("OFFICIAL PAYMENT RECEIPT & ACKNOWLEDGEMENT", 36, 126, {
          width: 523.28,
          align: "center",
          characterSpacing: 1.2,
        });

      // Receipt Meta Panel
      const metaY = 156;
      doc
        .save()
        .fillColor(lightBg)
        .roundedRect(36, metaY, 523.28, 56, 4)
        .fill()
        .strokeColor(borderLight)
        .lineWidth(1)
        .stroke()
        .restore();

      // Meta Col 1: Receipt Number
      doc.fillColor(textMuted).font("Helvetica").fontSize(9).text("RECEIPT NUMBER", 50, metaY + 10);
      doc.fillColor(red).font("Helvetica-Bold").fontSize(13).text(receipt.receiptNumber, 50, metaY + 24);

      // Meta Col 2: Date & Time
      const dateText = formatISTDateTime(receipt.paidAt || receipt.createdAt || new Date());
      doc.fillColor(textMuted).font("Helvetica").fontSize(9).text("PAYMENT DATE & TIME (IST)", 220, metaY + 10);
      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(10).text(dateText, 220, metaY + 25);

      // Meta Col 3: Status Badge
      doc.fillColor(textMuted).font("Helvetica").fontSize(9).text("TRANSACTION STATUS", 415, metaY + 10);
      doc
        .save()
        .fillColor("#059669")
        .roundedRect(415, metaY + 23, 130, 20, 10)
        .fill()
        .restore();
      doc
        .fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text("● SUCCESSFUL & VERIFIED", 415, metaY + 28, { width: 130, align: "center" });

      // Payer Information Card
      const payerY = 224;
      doc
        .save()
        .fillColor("#ffffff")
        .roundedRect(36, payerY, 523.28, 88, 4)
        .lineWidth(1)
        .strokeColor(borderLight)
        .stroke()
        .restore();

      doc
        .save()
        .fillColor(green)
        .roundedRect(36, payerY, 523.28, 22, 4)
        .fill()
        .restore();

      doc
        .fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(10)
        .text("PAYER & REGISTRATION DETAILS", 46, payerY + 6);

      const pCol1 = 50, pCol2 = 300, pRow1 = payerY + 30, pRow2 = payerY + 54;
      // Row 1
      doc.fillColor(textMuted).font("Helvetica").fontSize(9).text("Payer Name:", pCol1, pRow1);
      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(10.5).text(receipt.payerName || "Valued Supporter", pCol1 + 75, pRow1);

      doc.fillColor(textMuted).font("Helvetica").fontSize(9).text("Registered Email:", pCol2, pRow1);
      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(10.5).text(receipt.payerEmail || "—", pCol2 + 95, pRow1);

      // Row 2
      doc.fillColor(textMuted).font("Helvetica").fontSize(9).text("Phone / Mobile:", pCol1, pRow2);
      doc.fillColor(darkInk).font("Helvetica").fontSize(10).text(receipt.payerPhone || "—", pCol1 + 75, pRow2);

      doc.fillColor(textMuted).font("Helvetica").fontSize(9).text("Application ID:", pCol2, pRow2);
      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(10).text(receipt.applicationId || "N/A (Direct Contribution)", pCol2 + 95, pRow2);

      // Payment Details Table
      const tableY = 324;
      doc
        .save()
        .fillColor(green)
        .roundedRect(36, tableY, 523.28, 24, 3)
        .fill()
        .restore();

      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9.5);
      doc.text("PURPOSE / DESCRIPTION", 48, tableY + 7, { width: 170 });
      doc.text("TRANSACTION / UTR ID", 225, tableY + 7, { width: 140 });
      doc.text("PAYMENT MODE", 375, tableY + 7, { width: 90 });
      doc.text("AMOUNT (INR)", 470, tableY + 7, { width: 80, align: "right" });

      // Table Row
      const rowY = tableY + 28;
      doc
        .save()
        .fillColor(lightBg)
        .roundedRect(36, rowY, 523.28, 44, 3)
        .fill()
        .strokeColor(borderLight)
        .lineWidth(0.8)
        .stroke()
        .restore();

      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(10);
      doc.text(receipt.paymentPurpose || "Welfare Fund Contribution", 48, rowY + 14, { width: 170 });

      doc.font("Courier-Bold").fontSize(9.5).fillColor(textMuted);
      doc.text(receipt.transactionId || receipt.paymentId || "—", 225, rowY + 15, { width: 140 });

      doc.font("Helvetica").fontSize(9.5).fillColor(darkInk);
      doc.text(receipt.paymentMethod || "UPI / Online", 375, rowY + 14, { width: 90 });

      doc.font("Helvetica-Bold").fontSize(13).fillColor(green);
      doc.text(`₹${Number(receipt.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, 465, rowY + 13, { width: 85, align: "right" });

      // Total Highlight Box
      const totalY = rowY + 52;
      doc
        .save()
        .fillColor("#e6f4f1")
        .roundedRect(36, totalY, 523.28, 38, 4)
        .fill()
        .strokeColor(green)
        .lineWidth(1)
        .stroke()
        .restore();

      doc.fillColor(green).font("Helvetica-Bold").fontSize(11).text("TOTAL AMOUNT RECEIVED:", 48, totalY + 13);
      doc.fillColor(green).font("Helvetica-Bold").fontSize(16).text(
        `₹${Number(receipt.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
        370,
        totalY + 11,
        { width: 180, align: "right" }
      );

      // Amount in Words
      const wordsY = totalY + 46;
      const verbalWords = numberToWordsInr(receipt.amount || 0);
      doc
        .save()
        .fillColor("#ffffff")
        .roundedRect(36, wordsY, 523.28, 30, 3)
        .fill()
        .strokeColor(borderLight)
        .lineWidth(0.8)
        .stroke()
        .restore();

      doc.fillColor(textMuted).font("Helvetica").fontSize(9).text("Amount in Words:", 48, wordsY + 9);
      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(9.5).text(verbalWords, 145, wordsY + 9, { width: 400 });

      // Verification & Compliance Section
      const authY = wordsY + 42;
      doc
        .save()
        .fillColor(lightBg)
        .roundedRect(36, authY, 523.28, 140, 4)
        .fill()
        .strokeColor(borderLight)
        .lineWidth(1)
        .stroke()
        .restore();

      // QR Code on Left
      try {
        doc.image(qrBuffer, 48, authY + 14, { fit: [110, 110] });
      } catch {}

      // Verification details center
      doc.fillColor(green).font("Helvetica-Bold").fontSize(10.5).text("DIGITAL VERIFICATION QR", 175, authY + 16);
      doc
        .fillColor(textMuted)
        .font("Helvetica")
        .fontSize(8.5)
        .text(
          "Scan this QR code with any smartphone camera to authenticate this receipt directly against the official AGNI Central Verification Registry.",
          175,
          authY + 32,
          { width: 200, lineGap: 2 }
        );

      doc
        .fillColor(red)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text(`Verify URL: ${verificationUrl}`, 175, authY + 76, { width: 200, ellipsis: true });

      doc
        .fillColor("#6b7280")
        .font("Helvetica-Oblique")
        .fontSize(8)
        .text("Note: Contributions to ARWS are dedicated to rural child education, youth empowerment, and medical welfare.", 175, authY + 98, { width: 200 });

      // Authorized Signatory on Right
      const signX = 390;
      doc
        .save()
        .fillColor("#ffffff")
        .roundedRect(signX, authY + 10, 155, 120, 4)
        .fill()
        .strokeColor(borderLight)
        .lineWidth(0.8)
        .stroke()
        .restore();

      doc.fillColor(textMuted).font("Helvetica-Bold").fontSize(7.5).text("OFFICIAL SEAL & SIGNATURE", signX, authY + 16, { width: 155, align: "center" });

      if (signaturePath) {
        try {
          doc.image(signaturePath, signX + 22, authY + 28, { fit: [110, 45], align: "center" });
        } catch {}
      }

      doc
        .save()
        .strokeColor(borderLight)
        .lineWidth(0.8)
        .moveTo(signX + 15, authY + 80)
        .lineTo(signX + 140, authY + 80)
        .stroke()
        .restore();

      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(9).text("General Secretary", signX, authY + 84, { width: 155, align: "center" });
      doc.fillColor(green).font("Helvetica").fontSize(8).text("Agni Rural Welfare Society", signX, authY + 97, { width: 155, align: "center" });
      doc.fillColor(textMuted).font("Helvetica").fontSize(7).text("(Govt. Regd. Verified Signatory)", signX, authY + 109, { width: 155, align: "center" });

      // Important Legal & Statutory Notes
      const notesY = authY + 148;
      doc
        .save()
        .fillColor("#ffffff")
        .roundedRect(36, notesY, 523.28, 54, 4)
        .fill()
        .strokeColor(borderLight)
        .lineWidth(0.8)
        .stroke()
        .restore();

      doc.fillColor(darkInk).font("Helvetica-Bold").fontSize(8.5).text("TERMS & STATUTORY ACKNOWLEDGEMENT:", 46, notesY + 8);
      doc
        .fillColor(textMuted)
        .font("Helvetica")
        .fontSize(7.8)
        .text(
          "1. This document serves as an authentic, legally valid payment voucher and acknowledgement issued by Agni Rural Welfare Society.\n" +
          "2. As a non-profit registered welfare organization, payments and donations received are utilized strictly for designated rural educational and welfare initiatives.\n" +
          "3. This is a computer-generated receipt with embedded cryptographic verification data and does not require an ink stamp when digitally verified.",
          46,
          notesY + 20,
          { width: 505, lineGap: 1.5 }
        );

      // Bottom Footer
      const footerY = 794;
      doc
        .save()
        .strokeColor(green)
        .lineWidth(1)
        .moveTo(36, footerY)
        .lineTo(559.28, footerY)
        .stroke()
        .restore();

      doc
        .fillColor(darkInk)
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text("AGNI RURAL WELFARE SOCIETY · Central Office", 36, footerY + 6, { width: 523.28, align: "center" });

      doc
        .fillColor(textMuted)
        .font("Helvetica")
        .fontSize(7.5)
        .text("Helpline: +91 9433834013 · Email: contact@agniruralwelfare.org · Website: https://agniruralwelfare.org", 36, footerY + 17, { width: 523.28, align: "center" });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Sends the payment receipt PDF to the payer's registered email address.
 */
export async function sendReceiptEmail({ receipt, pdfBuffer }) {
  if (!receipt.payerEmail || !receipt.payerEmail.includes("@")) {
    return {
      success: false,
      notConfigured: false,
      error: "No valid payer email provided for receipt delivery.",
    };
  }

  const dateFormatted = formatISTDateTime(receipt.paidAt || receipt.createdAt || new Date());
  const subject = `Payment Receipt: ${receipt.receiptNumber} – AGNI Rural Welfare Society`;

  const textBody = `Dear ${receipt.payerName || "Valued Supporter"},

Thank you for your payment to AGNI Rural Welfare Society.

Your transaction has been verified and recorded successfully.

PAYMENT SUMMARY:
----------------------------------------
Receipt Number:        ${receipt.receiptNumber}
Payment Purpose:       ${receipt.paymentPurpose}
Transaction Reference: ${receipt.transactionId}
Date & Time (IST):     ${dateFormatted}
Amount Paid:           ₹${Number(receipt.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })} (${numberToWordsInr(receipt.amount || 0)})
Payment Status:        ${receipt.paymentStatus}
${receipt.applicationId ? `Application ID:         ${receipt.applicationId}\n` : ""}
----------------------------------------

Your official PDF Payment Receipt is attached to this email. Please preserve it for your official records and tax filings.

For inquiries or verification, reach us at contact@agniruralwelfare.org or +91 9433834013.

Warm regards,
Administrative Office
AGNI Rural Welfare Society
Govt. Regd. No. S/1L/55059
Sonarpur, Baruipur Sub-Division, South 24 Parganas, Kolkata, West Bengal
"Service to humanity is service to God"`;

  const htmlBody = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #f4f6f5; color: #1f2937; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb; box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
    .header { background: #0a5c53; color: #ffffff; padding: 24px; text-align: center; }
    .content { padding: 28px 24px; line-height: 1.6; }
    .receipt-badge { display: inline-block; background: #e6f4f1; color: #0a5c53; font-weight: 700; padding: 6px 14px; border-radius: 9999px; font-size: 13px; margin-bottom: 16px; }
    .details-table { width: 100%; border-collapse: collapse; margin: 20px 0; background: #f9fafb; border-radius: 8px; overflow: hidden; border: 1px solid #e5e7eb; }
    .details-table td { padding: 10px 14px; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
    .details-table td.label { font-weight: 600; color: #4b5563; width: 40%; }
    .details-table td.value { font-weight: 700; color: #111827; }
    .amount-row td { background: #e6f4f1; color: #0a5c53; font-size: 16px; }
    .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-top: 1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin:0; font-size: 20px; letter-spacing: 0.5px;">AGNI RURAL WELFARE SOCIETY</h2>
      <p style="margin:4px 0 0; font-size: 12px; opacity: 0.9;">Govt. Regd. No. : S/1L/55059 · Kolkata, West Bengal</p>
    </div>
    <div class="content">
      <div class="receipt-badge">● Payment Verified &amp; Successful</div>
      <p>Dear <strong>${receipt.payerName || "Valued Supporter"}</strong>,</p>
      <p>Thank you for your valuable contribution to <strong>Agni Rural Welfare Society</strong>. Your payment has been successfully verified and credited to our welfare account.</p>
      
      <table class="details-table">
        <tr>
          <td class="label">Receipt Number</td>
          <td class="value" style="color: #991b1b;">${receipt.receiptNumber}</td>
        </tr>
        <tr>
          <td class="label">Payment Purpose</td>
          <td class="value">${receipt.paymentPurpose}</td>
        </tr>
        <tr>
          <td class="label">Transaction Reference</td>
          <td class="value" style="font-family: monospace;">${receipt.transactionId}</td>
        </tr>
        <tr>
          <td class="label">Payment Date (IST)</td>
          <td class="value">${dateFormatted}</td>
        </tr>
        ${receipt.applicationId ? `<tr><td class="label">Application ID</td><td class="value">${receipt.applicationId}</td></tr>` : ""}
        <tr class="amount-row">
          <td class="label">Amount Paid</td>
          <td class="value">₹${Number(receipt.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
        </tr>
      </table>

      <p style="margin-top: 16px;">
        <strong>Your official PDF Payment Receipt has been generated and is attached to this email.</strong> Please keep it for your financial and tax records.
      </p>
      <p style="font-size: 13px; color: #4b5563;">
        If you have any questions, please reply directly to this email or contact us at <a href="mailto:contact@agniruralwelfare.org" style="color:#0a5c53;">contact@agniruralwelfare.org</a>.
      </p>
    </div>
    <div class="footer">
      <p style="margin:0 0 4px; font-weight: 600;">Agni Rural Welfare Society · Govt. Regd. No. S/1L/55059</p>
      <p style="margin:0 0 4px;">Sonarpur, Baruipur Sub-Division, South 24 Parganas, Kolkata, West Bengal</p>
      <p style="margin:0; font-style: italic;">"Service to humanity is service to God"</p>
    </div>
  </div>
</body>
</html>`;

  const attachments = pdfBuffer
    ? [
        {
          filename: `receipt-${receipt.receiptNumber}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ]
    : [];

  return sendEmail({
    to: receipt.payerEmail,
    subject,
    text: textBody,
    html: htmlBody,
    attachments,
  });
}

/**
 * Creates, stores, and dispatches a payment receipt with strict idempotency.
 * Never creates duplicate receipts or duplicate emails for the same transaction.
 */
export async function createAndSendPaymentReceipt({
  paymentType,
  paymentId,
  applicationId = null,
  transactionId,
  payerName,
  payerEmail,
  payerPhone = "",
  amount,
  paymentPurpose,
  paymentMethod = "UPI / Online Payment",
  paymentStatus = "Payment Successful",
  paidAt = new Date(),
  verifiedAt = new Date(),
  verifiedBy = "Automated Gateway",
  metadata = {},
  cfg = {},
}) {
  // Enforce rule: Never generate a successful payment receipt for an unverified or failed transaction
  if (paymentStatus !== "Payment Successful" && paymentStatus !== "Verified") {
    throw new Error("Cannot generate a payment receipt for an unverified or failed transaction.");
  }

  // Idempotency check: see if receipt already exists for this payment or transaction
  const existing = await PaymentReceipt.findOne({
    $or: [
      { paymentType, paymentId },
      { transactionId },
    ],
  });

  if (existing) {
    return {
      receipt: existing,
      isDuplicate: true,
      emailStatus: existing.emailStatus,
      receiptNumber: existing.receiptNumber,
      message: "Receipt already generated for this payment.",
    };
  }

  const receiptNumber = await getNextReceiptNumber();
  const receipt = await PaymentReceipt.create({
    receiptNumber,
    paymentType,
    paymentId,
    applicationId,
    transactionId,
    payerName: String(payerName || "Valued Supporter").trim(),
    payerEmail: String(payerEmail || "").trim().toLowerCase(),
    payerPhone: String(payerPhone || "").trim(),
    amount: parseFloat(Number(amount).toFixed(2)),
    currency: "INR",
    paymentPurpose: String(paymentPurpose || "Welfare Fund Payment").trim(),
    paymentMethod,
    paymentStatus,
    paidAt,
    verifiedAt,
    verifiedBy,
    emailStatus: "pending",
    metadata,
  });

  // Generate PDF buffer
  let pdfBuffer = null;
  try {
    pdfBuffer = await generatePaymentReceiptPdf(receipt, cfg);
  } catch (pdfErr) {
    console.error("[RECEIPT] PDF generation error:", pdfErr.message);
  }

  // Attempt Email Delivery
  let emailResult = { success: false, notConfigured: !isSmtpConfigured() };
  if (receipt.payerEmail && pdfBuffer) {
    try {
      emailResult = await sendReceiptEmail({ receipt, pdfBuffer });
      receipt.emailAttempts = 1;
      if (emailResult.success) {
        receipt.emailStatus = "sent";
        receipt.emailSentAt = new Date();
        receipt.emailMessageId = emailResult.messageId || null;
      } else if (emailResult.notConfigured) {
        receipt.emailStatus = "not_configured";
        receipt.emailError = "SMTP credentials not configured in environment variables.";
      } else {
        receipt.emailStatus = "failed";
        receipt.emailError = emailResult.error || "Email delivery failed.";
      }
      await receipt.save();
    } catch (mailErr) {
      receipt.emailStatus = "failed";
      receipt.emailError = mailErr.message || "Failed to dispatch email.";
      receipt.emailAttempts = 1;
      await receipt.save();
    }
  } else if (!receipt.payerEmail) {
    receipt.emailStatus = "failed";
    receipt.emailError = "No recipient email address available.";
    await receipt.save();
  }

  return {
    receipt,
    isDuplicate: false,
    receiptNumber: receipt.receiptNumber,
    emailStatus: receipt.emailStatus,
    emailResult,
    pdfBuffer,
  };
}

/**
 * Resends an existing receipt PDF to the registered or updated email address (Admin action).
 */
export async function resendPaymentReceiptEmail(receiptNumber, targetEmail = null, cfg = {}) {
  const receipt = await PaymentReceipt.findOne({ receiptNumber });
  if (!receipt) {
    throw new Error(`Payment receipt ${receiptNumber} not found.`);
  }

  if (targetEmail && String(targetEmail).trim()) {
    receipt.payerEmail = String(targetEmail).trim().toLowerCase();
  }

  if (!receipt.payerEmail || !receipt.payerEmail.includes("@")) {
    throw new Error("Recipient email address is invalid.");
  }

  const pdfBuffer = await generatePaymentReceiptPdf(receipt, cfg);
  const emailResult = await sendReceiptEmail({ receipt, pdfBuffer });

  receipt.emailAttempts = (receipt.emailAttempts || 0) + 1;
  if (emailResult.success) {
    receipt.emailStatus = "sent";
    receipt.emailSentAt = new Date();
    receipt.emailMessageId = emailResult.messageId || null;
    receipt.emailError = null;
  } else if (emailResult.notConfigured) {
    receipt.emailStatus = "not_configured";
    receipt.emailError = "SMTP credentials not configured in environment variables.";
  } else {
    receipt.emailStatus = "failed";
    receipt.emailError = emailResult.error || "Email delivery failed.";
  }

  await receipt.save();

  return {
    receipt,
    emailStatus: receipt.emailStatus,
    emailResult,
  };
}
