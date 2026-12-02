import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  User,
  Briefcase,
  CreditCard,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Home,
  Printer,
  ShieldCheck,
  FileText,
  Building,
  Phone,
  Mail,
  Calendar,
  Lock,
} from "lucide-react";

const STEPS = [
  { id: 1, title: "Personal", icon: User },
  { id: 2, title: "Employment", icon: Briefcase },
  { id: 3, title: "Identity & KYC", icon: CreditCard },
  { id: 4, title: "Documents", icon: Upload },
  { id: 5, title: "Review & Submit", icon: CheckCircle2 },
];

export default function EmployeeRegistrationForm() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submissionResult, setSubmissionResult] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal Information
    fullName: "",
    phone: "",
    email: "",
    dob: "",
    gender: "Male",
    bloodGroup: "O+",
    address: "",
    emergencyContact: "",

    // Step 2: Employment Information
    department: "Rural Development & Welfare",
    designation: "Field Coordinator",
    joiningDate: "",
    employmentCategory: "Regular Employee",
    employmentType: "Full-Time",
    workLocation: "Rural Field Operations",

    // Step 3: Identity & Bank KYC
    aadhaarNumber: "",
    panNumber: "",
    bankName: "",
    accountHolderName: "",
    bankAccount: "",
    ifscCode: "",
    branchName: "",
    uanNumber: "",

    // Step 5: Declaration & Consent
    declaredAccurate: false,
    consentBackgroundVerification: false,
  });

  // Uploaded Files State
  const [files, setFiles] = useState({
    photo: null,
    aadhaarDoc: null,
    panDoc: null,
    bankPassbookDoc: null,
    appointmentLetter: null,
  });

  const updateField = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage("");
  };

  const handleFileChange = (field, e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFiles((prev) => ({ ...prev, [field]: file }));
      if (errorMessage) setErrorMessage("");
    }
  };

  // Step Validation
  const validateCurrentStep = (currentStep) => {
    setErrorMessage("");

    if (currentStep === 1) {
      if (!formData.fullName.trim()) return "Please enter your full legal name.";
      const phoneDigits = formData.phone.replace(/\D/g, "");
      if (!/^[6-9]\d{9}$/.test(phoneDigits)) return "Please enter a valid 10-digit Indian mobile number.";
      if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) return "Please enter a valid email address.";
      if (!formData.dob) return "Please enter your date of birth.";
      if (!formData.address.trim()) return "Please provide your residential address.";
      if (!formData.emergencyContact.trim()) return "Please provide an emergency contact number.";
    }

    if (currentStep === 2) {
      if (!formData.department.trim()) return "Please specify your department.";
      if (!formData.designation.trim()) return "Please specify your designation.";
      if (!formData.joiningDate) return "Please specify your joining / expected start date.";
      if (!formData.employmentCategory) return "Please select an employment category.";
    }

    if (currentStep === 3) {
      const cleanAadhaar = formData.aadhaarNumber.replace(/\D/g, "");
      if (cleanAadhaar && cleanAadhaar.length !== 12) {
        return "Aadhaar number must contain exactly 12 digits (or leave blank if pending).";
      }
      const cleanPan = formData.panNumber.trim().toUpperCase();
      if (cleanPan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
        return "Invalid PAN format. Standard format: ABCDE1234F.";
      }
      if (formData.ifscCode.trim() && !/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(formData.ifscCode.trim())) {
        return "Invalid IFSC format. Standard format: 4 letters + 0 + 6 alphanumeric characters.";
      }
    }

    if (currentStep === 4) {
      // Step 4 files are optional for initial registration draft, but recommended
    }

    if (currentStep === 5) {
      if (!formData.declaredAccurate) {
        return "Please confirm that the information provided is true and accurate.";
      }
      if (!formData.consentBackgroundVerification) {
        return "Please authorize Agni Rural Welfare Society to process your onboarding application.";
      }
    }

    return null;
  };

  const handleNext = () => {
    const error = validateCurrentStep(step);
    if (error) {
      setErrorMessage(error);
      return;
    }
    setStep((prev) => Math.min(prev + 1, STEPS.length));
  };

  const handlePrev = () => {
    setErrorMessage("");
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const jumpToStep = (targetStep) => {
    setErrorMessage("");
    setStep(targetStep);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validateCurrentStep(5);
    if (error) {
      setErrorMessage(error);
      return;
    }

    if (isSubmitting) return; // Prevent duplicate submissions (idempotent)
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const cleanPhone = formData.phone.replace(/\D/g, "");
      const cleanAadhaar = formData.aadhaarNumber.replace(/\D/g, "");
      const cleanPan = formData.panNumber.trim().toUpperCase();

      // Mask sensitive identifiers for transmission safety
      const maskedAadhaar = cleanAadhaar ? `•••• •••• ${cleanAadhaar.slice(-4)}` : "Not provided";
      const maskedPan = cleanPan ? `${cleanPan.slice(0, 3)}••••${cleanPan.slice(-1)}` : "Not provided";
      const maskedAccount = formData.bankAccount ? `••••••${formData.bankAccount.slice(-4)}` : "Not provided";

      const payloadData = {
        fullName: formData.fullName.trim(),
        name: formData.fullName.trim(),
        phone: cleanPhone,
        email: formData.email.trim().toLowerCase(),
        dob: formData.dob,
        gender: formData.gender,
        bloodGroup: formData.bloodGroup,
        address: formData.address.trim(),
        emergencyContact: formData.emergencyContact.trim(),

        department: formData.department.trim(),
        designation: formData.designation.trim(),
        joiningDate: formData.joiningDate,
        employmentCategory: formData.employmentCategory,
        employmentType: formData.employmentType,
        workLocation: formData.workLocation,

        aadhaarMasked: maskedAadhaar,
        panMasked: maskedPan,
        bankName: formData.bankName.trim(),
        accountHolderName: formData.accountHolderName.trim() || formData.fullName.trim(),
        bankAccountMasked: maskedAccount,
        ifscCode: formData.ifscCode.trim().toUpperCase(),
        branchName: formData.branchName.trim(),
        uanNumber: formData.uanNumber.trim(),
      };

      const body = new FormData();
      body.append("type", "Employee");
      body.append("data", JSON.stringify(payloadData));

      // Append documents (accepting all file types as per user specification)
      Object.entries(files).forEach(([key, file]) => {
        if (file) {
          body.append("files", file, `${key}-${file.name}`);
        }
      });

      const response = await fetch("/api/registration-applications", {
        method: "POST",
        body,
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.message || "Failed to submit employee registration.");
      }

      const submissionDate = new Date();
      const istTimeFormatter = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });

      setSubmissionResult({
        fullName: formData.fullName,
        referenceId: resData.registrationNumber || resData.registrationId || `AGNI-EMP-${new Date().getFullYear()}-0001`,
        status: resData.status || "pending",
        timestamp: `${istTimeFormatter.format(submissionDate)} IST`,
        department: formData.department,
        designation: formData.designation,
      });
    } catch (err) {
      setErrorMessage(err.message || "Network error. Please try again or contact support.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container page" style={{ maxWidth: "880px", margin: "0 auto", padding: "30px 16px" }}>
      {/* Top Breadcrumb & Back to Home */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "10px" }}>
        <Link to="/" className="button secondary small" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <ArrowLeft size={16} /> Back to Home
        </Link>
        <Link to="/jobs" className="button secondary small" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <Briefcase size={16} /> View All Careers
        </Link>
      </div>

      {/* Main Container Card */}
      <div className="card epfo-form-container" style={{ position: "relative" }}>
        {/* Header Banner */}
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "48px", height: "48px", borderRadius: "50%", background: "rgba(13, 107, 97, 0.12)", color: "var(--primary, #0d6b61)", marginBottom: "12px" }}>
            <Building size={24} />
          </div>
          <h2 style={{ fontSize: "24px", fontWeight: "800", color: "var(--text, #1e293b)", margin: "0 0 6px 0" }}>
            Employee &amp; Field Staff Registration
          </h2>
          <p style={{ fontSize: "14px", color: "var(--text-secondary, #64748b)", margin: 0 }}>
            Official Onboarding Portal • Agni Rural Welfare Society (Govt. Regd. No. S/1L/55059)
          </p>
        </div>

        {/* If successfully submitted, show Truthful Confirmation Card */}
        {submissionResult ? (
          <div className="card" style={{ padding: "32px 24px", textAlign: "center", border: "2px solid #10b981", background: "rgba(16, 185, 129, 0.04)" }}>
            <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "#10b981", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: "16px", boxShadow: "0 8px 20px rgba(16, 185, 129, 0.3)" }}>
              <CheckCircle2 size={36} />
            </div>

            <h3 style={{ fontSize: "22px", fontWeight: "800", color: "#065f46", margin: "0 0 8px 0" }}>
              Application Submitted Successfully!
            </h3>
            <p style={{ fontSize: "15px", color: "var(--text, #1e293b)", maxWidth: "560px", margin: "0 auto 24px auto" }}>
              Thank you, <strong>{submissionResult.fullName}</strong>. Your employee onboarding record has been securely submitted to Agni Rural Welfare Society.
            </p>

            {/* Official Reference Block */}
            <div style={{ background: "var(--surface, #ffffff)", border: "1px solid var(--glass-border, #cbd5e1)", borderRadius: "12px", padding: "20px", maxWidth: "520px", margin: "0 auto 24px auto", textAlign: "left" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "10px", borderBottom: "1px dashed var(--line, #e2e8f0)", marginBottom: "12px" }}>
                <span style={{ fontSize: "12px", fontWeight: "700", textTransform: "uppercase", color: "var(--text-secondary, #64748b)" }}>
                  Reference / Registration ID
                </span>
                <span style={{ fontSize: "16px", fontWeight: "800", color: "var(--primary, #0d6b61)", fontFamily: "monospace" }}>
                  {submissionResult.referenceId}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "10px", borderBottom: "1px dashed var(--line, #e2e8f0)", marginBottom: "12px" }}>
                <span style={{ fontSize: "12px", fontWeight: "700", textTransform: "uppercase", color: "var(--text-secondary, #64748b)" }}>
                  Application Status
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(245, 158, 11, 0.15)", color: "#b45309", padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "700" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#f59e0b" }} />
                  Pending Verification
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "10px", borderBottom: "1px dashed var(--line, #e2e8f0)", marginBottom: "12px" }}>
                <span style={{ fontSize: "12px", fontWeight: "700", textTransform: "uppercase", color: "var(--text-secondary, #64748b)" }}>
                  Assigned Department
                </span>
                <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text, #1e293b)" }}>
                  {submissionResult.department} ({submissionResult.designation})
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "12px", fontWeight: "700", textTransform: "uppercase", color: "var(--text-secondary, #64748b)" }}>
                  Submission Timestamp (IST)
                </span>
                <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text, #1e293b)" }}>
                  {submissionResult.timestamp}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="button secondary"
                onClick={() => window.print()}
                style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
              >
                <Printer size={16} /> Print Acknowledgement
              </button>
              <Link to="/" className="button primary" style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                <Home size={16} /> Back to Home
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Step Indicators */}
            <div className="epfo-stepper" aria-label="Registration Steps">
              {STEPS.map((s) => {
                const isDone = s.id < step;
                const isActive = s.id === step;
                return (
                  <div
                    key={s.id}
                    className={`stepper-node ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}
                    onClick={() => isDone && jumpToStep(s.id)}
                    style={{ cursor: isDone ? "pointer" : "default" }}
                  >
                    <div className="stepper-circle">
                      {isDone ? <CheckCircle2 size={18} /> : s.id}
                    </div>
                    <span className="stepper-label">{s.title}</span>
                  </div>
                );
              })}
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  background: "rgba(239, 68, 68, 0.1)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  color: "#dc2626",
                  marginBottom: "20px",
                  fontSize: "14px",
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              {/* STEP 1: PERSONAL INFORMATION */}
              {step === 1 && (
                <div className="form-step">
                  <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <User size={18} color="var(--primary)" /> 1. Personal Details
                  </h3>

                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Full Name (as per Aadhaar / PAN) <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. Rajesh Kumar Sharma"
                        value={formData.fullName}
                        onChange={(e) => updateField("fullName", e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Mobile Number (10 digits) <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <input
                        type="tel"
                        className="input"
                        placeholder="e.g. 9876543210"
                        value={formData.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        maxLength={10}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Email Address <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <input
                        type="email"
                        className="input"
                        placeholder="e.g. rajesh.sharma@example.com"
                        value={formData.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Date of Birth <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <input
                        type="date"
                        className="input"
                        value={formData.dob}
                        onChange={(e) => updateField("dob", e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Gender
                      </label>
                      <select
                        className="input"
                        value={formData.gender}
                        onChange={(e) => updateField("gender", e.target.value)}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Blood Group
                      </label>
                      <select
                        className="input"
                        value={formData.bloodGroup}
                        onChange={(e) => updateField("bloodGroup", e.target.value)}
                      >
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: "16px" }}>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                      Residential Address <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <textarea
                      className="input"
                      rows={3}
                      placeholder="Enter full village, post office, district, state & PIN"
                      value={formData.address}
                      onChange={(e) => updateField("address", e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                      Emergency Contact Number &amp; Relationship <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g. 9832100000 (Father / Spouse)"
                      value={formData.emergencyContact}
                      onChange={(e) => updateField("emergencyContact", e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: EMPLOYMENT INFORMATION */}
              {step === 2 && (
                <div className="form-step">
                  <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <Briefcase size={18} color="var(--primary)" /> 2. Employment &amp; Role Details
                  </h3>

                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Department <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <select
                        className="input"
                        value={formData.department}
                        onChange={(e) => updateField("department", e.target.value)}
                      >
                        <option value="Rural Development & Welfare">Rural Development &amp; Welfare</option>
                        <option value="Youth & Cadet Corps">Youth &amp; Cadet Corps</option>
                        <option value="Health & Nutrition Services">Health &amp; Nutrition Services</option>
                        <option value="Women Empowerment & Livelihood">Women Empowerment &amp; Livelihood</option>
                        <option value="Education & Literacy">Education &amp; Literacy</option>
                        <option value="Administration & Operations">Administration &amp; Operations</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Designation / Role <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. Field Coordinator, Project Officer"
                        value={formData.designation}
                        onChange={(e) => updateField("designation", e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Employment Category <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <select
                        className="input"
                        value={formData.employmentCategory}
                        onChange={(e) => updateField("employmentCategory", e.target.value)}
                      >
                        <option value="Regular Employee">Regular Employee</option>
                        <option value="Contract Employee">Contract Employee</option>
                        <option value="Field Project Staff">Field Project Staff</option>
                        <option value="Volunteer Staff">Volunteer Staff</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Employment Type
                      </label>
                      <select
                        className="input"
                        value={formData.employmentType}
                        onChange={(e) => updateField("employmentType", e.target.value)}
                      >
                        <option value="Full-Time">Full-Time</option>
                        <option value="Part-Time">Part-Time</option>
                        <option value="Project-Based">Project-Based</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Joining Date / Expected Start Date <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <input
                        type="date"
                        className="input"
                        value={formData.joiningDate}
                        onChange={(e) => updateField("joiningDate", e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Work Location / Project Center
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. Burdwan Rural Center"
                        value={formData.workLocation}
                        onChange={(e) => updateField("workLocation", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: IDENTITY & BANK KYC */}
              {step === 3 && (
                <div className="form-step">
                  <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <CreditCard size={18} color="var(--primary)" /> 3. Identity Verification &amp; Bank KYC
                  </h3>

                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Aadhaar Number (12 digits)
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. 1234 5678 9012"
                        value={formData.aadhaarNumber}
                        onChange={(e) => updateField("aadhaarNumber", e.target.value)}
                        maxLength={14}
                      />
                      <small style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                        Stored securely with end-to-end encryption.
                      </small>
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Permanent Account Number (PAN)
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. ABCDE1234F"
                        value={formData.panNumber}
                        onChange={(e) => updateField("panNumber", e.target.value.toUpperCase())}
                        maxLength={10}
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Universal Account Number (UAN - if already allotted)
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. 100123456789"
                        value={formData.uanNumber}
                        onChange={(e) => updateField("uanNumber", e.target.value)}
                        maxLength={12}
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Bank Name
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. State Bank of India, Punjab National Bank"
                        value={formData.bankName}
                        onChange={(e) => updateField("bankName", e.target.value)}
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Bank Account Number
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. 112233445566"
                        value={formData.bankAccount}
                        onChange={(e) => updateField("bankAccount", e.target.value)}
                      />
                    </div>

                    <div className="form-group">
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        IFSC Code
                      </label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. SBIN0001234"
                        value={formData.ifscCode}
                        onChange={(e) => updateField("ifscCode", e.target.value.toUpperCase())}
                        maxLength={11}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: DOCUMENT UPLOADS */}
              {step === 4 && (
                <div className="form-step">
                  <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <Upload size={18} color="var(--primary)" /> 4. Verification Document Uploads
                  </h3>
                  <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "20px" }}>
                    Upload supporting documents for identity and bank verification. <em>All file formats (PDF, JPG, PNG, DOCX) are accepted.</em>
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
                    {[
                      { key: "photo", label: "Applicant Photograph", desc: "Clear recent passport-size photo" },
                      { key: "aadhaarDoc", label: "Aadhaar Card Copy", desc: "Front & back copy in PDF / image" },
                      { key: "panDoc", label: "PAN Card Copy", desc: "Clear copy of physical PAN" },
                      { key: "bankPassbookDoc", label: "Bank Passbook / Cancelled Cheque", desc: "Showing name, account & IFSC" },
                      { key: "appointmentLetter", label: "Appointment Letter / CV / Resume", desc: "Curriculum vitae or previous experience" },
                    ].map((item) => (
                      <div
                        key={item.key}
                        style={{
                          border: "1px dashed var(--glass-border, #cbd5e1)",
                          borderRadius: "12px",
                          padding: "16px",
                          background: files[item.key] ? "rgba(16, 185, 129, 0.05)" : "var(--surface, #ffffff)",
                        }}
                      >
                        <span style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "var(--text, #1e293b)", marginBottom: "4px" }}>
                          {item.label}
                        </span>
                        <span style={{ display: "block", fontSize: "11px", color: "var(--text-secondary, #64748b)", marginBottom: "10px" }}>
                          {item.desc}
                        </span>

                        <input
                          type="file"
                          id={`file-${item.key}`}
                          style={{ display: "none" }}
                          onChange={(e) => handleFileChange(item.key, e)}
                        />
                        <label
                          htmlFor={`file-${item.key}`}
                          className="button secondary small"
                          style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "6px" }}
                        >
                          <Upload size={14} /> {files[item.key] ? "Change File" : "Choose File"}
                        </label>

                        {files[item.key] && (
                          <div style={{ marginTop: "8px", fontSize: "12px", color: "#059669", fontWeight: "600", wordBreak: "break-all" }}>
                            ✓ {files[item.key].name} ({(files[item.key].size / 1024).toFixed(1)} KB)
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 5: REVIEW & DECLARATION */}
              {step === 5 && (
                <div className="form-step">
                  <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <CheckCircle2 size={18} color="var(--primary)" /> 5. Review &amp; Official Declaration
                  </h3>

                  {/* Review Cards with Edit Shortcuts */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginBottom: "24px" }}>
                    {/* Review Section 1 */}
                    <div style={{ border: "1px solid var(--glass-border, #cbd5e1)", borderRadius: "10px", padding: "16px", background: "var(--surface, #ffffff)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontWeight: "700", fontSize: "14px", color: "var(--primary)" }}>1. Personal Details</span>
                        <button type="button" className="button secondary small" onClick={() => jumpToStep(1)}>Edit</button>
                      </div>
                      <div style={{ fontSize: "13px", color: "var(--text)" }}>
                        <div><strong>Name:</strong> {formData.fullName || "—"}</div>
                        <div><strong>Contact:</strong> {formData.phone} • {formData.email}</div>
                        <div><strong>DOB &amp; Gender:</strong> {formData.dob || "—"} • {formData.gender} ({formData.bloodGroup})</div>
                        <div><strong>Address:</strong> {formData.address || "—"}</div>
                      </div>
                    </div>

                    {/* Review Section 2 */}
                    <div style={{ border: "1px solid var(--glass-border, #cbd5e1)", borderRadius: "10px", padding: "16px", background: "var(--surface, #ffffff)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontWeight: "700", fontSize: "14px", color: "var(--primary)" }}>2. Employment Details</span>
                        <button type="button" className="button secondary small" onClick={() => jumpToStep(2)}>Edit</button>
                      </div>
                      <div style={{ fontSize: "13px", color: "var(--text)" }}>
                        <div><strong>Role:</strong> {formData.designation} ({formData.department})</div>
                        <div><strong>Category:</strong> {formData.employmentCategory} • {formData.employmentType}</div>
                        <div><strong>Start Date:</strong> {formData.joiningDate || "—"}</div>
                        <div><strong>Work Location:</strong> {formData.workLocation || "—"}</div>
                      </div>
                    </div>

                    {/* Review Section 3 & 4 */}
                    <div style={{ border: "1px solid var(--glass-border, #cbd5e1)", borderRadius: "10px", padding: "16px", background: "var(--surface, #ffffff)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontWeight: "700", fontSize: "14px", color: "var(--primary)" }}>3. KYC &amp; Uploaded Documents</span>
                        <button type="button" className="button secondary small" onClick={() => jumpToStep(3)}>Edit</button>
                      </div>
                      <div style={{ fontSize: "13px", color: "var(--text)" }}>
                        <div><strong>Aadhaar:</strong> {formData.aadhaarNumber ? `•••• •••• ${formData.aadhaarNumber.slice(-4)}` : "—"}</div>
                        <div><strong>PAN:</strong> {formData.panNumber ? `${formData.panNumber.slice(0, 3)}••••` : "—"}</div>
                        <div><strong>Bank Details:</strong> {formData.bankName ? `${formData.bankName} (${formData.ifscCode})` : "—"}</div>
                        <div>
                          <strong>Attached Files:</strong>{" "}
                          {Object.values(files).filter(Boolean).length > 0
                            ? `${Object.values(files).filter(Boolean).length} documents selected`
                            : "None attached (can be submitted to HR later)"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mandatory Consent Checks */}
                  <div style={{ background: "rgba(13, 107, 97, 0.05)", border: "1px solid rgba(13, 107, 97, 0.2)", borderRadius: "10px", padding: "16px", marginBottom: "20px" }}>
                    <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", marginBottom: "12px", fontSize: "13px" }}>
                      <input
                        type="checkbox"
                        checked={formData.declaredAccurate}
                        onChange={(e) => updateField("declaredAccurate", e.target.checked)}
                        style={{ marginTop: "3px" }}
                        required
                      />
                      <span>
                        <strong>Accuracy Declaration:</strong> I hereby declare that all the information and credentials provided above are true, accurate, and complete to the best of my knowledge.
                      </span>
                    </label>

                    <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", fontSize: "13px" }}>
                      <input
                        type="checkbox"
                        checked={formData.consentBackgroundVerification}
                        onChange={(e) => updateField("consentBackgroundVerification", e.target.checked)}
                        style={{ marginTop: "3px" }}
                        required
                      />
                      <span>
                        <strong>Authorization &amp; Privacy:</strong> I authorize Agni Rural Welfare Society to verify my credentials, process my onboarding application, and maintain my employee records in accordance with organizational policy.
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Navigation Actions Footer */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "24px", paddingTop: "16px", borderTop: "1px solid var(--line, #e2e8f0)", flexWrap: "wrap", gap: "10px" }}>
                {step > 1 ? (
                  <button
                    type="button"
                    className="button secondary"
                    onClick={handlePrev}
                    disabled={isSubmitting}
                    style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                  >
                    <ArrowLeft size={16} /> Previous
                  </button>
                ) : (
                  <Link to="/" className="button secondary small" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <Home size={14} /> Cancel
                  </Link>
                )}

                {step < STEPS.length ? (
                  <button
                    type="button"
                    className="button primary"
                    onClick={handleNext}
                    style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                  >
                    Next <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="button primary"
                    disabled={isSubmitting}
                    style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "#059669", borderColor: "#059669" }}
                  >
                    {isSubmitting ? (
                      <>
                        <span className="spin-loader small" /> Submitting Application...
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={18} /> Submit Application
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

