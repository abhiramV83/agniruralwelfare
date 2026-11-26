import { PaymentReceipt } from "./receipt.models.js";
import {
  generatePaymentReceiptPdf,
  resendPaymentReceiptEmail,
  formatISTDateTime,
} from "./receipt.service.js";

/**
 * Downloads the official PDF receipt by receiptNumber.
 */
export async function handleDownloadReceiptPdf(req, res, cfg = {}) {
  const { receiptNumber } = req.params;
  const receipt = await PaymentReceipt.findOne({ receiptNumber });
  if (!receipt) {
    return res.status(404).json({ message: `Receipt ${receiptNumber} not found.` });
  }

  const pdfBuffer = await generatePaymentReceiptPdf(receipt, cfg);
  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="receipt-${receipt.receiptNumber}.pdf"`,
    "Content-Length": pdfBuffer.length,
    "Cache-Control": "private, max-age=3600",
  });
  return res.send(pdfBuffer);
}

/**
 * Public receipt verification endpoint (used when QR code is scanned).
 * Returns non-sensitive, verified details of the payment transaction.
 */
export async function handleVerifyReceipt(req, res) {
  const { receiptNumber } = req.params;
  const receipt = await PaymentReceipt.findOne({ receiptNumber });
  if (!receipt) {
    return res.status(404).json({
      verified: false,
      message: "No genuine receipt record found with this reference number.",
    });
  }

  // Mask payer email and phone for public privacy
  const maskedEmail = receipt.payerEmail
    ? receipt.payerEmail.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => `${a}${"*".repeat(Math.max(1, b.length - 1))}${c}`)
    : "—";

  return res.json({
    verified: true,
    organization: "Agni Rural Welfare Society",
    govtRegdNo: "S/1L/55059",
    receiptNumber: receipt.receiptNumber,
    paymentType: receipt.paymentType,
    paymentPurpose: receipt.paymentPurpose,
    transactionId: receipt.transactionId,
    amount: receipt.amount,
    currency: receipt.currency,
    payerName: receipt.payerName,
    maskedEmail,
    paymentStatus: receipt.paymentStatus,
    paidAtIST: formatISTDateTime(receipt.paidAt),
    downloadUrl: `/api/receipts/${encodeURIComponent(receipt.receiptNumber)}/download`,
  });
}

/**
 * Admin: List all payment receipts with pagination, status and type filters.
 */
export async function adminGetReceipts(req, res) {
  try {
    const { status, paymentType, search, page = 1, limit = 20 } = req.query || {};
    const query = {};

    if (status && status !== "all") {
      query.emailStatus = status;
    }
    if (paymentType && paymentType !== "all") {
      query.paymentType = paymentType;
    }
    if (search && String(search).trim()) {
      const q = String(search).trim();
      query.$or = [
        { receiptNumber: { $regex: q, $options: "i" } },
        { payerName: { $regex: q, $options: "i" } },
        { payerEmail: { $regex: q, $options: "i" } },
        { transactionId: { $regex: q, $options: "i" } },
        { applicationId: { $regex: q, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [total, receipts] = await Promise.all([
      PaymentReceipt.countDocuments(query),
      PaymentReceipt.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
    ]);

    return res.json({
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      receipts,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to fetch payment receipts." });
  }
}

/**
 * Admin: Resend receipt PDF email to registered or updated email address.
 */
export async function adminResendReceipt(req, res, cfg = {}) {
  try {
    const { receiptNumber } = req.params;
    const { targetEmail } = req.body || {};

    const result = await resendPaymentReceiptEmail(receiptNumber, targetEmail, cfg);

    return res.json({
      success: true,
      message: result.emailStatus === "sent"
        ? `Receipt ${receiptNumber} was successfully resent to ${result.receipt.payerEmail}.`
        : `Receipt resend initiated. Delivery status: ${result.emailStatus}.`,
      receipt: result.receipt,
      emailStatus: result.emailStatus,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to resend receipt email." });
  }
}
