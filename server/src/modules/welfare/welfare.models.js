import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema, model } = mongoose;

const text = (required = false, maxlength = 300) => ({
  type: String,
  trim: true,
  required,
  maxlength,
});

// 1. Employee Welfare Contribution Schema
const employeeWelfareContributionSchema = new Schema(
  {
    contributionReference: {
      type: String,
      unique: true,
      required: true,
      index: true,
      default: () => `AGNI-EWC-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
    },
    fullName: text(true, 120),
    email: text(true, 254),
    mobile: text(true, 20),
    address: text(true, 250),
    state: text(true, 80),
    district: text(true, 80),
    pinCode: text(true, 10),
    purpose: {
      type: String,
      enum: [
        "Employee Awareness Programs",
        "Rural Welfare Activities",
        "Education Support",
        "Healthcare Assistance",
        "Employee Welfare Initiatives",
        "General Welfare Contribution",
      ],
      default: "Employee Welfare Initiatives",
      required: true,
    },
    message: text(false, 2000),
    anonymous: { type: Boolean, default: false },
    consent: { type: Boolean, required: true, default: true },
    amount: { type: Number, required: true, min: 1, max: 1000000 },
    currency: { type: String, default: "INR" },
    paymentStatus: {
      type: String,
      enum: [
        "CREATED",
        "PENDING",
        "PROCESSING",
        "VERIFIED",
        "FAILED",
        "EXPIRED",
        "REFUNDED",
      ],
      default: "PENDING",
      index: true,
    },
    razorpayOrderId: text(false, 100),
    razorpayPaymentId: text(false, 100),
    gatewayProvider: {
      type: String,
      enum: ["razorpay_live", "razorpay_pending", "razorpay_test", "upi_qr"],
      default: "razorpay_pending",
    },
    gatewayOrderId: text(false, 120),
    gatewayPaymentId: text(false, 120),
    gatewaySignature: text(false, 256),
    paymentMode: {
      type: String,
      enum: ["test", "live"],
      default: "test",
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 120,
      index: true,
      sparse: true,
    },
    failureReason: text(false, 500),
    transactionId: text(false, 120),
    qrDataUrl: { type: String, default: null },
    receiptNumber: text(false, 80),
    paidAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    verifiedBy: text(false, 100),
    adminRemarks: text(false, 1000),
  },
  { timestamps: true, collection: "employeeWelfareContributions" }
);
employeeWelfareContributionSchema.index({ createdAt: -1 });
employeeWelfareContributionSchema.index({ purpose: 1, paymentStatus: 1 });

// 2. UAN Assistance Request Schema
const uanAssistanceRequestSchema = new Schema(
  {
    requestId: {
      type: String,
      unique: true,
      required: true,
      index: true,
      default: () => `AGNI-UAN-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
    },
    fullName: text(true, 120),
    email: text(true, 254),
    mobile: text(true, 20),
    uan: text(false, 20),
    aadhaarEncrypted: text(false, 500),
    aadhaarMasked: text(false, 32),
    panEncrypted: text(false, 500),
    panMasked: text(false, 32),
    documentConsent: { type: Boolean, default: false },
    emailNotificationSent: { type: Boolean, default: false },
    assistanceCategory: {
      type: String,
      enum: [
        "How to Find UAN",
        "UAN Activation Guidance",
        "UMANG App Assistance",
        "EPFO Portal Guidance",
        "General Employee Awareness",
        "Direct UAN Assistance",
      ],
      default: "Direct UAN Assistance",
      required: false,
    },
    message: text(true, 4000),
    consent: { type: Boolean, required: true, default: true },
    status: {
      type: String,
      enum: ["NEW", "UNDER REVIEW", "IN PROGRESS", "RESOLVED", "REJECTED"],
      default: "NEW",
      index: true,
    },
    assignedAdmin: text(false, 100),
    internalNotes: text(false, 4000),
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "uanAssistanceRequests" }
);
uanAssistanceRequestSchema.index({ status: 1, createdAt: -1 });

export const EmployeeWelfareContribution = model(
  "EmployeeWelfareContribution",
  employeeWelfareContributionSchema
);

export const UANAssistanceRequest = model(
  "UANAssistanceRequest",
  uanAssistanceRequestSchema
);
