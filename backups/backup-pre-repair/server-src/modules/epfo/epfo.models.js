import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema, model } = mongoose;

const text = (required = false, maxlength = 300) => ({
  type: String,
  trim: true,
  required,
  maxlength,
});

// 1. EPFO Application Schema
const epfoApplicationSchema = new Schema(
  {
    applicationId: {
      type: String,
      unique: true,
      required: true,
      default: () => `AGNI-EPFO-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
    },
    applicant: { type: Schema.Types.ObjectId, ref: "User", default: null },

    // Step 1: Personal Information
    personal: {
      fullName: text(true, 100),
      dob: text(true, 20),
      gender: { type: String, enum: ["Male", "Female", "Other"], required: true },
      mobile: text(true, 20),
      email: text(true, 254),
      houseNumber: text(false, 100),
      streetArea: text(false, 200),
      villageCity: text(true, 150),
      district: text(true, 100),
      state: text(true, 100),
      pinCode: text(true, 10),
    },

    // Step 2: Employment Information
    employment: {
      employeeId: text(false, 80),
      employeeName: text(false, 100),
      department: text(false, 100),
      designation: text(false, 100),
      employeeCategory: {
        type: String,
        enum: ["Permanent Employee", "Contract Employee", "Temporary Employee", "Other"],
        default: "Contract Employee",
      },
      dateOfJoining: text(false, 20),
      employmentType: {
        type: String,
        enum: ["Full-Time", "Part-Time", "Contract"],
        default: "Full-Time",
      },
      monthlyBasicSalary: { type: Number, min: 0, default: 0 },
      dearnessAllowance: { type: Number, min: 0, default: 0 },
      employmentStatus: {
        type: String,
        enum: ["Active", "Resigned", "Retired"],
        default: "Active",
      },
      eligibilityAssessed: { type: Boolean, default: false },
      eligibilityNotes: text(false, 1000),
    },

    // Step 3: EPFO Account Information
    epfo: {
      hasUan: { type: Boolean, default: true },
      uan: text(false, 20),
      pfMemberId: text(false, 50),
      previousEmployerName: text(false, 150),
      previousEmployerPf: text(false, 50),
      previousDoj: text(false, 20),
      previousDol: text(false, 20),
      epfMembershipStatus: {
        type: String,
        enum: ["Existing Member", "New Member", "Not Sure"],
        default: "Not Sure",
      },
      epsMembershipStatus: {
        type: String,
        enum: ["Yes", "No", "Not Sure"],
        default: "Not Sure",
      },
    },

    // Step 4: Bank & KYC Status
    kyc: {
      bankName: text(false, 120),
      accountHolderName: text(false, 100),
      ifscCode: text(false, 20),
      bankKycStatus: {
        type: String,
        enum: ["Verified", "Pending", "Not Verified", "Not Applicable"],
        default: "Pending",
      },
      aadhaarKycStatus: {
        type: String,
        enum: ["Verified", "Pending", "Not Verified", "Not Applicable"],
        default: "Pending",
      },
      panKycStatus: {
        type: String,
        enum: ["Verified", "Pending", "Not Verified", "Not Applicable"],
        default: "Pending",
      },
      uanKycStatus: {
        type: String,
        enum: ["Verified", "Pending", "Not Verified", "Not Applicable"],
        default: "Pending",
      },
    },

    // Step 5: Uploaded Supporting Documents
    documents: [
      {
        name: text(false, 150),
        fileId: text(true, 80),
        filename: text(true, 200),
        mimetype: text(true, 120),
        size: { type: Number, required: true },
        bucket: { type: String, enum: ["privateFiles", "publicFiles"], default: "privateFiles" },
        docType: {
          type: String,
          enum: ["appointmentLetter", "idProof", "salarySlip", "pfStatement", "employmentProof", "other"],
          default: "other",
        },
      },
    ],

    // Step 6: Declaration & Consent
    declaration: {
      infoCorrectConfirmed: { type: Boolean, required: true },
      privacyPolicyAgreed: { type: Boolean, required: true },
      processingAuthorized: { type: Boolean, required: true },
      declarationDate: { type: Date, default: Date.now },
    },

    // Step 7: Payment Details
    payment: {
      required: { type: Boolean, default: false },
      purpose: {
        type: String,
        enum: ["Authorised Service Fee", "Other Admin-Approved Fee", "None"],
        default: "Authorised Service Fee",
      },
      amount: { type: Number, min: 0, default: 0 },
      status: {
        type: String,
        enum: [
          "Not Applicable",
          "Payment Pending",
          "Verification Pending",
          "Payment Successful",
          "Payment Failed",
          "Payment Cancelled",
        ],
        default: "Not Applicable",
      },
      paymentId: text(false, 80),
      transactionId: text(false, 100),
      paidAt: { type: Date, default: null },
    },

    // Administrative Workflow Status
    status: {
      type: String,
      enum: ["Pending", "Under Review", "Approved", "Rejected", "Requires Correction"],
      default: "Pending",
    },
    adminRemarks: text(false, 2000),
    reviewedBy: text(false, 100),
    reviewedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "epfoApplications" }
);

// 2. PF Contribution Schema
const pfContributionSchema = new Schema(
  {
    employeeId: text(true, 80),
    employeeName: text(true, 100),
    uan: text(false, 20),
    pfWage: { type: Number, required: true, min: 0 },
    employeePf: { type: Number, required: true, min: 0 },
    employerPf: { type: Number, required: true, min: 0 },
    eps: { type: Number, required: true, min: 0 },
    totalContribution: { type: Number, required: true, min: 0 },
    contributionMonth: { type: String, required: true },
    contributionYear: { type: Number, required: true },
    filingStatus: {
      type: String,
      enum: ["Recorded Internally", "Deposited", "ECR Filed", "Exempted"],
      default: "Recorded Internally",
    },
    verificationStatus: {
      type: String,
      enum: ["Verified", "Pending Verification", "Disputed"],
      default: "Verified",
    },
    adminRemarks: text(false, 500),
    user: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, collection: "pfContributions" }
);

// 3. Dynamic EPFO Payment Record Schema
const epfoPaymentRecordSchema = new Schema(
  {
    paymentId: {
      type: String,
      unique: true,
      required: true,
      default: () => `EPFO-PAY-${randomUUID().slice(0, 8).toUpperCase()}`,
    },
    applicationId: text(true, 80),
    employeeName: text(false, 100),
    email: text(false, 254),
    paymentPurpose: {
      type: String,
      enum: ["Authorised Service Fee", "Other Admin-Approved Fee", "None"],
      default: "Authorised Service Fee",
    },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },
    qrData: text(false, 2000),
    qrDataUrl: text(false, 100000),
    paymentStatus: {
      type: String,
      enum: [
        "Payment Pending",
        "Verification Pending",
        "Payment Successful",
        "Payment Failed",
        "Payment Cancelled",
      ],
      default: "Pending Verification",
    },
    transactionId: text(false, 120),
    paidAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    verifiedBy: text(false, 100),
  },
  { timestamps: true, collection: "epfoPayments" }
);

// 4. EPFO Assistance Request Schema
const epfoAssistanceRequestSchema = new Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      required: true,
      default: () => `EPFO-HELP-${randomUUID().slice(0, 8).toUpperCase()}`,
    },
    fullName: text(true, 100),
    email: text(true, 254),
    phone: text(false, 30),
    uan: text(false, 20),
    category: {
      type: String,
      enum: [
        "UAN Information",
        "PF Balance & Passbook",
        "PF Withdrawal",
        "PF Transfer",
        "KYC Linking",
        "Pension / EPS",
        "General Grievance",
      ],
      required: true,
    },
    message: text(true, 4000),
    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved", "Closed"],
      default: "Open",
    },
    adminResponse: text(false, 4000),
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "epfoAssistanceRequests" }
);

// 5. EPFO Audit Log Schema
const epfoAuditLogSchema = new Schema(
  {
    action: text(true, 100),
    entityId: text(true, 100),
    performedBy: text(true, 100),
    details: { type: Schema.Types.Mixed, default: {} },
    ip: text(false, 60),
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "epfoAuditLogs" }
);

export const EPFOApplication = model("EPFOApplication", epfoApplicationSchema);
export const PFContribution = model("PFContribution", pfContributionSchema);
export const EPFOPaymentRecord = model("EPFOPaymentRecord", epfoPaymentRecordSchema);
export const EPFOAssistanceRequest = model("EPFOAssistanceRequest", epfoAssistanceRequestSchema);
export const EPFOAuditLog = model("EPFOAuditLog", epfoAuditLogSchema);
