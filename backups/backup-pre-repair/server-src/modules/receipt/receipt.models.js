import mongoose from "mongoose";

const { Schema, model } = mongoose;

const text = (required = true, max = 500) => ({
  type: String,
  required,
  trim: true,
  maxlength: max,
});

export const paymentReceiptSchema = new Schema(
  {
    receiptNumber: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    paymentType: {
      type: String,
      enum: ["donation", "epfo", "membership", "general"],
      required: true,
      index: true,
    },
    paymentId: {
      type: String,
      required: true,
      index: true,
    },
    applicationId: {
      type: String,
      default: null,
      index: true,
    },
    transactionId: {
      type: String,
      required: true,
      index: true,
    },
    payerName: text(true, 120),
    payerEmail: text(true, 254),
    payerPhone: text(false, 30),
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: "INR",
    },
    paymentPurpose: text(true, 250),
    paymentMethod: {
      type: String,
      default: "UPI / Online Payment",
    },
    paymentStatus: {
      type: String,
      enum: ["Payment Successful", "Verified"],
      default: "Payment Successful",
    },
    paidAt: {
      type: Date,
      default: () => new Date(),
    },
    verifiedAt: {
      type: Date,
      default: () => new Date(),
    },
    verifiedBy: text(false, 100),
    emailStatus: {
      type: String,
      enum: ["sent", "pending", "failed", "not_configured"],
      default: "pending",
      index: true,
    },
    emailSentAt: {
      type: Date,
      default: null,
    },
    emailError: text(false, 1000),
    emailAttempts: {
      type: Number,
      default: 0,
    },
    emailMessageId: text(false, 250),
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true, collection: "paymentReceipts" }
);

// Idempotency indexing
paymentReceiptSchema.index({ paymentType: 1, paymentId: 1 }, { unique: true });

export const PaymentReceipt = model("PaymentReceipt", paymentReceiptSchema);
