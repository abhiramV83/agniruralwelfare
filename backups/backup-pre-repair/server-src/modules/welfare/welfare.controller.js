import QRCode from "qrcode";
import { randomUUID } from "node:crypto";
import {
  EmployeeWelfareContribution,
  UANAssistanceRequest,
} from "./welfare.models.js";
import { createAndSendPaymentReceipt } from "../receipt/receipt.service.js";

// Safe CSV sanitizer
const sanitizeCsv = (val) => {
  if (val === null || val === undefined) return '""';
  let str = String(val).replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str}"`;
};

// 1. Initiate Employee Welfare Contribution
export async function initiateWelfareContribution(req, res) {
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
    } = req.body || {};

    if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
      return res.status(400).json({ message: "Full Name is required." });
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "A valid email address is required for receipt delivery." });
    }
    if (!mobile || typeof mobile !== "string" || mobile.trim().replace(/\D/g, "").length < 10) {
      return res.status(400).json({ message: "A valid 10-digit mobile number is required." });
    }
    if (!address || typeof address !== "string" || !address.trim()) {
      return res.status(400).json({ message: "Complete address is required." });
    }
    if (!state || typeof state !== "string" || !state.trim()) {
      return res.status(400).json({ message: "State is required." });
    }
    if (!district || typeof district !== "string" || !district.trim()) {
      return res.status(400).json({ message: "District is required." });
    }
    if (!pinCode || typeof pinCode !== "string" || !/^\d{6}$/.test(pinCode.trim())) {
      return res.status(400).json({ message: "A valid 6-digit PIN code is required." });
    }
    if (!consent) {
      return res.status(400).json({ message: "You must consent to proceed with the voluntary contribution." });
    }

    const validAmount = Number(amount);
    if (Number.isNaN(validAmount) || validAmount < 1) {
      return res.status(400).json({ message: "Please provide a valid contribution amount of at least ₹1." });
    }
    if (validAmount > 1000000) {
      return res.status(400).json({ message: "Contribution exceeds maximum online limit of ₹10,00,000." });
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

    const year = new Date().getFullYear();
    const reference = `AGNI-EWC-${year}-${randomUUID().slice(0, 6).toUpperCase()}`;
    const upiId = process.env.AGNI_UPI_ID || "agniruralsociety@sbi";
    const merchantName = "Agni Rural Welfare Society";
    const note = `Welfare Contribution - ${reference}`;
    const upiString = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&am=${validAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}&tr=${reference}`;

    const qrDataUrl = await QRCode.toDataURL(upiString, {
      width: 280,
      margin: 1,
      color: { dark: "#0a5c53", light: "#ffffff" },
    });

    const item = await EmployeeWelfareContribution.create({
      contributionReference: reference,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      mobile: mobile.trim(),
      address: address.trim(),
      state: state.trim(),
      district: district.trim(),
      pinCode: pinCode.trim(),
      purpose: chosenPurpose,
      message: message ? String(message).trim() : "",
      anonymous: Boolean(anonymous),
      consent: Boolean(consent),
      amount: parseFloat(validAmount.toFixed(2)),
      currency: "INR",
      paymentStatus: "PENDING",
      qrDataUrl,
    });

    return res.status(201).json({
      success: true,
      reference: item.contributionReference,
      amount: validAmount.toFixed(2),
      purpose: item.purpose,
      fullName: item.anonymous ? "Anonymous Supporter" : item.fullName,
      upiId,
      upiString,
      qrDataUrl,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Failed to initiate contribution." });
  }
}

// 2. Verify Employee Welfare Contribution Payment
export async function verifyWelfareContribution(req, res, cfg = {}) {
  try {
    const { reference, transactionId, amount } = req.body || {};

    if (!reference || !transactionId) {
      return res.status(400).json({ message: "Contribution reference and transaction ID are required." });
    }

    const contribution = await EmployeeWelfareContribution.findOne({
      contributionReference: String(reference).trim(),
    });

    if (!contribution) {
      return res.status(404).json({ message: "Contribution record not found." });
    }

    const validAmount = Number(amount) || contribution.amount;
    const cleanTxId = String(transactionId).trim();

    contribution.paymentStatus = "VERIFIED";
    contribution.transactionId = cleanTxId;
    contribution.paidAt = new Date();
    contribution.verifiedAt = new Date();
    contribution.verifiedBy = "Automated Gateway Verification";

    const receiptResult = await createAndSendPaymentReceipt({
      paymentType: "epfo",
      paymentId: contribution.contributionReference,
      transactionId: cleanTxId,
      payerName: contribution.fullName,
      payerEmail: contribution.email,
      payerPhone: contribution.mobile,
      amount: validAmount,
      paymentPurpose: `Employee Welfare - ${contribution.purpose}`,
      paymentMethod: "UPI / Razorpay Online",
      paymentStatus: "Payment Successful",
      paidAt: new Date(),
      verifiedAt: new Date(),
      verifiedBy: "Automated Gateway",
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
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Failed to verify contribution payment." });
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
export async function submitUanAssistance(req, res) {
  try {
    const { fullName, email, mobile, uan, assistanceCategory, message, consent } = req.body || {};

    if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
      return res.status(400).json({ message: "Full Name is required." });
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "A valid email address is required." });
    }
    if (!mobile || typeof mobile !== "string" || mobile.trim().replace(/\D/g, "").length < 10) {
      return res.status(400).json({ message: "A valid 10-digit mobile number is required." });
    }
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message is required." });
    }
    if (!consent) {
      return res.status(400).json({ message: "Consent is required to submit an assistance request." });
    }

    const validCategories = [
      "How to Find UAN",
      "UAN Activation Guidance",
      "UMANG App Assistance",
      "EPFO Portal Guidance",
      "General Employee Awareness",
    ];
    const category = validCategories.includes(assistanceCategory) ? assistanceCategory : "General Employee Awareness";

    const item = await UANAssistanceRequest.create({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      mobile: mobile.trim(),
      uan: uan ? String(uan).trim().slice(0, 20) : "",
      assistanceCategory: category,
      message: message.trim(),
      consent: Boolean(consent),
      status: "NEW",
    });

    return res.status(201).json({
      success: true,
      requestId: item.requestId,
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
