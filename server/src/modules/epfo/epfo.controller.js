import {
  EPFOApplication,
  PFContribution,
  EPFOPaymentRecord,
  EPFOAssistanceRequest,
  EPFOAuditLog,
} from "./epfo.models.js";
import {
  getNextEpfoApplicationId,
  calculatePfContributions,
  initiateDynamicPayment,
  verifyPaymentRecord,
  generateEpfoAcknowledgementPdf,
} from "./epfo.service.js";

/**
 * Submits an EPFO employee application.
 */
export async function submitEpfoApplication(req, res, cfg) {
  try {
    const raw = req.body || {};
    let personal = raw.personal;
    let employment = raw.employment;
    let epfo = raw.epfo;
    let kyc = raw.kyc;
    let declaration = raw.declaration;
    let payment = raw.payment;

    // Handle parsed JSON if sent as stringified multipart payload
    if (typeof personal === "string") personal = JSON.parse(personal);
    if (typeof employment === "string") employment = JSON.parse(employment);
    if (typeof epfo === "string") epfo = JSON.parse(epfo);
    if (typeof kyc === "string") kyc = JSON.parse(kyc);
    if (typeof declaration === "string") declaration = JSON.parse(declaration);
    if (typeof payment === "string") payment = JSON.parse(payment);

    // If payload is flat
    if (!personal) {
      personal = {
        fullName: raw.fullName,
        dob: raw.dob,
        gender: raw.gender,
        mobile: raw.mobile,
        email: raw.email,
        houseNumber: raw.houseNumber,
        streetArea: raw.streetArea,
        villageCity: raw.villageCity || raw.city || raw.village,
        district: raw.district,
        state: raw.state,
        pinCode: raw.pinCode || raw.pincode,
      };
    }

    if (!employment) {
      employment = {
        employeeId: raw.employeeId,
        employeeName: raw.employeeName || personal.fullName,
        department: raw.department,
        designation: raw.designation,
        employeeCategory: raw.employeeCategory,
        dateOfJoining: raw.dateOfJoining,
        employmentType: raw.employmentType,
        monthlyBasicSalary: Number(raw.monthlyBasicSalary || 0),
        dearnessAllowance: Number(raw.dearnessAllowance || 0),
        employmentStatus: raw.employmentStatus || "Active",
      };
    }

    if (!epfo) {
      epfo = {
        hasUan: raw.hasUan !== false && raw.hasUan !== "false",
        uan: raw.uan,
        pfMemberId: raw.pfMemberId,
        previousEmployerName: raw.previousEmployerName,
        previousEmployerPf: raw.previousEmployerPf,
        previousDoj: raw.previousDoj,
        previousDol: raw.previousDol,
        epfMembershipStatus: raw.epfMembershipStatus || "Not Sure",
        epsMembershipStatus: raw.epsMembershipStatus || "Not Sure",
      };
    }

    if (!kyc) {
      kyc = {
        bankName: raw.bankName,
        accountHolderName: raw.accountHolderName,
        ifscCode: raw.ifscCode,
        bankKycStatus: raw.bankKycStatus || "Pending",
        aadhaarKycStatus: raw.aadhaarKycStatus || "Pending",
        panKycStatus: raw.panKycStatus || "Pending",
        uanKycStatus: raw.uanKycStatus || "Pending",
      };
    }

    if (!declaration) {
      declaration = {
        infoCorrectConfirmed: Boolean(raw.infoCorrectConfirmed || raw.declaration?.infoCorrectConfirmed),
        privacyPolicyAgreed: Boolean(raw.privacyPolicyAgreed || raw.declaration?.privacyPolicyAgreed),
        processingAuthorized: Boolean(raw.processingAuthorized || raw.declaration?.processingAuthorized),
      };
    }

    // Required Field Validations
    if (!personal.fullName || !personal.fullName.trim()) {
      return res.status(400).json({ message: "Full Name is required." });
    }
    if (!personal.dob) {
      return res.status(400).json({ message: "Date of Birth is required." });
    }
    if (!personal.mobile || !/^\d{10,12}$/.test(personal.mobile.replace(/\D/g, ""))) {
      return res.status(400).json({ message: "A valid mobile number is required." });
    }
    if (!personal.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personal.email)) {
      return res.status(400).json({ message: "A valid email address is required." });
    }
    if (!personal.villageCity || !personal.district || !personal.state || !personal.pinCode) {
      return res.status(400).json({ message: "Complete address (Village/City, District, State, PIN Code) is required." });
    }
    if (!declaration.infoCorrectConfirmed || !declaration.privacyPolicyAgreed || !declaration.processingAuthorized) {
      return res.status(400).json({ message: "Please accept all declaration and consent checkboxes before submitting." });
    }

    // Check for duplicate pending application within the last 10 minutes
    const existingRecent = await EPFOApplication.findOne({
      "personal.email": personal.email.trim().toLowerCase(),
      createdAt: { $gt: new Date(Date.now() - 10 * 60 * 1000) },
    });
    if (existingRecent && existingRecent.status === "Pending") {
      return res.status(200).json({
        ...existingRecent.toObject(),
        message: "Your application has already been received and is under review.",
      });
    }

    // Attachments
    const documents = [];
    if (Array.isArray(req.files)) {
      for (const file of req.files) {
        documents.push({
          name: file.originalname || file.name || "Supporting Document",
          fileId: file.fileId || file.filename,
          filename: file.filename || file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          bucket: "privateFiles",
          docType: file.fieldname || "other",
        });
      }
    } else if (raw.documents && Array.isArray(raw.documents)) {
      documents.push(...raw.documents);
    }

    const applicationId = raw.applicationId || (await getNextEpfoApplicationId());

    const app = await EPFOApplication.create({
      applicationId,
      applicant: req.user?._id || null,
      personal,
      employment,
      epfo,
      kyc,
      documents,
      declaration,
      payment: payment || { required: false, status: "Not Applicable", amount: 0 },
      status: "Pending",
      submittedAt: new Date(),
    });

    await EPFOAuditLog.create({
      action: "APPLICATION_SUBMITTED",
      entityId: applicationId,
      performedBy: personal.email,
      details: { fullName: personal.fullName, mobile: personal.mobile },
      ip: req.ip,
    });

    return res.status(201).json({
      applicationId: app.applicationId,
      status: app.status,
      submittedAt: app.submittedAt,
      personal: app.personal,
      employment: app.employment,
      epfo: app.epfo,
      payment: app.payment,
      message: "Your EPFO application has been submitted successfully!",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to submit EPFO application." });
  }
}

/**
 * Initiates dynamic QR code payment.
 */
export async function handleInitiatePayment(req, res) {
  try {
    const { applicationId, amount, purpose, employeeName, email } = req.body || {};
    const result = await initiateDynamicPayment({
      applicationId,
      amount,
      purpose,
      employeeName,
      email,
    });
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ message: error.message || "Failed to initiate payment." });
  }
}

