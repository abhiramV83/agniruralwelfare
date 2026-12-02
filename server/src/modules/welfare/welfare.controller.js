import QRCode from "qrcode";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import {
  EmployeeWelfareContribution,
  UANAssistanceRequest,
} from "./welfare.models.js";
import { createAndSendPaymentReceipt } from "../receipt/receipt.service.js";
import { encryptSensitiveFields } from "../../field-encryption.js";
import { sendEmail, isSmtpConfigured } from "../../email.js";
import { config as getEnvConfig } from "../../config.js";

// Safe CSV sanitizer
const sanitizeCsv = (val) => {
  if (val === null || val === undefined) return '""';
  let str = String(val).replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str}"`;
};

const isPlaceholderCredential = (val) =>
  !val || /(?:your_|placeholder|example|replace|changeme|<[^>]+>)/i.test(String(val));

function resolveRazorpayRuntime(cfg = {}) {
  const keyId = String(process.env.RAZORPAY_KEY_ID || cfg.razorpayKeyId || "").trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || cfg.razorpayKeySecret || "").trim();
  const webhookSecret = String(process.env.RAZORPAY_WEBHOOK_SECRET || keySecret || "").trim();
  const hasGatewayKeys = !isPlaceholderCredential(keyId) && !isPlaceholderCredential(keySecret);
  return {
    isLive: hasGatewayKeys && keyId.startsWith("rzp_live_"),
    hasGatewayKeys,
    keyId: hasGatewayKeys ? keyId : "",
    keySecret,
    webhookSecret,
    mode: hasGatewayKeys ? (keyId.startsWith("rzp_live_") ? "live" : "test") : "unconfigured",
    provider: hasGatewayKeys ? "razorpay_live" : "razorpay_pending",
  };
}

function signTestHmac(secret, payload) {
  return createHmac("sha256", String(secret)).update(String(payload)).digest("hex");
}

function safeHexEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || a.length !== b.length) {
    return false;
  }
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

function getEncryptionKey(cfg = {}) {
  return (
    cfg.encryptionKey ||
    process.env.FIELD_ENCRYPTION_KEY ||
    getEnvConfig().encryptionKey ||
    ""
  );
}

function maskAadhaar(digits) {
  return `XXXX-XXXX-${digits.slice(-4)}`;
}

function maskPan(pan) {
  return `XXXXXX${pan.slice(-4)}`;
}

