import React, { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Download,
  FileText,
  Upload,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Shield,
  Building2,
  Landmark,
  User,
  Briefcase,
  CreditCard,
  QrCode,
  FileCheck,
  ExternalLink,
  HelpCircle,
  Calculator,
  Eye,
  Clock,
  Sparkles,
  ChevronRight,
  Info,
  DollarSign,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Search,
  X,
  Heart,
  ShieldCheck,
  Copy,
  Lock,
} from "lucide-react";
import { UanInformationPanel } from "./features/epfo/UanInformationPanel";
import { EpfoDonationSection } from "./features/epfo/EpfoDonationSection";
import { api, download } from "./api";
import { useAuth } from "./auth-context";
import { useConfirmationDialog } from "./success-popup-context";
import { Page } from "./components";
import { formatIST } from "./workflows";

const STATES_OF_INDIA = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry", "Chandigarh"
];

export function EpfoModule() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => searchParams.get("tab") || "overview");
  const { user } = useAuth();

  // If query param changes
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);

  return (
    <Page
      title="EPFO & Employee Provident Fund Management"
      intro="Manage employee provident fund information, employment records, contribution details, and EPFO assistance through Agni Rural Welfare Society."
    >
      <div className="epfo-module-wrapper">
        {/* Sub-navigation tabs */}
        <div className="epfo-tab-nav" role="tablist" aria-label="EPFO Sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "overview"}
            className={`epfo-tab-btn ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            <Landmark size={16} />
            <span>Overview &amp; Services</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "register"}
            className={`epfo-tab-btn ${activeTab === "register" ? "active" : ""}`}
            onClick={() => setActiveTab("register")}
          >
            <UserPlusIcon size={16} />
            <span>Employee Registration</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "donate"}
            className={`epfo-tab-btn ${activeTab === "donate" ? "active" : ""}`}
            onClick={() => setActiveTab("donate")}
          >
            <Heart size={16} />
            <span>EPFO / Welfare Donation</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "dashboard"}
            className={`epfo-tab-btn ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            <Briefcase size={16} />
            <span>Employee Dashboard</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "calculator"}
            className={`epfo-tab-btn ${activeTab === "calculator" ? "active" : ""}`}
            onClick={() => setActiveTab("calculator")}
          >
            <Calculator size={16} />
            <span>PF Calculator</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "assistance"}
            className={`epfo-tab-btn ${activeTab === "assistance" ? "active" : ""}`}
            onClick={() => setActiveTab("assistance")}
          >
            <HelpCircle size={16} />
            <span>Official Links &amp; Help</span>
          </button>
        </div>

        {/* Tab Content Display */}
        {activeTab === "overview" && (
          <EpfoOverview
            onStartRegister={() => setActiveTab("register")}
            onOpenHelp={() => setActiveTab("assistance")}
            onOpenDashboard={() => setActiveTab("dashboard")}
            onOpenCalculator={() => setActiveTab("calculator")}
            onOpenDonate={() => setActiveTab("donate")}
          />
        )}
        {activeTab === "donate" && <EpfoDonationSection />}
        {activeTab === "register" && <EpfoMultiStepForm onComplete={() => setActiveTab("dashboard")} />}
        {activeTab === "dashboard" && <EpfoEmployeeDashboard user={user} onStartRegister={() => setActiveTab("register")} />}
        {activeTab === "calculator" && <EpfoStatutoryCalculator />}
        {activeTab === "assistance" && <EpfoAssistanceHelp />}
      </div>
    </Page>
  );
}

function UserPlusIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="22" y1="11" x2="16" y2="11" />
    </svg>
  );
}