/**
 * Verifies dynamic payment transaction.
 */
export async function handleVerifyPayment(req, res, cfg = {}) {
  try {
    const { paymentId, transactionId } = req.body || {};
    if (!paymentId) return res.status(400).json({ message: "Payment ID is required." });

    const updated = await verifyPaymentRecord(paymentId, transactionId, req.user, cfg);
    return res.status(200).json({
      paymentId: updated.paymentId,
      paymentStatus: updated.paymentStatus,
      transactionId: updated.transactionId,
      paidAt: updated.paidAt,
      amount: updated.amount,
      receiptNumber: updated.receiptNumber,
      emailStatus: updated.emailStatus,
      receiptDownloadUrl: updated.receiptNumber ? `/api/receipts/${encodeURIComponent(updated.receiptNumber)}/download` : null,
      message: "Payment verified successfully!",
    });
  } catch (error) {
    return res.status(400).json({ message: error.message || "Failed to verify payment." });
  }
}

/**
 * Downloads official PDF application acknowledgement.
 */
export async function handleDownloadAcknowledgement(req, res, cfg) {
  try {
    const { id } = req.params;
    const app = await EPFOApplication.findOne({
      $or: [{ applicationId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!app) {
      return res.status(404).json({ message: "EPFO Application record not found." });
    }

    const pdfBuffer = await generateEpfoAcknowledgementPdf(app, cfg);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="AGNI-EPFO-${app.applicationId}.pdf"`,
      "Content-Length": pdfBuffer.length,
      "Cache-Control": "private, no-cache",
    });
    return res.send(pdfBuffer);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to generate acknowledgement receipt." });
  }
}

/**
 * Stateless EPF contribution calculator endpoint.
 */
export function handleCalculatePf(req, res) {
  const { pfWage, basicSalary, dearnessAllowance } = req.body || {};
  const wage = pfWage !== undefined && pfWage !== null
    ? pfWage
    : (Number(basicSalary) || 0) + (Number(dearnessAllowance) || 0);
  const result = calculatePfContributions(wage);
  return res.json({ status: "success", data: result, ...result });
}

/**
 * Submits an EPFO assistance help request.
 */
export async function handleAssistanceRequest(req, res) {
  try {
    const { fullName, email, phone, uan, category, message } = req.body || {};
    if (!fullName || !email || !category || !message) {
      return res.status(400).json({ message: "Full Name, Email, Category, and Message are required." });
    }

    const ticket = await EPFOAssistanceRequest.create({
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone || "").trim(),
      uan: String(uan || "").trim(),
      category,
      message: String(message).trim(),
      status: "Open",
    });

    return res.status(201).json({
      ticketId: ticket.ticketId,
      status: ticket.status,
      createdAt: ticket.createdAt,
      message: "Your EPFO assistance request has been recorded. Our welfare team will contact you shortly.",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to record assistance request." });
  }
}

/**
 * Fetches applications and records for an authenticated employee's dashboard.
 */
export async function getEmployeeDashboard(req, res) {
  try {
    const user = req.user;
    const email = user?.email?.toLowerCase();

    const [applications, contributions, requests, payments] = await Promise.all([
      EPFOApplication.find({
        $or: [
          user ? { applicant: user._id } : null,
          email ? { "personal.email": email } : null,
        ].filter(Boolean),
      }).sort({ createdAt: -1 }),
      PFContribution.find({
        $or: [
          user ? { user: user._id } : null,
          user?.username ? { employeeId: user.username } : null,
        ].filter(Boolean),
      }).sort({ contributionYear: -1, createdAt: -1 }),
      EPFOAssistanceRequest.find({ email }).sort({ createdAt: -1 }),
      EPFOPaymentRecord.find({ email }).sort({ createdAt: -1 }),
    ]);

    return res.json({
      employee: {
        fullName: user?.fullName,
        email: user?.email,
        username: user?.username,
      },
      applications,
      contributions,
      requests,
      payments,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to fetch employee dashboard data." });
  }
}

// ==========================================
// ADMINISTRATOR EPFO MANAGEMENT CONTROLLERS
// ==========================================

export async function adminGetEpfoApplications(req, res) {
  try {
    const { status, search, page = 1, limit = 20 } = req.query || {};
    const query = {};

    if (status && status !== "all") {
      query.status = status;
    }

    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { applicationId: { $regex: s, $options: "i" } },
        { "personal.fullName": { $regex: s, $options: "i" } },
        { "personal.email": { $regex: s, $options: "i" } },
        { "personal.mobile": { $regex: s, $options: "i" } },
        { "employment.employeeId": { $regex: s, $options: "i" } },
        { "epfo.uan": { $regex: s, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [applications, total] = await Promise.all([
      EPFOApplication.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      EPFOApplication.countDocuments(query),
    ]);

    return res.json({
      applications,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to load EPFO applications." });
  }
}

export async function adminUpdateApplicationStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, adminRemarks, eligibilityAssessed, eligibilityNotes } = req.body || {};

    const app = await EPFOApplication.findOne({
      $or: [{ applicationId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!app) {
      return res.status(404).json({ message: "EPFO Application not found." });
    }

    if (status) app.status = status;
    if (adminRemarks !== undefined) app.adminRemarks = adminRemarks;
    if (eligibilityAssessed !== undefined) app.employment.eligibilityAssessed = Boolean(eligibilityAssessed);
    if (eligibilityNotes !== undefined) app.employment.eligibilityNotes = eligibilityNotes;

    app.reviewedBy = req.user?.fullName || req.user?.username || "Administrator";
    app.reviewedAt = new Date();

    await app.save();

    await EPFOAuditLog.create({
      action: `APPLICATION_STATUS_${status?.toUpperCase() || "UPDATED"}`,
      entityId: app.applicationId,
      performedBy: app.reviewedBy,
      details: { status, adminRemarks },
      ip: req.ip,
    });

    return res.json({
      applicationId: app.applicationId,
      status: app.status,
      adminRemarks: app.adminRemarks,
      reviewedBy: app.reviewedBy,
      reviewedAt: app.reviewedAt,
      message: `Application ${app.applicationId} successfully updated.`,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to update application." });
  }
}

export async function adminGetPfContributions(req, res) {
  try {
    const { search, month, year } = req.query || {};
    const query = {};

    if (month && month !== "all") query.contributionMonth = month;
    if (year && year !== "all") query.contributionYear = parseInt(year, 10);
    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { employeeId: { $regex: s, $options: "i" } },
        { employeeName: { $regex: s, $options: "i" } },
        { uan: { $regex: s, $options: "i" } },
      ];
    }

    const contributions = await PFContribution.find(query).sort({ contributionYear: -1, createdAt: -1 }).lean();
    return res.json(contributions);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to fetch PF contributions." });
  }
}

export async function adminAddPfContribution(req, res) {
  try {
    const {
      employeeId,
      employeeName,
      uan,
      pfWage,
      contributionMonth,
      contributionYear,
      filingStatus = "Recorded Internally",
      verificationStatus = "Verified",
      adminRemarks,
    } = req.body || {};

    if (!employeeId || !employeeName || !pfWage || !contributionMonth || !contributionYear) {
      return res.status(400).json({ message: "Employee ID, Employee Name, PF Wage, Month, and Year are required." });
    }

    const calculated = calculatePfContributions(pfWage);

    const record = await PFContribution.create({
      employeeId: String(employeeId).trim(),
      employeeName: String(employeeName).trim(),
      uan: String(uan || "").trim(),
      pfWage: calculated.pfWage,
      employeePf: calculated.employeePf,
      employerPf: calculated.employerPf,
      eps: calculated.eps,
      totalContribution: calculated.totalContribution,
      contributionMonth,
      contributionYear: parseInt(contributionYear, 10),
      filingStatus,
      verificationStatus,
      adminRemarks: String(adminRemarks || "").trim(),
    });

    return res.status(201).json(record);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to record PF contribution." });
  }
}

export async function adminGetEpfoStats(req, res) {
  try {
    const [
      totalApplications,
      pendingApplications,
      approvedApplications,
      rejectedApplications,
      totalContributions,
      totalPayments,
      openTickets,
    ] = await Promise.all([
      EPFOApplication.countDocuments(),
      EPFOApplication.countDocuments({ status: "Pending" }),
      EPFOApplication.countDocuments({ status: "Approved" }),
      EPFOApplication.countDocuments({ status: "Rejected" }),
      PFContribution.countDocuments(),
      EPFOPaymentRecord.countDocuments({ paymentStatus: "Payment Successful" }),
      EPFOAssistanceRequest.countDocuments({ status: "Open" }),
    ]);

    const contributionAggregation = await PFContribution.aggregate([
      { $group: { _id: null, totalPfWages: { $sum: "$pfWage" }, totalAmount: { $sum: "$totalContribution" } } },
    ]);

    return res.json({
      totalApplications,
      pendingApplications,
      approvedApplications,
      rejectedApplications,
      totalContributions,
      totalPayments,
      openTickets,
      totalContributionAmount: contributionAggregation[0]?.totalAmount || 0,
      totalWagesProcessed: contributionAggregation[0]?.totalPfWages || 0,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to load EPFO statistics." });
  }
}

export async function adminExportEpfoCsv(req, res) {
  try {
    const { type = "applications" } = req.query;

    if (type === "contributions") {
      const records = await PFContribution.find().sort({ contributionYear: -1, createdAt: -1 }).lean();
      const headers = ["Employee ID", "Employee Name", "UAN", "PF Wage", "Employee Share (12%)", "Employer Share (3.67%)", "EPS Share (8.33%)", "Total Contribution", "Month", "Year", "Filing Status", "Verification Status"];
      const rows = records.map((r) => [
        `"${r.employeeId}"`,
        `"${r.employeeName}"`,
        `"${r.uan || ""}"`,
        r.pfWage,
        r.employeePf,
        r.employerPf,
        r.eps,
        r.totalContribution,
        `"${r.contributionMonth}"`,
        r.contributionYear,
        `"${r.filingStatus}"`,
        `"${r.verificationStatus}"`,
      ]);

      const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
      res.set({
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="epfo-contributions-${Date.now()}.csv"`,
      });
      return res.send(csv);
    }

    const apps = await EPFOApplication.find().sort({ createdAt: -1 }).lean();
    const headers = ["Application ID", "Full Name", "Email", "Mobile", "District", "State", "Employee ID", "Department", "Designation", "Employment Status", "UAN", "PF Member ID", "Status", "Payment Status", "Payment Amount", "Submitted At (UTC)"];
    const rows = apps.map((a) => [
      `"${a.applicationId}"`,
      `"${a.personal?.fullName || ""}"`,
      `"${a.personal?.email || ""}"`,
      `"${a.personal?.mobile || ""}"`,
      `"${a.personal?.district || ""}"`,
      `"${a.personal?.state || ""}"`,
      `"${a.employment?.employeeId || ""}"`,
      `"${a.employment?.department || ""}"`,
      `"${a.employment?.designation || ""}"`,
      `"${a.employment?.employmentStatus || ""}"`,
      `"${a.epfo?.uan || ""}"`,
      `"${a.epfo?.pfMemberId || ""}"`,
      `"${a.status}"`,
      `"${a.payment?.status || ""}"`,
      a.payment?.amount || 0,
      `"${a.submittedAt ? new Date(a.submittedAt).toISOString() : ""}"`,
    ]);

    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    res.set({
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="epfo-applications-${Date.now()}.csv"`,
    });
    return res.send(csv);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to export CSV." });
  }
}