async function createRazorpayGatewayOrder({ reference, amountPaise, purpose, runtime }) {
  if (!runtime.hasGatewayKeys) {
    return {
      configured: false,
      orderId: null,
      provider: "razorpay_pending",
      mode: "unconfigured",
      keyId: null,
    };
  }

  const authToken = Buffer.from(`${runtime.keyId}:${runtime.keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: reference,
      notes: {
        module: "employee_welfare",
        purpose: String(purpose || "Employee Welfare Initiatives"),
        reference,
      },
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.id) {
    throw new Error(payload?.error?.description || "Unable to create Razorpay payment order.");
  }
  return {
    configured: true,
    orderId: payload.id,
    provider: "razorpay_live",
    mode: runtime.mode,
    keyId: runtime.keyId,
  };
}

// 1. Initiate Employee Welfare Contribution
export async function initiateWelfareContribution(req, res, cfg = {}) {
  try {
    const {
      fullName,
      email,
      mobile,
      address,
      state,
      district,
      pinCode,
      purpose,
      message,
      anonymous,
      consent,
      amount,
      idempotencyKey,
    } = req.body || {};

    if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
      return res.status(400).json({ message: "Full Name is required.", field: "fullName" });
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "A valid email address is required for receipt delivery.", field: "email" });
    }
    if (!mobile || typeof mobile !== "string" || !/^\d{10}$/.test(mobile.trim().replace(/\D/g, ""))) {
      return res.status(400).json({ message: "A valid 10-digit mobile number is required.", field: "mobile" });
    }
    if (!address || typeof address !== "string" || !address.trim()) {
      return res.status(400).json({ message: "Complete address is required.", field: "address" });
    }
    if (!state || typeof state !== "string" || !state.trim()) {
      return res.status(400).json({ message: "State is required.", field: "state" });
    }
    if (!district || typeof district !== "string" || !district.trim()) {
      return res.status(400).json({ message: "District is required.", field: "district" });
    }
    if (!pinCode || typeof pinCode !== "string" || !/^\d{6}$/.test(pinCode.trim())) {
      return res.status(400).json({ message: "A valid 6-digit PIN code is required.", field: "pinCode" });
    }
    if (!consent) {
      return res.status(400).json({ message: "You must consent to proceed with the voluntary contribution.", field: "consent" });
    }

    const rawAmount = typeof amount === "string" ? amount.trim() : amount;
    const validAmount = Number(rawAmount);
    if (
      rawAmount === "" ||
      rawAmount === null ||
      rawAmount === undefined ||
      !Number.isFinite(validAmount) ||
      validAmount < 1
    ) {
      return res.status(400).json({
        message: "Please provide a valid contribution amount of at least ₹1.",
        field: "amount",
      });
    }
    if (!Number.isInteger(validAmount)) {
      return res.status(400).json({
        message: "Contribution amount must be a whole rupee amount.",
        field: "amount",
      });
    }
    if (validAmount > 1000000) {
      return res.status(400).json({
        message: "Contribution exceeds maximum online limit of ₹10,00,000.",
        field: "amount",
      });
    }

    const validPurposes = [
      "Employee Awareness Programs",
      "Rural Welfare Activities",
      "Education Support",
      "Healthcare Assistance",
      "Employee Welfare Initiatives",
      "General Welfare Contribution",
    ];
    const chosenPurpose = validPurposes.includes(purpose) ? purpose : "Employee Welfare Initiatives";
    const runtime = resolveRazorpayRuntime(cfg);
    const cleanEmail = email.trim().toLowerCase();
    const cleanIdempotency = String(
      idempotencyKey || req.get("Idempotency-Key") || ""
    )
      .trim()
      .slice(0, 120);

    // Prevent duplicate order creation for active identical request
    if (cleanIdempotency) {
      const existing = await EmployeeWelfareContribution.findOne({
        idempotencyKey: cleanIdempotency,
        email: cleanEmail,
        amount: validAmount,
        paymentStatus: { $in: ["CREATED", "PENDING", "PROCESSING"] },
      }).lean();
      if (existing) {
        return res.status(200).json({
          success: true,
          reused: true,
          reference: existing.contributionReference,
          amount: Number(existing.amount).toFixed(2),
          amountRupees: Number(existing.amount),
          purpose: existing.purpose,
          fullName: existing.anonymous ? "Anonymous Supporter" : existing.fullName,
          paymentStatus: existing.paymentStatus,
          razorpayConfigured: Boolean(runtime.hasGatewayKeys && existing.gatewayOrderId),
          message: runtime.hasGatewayKeys
            ? "Razorpay order ready for payment completion."
            : "Razorpay payment integration is currently being configured. Your contribution details have been saved, but payment has not been completed.",
          gateway: {
            provider: runtime.hasGatewayKeys ? "razorpay_live" : "razorpay_pending",
            configured: Boolean(runtime.hasGatewayKeys && existing.gatewayOrderId),
            mode: runtime.mode,
            keyId: runtime.hasGatewayKeys ? runtime.keyId : null,
            orderId: runtime.hasGatewayKeys ? existing.gatewayOrderId || null : null,
            amountPaise: Math.round(Number(existing.amount) * 100),
            currency: "INR",
          },
          expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        });
      }
    }

    const year = new Date().getFullYear();
    const reference = `AGNI-EWC-${year}-${randomUUID().slice(0, 6).toUpperCase()}`;
    const amountPaise = Math.round(validAmount * 100);
    const gatewayOrder = await createRazorpayGatewayOrder({
      reference,
      amountPaise,
      purpose: chosenPurpose,
      runtime,
    });

    const item = await EmployeeWelfareContribution.create({
      contributionReference: reference,
      fullName: fullName.trim(),
      email: cleanEmail,
      mobile: mobile.trim().replace(/\D/g, ""),
      address: address.trim(),
      state: state.trim(),
      district: district.trim(),
      pinCode: pinCode.trim(),
      purpose: chosenPurpose,
      message: message ? String(message).trim() : "",
      anonymous: Boolean(anonymous),
      consent: Boolean(consent),
      amount: validAmount,
      currency: "INR",
      paymentStatus: "PENDING",
      razorpayOrderId: gatewayOrder.orderId || "",
      gatewayProvider: gatewayOrder.provider,
      gatewayOrderId: gatewayOrder.orderId || "",
      paymentMode: gatewayOrder.configured ? "live" : "test",
      idempotencyKey: cleanIdempotency || undefined,
      qrDataUrl: null,
    });

    return res.status(201).json({
      success: true,
      reference: item.contributionReference,
      amount: validAmount.toFixed(2),
      amountRupees: validAmount,
      purpose: item.purpose,
      fullName: item.anonymous ? "Anonymous Supporter" : item.fullName,
      paymentStatus: item.paymentStatus,
      razorpayConfigured: gatewayOrder.configured,
      message: gatewayOrder.configured
        ? "Razorpay order created. Complete payment securely via Razorpay."
        : "Razorpay payment integration is currently being configured. Your contribution details have been saved, but payment has not been completed.",
      gateway: {
        provider: gatewayOrder.provider,
        configured: gatewayOrder.configured,
        mode: gatewayOrder.mode,
        keyId: gatewayOrder.keyId,
        orderId: gatewayOrder.orderId,
        amountPaise,
        currency: "INR",
      },
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Failed to initiate contribution." });
  }
}

// 2. Verify Employee Welfare Contribution Payment
export async function verifyWelfareContribution(req, res, cfg = {}) {
  try {
    const {
      reference,
      transactionId,
      amount,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
      testVerifyToken,
      outcome,
      failureReason,
    } = req.body || {};

    if (!reference) {
      return res.status(400).json({ message: "Contribution reference is required." });
    }

    const contribution = await EmployeeWelfareContribution.findOne({
      contributionReference: String(reference).trim(),
    });

    if (!contribution) {
      return res.status(404).json({ message: "Contribution record not found." });
    }

    // Never trust client-supplied amount if it differs from server record
    if (amount !== undefined && amount !== null && Number(amount) !== Number(contribution.amount)) {
      return res.status(400).json({
        message: "Payment amount mismatch detected against server order record.",
      });
    }

    // Support explicit failure reporting (allows user retry without losing form inputs)
    if (outcome === "failed") {
      if (contribution.paymentStatus === "VERIFIED") {
        return res.status(409).json({
          message: "Payment is already verified and completed.",
        });
      }
      contribution.paymentStatus = "FAILED";
      contribution.failureReason = String(
        failureReason || "Payment authorization cancelled or failed at gateway."
      ).slice(0, 500);
      await contribution.save();
      return res.status(200).json({
        success: false,
        status: "FAILED",
        message: contribution.failureReason,
        reference: contribution.contributionReference,
      });
    }

    // Idempotent check if already verified
    if (contribution.paymentStatus === "VERIFIED" && contribution.receiptNumber) {
      return res.status(200).json({
        success: true,
        alreadyVerified: true,
        message: "Employee Welfare Contribution already verified.",
        receiptNumber: contribution.receiptNumber,
        receiptDownloadUrl: `/api/receipts/${encodeURIComponent(contribution.receiptNumber)}/download`,
        contribution: {
          reference: contribution.contributionReference,
          amount: contribution.amount,
          purpose: contribution.purpose,
          fullName: contribution.fullName,
          paidAt: contribution.paidAt,
          receiptNumber: contribution.receiptNumber,
          paymentMode: contribution.paymentMode,
        },
      });
    }

    const runtime = resolveRazorpayRuntime(cfg);
    if (!runtime.hasGatewayKeys) {
      return res.status(503).json({
        success: false,
        status: "PENDING",
        razorpayConfigured: false,
        message: "Razorpay payment integration is currently being configured. Payment cannot be verified until live Razorpay credentials are configured.",
      });
    }

    const serverOrderId = contribution.gatewayOrderId || contribution.razorpayOrderId || "";
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({
        message: "Razorpay order ID, payment ID, and cryptographic signature are required for verification.",
      });
    }
    if (serverOrderId && razorpayOrderId !== serverOrderId) {
      return res.status(400).json({ message: "Razorpay order ID does not match record." });
    }
    const expectedSig = signTestHmac(
      runtime.keySecret,
      `${razorpayOrderId}|${razorpayPaymentId}`
    );
    if (!safeHexEqual(String(razorpaySignature).toLowerCase(), expectedSig.toLowerCase())) {
      contribution.paymentStatus = "FAILED";
      contribution.failureReason = "Invalid Razorpay payment signature.";
      await contribution.save();
      return res.status(400).json({ message: "Payment signature verification failed." });
    }

    const cleanTxId = String(razorpayPaymentId).trim();
    contribution.razorpayPaymentId = cleanTxId;
    contribution.gatewayPaymentId = cleanTxId;
    contribution.gatewaySignature = String(razorpaySignature);
    const verifiedMethod = "Razorpay Verified Checkout";
    const verifiedBy = "Razorpay HMAC Signature";

    const validAmount = Number(contribution.amount);
    contribution.paymentStatus = "VERIFIED";
    contribution.failureReason = "";
    contribution.transactionId = cleanTxId;
    contribution.paidAt = new Date();
    contribution.verifiedAt = new Date();
    contribution.verifiedBy = verifiedBy;

    const receiptResult = await createAndSendPaymentReceipt({
      paymentType: "epfo",
      paymentId: contribution.contributionReference,
      transactionId: cleanTxId,
      payerName: contribution.fullName,
      payerEmail: contribution.email,
      payerPhone: contribution.mobile,
      amount: validAmount,
      paymentPurpose: `Employee Welfare - ${contribution.purpose}`,
      paymentMethod: verifiedMethod,
      paymentStatus: "Payment Successful",
      paidAt: contribution.paidAt,
      verifiedAt: contribution.verifiedAt,
      verifiedBy,
      cfg,
    });

    contribution.receiptNumber = receiptResult.receiptNumber;
    await contribution.save();

    return res.status(200).json({
      success: true,
      message: "Employee Welfare Contribution verified successfully!",
      receiptNumber: receiptResult.receiptNumber,
      emailStatus: receiptResult.emailStatus,
      receiptDownloadUrl: `/api/receipts/${encodeURIComponent(receiptResult.receiptNumber)}/download`,
      contribution: {
        reference: contribution.contributionReference,
        amount: contribution.amount,
        purpose: contribution.purpose,
        fullName: contribution.fullName,
        paidAt: contribution.paidAt,
        receiptNumber: contribution.receiptNumber,
        paymentMode: contribution.paymentMode,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Failed to verify contribution payment." });
  }
}

// 2b. Razorpay Webhook Handler (signature-verified)
export async function handleWelfareRazorpayWebhook(req, res, cfg = {}) {
  try {
    const runtime = resolveRazorpayRuntime(cfg);
    const sigHeader = req.get("X-Razorpay-Signature") || "";
    const secret = runtime.webhookSecret;
    if (!secret || !sigHeader) {
      return res.status(400).json({ message: "Webhook signature verification unavailable." });
    }
    const rawBody =
      typeof req.rawBody === "string"
        ? req.rawBody
        : JSON.stringify(req.body || {});
    const expectedSig = signTestHmac(secret, rawBody);
    if (!safeHexEqual(String(sigHeader).toLowerCase(), expectedSig.toLowerCase())) {
      return res.status(400).json({ message: "Invalid webhook signature." });
    }

    const event = req.body?.event || "";
    const paymentEntity = req.body?.payload?.payment?.entity;
    if (!paymentEntity?.order_id) {
      return res.status(200).json({ received: true });
    }

    const contribution = await EmployeeWelfareContribution.findOne({
      $or: [
        { gatewayOrderId: paymentEntity.order_id },
        { razorpayOrderId: paymentEntity.order_id },
      ],
    });
    if (!contribution) {
      return res.status(200).json({ received: true });
    }

    if (event === "payment.captured" && contribution.paymentStatus !== "VERIFIED") {
      contribution.paymentStatus = "VERIFIED";
      contribution.gatewayPaymentId = paymentEntity.id;
      contribution.razorpayPaymentId = paymentEntity.id;
      contribution.transactionId = paymentEntity.id;
      contribution.paidAt = new Date();
      contribution.verifiedAt = new Date();
      contribution.verifiedBy = "Razorpay Webhook Verification";
      await contribution.save();
    } else if (event === "payment.failed" && contribution.paymentStatus !== "VERIFIED") {
      contribution.paymentStatus = "FAILED";
      contribution.failureReason =
        paymentEntity.error_description || "Payment failed at Razorpay gateway.";
      await contribution.save();
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Webhook processing failed." });
  }
}

// 3. Public Contribution Status Lookup
export async function getWelfareContributionStatus(req, res) {
  try {
    const { reference } = req.params;
    const item = await EmployeeWelfareContribution.findOne({
      contributionReference: String(reference).trim(),
    }).lean();

    if (!item) {
      return res.status(404).json({ message: "Contribution not found." });
    }

    return res.status(200).json({
      success: true,
      reference: item.contributionReference,
      purpose: item.purpose,
      amount: item.amount,
      paymentStatus: item.paymentStatus,
      receiptNumber: item.receiptNumber || null,
      paidAt: item.paidAt || null,
      downloadUrl: item.receiptNumber ? `/api/receipts/${encodeURIComponent(item.receiptNumber)}/download` : null,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Lookup failed." });
  }
}

// 4. Submit UAN Assistance Request
export async function submitUanAssistance(req, res, cfg = {}) {
  try {
    const {
      fullName,
      email,
      mobile,
      uan,
      aadhaar,
      pan,
      documentConsent,
      assistanceCategory,
      message,
      consent,
    } = req.body || {};

    if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
      return res.status(400).json({ message: "Full Name is required.", field: "fullName" });
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "A valid email address is required.", field: "email" });
    }
    const cleanMobile = mobile ? String(mobile).trim().replace(/\D/g, "") : "";
    if (!/^\d{10}$/.test(cleanMobile)) {
      return res.status(400).json({ message: "A valid 10-digit mobile number is required.", field: "mobile" });
    }
    const cleanUan = uan ? String(uan).trim().replace(/\s+/g, "") : "";
    if (cleanUan && !/^\d{12}$/.test(cleanUan)) {
      return res.status(400).json({ message: "If entered, UAN must be a 12-digit numeric value.", field: "uan" });
    }

    const cleanAadhaar = aadhaar ? String(aadhaar).trim().replace(/[\s-]+/g, "") : "";
    if (!cleanAadhaar || !/^\d{12}$/.test(cleanAadhaar)) {
      return res.status(400).json({ message: "A valid 12-digit Aadhaar Card Number is required.", field: "aadhaar" });
    }

    const cleanPan = pan ? String(pan).trim().replace(/\s+/g, "").toUpperCase() : "";
    if (!cleanPan || !/^[A-Z]{5}\d{4}[A-Z]$/.test(cleanPan)) {
      return res.status(400).json({ message: "A valid 10-character PAN Number is required (e.g. ABCDE1234F).", field: "pan" });
    }

    if (!documentConsent && !consent) {
      return res.status(400).json({
        message: "Please acknowledge the privacy consent before submitting identity details.",
        field: "documentConsent",
      });
    }

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message / issue description is required.", field: "message" });
    }
    if (!consent) {
      return res.status(400).json({ message: "Consent is required to submit an assistance request.", field: "consent" });
    }

    let aadhaarEncrypted = "";
    let aadhaarMasked = "";
    let panEncrypted = "";
    let panMasked = "";
    if (cleanAadhaar || cleanPan) {
      const encKey = getEncryptionKey(cfg);
      if (!encKey) {
        return res.status(503).json({
          message: "Secure encryption service is unavailable for optional identity fields.",
        });
      }
      const encPayload = encryptSensitiveFields(
        {
          ...(cleanAadhaar ? { aadhaar: cleanAadhaar } : {}),
          ...(cleanPan ? { pan: cleanPan } : {}),
        },
        encKey
      );
      if (cleanAadhaar) {
        aadhaarEncrypted = encPayload.aadhaar || "";
        aadhaarMasked = maskAadhaar(cleanAadhaar);
      }
      if (cleanPan) {
        panEncrypted = encPayload.pan || "";
        panMasked = maskPan(cleanPan);
      }
    }

    const validCategories = [
      "How to Find UAN",
      "UAN Activation Guidance",
      "UMANG App Assistance",
      "EPFO Portal Guidance",
      "General Employee Awareness",
      "Direct UAN Assistance",
    ];
    const category = validCategories.includes(assistanceCategory)
      ? assistanceCategory
      : "Direct UAN Assistance";

    const cleanEmail = email.trim().toLowerCase();
    const item = await UANAssistanceRequest.create({
      fullName: fullName.trim(),
      email: cleanEmail,
      mobile: cleanMobile,
      uan: cleanUan,
      aadhaarEncrypted,
      aadhaarMasked,
      panEncrypted,
      panMasked,
      documentConsent: Boolean(documentConsent || (cleanAadhaar || cleanPan ? consent : false)),
      assistanceCategory: category,
      message: message.trim(),
      consent: Boolean(consent),
      status: "NEW",
    });

    let emailNotificationSent = false;
    if (isSmtpConfigured()) {
      const emailResult = await sendEmail({
        to: cleanEmail,
        subject: `UAN Assistance Request Received (${item.requestId}) - AGNI Rural Welfare Society`,
        text: [
          `Dear ${item.fullName},`,
          "",
          `Thank you for contacting AGNI Rural Welfare Society's UAN & Employee Assistance Desk.`,
          `Your request has been logged safely with reference ID: ${item.requestId}.`,
          "",
          cleanAadhaar ? `Aadhaar provided (masked): ${aadhaarMasked}` : null,
          cleanPan ? `PAN provided (masked): ${panMasked}` : null,
          "",
          "Note: AGNI provides educational & navigation assistance only. Never share OTPs or passwords.",
          "",
          "Warm regards,",
          "AGNI Rural Welfare Society",
        ]
          .filter(Boolean)
          .join("\n"),
      }).catch(() => ({ success: false }));

      if (emailResult?.success) {
        emailNotificationSent = true;
        item.emailNotificationSent = true;
        await item.save();
      }
    }

    return res.status(201).json({
      success: true,
      requestId: item.requestId,
      aadhaarMasked: item.aadhaarMasked || undefined,
      panMasked: item.panMasked || undefined,
      emailNotificationSent,
      message: "Your UAN assistance request has been received. Our guidance desk will reach out shortly.",
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Failed to submit assistance request." });
  }
}