// ==========================================
// 1. EPFO OVERVIEW & SERVICES LANDING PAGE
// ==========================================
function EpfoOverview({ onStartRegister, onOpenHelp, onOpenDashboard, onOpenCalculator, onOpenDonate }) {
  const features = [
    {
      icon: <User size={24} />,
      title: "Employee PF Registration",
      desc: "Structured multi-step onboarding for non-profit workers, staff, and project personnel.",
      actionLabel: "Start Registration",
      onClick: onStartRegister,
    },
    {
      icon: <Calculator size={24} />,
      title: "Statutory PF Calculator",
      desc: "Accurately compute monthly 12% employee share, 3.67% employer share, and 8.33% EPS pension.",
      actionLabel: "Calculate Deductions",
      onClick: onOpenCalculator,
    },
    {
      icon: <Briefcase size={24} />,
      title: "Employee Dashboard",
      desc: "Self-service portal for staff to track applications, monthly PF contribution records, and payment history.",
      actionLabel: "Open Dashboard",
      onClick: onOpenDashboard,
    },
    {
      icon: <HelpCircle size={24} />,
      title: "Official Government Portals",
      desc: "Direct guidance and verified links to the official EPFO Member Portal, Employer Portal, and UMANG.",
      actionLabel: "Access Guidance & Help",
      onClick: onOpenHelp,
    },
    {
      icon: <FileText size={24} />,
      title: "UAN Record Facilitation",
      desc: "Store and track 12-digit Universal Account Numbers and PF Member Identifiers safely.",
      actionLabel: "Manage UAN Records",
      onClick: onStartRegister,
    },
    {
      icon: <Shield size={24} />,
      title: "KYC Status Tracking",
      desc: "Monitor Aadhaar, PAN, Bank, and UAN linking status through verified administrative checks.",
      actionLabel: "Check KYC Readiness",
      onClick: onStartRegister,
    },
    {
      icon: <FileCheck size={24} />,
      title: "Document Verification",
      desc: "Upload appointment letters, salary slips, and employment proofs with encrypted private storage.",
      actionLabel: "Upload Documents",
      onClick: onStartRegister,
    },
    {
      icon: <CreditCard size={24} />,
      title: "Dynamic Payment & Receipts",
      desc: "Dynamic QR code processing with instant PDF payment receipt generation and automatic email dispatch.",
      actionLabel: "View Payment Info",
      onClick: onStartRegister,
    },
  ];

  return (
    <div className="epfo-overview-section">
      {/* Dedicated Universal Account Number (UAN) Guide & Statutory Panel */}
      <UanInformationPanel />

      {/* Hero Banner */}
      <div className="epfo-hero-card glass">
        <div className="epfo-hero-content">
          <div className="epfo-hero-badge">
            <Sparkles size={14} /> Official Social Welfare Facilitation
          </div>
          <h2 className="epfo-hero-title">
            EPFO &amp; Employee Provident Fund Management System
          </h2>
          <p className="epfo-hero-desc">
            Agni Rural Welfare Society provides this non-profit employee record, onboarding, and PF guidance facility to support rural community workers, field staff, and institutional personnel.
          </p>

          <div className="epfo-hero-metrics-row">
            <div className="epfo-metric-pill">
              <ShieldCheck size={14} color="#059669" />
              <span>100% Secure Internal Records</span>
            </div>
            <div className="epfo-metric-pill">
              <Calculator size={14} color="var(--primary)" />
              <span>Statutory 12% + 12% Calculation</span>
            </div>
            <div className="epfo-metric-pill">
              <Landmark size={14} color="#991b1b" />
              <span>Direct Official Portal Links</span>
            </div>
            <div className="epfo-metric-pill">
              <FileCheck size={14} color="#0284c7" />
              <span>Automated PDF Receipts</span>
            </div>
          </div>

          <div className="epfo-hero-cta-row">
            <button
              type="button"
              className="button primary epfo-register-cta-btn"
              onClick={onStartRegister}
            >
              <UserPlusIcon size={18} />
              <span>Register for EPFO Assistance</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={onOpenCalculator}
            >
              <Calculator size={16} />
              <span>PF Calculator</span>
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={onOpenHelp}
            >
              <HelpCircle size={16} />
              <span>Official Portals &amp; Help</span>
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={onOpenDonate}
            >
              <Heart size={16} style={{ color: "#e11d48" }} />
              <span>Voluntary Donation</span>
            </button>
          </div>
        </div>
      </div>

      {/* Statutory Disclaimer Notice */}
      <div className="epfo-disclaimer-box">
        <Info size={20} className="epfo-disclaimer-icon" />
        <div>
          <strong>Important Statutory Clarification:</strong>
          <p>
            This module is an internal employee record, welfare facilitation, and administrative assistance service provided by Agni Rural Welfare Society (Govt. Regd. No. S/1L/55059). It is <em>not</em> an official government EPFO website. All statutory Provident Fund balances, passbooks, and claims are officially maintained on the Employees&apos; Provident Fund Organisation Member Portal (epfindia.gov.in).
          </p>
        </div>
      </div>

      {/* Feature Cards Grid */}
      <div className="epfo-features-header">
        <h3>Comprehensive Welfare &amp; EPFO Capabilities</h3>
        <p>Explore all the services available to registered personnel and staff members</p>
      </div>

      <div className="epfo-features-grid">
        {features.map((f, idx) => (
          <div className="epfo-feature-card glass" key={idx}>
            <div className="epfo-feature-icon-box">{f.icon}</div>
            <h4 className="epfo-feature-title">{f.title}</h4>
            <p className="epfo-feature-desc">{f.desc}</p>
            <button
              type="button"
              className="button secondary small epfo-card-action-btn"
              onClick={f.onClick}
            >
              <span>{f.actionLabel}</span>
              <ArrowRight size={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 2. EMPLOYEE MULTI-STEP REGISTRATION FORM
// ==========================================
function EpfoMultiStepForm({ onComplete }) {
  const { showSuccessPopup } = useConfirmationDialog();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Form State across all 8 steps
  const [formData, setFormData] = useState({
    // Step 1: Personal
    fullName: "",
    dob: "",
    gender: "Male",
    mobile: "",
    email: "",
    houseNumber: "",
    streetArea: "",
    villageCity: "",
    district: "",
    state: "West Bengal",
    pinCode: "",

    // Step 2: Employment
    employeeId: "",
    employeeName: "",
    department: "Rural Development",
    designation: "Field Coordinator",
    employeeCategory: "Permanent Employee",
    dateOfJoining: "",
    employmentType: "Full-Time",
    monthlyBasicSalary: 15000,
    dearnessAllowance: 0,
    employmentStatus: "Active",

    // Step 3: EPFO Account
    hasUan: true,
    uan: "",
    pfMemberId: "",
    previousEmployerName: "",
    previousEmployerPf: "",
    previousDoj: "",
    previousDol: "",
    epfMembershipStatus: "Existing Member",
    epsMembershipStatus: "Yes",

    // Step 4: Bank & KYC
    bankName: "",
    accountHolderName: "",
    ifscCode: "",
    bankKycStatus: "Verified",
    aadhaarKycStatus: "Verified",
    panKycStatus: "Verified",
    uanKycStatus: "Verified",

    // Step 5: Document Files
    documents: [],

    // Step 6: Declaration
    infoCorrectConfirmed: false,
    privacyPolicyAgreed: false,
    processingAuthorized: false,

    // Step 7: Payment
    paymentPurpose: "Authorised Service Fee",
    paymentAmount: 250,
    skipPayment: false,
    paymentInitiated: false,
    paymentDetails: null,
    paymentVerified: false,
  });

  const [uploadedFiles, setUploadedFiles] = useState({});

  const updateField = (field, val) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
    setError(null);
  };

  // Step Validation
  const validateStep = (s) => {
    setError(null);
    if (s === 1) {
      if (!formData.fullName.trim()) return "Full Name is required.";
      if (!formData.dob) return "Date of Birth is required.";
      if (!formData.mobile || !/^\d{10,12}$/.test(formData.mobile.replace(/\D/g, ""))) {
        return "Please enter a valid 10-digit mobile number.";
      }
      if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        return "Please enter a valid email address.";
      }
      if (!formData.villageCity.trim()) return "Village / City is required.";
      if (!formData.district.trim()) return "District is required.";
      if (!formData.pinCode || !/^\d{6}$/.test(formData.pinCode.replace(/\D/g, ""))) {
        return "Please enter a valid 6-digit PIN code.";
      }
    }

    if (s === 2) {
      if (!formData.designation.trim()) return "Designation is required.";
      if (Number(formData.monthlyBasicSalary) < 0) return "Salary cannot be negative.";
    }

    if (s === 3) {
      if (formData.hasUan && formData.uan && !/^\d{12}$/.test(formData.uan.replace(/\D/g, ""))) {
        return "Universal Account Number (UAN) must be exactly 12 numerical digits.";
      }
    }

    if (s === 6) {
      if (!formData.infoCorrectConfirmed || !formData.privacyPolicyAgreed || !formData.processingAuthorized) {
        return "Please accept all three declaration checkboxes to proceed.";
      }
    }

    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setStep((prev) => Math.min(8, prev + 1));
  };

  const handlePrev = () => {
    setError(null);
    setStep((prev) => Math.max(1, prev - 1));
  };

  // Dynamic Payment Initiation
  const [initiatingPay, setInitiatingPay] = useState(false);
  const handleInitiatePayNow = async () => {
    setError(null);
    const amt = Number(formData.paymentAmount);
    if (!amt || amt <= 0 || Number.isNaN(amt)) {
      setError("Please enter a valid numerical payment amount greater than ₹0.");
      return;
    }
    if (amt > 50000) {
      setError("Maximum permissible service fee is ₹50,000.");
      return;
    }

    setInitiatingPay(true);
    try {
      const res = await api("/epfo/payment/initiate", {
        method: "POST",
        body: {
          amount: amt,
          purpose: formData.paymentPurpose,
          employeeName: formData.fullName,
          email: formData.email,
        },
      });

      setFormData((prev) => ({
        ...prev,
        paymentInitiated: true,
        paymentDetails: res,
        skipPayment: false,
      }));
    } catch (e) {
      setError(e.message || "Failed to generate dynamic payment QR. Please contact administrator.");
    } finally {
      setInitiatingPay(false);
    }
  };

  // Payment Verification Check
  const [verifyingPay, setVerifyingPay] = useState(false);
  const handleVerifyPaymentStatus = async () => {
    if (!formData.paymentDetails?.paymentId) return;
    setVerifyingPay(true);
    setError(null);
    try {
      const res = await api("/epfo/payment/verify", {
        method: "POST",
        body: {
          paymentId: formData.paymentDetails.paymentId,
        },
      });

      setFormData((prev) => ({
        ...prev,
        paymentVerified: true,
        paymentDetails: {
          ...prev.paymentDetails,
          paymentStatus: "Payment Successful",
          transactionId: res.transactionId,
          receiptNumber: res.receiptNumber,
          emailStatus: res.emailStatus,
          receiptDownloadUrl: res.receiptDownloadUrl,
        },
      }));
    } catch (e) {
      setError(e.message || "Payment verification failed. Please try again.");
    } finally {
      setVerifyingPay(false);
    }
  };

  // Final Application Submission
  const [submittedApp, setSubmittedApp] = useState(null);
  const handleSubmitApplication = async () => {
    setError(null);
    const declErr = validateStep(6);
    if (declErr) {
      setError(declErr);
      setStep(6);
      return;
    }

    setSubmitting(true);
    try {
      // Build form payload
      const payload = {
        personal: {
          fullName: formData.fullName,
          dob: formData.dob,
          gender: formData.gender,
          mobile: formData.mobile,
          email: formData.email,
          houseNumber: formData.houseNumber,
          streetArea: formData.streetArea,
          villageCity: formData.villageCity,
          district: formData.district,
          state: formData.state,
          pinCode: formData.pinCode,
        },
        employment: {
          employeeId: formData.employeeId,
          employeeName: formData.employeeName || formData.fullName,
          department: formData.department,
          designation: formData.designation,
          employeeCategory: formData.employeeCategory,
          dateOfJoining: formData.dateOfJoining,
          employmentType: formData.employmentType,
          monthlyBasicSalary: Number(formData.monthlyBasicSalary || 0),
          dearnessAllowance: Number(formData.dearnessAllowance || 0),
          employmentStatus: formData.employmentStatus,
        },
        epfo: {
          hasUan: formData.hasUan,
          uan: formData.hasUan ? formData.uan : "",
          pfMemberId: formData.pfMemberId,
          previousEmployerName: formData.previousEmployerName,
          previousEmployerPf: formData.previousEmployerPf,
          previousDoj: formData.previousDoj,
          previousDol: formData.previousDol,
          epfMembershipStatus: formData.epfMembershipStatus,
          epsMembershipStatus: formData.epsMembershipStatus,
        },
        kyc: {
          bankName: formData.bankName,
          accountHolderName: formData.accountHolderName,
          ifscCode: formData.ifscCode,
          bankKycStatus: formData.bankKycStatus,
          aadhaarKycStatus: formData.aadhaarKycStatus,
          panKycStatus: formData.panKycStatus,
          uanKycStatus: formData.uanKycStatus,
        },
        declaration: {
          infoCorrectConfirmed: formData.infoCorrectConfirmed,
          privacyPolicyAgreed: formData.privacyPolicyAgreed,
          processingAuthorized: formData.processingAuthorized,
        },
        payment: {
          required: !formData.skipPayment && Boolean(formData.paymentDetails),
          purpose: formData.paymentPurpose,
          amount: formData.skipPayment ? 0 : Number(formData.paymentAmount || 0),
          status: formData.skipPayment
            ? "Not Applicable"
            : formData.paymentVerified
              ? "Payment Successful"
              : formData.paymentDetails
                ? "Verification Pending"
                : "Not Applicable",
          paymentId: formData.paymentDetails?.paymentId || null,
          transactionId: formData.paymentDetails?.transactionId || null,
        },
      };

      let requestBody = payload;
      const fileKeys = Object.keys(uploadedFiles);
      if (fileKeys.length > 0) {
        const fd = new FormData();
        fd.append("personal", JSON.stringify(payload.personal));
        fd.append("employment", JSON.stringify(payload.employment));
        fd.append("epfo", JSON.stringify(payload.epfo));
        fd.append("kyc", JSON.stringify(payload.kyc));
        fd.append("declaration", JSON.stringify(payload.declaration));
        fd.append("payment", JSON.stringify(payload.payment));
        fileKeys.forEach((k) => {
          const file = uploadedFiles[k];
          if (file) {
            fd.append("documents", file, file.name);
          }
        });
        requestBody = fd;
      }

      const res = await api("/epfo/apply", {
        method: "POST",
        body: requestBody,
      });

      setSubmittedApp(res);
      showSuccessPopup({
        heading: "EPFO Application Submitted Successfully!",
        message: "Thank you for registering your EPFO employee record with Agni Rural Welfare Society.",
        category: "epfo",
        referenceId: res.applicationId,
        applicantName: formData.fullName,
        details: [
          { label: "Application ID", value: res.applicationId },
          { label: "Submission Date & Time (IST)", value: formatIST(res.submittedAt || new Date(), true) },
          { label: "Employee Name", value: formData.fullName },
          { label: "Designation", value: formData.designation },
          { label: "Application Status", value: "Pending Verification" },
        ],
      });
    } catch (e) {
      setError(e.message || "Failed to submit application. Please check all fields.");
    } finally {
      setSubmitting(false);
    }
  };

  // If already submitted successfully, render Acknowledgement Card
  if (submittedApp) {
    return (
      <div className="epfo-acknowledgement-card glass">
        <div className="ack-header">
          <div className="ack-icon-pill">
            <CheckCircle2 size={36} color="#059669" />
          </div>
          <h3>Your EPFO Application Has Been Submitted Successfully!</h3>
          <p className="ack-subtitle">
            Your employee record has been securely saved in the AGNI Central Database and is awaiting verification by the administration team.
          </p>
        </div>

        <div className="ack-meta-grid">
          <div className="ack-meta-item">
            <span className="ack-label">Application ID</span>
            <span className="ack-val highlight"><code>{submittedApp.applicationId}</code></span>
          </div>
          <div className="ack-meta-item">
            <span className="ack-label">Submission Date &amp; Time (IST)</span>
            <span className="ack-val">{formatIST(submittedApp.submittedAt || new Date(), true)}</span>
          </div>
          <div className="ack-meta-item">
            <span className="ack-label">Employee Name</span>
            <span className="ack-val">{formData.fullName}</span>
          </div>
          <div className="ack-meta-item">
            <span className="ack-label">Designation &amp; Department</span>
            <span className="ack-val">{formData.designation} ({formData.department})</span>
          </div>
          <div className="ack-meta-item">
            <span className="ack-label">Application Status</span>
            <span className="ack-val status-pending">Pending Verification</span>
          </div>
          <div className="ack-meta-item">
            <span className="ack-label">Payment Status</span>
            <span className="ack-val">{formData.skipPayment ? "Not Applicable (Skipped)" : formData.paymentVerified ? "Payment Successful" : "Pending Verification"}</span>
          </div>
          {formData.paymentDetails?.receiptNumber && (
            <div className="ack-meta-item">
              <span className="ack-label">Official Payment Receipt</span>
              <span className="ack-val highlight">
                <code>{formData.paymentDetails.receiptNumber}</code>
                {formData.paymentDetails?.emailStatus === "sent" ? (
                  <small style={{ display: "block", color: "#059669", fontSize: "11px" }}>✓ PDF Receipt Emailed to {formData.email}</small>
                ) : (
                  <small style={{ display: "block", color: "var(--muted)", fontSize: "11px" }}>PDF Generated &amp; Stored</small>
                )}
              </span>
            </div>
          )}
        </div>

        <div className="ack-actions-row">
          <a
            href={`/api/epfo/applications/${submittedApp.applicationId}/acknowledgement`}
            download={`AGNI-EPFO-${submittedApp.applicationId}.pdf`}
            className="button primary"
          >
            <Download size={16} />
            <span>Download Official PDF Acknowledgement</span>
          </a>
          {formData.paymentDetails?.receiptNumber && (
            <a
              href={`/api/receipts/${encodeURIComponent(formData.paymentDetails.receiptNumber)}/download`}
              target="_blank"
              rel="noopener noreferrer"
              className="button secondary"
            >
              <FileCheck size={16} />
              <span>Download Payment Receipt (PDF)</span>
            </a>
          )}
          <button
            type="button"
            className="button secondary"
            onClick={onComplete}
          >
            <Briefcase size={16} />
            <span>Go to Employee Dashboard</span>
          </button>
          <Link to="/" className="button secondary">
            <span>Return to Home</span>
          </Link>
        </div>
      </div>
    );
  }

  const stepTitles = [
    "Personal Info",
    "Employment Info",
    "EPFO Details",
    "Bank & KYC",
    "Documents",
    "Review & Consent",
    "Dynamic Payment",
    "Final Submit",
  ];

  return (
    <div className="epfo-form-container glass">
      {/* Stepper Progress Header */}
      <div className="epfo-stepper" aria-label="Registration Steps">
        {stepTitles.map((title, i) => {
          const stepNum = i + 1;
          const isDone = step > stepNum;
          const isCur = step === stepNum;
          return (
            <div
              key={stepNum}
              className={`stepper-node ${isDone ? "done" : ""} ${isCur ? "active" : ""}`}
              onClick={() => {
                if (isDone) setStep(stepNum);
              }}
            >
              <div className="stepper-circle">
                {isDone ? <Check size={14} /> : stepNum}
              </div>
              <span className="stepper-title">{title}</span>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="epfo-error-banner" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: PERSONAL INFORMATION */}
      {step === 1 && (
        <div className="epfo-step-content">
          <div className="epfo-step-header">
            <h3>Step 1: Personal Information</h3>
            <p>Please enter your legal name and contact details as they appear on official identity documents.</p>
          </div>

          <div className="epfo-grid-2col">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                placeholder="Enter full legal name"
                required
              />
            </div>

            <div className="form-group">
              <label>Date of Birth *</label>
              <input
                type="date"
                value={formData.dob}
                onChange={(e) => updateField("dob", e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Gender *</label>
              <select
                value={formData.gender}
                onChange={(e) => updateField("gender", e.target.value)}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label>Mobile Number *</label>
              <input
                type="tel"
                value={formData.mobile}
                onChange={(e) => updateField("mobile", e.target.value)}
                placeholder="10-digit mobile number"
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="Official or personal email"
                required
              />
            </div>

            <div className="form-group">
              <label>House / Flat / Door Number</label>
              <input
                type="text"
                value={formData.houseNumber}
                onChange={(e) => updateField("houseNumber", e.target.value)}
                placeholder="e.g. H.No 12/A"
              />
            </div>

            <div className="form-group">
              <label>Street / Locality / Landmark</label>
              <input
                type="text"
                value={formData.streetArea}
                onChange={(e) => updateField("streetArea", e.target.value)}
                placeholder="e.g. Main Road, Near Post Office"
              />
            </div>

            <div className="form-group">
              <label>Village / Town / City *</label>
              <input
                type="text"
                value={formData.villageCity}
                onChange={(e) => updateField("villageCity", e.target.value)}
                placeholder="Village or City"
                required
              />
            </div>

            <div className="form-group">
              <label>District *</label>
              <input
                type="text"
                value={formData.district}
                onChange={(e) => updateField("district", e.target.value)}
                placeholder="District"
                required
              />
            </div>

            <div className="form-group">
              <label>State *</label>
              <select
                value={formData.state}
                onChange={(e) => updateField("state", e.target.value)}
              >
                {STATES_OF_INDIA.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>PIN Code *</label>
              <input
                type="text"
                maxLength={6}
                value={formData.pinCode}
                onChange={(e) => updateField("pinCode", e.target.value)}
                placeholder="6-digit postal code"
                required
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: EMPLOYMENT INFORMATION */}
      {step === 2 && (
        <div className="epfo-step-content">
          <div className="epfo-step-header">
            <h3>Step 2: Employment Information</h3>
            <p>Provide your organizational designation, department, and compensation details.</p>
          </div>

          <div className="epfo-grid-2col">
            <div className="form-group">
              <label>Employee ID (if allotted)</label>
              <input
                type="text"
                value={formData.employeeId}
                onChange={(e) => updateField("employeeId", e.target.value)}
                placeholder="e.g. AGNI-EMP-042"
              />
            </div>

            <div className="form-group">
              <label>Department</label>
              <select
                value={formData.department}
                onChange={(e) => updateField("department", e.target.value)}
              >
                <option value="Rural Development">Rural Development</option>
                <option value="Cadet Corps & Training">Cadet Corps &amp; Training</option>
                <option value="Women Empowerment">Women Empowerment</option>
                <option value="Health & Sanitation">Health &amp; Sanitation</option>
                <option value="Education & Literacy">Education &amp; Literacy</option>
                <option value="Administration & Accounts">Administration &amp; Accounts</option>
                <option value="Field Operations">Field Operations</option>
              </select>
            </div>

            <div className="form-group">
              <label>Designation *</label>
              <input
                type="text"
                value={formData.designation}
                onChange={(e) => updateField("designation", e.target.value)}
                placeholder="e.g. Field Coordinator / Teacher"
                required
              />
            </div>

            <div className="form-group">
              <label>Employee Category</label>
              <select
                value={formData.employeeCategory}
                onChange={(e) => updateField("employeeCategory", e.target.value)}
              >
                <option value="Permanent Employee">Permanent Employee</option>
                <option value="Contract Employee">Contract Employee</option>
                <option value="Temporary Employee">Temporary Employee</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label>Date of Joining</label>
              <input
                type="date"
                value={formData.dateOfJoining}
                onChange={(e) => updateField("dateOfJoining", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Employment Type</label>
              <select
                value={formData.employmentType}
                onChange={(e) => updateField("employmentType", e.target.value)}
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Contract">Contract</option>
              </select>
            </div>

            <div className="form-group">
              <label>Monthly Basic Salary (₹)</label>
              <input
                type="number"
                min={0}
                value={formData.monthlyBasicSalary}
                onChange={(e) => updateField("monthlyBasicSalary", e.target.value)}
                placeholder="e.g. 15000"
              />
            </div>

            <div className="form-group">
              <label>Dearness Allowance (DA) (₹)</label>
              <input
                type="number"
                min={0}
                value={formData.dearnessAllowance}
                onChange={(e) => updateField("dearnessAllowance", e.target.value)}
                placeholder="e.g. 0"
              />
            </div>

            <div className="form-group">
              <label>Employment Status</label>
              <select
                value={formData.employmentStatus}
                onChange={(e) => updateField("employmentStatus", e.target.value)}
              >
                <option value="Active">Active</option>
                <option value="Resigned">Resigned</option>
                <option value="Retired">Retired</option>
              </select>
            </div>
          </div>

          <div className="epfo-subnote-box">
            <Shield size={16} />
            <span>
              <strong>Note on EPF Coverage:</strong> Under statutory EPF guidelines, unpaid volunteers, student interns, and honorary contributors are exempted from mandatory deductions. Formal EPF eligibility will be verified by the ARWS administration team based on employment terms.
            </span>
          </div>
        </div>
      )}

      {/* STEP 3: EPFO ACCOUNT INFORMATION */}
      {step === 3 && (
        <div className="epfo-step-content">
          <div className="epfo-step-header">
            <h3>Step 3: EPFO Account Information</h3>
            <p>Provide existing Universal Account Number (UAN) and prior membership details if available.</p>
          </div>

          <div className="form-group checkbox-row">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={!formData.hasUan}
                onChange={(e) => updateField("hasUan", !e.target.checked)}
              />
              <span>I do not have a UAN allotted yet (New Member / First-Time Enrollment)</span>
            </label>
          </div>

          <div className="epfo-grid-2col">
            {formData.hasUan && (
              <div className="form-group">
                <label>12-Digit UAN Number</label>
                <input
                  type="text"
                  maxLength={12}
                  value={formData.uan}
                  onChange={(e) => updateField("uan", e.target.value)}
                  placeholder="e.g. 101234567890"
                />
              </div>
            )}

            <div className="form-group">
              <label>PF Member ID (if known)</label>
              <input
                type="text"
                value={formData.pfMemberId}
                onChange={(e) => updateField("pfMemberId", e.target.value)}
                placeholder="e.g. WB/KOL/0012345/000/0000001"
              />
            </div>

            <div className="form-group">
              <label>EPF Membership Status</label>
              <select
                value={formData.epfMembershipStatus}
                onChange={(e) => updateField("epfMembershipStatus", e.target.value)}
              >
                <option value="Existing Member">Existing Member</option>
                <option value="New Member">New Member</option>
                <option value="Not Sure">Not Sure</option>
              </select>
            </div>

            <div className="form-group">
              <label>EPS (Pension Scheme) Status</label>
              <select
                value={formData.epsMembershipStatus}
                onChange={(e) => updateField("epsMembershipStatus", e.target.value)}
              >
                <option value="Yes">Yes (Enrolled)</option>
                <option value="No">No (Exempted)</option>
                <option value="Not Sure">Not Sure</option>
              </select>
            </div>

            <div className="form-group">
              <label>Previous Employer Name</label>
              <input
                type="text"
                value={formData.previousEmployerName}
                onChange={(e) => updateField("previousEmployerName", e.target.value)}
                placeholder="If previously employed elsewhere"
              />
            </div>

            <div className="form-group">
              <label>Previous PF Number</label>
              <input
                type="text"
                value={formData.previousEmployerPf}
                onChange={(e) => updateField("previousEmployerPf", e.target.value)}
                placeholder="Previous establishment PF code"
              />
            </div>
          </div>

          <div className="epfo-subnote-box warning">
            <AlertTriangle size={16} />
            <span>
              <strong>Security Protocol:</strong> We will never ask for your EPFO Member Portal password, biometric data, or OTP. Never share your EPFO credentials with anyone.
            </span>
          </div>
        </div>
      )}

      {/* STEP 4: BANK AND KYC INFORMATION */}
      {step === 4 && (
        <div className="epfo-step-content">
          <div className="epfo-step-header">
            <h3>Step 4: Bank &amp; KYC Status Information</h3>
            <p>Record your bank routing details and current KYC readiness status.</p>
          </div>

          <div className="epfo-grid-2col">
            <div className="form-group">
              <label>Bank Name</label>
              <input
                type="text"
                value={formData.bankName}
                onChange={(e) => updateField("bankName", e.target.value)}
                placeholder="e.g. State Bank of India"
              />
            </div>

            <div className="form-group">
              <label>Account Holder Name</label>
              <input
                type="text"
                value={formData.accountHolderName}
                onChange={(e) => updateField("accountHolderName", e.target.value)}
                placeholder="Name as registered with bank"
              />
            </div>

            <div className="form-group">
              <label>IFSC Code</label>
              <input
                type="text"
                value={formData.ifscCode}
                onChange={(e) => updateField("ifscCode", e.target.value.toUpperCase())}
                placeholder="e.g. SBIN0001234"
                maxLength={11}
              />
            </div>

            <div className="form-group">
              <label>Bank KYC Status</label>
              <select
                value={formData.bankKycStatus}
                onChange={(e) => updateField("bankKycStatus", e.target.value)}
              >
                <option value="Verified">Verified</option>
                <option value="Pending">Pending</option>
                <option value="Not Verified">Not Verified</option>
                <option value="Not Applicable">Not Applicable</option>
              </select>
            </div>

            <div className="form-group">
              <label>Aadhaar KYC Linking Status</label>
              <select
                value={formData.aadhaarKycStatus}
                onChange={(e) => updateField("aadhaarKycStatus", e.target.value)}
              >
                <option value="Verified">Verified</option>
                <option value="Pending">Pending</option>
                <option value="Not Verified">Not Verified</option>
                <option value="Not Applicable">Not Applicable</option>
              </select>
            </div>

            <div className="form-group">
              <label>PAN KYC Linking Status</label>
              <select
                value={formData.panKycStatus}
                onChange={(e) => updateField("panKycStatus", e.target.value)}
              >
                <option value="Verified">Verified</option>
                <option value="Pending">Pending</option>
                <option value="Not Verified">Not Verified</option>
                <option value="Not Applicable">Not Applicable</option>
              </select>
            </div>
          </div>

          <div className="epfo-subnote-box">
            <Shield size={16} />
            <span>
              <strong>Privacy Assurance:</strong> In compliance with data minimization best practices, we store only your verified linking status rather than complete confidential Aadhaar or PAN numbers.
            </span>
          </div>
        </div>
      )}

      {/* STEP 5: DOCUMENT UPLOAD */}
      {step === 5 && (
        <div className="epfo-step-content">
          <div className="epfo-step-header">
            <h3>Step 5: Document Uploads (Optional)</h3>
            <p>Upload supporting documentation for expedited administrative verification (PDF, PNG, JPG accepted, max 5MB each).</p>
          </div>

          <div className="epfo-docs-upload-list">
            {[
              { key: "appointmentLetter", label: "Appointment / Engagement Letter" },
              { key: "idProof", label: "Employee ID Proof / Photo Identification" },
              { key: "salarySlip", label: "Recent Salary Slip / Wage Statement" },
              { key: "pfStatement", label: "Previous PF Statement / Form 16 / Passbook Slip" },
              { key: "employmentProof", label: "General Proof of Employment" },
            ].map((doc) => {
              const fileUploaded = uploadedFiles[doc.key];
              return (
                <div className="epfo-doc-upload-item" key={doc.key}>
                  <div className="doc-item-meta">
                    <FileText size={20} className="doc-icon" />
                    <div>
                      <strong>{doc.label}</strong>
                      <span className="doc-subtext">
                        {fileUploaded ? `${fileUploaded.name} (${Math.round(fileUploaded.size / 1024)} KB)` : "No file attached"}
                      </span>
                    </div>
                  </div>
                  <div className="doc-item-actions">
                    <label className="button secondary doc-browse-btn">
                      <Upload size={14} />
                      <span>{fileUploaded ? "Replace" : "Upload File"}</span>
                      <input
                        type="file"
                        accept="*/*"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            if (file.size > 5 * 1024 * 1024) {
                              setError(`File ${file.name} exceeds 5MB limit.`);
                              return;
                            }
                            setUploadedFiles((prev) => ({ ...prev, [doc.key]: file }));
                          }
                        }}
                      />
                    </label>
                    {fileUploaded && (
                      <button
                        type="button"
                        className="button secondary doc-remove-btn"
                        onClick={() => {
                          setUploadedFiles((prev) => {
                            const next = { ...prev };
                            delete next[doc.key];
                            return next;
                          });
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 6: DECLARATION AND REVIEW */}
      {step === 6 && (
        <div className="epfo-step-content">
          <div className="epfo-step-header">
            <h3>Step 6: Review &amp; Statutory Declaration</h3>
            <p>Carefully review your entered information and provide your mandatory declaration.</p>
          </div>

          <div className="epfo-review-summary-box">
            <h4 className="review-title">Application Summary</h4>
            <div className="review-grid">
              <div className="review-item">
                <span className="review-label">Full Name</span>
                <span className="review-val">{formData.fullName}</span>
              </div>
              <div className="review-item">
                <span className="review-label">Date of Birth &amp; Gender</span>
                <span className="review-val">{formData.dob} ({formData.gender})</span>
              </div>
              <div className="review-item">
                <span className="review-label">Contact Mobile &amp; Email</span>
                <span className="review-val">{formData.mobile} • {formData.email}</span>
              </div>
              <div className="review-item">
                <span className="review-label">Location</span>
                <span className="review-val">{formData.villageCity}, {formData.district}, {formData.state} - {formData.pinCode}</span>
              </div>
              <div className="review-item">
                <span className="review-label">Department &amp; Role</span>
                <span className="review-val">{formData.department} — {formData.designation}</span>
              </div>
              <div className="review-item">
                <span className="review-label">Employment Category</span>
                <span className="review-val">{formData.employeeCategory} ({formData.employmentType})</span>
              </div>
              <div className="review-item">
                <span className="review-label">Monthly Basic Salary</span>
                <span className="review-val">₹{Number(formData.monthlyBasicSalary || 0).toLocaleString("en-IN")}</span>
              </div>
              <div className="review-item">
                <span className="review-label">UAN Allotment</span>
                <span className="review-val">{formData.hasUan ? formData.uan || "Provided" : "New Member (No UAN)"}</span>
              </div>
              <div className="review-item">
                <span className="review-label">Bank &amp; KYC Status</span>
                <span className="review-val">{formData.bankName || "Recorded"} • Aadhaar: {formData.aadhaarKycStatus}</span>
              </div>
            </div>
          </div>

          <div className="epfo-declarations-block">
            <label className="declaration-checkbox">
              <input
                type="checkbox"
                checked={formData.infoCorrectConfirmed}
                onChange={(e) => updateField("infoCorrectConfirmed", e.target.checked)}
              />
              <span>I hereby confirm that all the personal, employment, and EPFO details provided above are true, complete, and accurate to the best of my knowledge.</span>
            </label>

            <label className="declaration-checkbox">
              <input
                type="checkbox"
                checked={formData.privacyPolicyAgreed}
                onChange={(e) => updateField("privacyPolicyAgreed", e.target.checked)}
              />
              <span>I agree to the Agni Rural Welfare Society Privacy Policy and agree to abide by organizational record-keeping regulations.</span>
            </label>

            <label className="declaration-checkbox">
              <input
                type="checkbox"
                checked={formData.processingAuthorized}
                onChange={(e) => updateField("processingAuthorized", e.target.checked)}
              />
              <span>I authorize Agni Rural Welfare Society to process my records solely for employment verification, welfare assistance, and EPFO facilitation purposes.</span>
            </label>
          </div>
        </div>
      )}

      {/* STEP 7: DYNAMIC PAYMENT AMOUNT & DYNAMIC QR */}
      {step === 7 && (
        <div className="epfo-step-content">
          <div className="epfo-step-header">
            <h3>Step 7: Dynamic Payment Entry &amp; Dynamic QR Code</h3>
            <p>Enter the applicable authorized processing or documentation assistance fee, or skip if no fee applies.</p>
          </div>

          <div className="epfo-payment-card glass">
            <div className="payment-inputs-grid">
              <div className="form-group">
                <label>Payment Purpose</label>
                <select
                  value={formData.paymentPurpose}
                  onChange={(e) => updateField("paymentPurpose", e.target.value)}
                  disabled={formData.paymentInitiated}
                >
                  <option value="Authorised Service Fee">Authorised Service Fee</option>
                  <option value="Other Admin-Approved Fee">Other Admin-Approved Fee</option>
                </select>
              </div>

              <div className="form-group">
                <label>Enter Payment Amount (₹) *</label>
                <div className="amount-input-wrap">
                  <span className="currency-symbol">₹</span>
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    step="0.01"
                    value={formData.paymentAmount}
                    onChange={(e) => updateField("paymentAmount", e.target.value)}
                    placeholder="Enter exact amount"
                    disabled={formData.paymentInitiated}
                  />
                </div>
              </div>
            </div>

            {/* PAY NOW CTA BUTTON */}
            {!formData.paymentInitiated && (
              <div className="pay-now-action-row">
                <button
                  type="button"
                  className="button primary btn-pay-now"
                  onClick={handleInitiatePayNow}
                  disabled={initiatingPay}
                >
                  {initiatingPay ? <RefreshCw size={16} className="spin" /> : <CreditCard size={18} />}
                  <span>{initiatingPay ? "Generating Dynamic QR..." : "PAY NOW"}</span>
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    updateField("skipPayment", true);
                    setStep(8);
                  }}
                >
                  <span>Skip Payment (No Fee Applicable)</span>
                </button>
              </div>
            )}

            {/* DYNAMIC QR CODE DISPLAY PANEL */}
            {formData.paymentInitiated && formData.paymentDetails && (
              <div className="epfo-dynamic-qr-panel">
                <div className="qr-badge">
                  <QrCode size={14} /> Dynamic Merchant UPI QR
                </div>
                <div className="qr-image-wrapper">
                  <img
                    src={formData.paymentDetails.qrDataUrl}
                    alt="Dynamic Payment QR Code"
                    className="dynamic-qr-img"
                  />
                </div>
                <div className="qr-meta-details">
                  <div className="qr-meta-row">
                    <span>Amount to Pay:</span>
                    <strong>₹{Number(formData.paymentAmount).toFixed(2)}</strong>
                  </div>
                  <div className="qr-meta-row">
                    <span>Payment Purpose:</span>
                    <span>{formData.paymentPurpose}</span>
                  </div>
                  <div className="qr-meta-row">
                    <span>Payment Reference:</span>
                    <code>{formData.paymentDetails.paymentId}</code>
                  </div>
                  <div className="qr-meta-row">
                    <span>Payment Status:</span>
                    <span className={`status-pill ${formData.paymentVerified ? "status-accepted" : "status-pending"}`}>
                      {formData.paymentVerified ? "Payment Successful" : "Pending Verification"}
                    </span>
                  </div>
                </div>

                <div className="qr-actions-row">
                  <button
                    type="button"
                    className="button primary verify-pay-btn"
                    onClick={handleVerifyPaymentStatus}
                    disabled={verifyingPay || formData.paymentVerified}
                  >
                    {verifyingPay ? <RefreshCw size={14} className="spin" /> : <CheckCircle2 size={16} />}
                    <span>{formData.paymentVerified ? "✓ Verified Successfully" : "Verify Payment Status"}</span>
                  </button>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => updateField("paymentInitiated", false)}
                  >
                    <span>Change Amount</span>
                  </button>
                </div>

                {formData.paymentVerified && (
                  <div className="payment-receipt-success-banner glass" style={{ marginTop: "16px", padding: "16px", border: "1px solid #059669", borderRadius: "10px", background: "rgba(5, 150, 105, 0.08)", textAlign: "left" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#059669", fontWeight: 700, fontSize: "14px", marginBottom: "6px" }}>
                      <CheckCircle2 size={18} />
                      <span>Payment Verified Successfully!</span>
                    </div>
                    {formData.paymentDetails?.receiptNumber && (
                      <div style={{ fontSize: "12.5px", marginBottom: "4px" }}>
                        <strong>Receipt Number:</strong> <code style={{ color: "#991b1b", fontWeight: 700 }}>{formData.paymentDetails.receiptNumber}</code>
                      </div>
                    )}
                    <div style={{ fontSize: "12px", color: "var(--muted)", marginBottom: "12px" }}>
                      {formData.paymentDetails?.emailStatus === "sent" ? (
                        <span style={{ color: "#059669" }}>✓ Official PDF payment receipt was automatically dispatched to <strong>{formData.email}</strong>.</span>
                      ) : formData.paymentDetails?.emailStatus === "not_configured" ? (
                        <span>ℹ Payment recorded. Email delivery pending SMTP setup; you can download your official PDF receipt below.</span>
                      ) : (
                        <span>ℹ Payment verified and receipt generated. Download receipt PDF below.</span>
                      )}
                    </div>
                    {formData.paymentDetails?.receiptNumber && (
                      <a
                        href={`/api/receipts/${encodeURIComponent(formData.paymentDetails.receiptNumber)}/download`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button primary small"
                        style={{ display: "inline-flex", alignItems: "center", gap: "6px", textDecoration: "none" }}
                      >
                        <Download size={14} />
                        <span>Download Official Payment Receipt (PDF)</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 8: FINAL SUBMISSION */}
      {step === 8 && (
        <div className="epfo-step-content">
          <div className="epfo-step-header">
            <h3>Step 8: Final Application Submission</h3>
            <p>Confirm your submission. Once submitted, your application will be reviewed and assigned to an administrator.</p>
          </div>

          <div className="submission-checklist-card glass">
            <h4 style={{ margin: "0 0 12px" }}>Submission Pre-Flight Summary</h4>
            <ul className="preflight-list">
              <li>
                <CheckCircle2 size={16} color="#059669" />
                <span>Personal &amp; Contact Details recorded for <strong>{formData.fullName}</strong></span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#059669" />
                <span>Designation: <strong>{formData.designation}</strong> ({formData.department})</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#059669" />
                <span>UAN Preference: <strong>{formData.hasUan ? (formData.uan || "Existing UAN") : "New UAN Allotment Requested"}</strong></span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#059669" />
                <span>Legal Declaration &amp; Information Processing Consent Verified</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#059669" />
                <span>
                  Payment Condition:{" "}
                  <strong>
                    {formData.skipPayment
                      ? "Exempted / No Fee Applicable"
                      : formData.paymentVerified
                        ? `₹${Number(formData.paymentAmount).toFixed(2)} (Verified)`
                        : `₹${Number(formData.paymentAmount).toFixed(2)} (Awaiting Admin Verification)`}
                  </strong>
                </span>
              </li>
            </ul>
          </div>

          {/* FINAL MANDATORY SUBMIT BUTTON */}
          <div className="final-submit-container">
            <button
              type="button"
              className="button primary final-submit-app-btn"
              onClick={handleSubmitApplication}
              disabled={submitting}
            >
              {submitting ? <RefreshCw size={18} className="spin" /> : <CheckCircle2 size={20} />}
              <span>{submitting ? "RECORDING APPLICATION..." : "SUBMIT APPLICATION"}</span>
            </button>
            <p className="final-submit-hint">
              Clicking SUBMIT APPLICATION records your official EPFO application in our database with a server-verified timestamp.
            </p>
          </div>
        </div>
      )}

      {/* Navigation Buttons Row */}
      <div className="epfo-stepper-controls">
        {step > 1 && (
          <button
            type="button"
            className="button secondary epfo-prev-btn"
            onClick={handlePrev}
            disabled={submitting}
          >
            <ArrowLeft size={16} />
            <span>Previous Step</span>
          </button>
        )}

        {step < 8 && (
          <button
            type="button"
            className="button primary epfo-next-btn"
            onClick={handleNext}
          >
            <span>{step === 6 ? "Proceed to Payment" : "Next Step"}</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 3. EMPLOYEE SELF-SERVICE DASHBOARD
// ==========================================
function EpfoEmployeeDashboard({ user, onStartRegister }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashTab, setDashTab] = useState("applications");
  const [viewingApp, setViewingApp] = useState(null);

  const loadDashboard = () => {
    setLoading(true);
    api("/epfo/dashboard/mine")
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || "Please sign in to access your complete employee dashboard.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <div className="epfo-dashboard-section">
      <div className="dashboard-header-card glass">
        <div className="dash-user-meta">
          <div className="dash-avatar-pill">
            <User size={24} />
          </div>
          <div>
            <h3>{user ? user.fullName : "Employee Welfare Dashboard"}</h3>
            <span className="dash-subtext">
              {user?.email || "Personal records, statutory PF statements, and EPFO request history"}
            </span>
          </div>
        </div>

        <div className="dash-quick-actions">
          <button
            type="button"
            className="button primary"
            onClick={onStartRegister}
          >
            <UserPlusIcon size={16} />
            <span>New Application</span>
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={loadDashboard}
            title="Refresh records"
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Sub tabs in dashboard */}
      <div className="dash-subnav">
        <button
          type="button"
          className={`dash-subnav-btn ${dashTab === "applications" ? "active" : ""}`}
          onClick={() => setDashTab("applications")}
        >
          <FileText size={15} />
          <span>My Applications ({data?.applications?.length || 0})</span>
        </button>
        <button
          type="button"
          className={`dash-subnav-btn ${dashTab === "contributions" ? "active" : ""}`}
          onClick={() => setDashTab("contributions")}
        >
          <Calculator size={15} />
          <span>PF Contributions &amp; Statements ({data?.contributions?.length || 0})</span>
        </button>
        <button
          type="button"
          className={`dash-subnav-btn ${dashTab === "payments" ? "active" : ""}`}
          onClick={() => setDashTab("payments")}
        >
          <CreditCard size={15} />
          <span>Payment History ({data?.payments?.length || 0})</span>
        </button>
        <button
          type="button"
          className={`dash-subnav-btn ${dashTab === "requests" ? "active" : ""}`}
          onClick={() => setDashTab("requests")}
        >
          <HelpCircle size={15} />
          <span>Assistance Requests ({data?.requests?.length || 0})</span>
        </button>
      </div>

      {loading && (
        <div className="epfo-loading-box">
          <RefreshCw size={28} className="spin" />
          <p>Loading your employee records...</p>
        </div>
      )}

      {error && !loading && (
        <div className="epfo-error-banner">
          <AlertCircle size={18} />
          <span>{error}</span>
          {!user && (
            <Link to="/login" className="button secondary" style={{ marginLeft: "12px", padding: "4px 10px" }}>
              Sign In
            </Link>
          )}
        </div>
      )}

      {!loading && !error && data && (
        <div className="dash-tab-body">
          {dashTab === "applications" && (
            <div className="dash-card glass">
              <h4>My EPFO Applications</h4>
              {!data.applications?.length ? (
                <div className="dash-empty-state">
                  <FileText size={40} />
                  <p>No EPFO applications submitted yet.</p>
                  <button type="button" className="button primary" onClick={onStartRegister}>
                    Submit Employee Application
                  </button>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="epfo-data-table">
                    <thead>
                      <tr>
                        <th>Application ID</th>
                        <th>Submitted At (IST)</th>
                        <th>Employee Role</th>
                        <th>UAN Status</th>
                        <th>Payment</th>
                        <th>Application Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.applications.map((app) => (
                        <tr key={app._id}>
                          <td><strong><code>{app.applicationId}</code></strong></td>
                          <td>{formatIST(app.submittedAt || app.createdAt, true)}</td>
                          <td>{app.employment?.designation || "Staff"}</td>
                          <td>{app.epfo?.hasUan ? (app.epfo?.uan || "Allotted") : "New Enrollment"}</td>
                          <td>
                            <span className="badge-pill">{app.payment?.status || "Not Applicable"}</span>
                          </td>
                          <td>
                            <span className={`status-pill status-${app.status?.toLowerCase().replace(/\s+/g, "-")}`}>
                              {app.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button
                                type="button"
                                className="button secondary epfo-sm-btn"
                                onClick={() => setViewingApp(app)}
                                title="View Application Details"
                              >
                                <Eye size={13} />
                                <span>View</span>
                              </button>
                              <a
                                href={`/api/epfo/applications/${app.applicationId}/acknowledgement`}
                                download={`AGNI-EPFO-${app.applicationId}.pdf`}
                                className="button secondary epfo-sm-btn"
                                title="Download PDF Acknowledgement"
                              >
                                <Download size={13} />
                                <span>Receipt</span>
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {dashTab === "contributions" && (
            <div className="dash-card glass">
              <div className="contributions-header-row">
                <h4>Internal PF Contribution Records &amp; Statements</h4>
                <span className="statutory-badge">Statutory Rate 12% EE + 3.67% ER + 8.33% EPS</span>
              </div>

              {data.contributions?.length > 0 && (
                <div className="contrib-summary-cards-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", margin: "16px 0" }}>
                  <div className="contrib-stat-box glass" style={{ padding: "12px 16px", borderRadius: "10px", borderLeft: "3px solid #0a5c53" }}>
                    <small style={{ color: "var(--muted)", display: "block" }}>Total Employee Share (12%)</small>
                    <strong style={{ fontSize: "18px", color: "#0a5c53" }}>
                      ₹{data.contributions.reduce((s, c) => s + (Number(c.employeePf) || 0), 0).toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div className="contrib-stat-box glass" style={{ padding: "12px 16px", borderRadius: "10px", borderLeft: "3px solid #b45309" }}>
                    <small style={{ color: "var(--muted)", display: "block" }}>Total Employer Share (3.67%)</small>
                    <strong style={{ fontSize: "18px", color: "#b45309" }}>
                      ₹{data.contributions.reduce((s, c) => s + (Number(c.employerPf) || 0), 0).toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div className="contrib-stat-box glass" style={{ padding: "12px 16px", borderRadius: "10px", borderLeft: "3px solid #6366f1" }}>
                    <small style={{ color: "var(--muted)", display: "block" }}>Total Pension EPS (8.33%)</small>
                    <strong style={{ fontSize: "18px", color: "#6366f1" }}>
                      ₹{data.contributions.reduce((s, c) => s + (Number(c.eps) || 0), 0).toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div className="contrib-stat-box glass" style={{ padding: "12px 16px", borderRadius: "10px", borderLeft: "3px solid #991b1b" }}>
                    <small style={{ color: "var(--muted)", display: "block" }}>Cumulative Fund Balance</small>
                    <strong style={{ fontSize: "18px", color: "#991b1b" }}>
                      ₹{data.contributions.reduce((s, c) => s + ((Number(c.employeePf) || 0) + (Number(c.employerPf) || 0)), 0).toLocaleString("en-IN")}
                    </strong>
                  </div>
                </div>
              )}

              {!data.contributions?.length ? (
                <div className="dash-empty-state">
                  <Calculator size={40} />
                  <p>No monthly contribution records recorded yet for your account.</p>
                  <span className="empty-sub">Once the administration records your monthly payroll contributions, they will appear here.</span>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="epfo-data-table">
                    <thead>
                      <tr>
                        <th>Month &amp; Year</th>
                        <th>PF Wage (₹)</th>
                        <th>Employee Share (12%)</th>
                        <th>Employer Share (3.67%)</th>
                        <th>EPS Pension (8.33%)</th>
                        <th>Total Contribution</th>
                        <th>Filing Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.contributions.map((c) => (
                        <tr key={c._id}>
                          <td><strong>{c.contributionMonth} {c.contributionYear}</strong></td>
                          <td>₹{Number(c.pfWage).toLocaleString("en-IN")}</td>
                          <td>₹{Number(c.employeePf).toLocaleString("en-IN")}</td>
                          <td>₹{Number(c.employerPf).toLocaleString("en-IN")}</td>
                          <td>₹{Number(c.eps).toLocaleString("en-IN")}</td>
                          <td><strong style={{ color: "var(--accent)" }}>₹{Number(c.totalContribution).toLocaleString("en-IN")}</strong></td>
                          <td>
                            <span className="badge-pill status-accepted">{c.filingStatus}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {dashTab === "payments" && (
            <div className="dash-card glass">
              <h4>Payment History</h4>
              {!data.payments?.length ? (
                <div className="dash-empty-state">
                  <CreditCard size={40} />
                  <p>No payment records found.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="epfo-data-table">
                    <thead>
                      <tr>
                        <th>Payment ID</th>
                        <th>Application ID</th>
                        <th>Amount (₹)</th>
                        <th>Purpose</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Transaction ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.payments.map((p) => (
                        <tr key={p._id}>
                          <td><code>{p.paymentId}</code></td>
                          <td><code>{p.applicationId}</code></td>
                          <td><strong>₹{Number(p.amount).toFixed(2)}</strong></td>
                          <td>{p.paymentPurpose}</td>
                          <td>{formatIST(p.createdAt, true)}</td>
                          <td>
                            <span className={`status-pill ${p.paymentStatus === "Payment Successful" ? "status-accepted" : "status-pending"}`}>
                              {p.paymentStatus}
                            </span>
                          </td>
                          <td><code>{p.transactionId || "—"}</code></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {dashTab === "requests" && (
            <div className="dash-card glass">
              <h4>My EPFO Assistance Inquiries</h4>
              {!data.requests?.length ? (
                <div className="dash-empty-state">
                  <HelpCircle size={40} />
                  <p>No assistance requests raised.</p>
                </div>
              ) : (
                <div className="requests-cards-list">
                  {data.requests.map((r) => (
                    <div className="request-ticket-card glass" key={r._id}>
                      <div className="ticket-header">
                        <span className="ticket-id"><code>{r.ticketId}</code></span>
                        <span className="ticket-cat">{r.category}</span>
                        <span className={`status-pill status-${r.status.toLowerCase()}`}>{r.status}</span>
                      </div>
                      <p className="ticket-msg">{r.message}</p>
                      {r.adminResponse && (
                        <div className="ticket-admin-reply">
                          <strong>Admin Response:</strong>
                          <p>{r.adminResponse}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Employee View Application Details Modal */}
      {viewingApp && (
        <div className="modal-backdrop" onClick={() => setViewingApp(null)}>
          <div className="modal-dialog glass" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "700px", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Application Record: {viewingApp.applicationId}</h3>
                <small style={{ color: "var(--muted)" }}>Submitted on {formatIST(viewingApp.submittedAt || viewingApp.createdAt, true)}</small>
              </div>
              <button type="button" className="icon-btn" onClick={() => setViewingApp(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: "grid", gap: "16px" }}>
              <div className="detail-section glass" style={{ padding: "14px" }}>
                <h4 style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <User size={16} /> Personal Information
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", fontSize: "13px" }}>
                  <div><strong>Full Name:</strong> {viewingApp.personal?.fullName}</div>
                  <div><strong>Gender:</strong> {viewingApp.personal?.gender}</div>
                  <div><strong>DOB:</strong> {viewingApp.personal?.dob ? formatIST(viewingApp.personal.dob, false) : "—"}</div>
                  <div><strong>Mobile:</strong> {viewingApp.personal?.mobile || viewingApp.personal?.phone}</div>
                  <div><strong>Email:</strong> {viewingApp.personal?.email || "—"}</div>
                  <div style={{ gridColumn: "1 / -1" }}><strong>Address:</strong> {[viewingApp.personal?.houseNumber, viewingApp.personal?.streetArea, viewingApp.personal?.villageCity, viewingApp.personal?.district, viewingApp.personal?.state, viewingApp.personal?.pinCode].filter(Boolean).join(", ") || viewingApp.personal?.address || "—"}</div>
                </div>
              </div>
              <div className="detail-section glass" style={{ padding: "14px" }}>
                <h4 style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Briefcase size={16} /> Employment &amp; EPFO Information
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", fontSize: "13px" }}>
                  <div><strong>Designation:</strong> {viewingApp.employment?.designation}</div>
                  <div><strong>Department:</strong> {viewingApp.employment?.department}</div>
                  <div><strong>Monthly Basic:</strong> ₹{Number(viewingApp.employment?.monthlyBasicSalary ?? viewingApp.employment?.basicSalary ?? 0).toLocaleString("en-IN")}</div>
                  <div><strong>UAN:</strong> {viewingApp.epfo?.uan || (viewingApp.epfo?.hasUan === false ? "First-Time Registration" : "Not Provided")}</div>
                  <div><strong>PF Member ID:</strong> {viewingApp.epfo?.pfMemberId || "None"}</div>
                  <div><strong>Review Status:</strong> <span className={`status-pill status-${viewingApp.status?.toLowerCase().replace(/\s+/g, "-")}`}>{viewingApp.status}</span></div>
                </div>
                {viewingApp.adminRemarks && (
                  <div style={{ marginTop: "10px", padding: "8px 12px", background: "rgba(13, 107, 97, 0.1)", borderRadius: "6px", fontSize: "12.5px" }}>
                    <strong>Admin Notes / Remarks:</strong> {viewingApp.adminRemarks}
                  </div>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
                <a
                  href={`/api/epfo/applications/${viewingApp.applicationId}/acknowledgement`}
                  download={`AGNI-EPFO-${viewingApp.applicationId}.pdf`}
                  className="button primary"
                >
                  <Download size={14} />
                  <span>Download Official PDF Acknowledgement</span>
                </a>
                <button type="button" className="button secondary" onClick={() => setViewingApp(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 4. STATUTORY EPF CONTRIBUTION CALCULATOR
// ==========================================
function EpfoStatutoryCalculator() {
  const [wage, setWage] = useState(15000);
  const [breakdown, setBreakdown] = useState(() => {
    const ee = Math.round(15000 * 0.12);
    const eps = Math.min(1250, Math.round(15000 * 0.0833));
    const er = ee - eps;
    return {
      pfWage: 15000,
      employeePf: ee,
      employerPf: er,
      eps,
      totalContribution: ee + er + eps,
    };
  });

  const handleWageChange = (val) => {
    const num = Math.max(0, Number(val) || 0);
    setWage(num);
    const ee = Math.round(num * 0.12);
    const cappedEps = Math.min(num, 15000);
    const eps = Math.min(1250, Math.round(cappedEps * 0.0833));
    const er = Math.max(0, ee - eps);
    setBreakdown({
      pfWage: num,
      employeePf: ee,
      employerPf: er,
      eps,
      totalContribution: ee + er + eps,
    });
  };

  return (
    <div className="epfo-calculator-section glass">
      <div className="calc-header">
        <Calculator size={28} className="calc-icon" />
        <div>
          <h3>Statutory EPF &amp; EPS Contribution Calculator</h3>
          <p>Compute monthly Provident Fund deductions, employer contribution, and pension fund allocations in accordance with statutory guidelines.</p>
        </div>
      </div>

      <div className="calc-inputs-container">
        <div className="form-group">
          <label>Monthly PF Wage (Basic Salary + Dearness Allowance) (₹)</label>
          <div className="amount-input-wrap">
            <span className="currency-symbol">₹</span>
            <input
              type="number"
              min={1000}
              max={500000}
              step={500}
              value={wage}
              onChange={(e) => handleWageChange(e.target.value)}
            />
          </div>
          <input
            type="range"
            min={5000}
            max={50000}
            step={500}
            value={Math.min(50000, wage)}
            onChange={(e) => handleWageChange(e.target.value)}
            className="wage-range-slider"
          />
        </div>
      </div>

      <div className="calc-results-grid">
        <div className="calc-result-card employee-card">
          <span className="result-label">Employee Share (EPF)</span>
          <span className="result-rate">12.00%</span>
          <strong className="result-val">₹{breakdown.employeePf.toLocaleString("en-IN")}</strong>
          <span className="result-hint">Deducted from employee gross salary</span>
        </div>

        <div className="calc-result-card employer-pf-card">
          <span className="result-label">Employer Share (EPF)</span>
          <span className="result-rate">3.67%</span>
          <strong className="result-val">₹{breakdown.employerPf.toLocaleString("en-IN")}</strong>
          <span className="result-hint">Contributed by establishment to PF</span>
        </div>

        <div className="calc-result-card eps-card">
          <span className="result-label">Pension Fund (EPS)</span>
          <span className="result-rate">8.33% (Max ₹1,250)</span>
          <strong className="result-val">₹{breakdown.eps.toLocaleString("en-IN")}</strong>
          <span className="result-hint">Contributed by employer to Pension Scheme</span>
        </div>

        <div className="calc-result-card total-card">
          <span className="result-label">Total Monthly PF Deposit</span>
          <span className="result-rate">Employee + Employer Total</span>
          <strong className="result-val total">₹{breakdown.totalContribution.toLocaleString("en-IN")}</strong>
          <span className="result-hint">Total monthly funds accumulated</span>
        </div>
      </div>

      <div className="epfo-subnote-box">
        <Info size={16} />
        <span>
          <strong>Statutory Rules Reference:</strong> Statutory wage ceiling for EPF/EPS is ₹15,000 per month. Establishments may contribute on higher actual wages subject to joint declaration under Para 26(6) of the EPF Scheme, 1952.
        </span>
      </div>
    </div>
  );
}

// ==========================================
// 5. OFFICIAL EPFO LINKS & ASSISTANCE DESK
// ==========================================
function EpfoAssistanceHelp() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    uan: "",
    category: "UAN Information",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [successTicket, setSuccessTicket] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!formData.fullName.trim() || !formData.email.trim() || !formData.message.trim()) {
      setError("Please fill out your Name, Email, and Message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api("/epfo/assistance", {
        method: "POST",
        body: formData,
      });
      setSuccessTicket(res);
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        uan: "",
        category: "UAN Information",
        message: "",
      });
    } catch (err) {
      setError(err.message || "Failed to submit assistance ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const officialPortals = [
    {
      name: "EPFO Official Website",
      desc: "Official portal of the Employees' Provident Fund Organisation, Ministry of Labour & Employment, Govt. of India.",
      url: "https://www.epfindia.gov.in/",
    },
    {
      name: "EPFO Unified Member Portal",
      desc: "Member Interface for UAN activation, e-KYC seeding, Online Transfer Claims, and Profile Updates.",
      url: "https://unifiedportal-mem.epfindia.gov.in/memberinterface/",
    },
    {
      name: "EPFO Employer Portal",
      desc: "Establishment interface for Electronic Challan cum Return (ECR), monthly deposits, and KYC approvals.",
      url: "https://unifiedportal-emp.epfindia.gov.in/epfo/",
    },
    {
      name: "UMANG Unified Mobile App",
      desc: "Official mobile application by MeitY for online PF passbook download, claim status tracking, and Jeevan Pramaan.",
      url: "https://web.umang.gov.in/",
    },
  ];

  return (
    <div className="epfo-help-section">
      {/* Official Government Portals Cards */}
      <div className="official-portals-card glass">
        <h3>Official Government EPFO Portals</h3>
        <p className="section-subtext">Direct authorized access to official Ministry of Labour &amp; Employment portals</p>

        <div className="portals-grid">
          {officialPortals.map((p, idx) => (
            <div className="portal-item glass" key={idx}>
              <div className="portal-item-header">
                <Landmark size={20} className="portal-icon" />
                <h4>{p.name}</h4>
              </div>
              <p>{p.desc}</p>
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer noopener"
                className="button secondary portal-link-btn"
              >
                <span>Visit Official Portal</span>
                <ExternalLink size={14} />
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Welfare Society Assistance Request Form */}
      <div className="assistance-request-card glass">
        <h3>Request EPFO Help &amp; Welfare Assistance</h3>
        <p className="section-subtext">Need guidance with UAN linking, KYC rectification, or offline grievance submission? Our support desk is here to help.</p>

        {successTicket && (
          <div className="ticket-success-banner">
            <CheckCircle2 size={24} color="#059669" />
            <div>
              <strong>Request Submitted Successfully!</strong>
              <p>Your Inquiry Ticket ID is <code>{successTicket.ticketId}</code>. Our team will contact you shortly.</p>
            </div>
          </div>
        )}

        {error && (
          <div className="epfo-error-banner">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="assistance-form">
          <div className="epfo-grid-2col">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Your name"
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="Your email address"
                required
              />
            </div>

            <div className="form-group">
              <label>Phone / WhatsApp Number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Contact number"
              />
            </div>

            <div className="form-group">
              <label>UAN Number (if known)</label>
              <input
                type="text"
                maxLength={12}
                value={formData.uan}
                onChange={(e) => setFormData((p) => ({ ...p, uan: e.target.value }))}
                placeholder="12-digit UAN"
              />
            </div>

            <div className="form-group" style={{ gridColumn: "1 / -1" }}>
              <label>Inquiry Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
              >
                <option value="UAN Information">UAN Information &amp; Activation</option>
                <option value="PF Balance & Passbook">PF Balance &amp; Passbook Download</option>
                <option value="PF Withdrawal">PF Withdrawal (Form 19, 10C, 31 Advance)</option>
                <option value="PF Transfer">PF Transfer (Previous Employer to Current)</option>
                <option value="KYC Linking">Bank, Aadhaar &amp; PAN KYC Seeding</option>
                <option value="Pension / EPS">Pension Scheme (EPS-95) &amp; Scheme Certificate</option>
                <option value="General Grievance">General Grievance / Non-Credit Inquiry</option>
              </select>
            </div>

            <div className="form-group" style={{ gridColumn: "1 / -1" }}>
              <label>Message / Description of Assistance Needed *</label>
              <textarea
                rows={4}
                value={formData.message}
                onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))}
                placeholder="Describe your issue or what help you need..."
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="button primary"
            disabled={submitting}
            style={{ marginTop: "14px" }}
          >
            {submitting ? <RefreshCw size={16} className="spin" /> : <Mail size={16} />}
            <span>{submitting ? "Submitting Request..." : "Submit Assistance Request"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// ADMIN EPFO MANAGEMENT COMPONENT
// ============================================================================
export function AdminEpfoManagement() {
  const [subTab, setSubTab] = useState("applications"); // applications | contributions
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedApp, setSelectedApp] = useState(null);
  const [actionRemarks, setActionRemarks] = useState("");
  const [actionStatus, setActionStatus] = useState("approved");
  const [actionBusy, setActionBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  // New Contribution Modal
  const [showAddContrib, setShowAddContrib] = useState(false);
  const [contribForm, setContribForm] = useState({
    employeeId: "",
    employeeName: "",
    uan: "",
    contributionMonth: new Date().toLocaleString("en-US", { month: "long" }),
    contributionYear: new Date().getFullYear(),
    pfWage: 15000,
    challanReference: "",
    adminRemarks: "",
  });
  const [contribSubmitting, setContribSubmitting] = useState(false);
  const [receipts, setReceipts] = useState([]);
  const [resendingReceipt, setResendingReceipt] = useState(null);

  const loadData = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      api("/admin/epfo/stats").catch(() => null),
      api("/admin/epfo/applications").catch(() => ({ applications: [] })),
      api("/admin/epfo/contributions").catch(() => ({ contributions: [] })),
      api("/admin/receipts").catch(() => ({ receipts: [] })),
    ])
      .then(([s, a, c, r]) => {
        if (s) setStats(s);
        if (a?.applications) setApplications(a.applications);
        if (c?.contributions) setContributions(c.contributions);
        if (r?.receipts) setReceipts(r.receipts);
      })
      .catch((err) => setError(err.message || "Failed to load EPFO administrative data"))
      .finally(() => setLoading(false));
  };

  const handleResendReceipt = async (receiptNumber, currentEmail) => {
    const targetEmail = window.prompt(`Enter recipient email to resend receipt ${receiptNumber}:`, currentEmail);
    if (!targetEmail) return;
    setResendingReceipt(receiptNumber);
    try {
      const res = await api(`/admin/receipts/${encodeURIComponent(receiptNumber)}/resend`, {
        method: "POST",
        body: { targetEmail },
      });
      setNotice(res.message || `Receipt ${receiptNumber} resent successfully!`);
      loadData();
    } catch (err) {
      setError(err.message || "Failed to resend receipt.");
    } finally {
      setResendingReceipt(null);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (appId) => {
    setActionBusy(true);
    try {
      await api(`/admin/epfo/applications/${appId}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: actionStatus,
          adminRemarks: actionRemarks,
        }),
      });
      setNotice(`Application ${appId} successfully marked as ${actionStatus.toUpperCase()}`);
      setSelectedApp(null);
      setActionRemarks("");
      loadData();
    } catch (e) {
      setError(e.message || "Failed to update application status");
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddContribution = async (e) => {
    e.preventDefault();
    setContribSubmitting(true);
    try {
      await api("/admin/epfo/contributions", {
        method: "POST",
        body: JSON.stringify(contribForm),
      });
      setNotice(`PF Contribution recorded successfully for UAN ${contribForm.uan || contribForm.employeeName}`);
      setShowAddContrib(false);
      setContribForm({
        employeeId: "",
        employeeName: "",
        uan: "",
        contributionMonth: new Date().toLocaleString("en-US", { month: "long" }),
        contributionYear: new Date().getFullYear(),
        pfWage: 15000,
        challanReference: "",
        adminRemarks: "",
      });
      loadData();
    } catch (err) {
      setError(err.message || "Failed to record contribution");
    } finally {
      setContribSubmitting(false);
    }
  };

  const filteredApps = applications.filter((app) => {
    if (statusFilter !== "all" && app.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const name = (app.personal?.fullName || "").toLowerCase();
      const uan = (app.epfo?.uan || app.epfoDetails?.uan || "").toLowerCase();
      const phone = (app.personal?.mobile || app.personal?.phone || "").toLowerCase();
      const email = (app.personal?.email || "").toLowerCase();
      const appId = (app.applicationId || "").toLowerCase();
      const desig = (app.employment?.designation || "").toLowerCase();
      if (!name.includes(q) && !uan.includes(q) && !phone.includes(q) && !email.includes(q) && !appId.includes(q) && !desig.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="admin-epfo-panel">
      {/* Notice Banner */}
      {notice && (
        <div className="app-email-banner email-sent" role="status" style={{ marginBottom: "16px" }}>
          <span>{notice}</span>
          <button type="button" className="text-button" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}

      {error && (
        <div className="alert-box error" style={{ marginBottom: "16px" }}>
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" className="text-button" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="admin-stats-grid" style={{ marginBottom: "24px" }}>
        <div className="admin-stat-card">
          <span className="stat-num">{stats?.totalApplications ?? applications.length}</span>
          <span className="stat-label">Total Applications</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-num" style={{ color: "#d97706" }}>{stats?.pendingApplications ?? 0}</span>
          <span className="stat-label">Pending Verification</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-num" style={{ color: "#0d6b61" }}>{stats?.approvedApplications ?? 0}</span>
          <span className="stat-label">Approved Members</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-num">{stats?.totalContributions ?? contributions.length}</span>
          <span className="stat-label">Recorded PF Credits</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-num" style={{ color: "#2563eb" }}>₹{Number(stats?.totalPfAccumulated || 0).toLocaleString("en-IN")}</span>
          <span className="stat-label">Total PF Managed</span>
        </div>
      </div>

      {/* Subtab Bar & Action Toolbar */}
      <div className="admin-toolbar" style={{ marginBottom: "18px" }}>
        <div className="tab-bar">
          <button
            type="button"
            className={subTab === "applications" ? "active" : ""}
            onClick={() => setSubTab("applications")}
          >
            EPFO Applications ({applications.length})
          </button>
          <button
            type="button"
            className={subTab === "contributions" ? "active" : ""}
            onClick={() => setSubTab("contributions")}
          >
            PF Contributions ({contributions.length})
          </button>
          <button
            type="button"
            className={subTab === "receipts" ? "active" : ""}
            onClick={() => setSubTab("receipts")}
          >
            Payment Receipts ({receipts.length})
          </button>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {subTab === "applications" ? (
            <button
              type="button"
              className="button secondary"
              onClick={() => window.open("/api/admin/epfo/export?type=applications", "_blank")}
            >
              <Download size={16} />
              <span>Export Applications CSV</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="button primary"
                onClick={() => setShowAddContrib(true)}
              >
                <DollarSign size={16} />
                <span>+ Record Monthly Contribution</span>
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={() => window.open("/api/admin/epfo/export?type=contributions", "_blank")}
              >
                <Download size={16} />
                <span>Export Contributions CSV</span>
              </button>
            </>
          )}
          <button type="button" className="button icon-btn" onClick={loadData} title="Refresh Data">
            <RefreshCw size={16} className={loading ? "spin" : ""} />
          </button>
        </div>
      </div>

      {/* TAB 1: APPLICATIONS */}
      {subTab === "applications" && (
        <div>
          {/* Filters */}
          <div className="admin-filter-container" style={{ marginBottom: "18px" }}>
            <div className="admin-search-wrap">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by applicant name, UAN, phone, or application ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search applications"
              />
            </div>
            <div className="admin-filter-group">
              <label>Status:</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Applications Table */}
          {loading ? (
            <div style={{ textAlign: "center", padding: "40px" }}>
              <RefreshCw size={24} className="spin" style={{ margin: "0 auto 10px" }} />
              <p>Loading EPFO applications...</p>
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="empty-state glass" style={{ padding: "40px", textAlign: "center" }}>
              <FileText size={36} style={{ color: "var(--muted)", margin: "0 auto 12px" }} />
              <h3>No EPFO Applications Found</h3>
              <p>No submitted applications match your current search or filter criteria.</p>
            </div>
          ) : (
            <div className="table-responsive glass">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>App ID</th>
                    <th>Employee Name</th>
                    <th>Phone / Email</th>
                    <th>Designation &amp; Dept</th>
                    <th>UAN Number</th>
                    <th>Status</th>
                    <th>Submitted (IST)</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApps.map((app) => (
                    <tr key={app._id || app.applicationId}>
                      <td>
                        <strong>{app.applicationId}</strong>
                        {app.paymentDetails?.amount > 0 && (
                          <div style={{ fontSize: "11px", color: "var(--muted)" }}>
                            Paid ₹{app.paymentDetails.amount} ({app.paymentDetails.status})
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{app.personal?.fullName}</div>
                        <div style={{ fontSize: "11px", color: "var(--muted)" }}>{app.personal?.gender} · DOB: {app.personal?.dob ? formatIST(app.personal.dob) : "—"}</div>
                      </td>
                      <td>
                        <div>{app.personal?.phone}</div>
                        <div style={{ fontSize: "11px", color: "var(--muted)" }}>{app.personal?.email || "—"}</div>
                      </td>
                      <td>
                        <div>{app.employment?.designation || "Staff"}</div>
                        <div style={{ fontSize: "11px", color: "var(--muted)" }}>{app.employment?.department || "General"}</div>
                      </td>
                      <td>
                        <span style={{ fontFamily: "monospace", fontWeight: 600 }}>
                          {app.epfoDetails?.uan || (app.epfoDetails?.isFirstTimePf ? "New (First Time)" : "Not provided")}
                        </span>
                      </td>
                      <td>
                        <span className={`status-pill status-${app.status}`}>
                          {app.status === "approved" ? "Approved" : app.status === "under_review" ? "Under Review" : app.status === "rejected" ? "Rejected" : "Submitted"}
                        </span>
                      </td>
                      <td style={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                        {formatIST(app.submissionTimestamp || app.createdAt)}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="button secondary small"
                            onClick={() => {
                              setSelectedApp(app);
                              setActionStatus(app.status || "approved");
                              setActionRemarks(app.adminRemarks || "");
                            }}
                          >
                            <Eye size={14} />
                            <span>Inspect</span>
                          </button>
                          <a
                            href={`/api/epfo/applications/${app.applicationId}/acknowledgement`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="button icon-btn small"
                            title="Download PDF Acknowledgement"
                          >
                            <Download size={14} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PF CONTRIBUTIONS */}
      {subTab === "contributions" && (
        <div>
          {loading ? (
            <div style={{ textAlign: "center", padding: "40px" }}>
              <RefreshCw size={24} className="spin" style={{ margin: "0 auto 10px" }} />
              <p>Loading monthly PF contributions...</p>
            </div>
          ) : contributions.length === 0 ? (
            <div className="empty-state glass" style={{ padding: "40px", textAlign: "center" }}>
              <Landmark size={36} style={{ color: "var(--muted)", margin: "0 auto 12px" }} />
              <h3>No Monthly Contributions Recorded Yet</h3>
              <p>Record monthly payroll PF deductions and employer contributions for employees.</p>
              <button
                type="button"
                className="button primary"
                style={{ marginTop: "12px" }}
                onClick={() => setShowAddContrib(true)}
              >
                <DollarSign size={16} />
                <span>+ Record First Contribution</span>
              </button>
            </div>
          ) : (
            <div className="table-responsive glass">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Wage Month</th>
                    <th>Employee Name</th>
                    <th>UAN Number</th>
                    <th>PF Wage (₹)</th>
                    <th>EE Share (12%)</th>
                    <th>ER EPF (3.67%)</th>
                    <th>ER EPS (8.33%)</th>
                    <th>Total PF</th>
                    <th>Challan Ref</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {contributions.map((c) => (
                    <tr key={c._id}>
                      <td><strong>{c.contributionMonth} {c.contributionYear}</strong></td>
                      <td>{c.employeeName}</td>
                      <td><span style={{ fontFamily: "monospace" }}>{c.uan || "—"}</span></td>
                      <td>₹{Number(c.pfWage || 0).toLocaleString("en-IN")}</td>
                      <td style={{ color: "#2563eb", fontWeight: 600 }}>₹{Number(c.employeeShare || 0).toLocaleString("en-IN")}</td>
                      <td>₹{Number(c.employerShareEpf || 0).toLocaleString("en-IN")}</td>
                      <td>₹{Number(c.employerShareEps || 0).toLocaleString("en-IN")}</td>
                      <td style={{ color: "#0d6b61", fontWeight: 700 }}>₹{Number(c.totalContribution || 0).toLocaleString("en-IN")}</td>
                      <td style={{ fontSize: "12px" }}>{c.challanReference || "—"}</td>
                      <td>
                        <span className="status-pill status-approved">
                          {c.depositStatus || "Deposited"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PAYMENT RECEIPTS */}
      {subTab === "receipts" && (
        <div>
          {loading ? (
            <div style={{ textAlign: "center", padding: "40px" }}>
              <RefreshCw size={24} className="spin" style={{ margin: "0 auto 10px" }} />
              <p>Loading payment receipts...</p>
            </div>
          ) : receipts.length === 0 ? (
            <div className="empty-state glass" style={{ padding: "40px", textAlign: "center" }}>
              <FileCheck size={36} style={{ color: "var(--muted)", margin: "0 auto 12px" }} />
              <h3>No Payment Receipts Recorded Yet</h3>
              <p>Verified payments and contributions will automatically generate tamper-evident PDF receipts and dispatch them to the payer's email.</p>
            </div>
          ) : (
            <div className="table-responsive glass">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Receipt Number</th>
                    <th>Payer Name</th>
                    <th>Email Address</th>
                    <th>Amount (₹)</th>
                    <th>Purpose</th>
                    <th>Transaction Reference</th>
                    <th>Email Delivery</th>
                    <th>Payment Date (IST)</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r) => (
                    <tr key={r._id || r.receiptNumber}>
                      <td>
                        <strong style={{ color: "#991b1b" }}>{r.receiptNumber}</strong>
                        {r.applicationId && (
                          <div style={{ fontSize: "11px", color: "var(--muted)" }}>
                            App: {r.applicationId}
                          </div>
                        )}
                      </td>
                      <td><strong>{r.payerName}</strong></td>
                      <td>{r.payerEmail || "—"}</td>
                      <td style={{ color: "#0d6b61", fontWeight: 700 }}>
                        ₹{Number(r.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td>{r.paymentPurpose}</td>
                      <td>
                        <code style={{ fontSize: "11.5px" }}>{r.transactionId}</code>
                      </td>
                      <td>
                        <span className={`status-pill status-${r.emailStatus === "sent" ? "approved" : r.emailStatus === "failed" ? "rejected" : "pending"}`}>
                          {r.emailStatus === "sent" ? "Sent ✓" : r.emailStatus === "not_configured" ? "Pending SMTP" : r.emailStatus === "failed" ? "Failed" : "Pending"}
                        </span>
                        {r.emailAttempts > 0 && (
                          <small style={{ display: "block", fontSize: "10px", color: "var(--muted)" }}>
                            Attempts: {r.emailAttempts}
                          </small>
                        )}
                      </td>
                      <td style={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                        {formatIST(r.paidAt || r.createdAt, true)}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="button secondary small"
                            disabled={resendingReceipt === r.receiptNumber}
                            onClick={() => handleResendReceipt(r.receiptNumber, r.payerEmail)}
                            title="Resend official PDF receipt to email"
                          >
                            {resendingReceipt === r.receiptNumber ? (
                              <RefreshCw size={13} className="spin" />
                            ) : (
                              <Mail size={13} />
                            )}
                            <span>Resend</span>
                          </button>
                          <a
                            href={`/api/receipts/${encodeURIComponent(r.receiptNumber)}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="button icon-btn small"
                            title="Download Official PDF Receipt"
                          >
                            <Download size={13} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: INSPECT APPLICATION DETAILS */}
      {selectedApp && (
        <div className="modal-backdrop" onClick={() => setSelectedApp(null)}>
          <div className="modal-dialog glass" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "760px", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Application Details: {selectedApp.applicationId}</h3>
                <small style={{ color: "var(--muted)" }}>Submitted on {formatIST(selectedApp.submissionTimestamp || selectedApp.createdAt)}</small>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedApp(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: "grid", gap: "20px" }}>
              {/* Section 1: Personal Information */}
              <div className="detail-section glass" style={{ padding: "14px" }}>
                <h4 style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <User size={16} /> Personal Information
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", fontSize: "13px" }}>
                  <div><strong>Full Name:</strong> {selectedApp.personal?.fullName}</div>
                  <div><strong>Father / Spouse:</strong> {selectedApp.personal?.fatherOrSpouseName || selectedApp.personal?.fatherName || "—"}</div>
                  <div><strong>Gender:</strong> {selectedApp.personal?.gender}</div>
                  <div><strong>DOB:</strong> {selectedApp.personal?.dob ? formatIST(selectedApp.personal.dob, false) : "—"}</div>
                  <div><strong>Mobile / Phone:</strong> {selectedApp.personal?.mobile || selectedApp.personal?.phone}</div>
                  <div><strong>Email:</strong> {selectedApp.personal?.email || "—"}</div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <strong>Full Address:</strong> {[
                      selectedApp.personal?.houseNumber,
                      selectedApp.personal?.streetArea,
                      selectedApp.personal?.villageCity,
                      selectedApp.personal?.district,
                      selectedApp.personal?.state,
                      selectedApp.personal?.pinCode ? `PIN: ${selectedApp.personal.pinCode}` : (selectedApp.personal?.pincode ? `PIN: ${selectedApp.personal.pincode}` : "")
                    ].filter(Boolean).join(", ") || selectedApp.personal?.address || "—"}
                  </div>
                </div>
              </div>

              {/* Section 2: Employment Information */}
              <div className="detail-section glass" style={{ padding: "14px" }}>
                <h4 style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Briefcase size={16} /> Employment Information
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", fontSize: "13px" }}>
                  <div><strong>Designation:</strong> {selectedApp.employment?.designation}</div>
                  <div><strong>Department:</strong> {selectedApp.employment?.department}</div>
                  <div><strong>Employment Type:</strong> {selectedApp.employment?.employmentType}</div>
                  <div><strong>Date of Joining:</strong> {selectedApp.employment?.dateOfJoining || selectedApp.employment?.joiningDate ? formatIST(selectedApp.employment.dateOfJoining || selectedApp.employment.joiningDate, false) : "—"}</div>
                  <div><strong>Basic Monthly Salary:</strong> ₹{Number(selectedApp.employment?.monthlyBasicSalary ?? selectedApp.employment?.basicSalary ?? 0).toLocaleString("en-IN")}</div>
                  <div><strong>Dearness Allowance (DA):</strong> ₹{Number(selectedApp.employment?.dearnessAllowance ?? 0).toLocaleString("en-IN")}</div>
                </div>
              </div>

              {/* Section 3: EPFO Details */}
              <div className="detail-section glass" style={{ padding: "14px" }}>
                <h4 style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Landmark size={16} /> EPFO Account Information
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", fontSize: "13px" }}>
                  <div><strong>Existing UAN:</strong> {selectedApp.epfo?.uan || selectedApp.epfoDetails?.uan || (selectedApp.epfo?.hasUan === false ? "First-time Registration (No UAN)" : "Not Provided")}</div>
                  <div><strong>PF Member ID:</strong> {selectedApp.epfo?.pfMemberId || selectedApp.epfoDetails?.pfMemberId || "None"}</div>
                  <div><strong>EPF Membership Status:</strong> {selectedApp.epfo?.epfMembershipStatus || selectedApp.epfoDetails?.epfMembershipStatus || "—"}</div>
                  <div><strong>EPS (Pension Scheme):</strong> {selectedApp.epfo?.epsMembershipStatus || selectedApp.epfoDetails?.epsMembershipStatus || "—"}</div>
                  <div><strong>Previous Employer:</strong> {selectedApp.epfo?.previousEmployerName || selectedApp.epfoDetails?.previousEmployerName || "None"}</div>
                  <div><strong>Previous PF No:</strong> {selectedApp.epfo?.previousEmployerPf || selectedApp.epfoDetails?.previousEmployerPf || "None"}</div>
                </div>
              </div>

              {/* Section 4: Bank & KYC */}
              <div className="detail-section glass" style={{ padding: "14px" }}>
                <h4 style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <CreditCard size={16} /> Bank &amp; Statutory KYC Details
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", fontSize: "13px" }}>
                  <div><strong>Bank Name:</strong> {selectedApp.kyc?.bankName || selectedApp.bankAndKyc?.bankName || "—"}</div>
                  <div><strong>Account Holder:</strong> {selectedApp.kyc?.accountHolderName || selectedApp.bankAndKyc?.accountHolderName || "—"}</div>
                  <div><strong>IFSC Code:</strong> {selectedApp.kyc?.ifscCode || selectedApp.bankAndKyc?.ifscCode || "—"}</div>
                  <div><strong>Bank KYC:</strong> <span className={`status-pill status-${(selectedApp.kyc?.bankKycStatus || selectedApp.bankAndKyc?.bankKycStatus) === 'Verified' ? 'approved' : 'pending'}`}>{selectedApp.kyc?.bankKycStatus || selectedApp.bankAndKyc?.bankKycStatus || "Pending"}</span></div>
                  <div><strong>Aadhaar KYC:</strong> <span className={`status-pill status-${(selectedApp.kyc?.aadhaarKycStatus || selectedApp.bankAndKyc?.aadhaarKycStatus) === 'Verified' ? 'approved' : 'pending'}`}>{selectedApp.kyc?.aadhaarKycStatus || selectedApp.bankAndKyc?.aadhaarKycStatus || "Pending"}</span></div>
                  <div><strong>PAN KYC:</strong> <span className={`status-pill status-${(selectedApp.kyc?.panKycStatus || selectedApp.bankAndKyc?.panKycStatus) === 'Verified' ? 'approved' : 'pending'}`}>{selectedApp.kyc?.panKycStatus || selectedApp.bankAndKyc?.panKycStatus || "Pending"}</span></div>
                </div>
              </div>

              {/* Section 5: Uploaded Documents */}
              <div className="detail-section glass" style={{ padding: "14px" }}>
                <h4 style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <FileText size={16} /> Uploaded Verification Documents
                </h4>
                {Array.isArray(selectedApp.documents) && selectedApp.documents.length > 0 ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                    {selectedApp.documents.map((doc, idx) => (
                      <div key={idx} style={{ padding: "8px 12px", background: "rgba(255, 255, 255, 0.05)", borderRadius: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
                        <FileText size={14} />
                        <span style={{ fontSize: "12px" }}>{doc.name || doc.originalName || doc.filename || `Document #${idx + 1}`}</span>
                        {(doc.fileId || doc.filename) && (
                          <a href={`/api/files/${encodeURIComponent(doc.fileId || doc.filename)}`} target="_blank" rel="noopener noreferrer" className="button icon-btn small" title="Preview / Download Document">
                            <Eye size={12} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : selectedApp.documents && typeof selectedApp.documents === "object" && Object.keys(selectedApp.documents).length > 0 ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                    {Object.entries(selectedApp.documents).map(([key, doc]) => (
                      <div key={key} style={{ padding: "8px 12px", background: "rgba(255, 255, 255, 0.05)", borderRadius: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
                        <FileText size={14} />
                        <span style={{ fontSize: "12px", textTransform: "capitalize" }}>{key}: {doc?.originalName || doc?.name || "Uploaded File"}</span>
                        {(doc?.fileId || doc?.filename) && (
                          <a href={`/api/files/${encodeURIComponent(doc.fileId || doc.filename)}`} target="_blank" rel="noopener noreferrer" className="button icon-btn small" title="Preview / Download Document">
                            <Eye size={12} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--muted)" }}>No external document attachments uploaded.</p>
                )}
              </div>

              {/* Section 6: Payment Details */}
              {(selectedApp.paymentDetails?.amount > 0 || selectedApp.payment?.amount > 0) && (
                <div className="detail-section glass" style={{ padding: "14px" }}>
                  <h4 style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <DollarSign size={16} /> Registration Payment Record
                  </h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", fontSize: "13px" }}>
                    <div><strong>Amount Paid:</strong> ₹{selectedApp.payment?.amount || selectedApp.paymentDetails?.amount}</div>
                    <div><strong>Purpose:</strong> {selectedApp.payment?.purpose || selectedApp.paymentDetails?.purpose || "Authorised Service Fee"}</div>
                    <div><strong>Transaction / UTR:</strong> {selectedApp.payment?.transactionId || selectedApp.paymentDetails?.transactionId || selectedApp.paymentDetails?.utrNumber || "—"}</div>
                    <div><strong>Status:</strong> <span className={`status-pill status-${selectedApp.payment?.status || selectedApp.paymentDetails?.status}`}>{selectedApp.payment?.status || selectedApp.paymentDetails?.status}</span></div>
                  </div>
                </div>
              )}

              {/* Status Update Form */}
              <div className="detail-section glass" style={{ padding: "16px", border: "1px solid var(--primary)" }}>
                <h4 style={{ margin: "0 0 12px" }}>Update Application Review Status</h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "12px", alignItems: "center" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Decision Status:</label>
                    <select
                      value={actionStatus}
                      onChange={(e) => setActionStatus(e.target.value)}
                      style={{ width: "100%" }}
                    >
                      <option value="approved">Approved</option>
                      <option value="under_review">Under Review</option>
                      <option value="requires_correction">Requires Correction</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Admin Remarks / Notes:</label>
                    <input
                      type="text"
                      placeholder="Remarks, eligibility justification or instructions..."
                      value={actionRemarks}
                      onChange={(e) => setActionRemarks(e.target.value)}
                      style={{ width: "100%" }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "14px" }}>
                  <button type="button" className="button secondary" onClick={() => setSelectedApp(null)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    disabled={actionBusy}
                    onClick={() => handleUpdateStatus(selectedApp.applicationId)}
                  >
                    {actionBusy ? <RefreshCw size={14} className="spin" /> : <CheckCircle2 size={14} />}
                    <span>Save Review Decision</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: RECORD MONTHLY CONTRIBUTION */}
      {showAddContrib && (
        <div className="modal-backdrop" onClick={() => setShowAddContrib(false)}>
          <div className="modal-dialog glass" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "550px" }}>
            <div className="modal-header">
              <h3>Record Monthly PF Contribution</h3>
              <button type="button" className="icon-btn" onClick={() => setShowAddContrib(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddContribution}>
              <div className="modal-body" style={{ display: "grid", gap: "12px" }}>
                <div className="form-group">
                  <label>Employee ID / Application ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. AGNI-EPFO-2026-0001"
                    value={contribForm.employeeId}
                    onChange={(e) => setContribForm((p) => ({ ...p, employeeId: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Employee Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Employee Name"
                    value={contribForm.employeeName}
                    onChange={(e) => setContribForm((p) => ({ ...p, employeeName: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>UAN Number</label>
                  <input
                    type="text"
                    maxLength={12}
                    placeholder="12-digit UAN"
                    value={contribForm.uan}
                    onChange={(e) => setContribForm((p) => ({ ...p, uan: e.target.value }))}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div className="form-group">
                    <label>Wage Month *</label>
                    <select
                      value={contribForm.contributionMonth}
                      onChange={(e) => setContribForm((p) => ({ ...p, contributionMonth: e.target.value }))}
                    >
                      {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Wage Year *</label>
                    <input
                      type="number"
                      min={2020}
                      max={2030}
                      value={contribForm.contributionYear}
                      onChange={(e) => setContribForm((p) => ({ ...p, contributionYear: Number(e.target.value) }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>PF Wage (Basic + DA) (₹) *</label>
                  <input
                    type="number"
                    min={1000}
                    max={500000}
                    value={contribForm.pfWage}
                    onChange={(e) => setContribForm((p) => ({ ...p, pfWage: Number(e.target.value) }))}
                  />
                  <div style={{ fontSize: "11px", color: "var(--muted)", marginTop: "4px" }}>
                    Auto calculation: EE (12%): ₹{Math.round(contribForm.pfWage * 0.12)} · EPS (8.33%): ₹{Math.min(1250, Math.round(Math.min(contribForm.pfWage, 15000) * 0.0833))} · ER EPF (3.67%): ₹{Math.max(0, Math.round(contribForm.pfWage * 0.12) - Math.min(1250, Math.round(Math.min(contribForm.pfWage, 15000) * 0.0833)))}
                  </div>
                </div>
                <div className="form-group">
                  <label>Challan Reference / ECR No.</label>
                  <input
                    type="text"
                    placeholder="e.g. ECR-2026-CHAL-0982"
                    value={contribForm.challanReference}
                    onChange={(e) => setContribForm((p) => ({ ...p, challanReference: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Admin Remarks</label>
                  <input
                    type="text"
                    placeholder="Optional notes or payroll reference"
                    value={contribForm.adminRemarks}
                    onChange={(e) => setContribForm((p) => ({ ...p, adminRemarks: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer" style={{ display: "flex", justifyContent: "flex-end", gap: "10px", padding: "16px" }}>
                <button type="button" className="button secondary" onClick={() => setShowAddContrib(false)}>
                  Cancel
                </button>
                <button type="submit" className="button primary" disabled={contribSubmitting}>
                  {contribSubmitting ? <RefreshCw size={14} className="spin" /> : <CheckCircle2 size={14} />}
                  <span>Save PF Record</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default EpfoModule;