// 5. Public UAN Assistance Status Lookup
export async function getUanAssistanceStatus(req, res) {
  try {
    const { requestId } = req.params;
    const item = await UANAssistanceRequest.findOne({
      requestId: String(requestId).trim(),
    }).lean();

    if (!item) {
      return res.status(404).json({ message: "Assistance request not found." });
    }

    return res.status(200).json({
      success: true,
      requestId: item.requestId,
      status: item.status,
      assistanceCategory: item.assistanceCategory,
      createdAt: item.createdAt,
      resolvedAt: item.resolvedAt || null,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Lookup failed." });
  }
}

// ==========================================
// ADMIN HANDLERS (Protected by auth, adminOnly)
// ==========================================

// 6. Admin: List Contributions
export async function adminGetWelfareContributions(req, res) {
  try {
    const { search, status, purpose, page = 1, limit = 20 } = req.query || {};
    const filter = {};

    if (status && status !== "ALL") {
      filter.paymentStatus = status;
    }
    if (purpose && purpose !== "ALL") {
      filter.purpose = purpose;
    }
    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { contributionReference: { $regex: q, $options: "i" } },
        { fullName: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { receiptNumber: { $regex: q, $options: "i" } },
      ];
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const [items, total] = await Promise.all([
      EmployeeWelfareContribution.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      EmployeeWelfareContribution.countDocuments(filter),
    ]);

    const verifiedTotalRes = await EmployeeWelfareContribution.aggregate([
      { $match: { paymentStatus: "VERIFIED" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const verifiedTotal = verifiedTotalRes[0]?.total || 0;

    return res.status(200).json({
      success: true,
      items,
      total,
      verifiedTotal,
      page: parseInt(page, 10),
      totalPages: Math.ceil(total / parseInt(limit, 10)) || 1,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Failed to load contributions." });
  }
}

// 7. Admin: Export CSV
export async function adminExportWelfareContributionsCsv(req, res) {
  try {
    const items = await EmployeeWelfareContribution.find().sort({ createdAt: -1 }).lean();
    const headers = [
      "Reference",
      "Date",
      "Donor Name",
      "Email",
      "Mobile",
      "State",
      "District",
      "PIN Code",
      "Purpose",
      "Amount (INR)",
      "Status",
      "Transaction ID",
      "Receipt Number",
      "Anonymous",
    ];

    const rows = items.map((i) => [
      sanitizeCsv(i.contributionReference),
      sanitizeCsv(i.createdAt ? new Date(i.createdAt).toISOString().split("T")[0] : ""),
      sanitizeCsv(i.fullName),
      sanitizeCsv(i.email),
      sanitizeCsv(i.mobile),
      sanitizeCsv(i.state),
      sanitizeCsv(i.district),
      sanitizeCsv(i.pinCode),
      sanitizeCsv(i.purpose),
      sanitizeCsv(i.amount),
      sanitizeCsv(i.paymentStatus),
      sanitizeCsv(i.transactionId || ""),
      sanitizeCsv(i.receiptNumber || ""),
      sanitizeCsv(i.anonymous ? "Yes" : "No"),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="employee_welfare_contributions.csv"');
    return res.status(200).send(csvContent);
  } catch (err) {
    return res.status(500).json({ message: err.message || "Export failed." });
  }
}

// 8. Admin: List UAN Assistance Requests
export async function adminGetUanAssistanceRequests(req, res) {
  try {
    const { status, search, page = 1, limit = 20 } = req.query || {};
    const filter = {};

    if (status && status !== "ALL") {
      filter.status = status;
    }
    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { requestId: { $regex: q, $options: "i" } },
        { fullName: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { uan: { $regex: q, $options: "i" } },
      ];
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const [items, total] = await Promise.all([
      UANAssistanceRequest.find(filter)
        .select("-aadhaarEncrypted -panEncrypted")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      UANAssistanceRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page: parseInt(page, 10),
      totalPages: Math.ceil(total / parseInt(limit, 10)) || 1,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Failed to load requests." });
  }
}

// 9. Admin: Update UAN Assistance Request
export async function adminUpdateUanAssistanceRequest(req, res) {
  try {
    const { id } = req.params;
    const { status, internalNotes, assignedAdmin } = req.body || {};

    const item = await UANAssistanceRequest.findById(id);
    if (!item) {
      return res.status(404).json({ message: "Request not found." });
    }

    if (status) item.status = status;
    if (internalNotes !== undefined) item.internalNotes = internalNotes;
    if (assignedAdmin !== undefined) item.assignedAdmin = assignedAdmin;
    if (status === "RESOLVED") item.resolvedAt = new Date();

    await item.save();
    return res.status(200).json({ success: true, item });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Update failed." });
  }
}

// 10. Admin: Analytics for Welfare & Donations
export async function adminGetWelfareAnalytics(req, res) {
  try {
    const [verifiedStats, statusCounts, purposeDist] = await Promise.all([
      EmployeeWelfareContribution.aggregate([
        { $match: { paymentStatus: "VERIFIED" } },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      EmployeeWelfareContribution.aggregate([
        { $group: { _id: "$paymentStatus", count: { $sum: 1 } } },
      ]),
      EmployeeWelfareContribution.aggregate([
        { $match: { paymentStatus: "VERIFIED" } },
        { $group: { _id: "$purpose", totalAmount: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
    ]);

    const totalVerified = verifiedStats[0]?.totalAmount || 0;
    const totalVerifiedCount = verifiedStats[0]?.count || 0;

    const statuses = {};
    statusCounts.forEach((s) => {
      statuses[s._id] = s.count;
    });

    return res.status(200).json({
      success: true,
      totalVerified,
      totalVerifiedCount,
      pendingCount: statuses["PENDING"] || 0,
      failedCount: statuses["FAILED"] || 0,
      refundedCount: statuses["REFUNDED"] || 0,
      purposeBreakdown: purposeDist,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Failed to load analytics." });
  }
}
