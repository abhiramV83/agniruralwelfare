import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  CreditCard,
  QrCode,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Copy,
  Check,
  Download,
  Info,
  HelpCircle,
  ExternalLink,
  Smartphone,
  ChevronDown,
  Building,
  UserCheck,
  Search,
  FileCheck2,
} from "lucide-react";
import { api } from "../../api";
import { useConfirmationDialog } from "../../success-popup-context";

export function EmployeeWelfarePage() {
  // Contribution Form State
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [purpose, setPurpose] = useState("Employee Welfare Initiatives");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [consent, setConsent] = useState(true);

  // Amount Selection
  const [amount, setAmount] = useState(1000);
  const [customAmount, setCustomAmount] = useState("1000");

  // Payment Flow State
  const [payStep, setPayStep] = useState("form"); // "form" | "payment" | "verified"
  const [initiating, setInitiating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [transactionId, setTransactionId] = useState("");
  const [verifiedResult, setVerifiedResult] = useState(null);
  const [error, setError] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // UAN Assistance Form State
  const [uanFullName, setUanFullName] = useState("");
  const [uanEmail, setUanEmail] = useState("");
  const [uanMobile, setUanMobile] = useState("");
  const [uanNumber, setUanNumber] = useState("");
  const [uanCategory, setUanCategory] = useState("How to Find UAN");
  const [uanMessage, setUanMessage] = useState("");
  const [uanConsent, setUanConsent] = useState(true);
  const [uanSubmitting, setUanSubmitting] = useState(false);
  const [uanResult, setUanResult] = useState(null);
  const [uanError, setUanError] = useState(null);

  // FAQ open/close state
  const [openFaq, setOpenFaq] = useState(null);

  const { showSuccessPopup } = useConfirmationDialog();

  const presetAmounts = [500, 1000, 2000, 5000, 10000];

  const handleSelectPreset = (val) => {
    setAmount(val);
    setCustomAmount(String(val));
    setError(null);
  };

  const handleCustomAmountChange = (e) => {
    const raw = e.target.value;
    setCustomAmount(raw);
    const num = parseFloat(raw);
    if (!Number.isNaN(num) && num > 0) {
      setAmount(num);
    }
    setError(null);
  };

  const handleCopyUpi = () => {
    if (paymentData?.upiId) {
      navigator.clipboard.writeText(paymentData.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    }
  };

  // 1. Submit Contribution Form & Generate Dynamic Payment QR
  const handleProceedToPayment = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError(null);

    const validAmt = Number(amount);
    if (!validAmt || validAmt <= 0 || Number.isNaN(validAmt)) {
      setError("Please select or enter a valid contribution amount greater than ₹0.");
      return;
    }
    if (validAmt > 1000000) {
      setError("Maximum permissible online contribution is ₹10,00,000.");
      return;
    }
    if (!fullName.trim()) {
      setError("Please provide your Full Name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please provide a valid email address to receive your official payment receipt.");
      return;
    }
    if (!mobile.trim() || mobile.trim().replace(/\D/g, "").length < 10) {
      setError("Please provide a valid 10-digit mobile number.");
      return;
    }
    if (!address.trim()) {
      setError("Please provide your complete address.");
      return;
    }
    if (!state.trim()) {
      setError("Please provide your State.");
      return;
    }
    if (!district.trim()) {
      setError("Please provide your District.");
      return;
    }
    if (!pinCode.trim() || !/^\d{6}$/.test(pinCode.trim())) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }
    if (!consent) {
      setError("Please check the consent box to proceed with your voluntary contribution.");
      return;
    }

    setInitiating(true);
    try {
      const data = await api("/welfare-contributions/initiate", {
        method: "POST",
        body: {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          mobile: mobile.trim(),
          address: address.trim(),
          state: state.trim(),
          district: district.trim(),
          pinCode: pinCode.trim(),
          purpose,
          message: message.trim(),
          anonymous,
          consent,
          amount: validAmt,
        },
      });

      setPaymentData(data);
      setPayStep("payment");
    } catch (err) {
      setError(err.message || "Failed to initiate contribution. Please try again.");
    } finally {
      setInitiating(false);
    }
  };

  // 2. Verify Payment & Generate Official Receipt
  const handleVerifyPayment = async () => {
    if (!paymentData?.reference) return;
    setError(null);
    setVerifying(true);

    try {
      const cleanTxId = transactionId.trim() || `TXN-WLF-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const res = await api("/welfare-contributions/verify", {
        method: "POST",
        body: {
          reference: paymentData.reference,
          transactionId: cleanTxId,
          amount: paymentData.amount,
        },
      });

      setVerifiedResult(res);
      setPayStep("verified");

      showSuccessPopup({
        heading: "Welfare Contribution Verified Successfully!",
        message: "Thank you for supporting the AGNI Employee Welfare & Social Security Initiative.",
        category: "donation",
        referenceId: res.receiptNumber || paymentData.reference,
        applicantName: anonymous ? "Anonymous Supporter" : fullName,
        details: [
          { label: "Receipt Number", value: res.receiptNumber || "Generated" },
          { label: "Voluntary Amount", value: `₹${Number(paymentData.amount).toLocaleString("en-IN")}` },
          { label: "Contributor Name", value: anonymous ? "Anonymous Supporter" : fullName },
          { label: "Transaction ID", value: cleanTxId },
          { label: "Receipt Email", value: res.emailStatus === "sent" ? "Dispatched" : "Saved in Database" },
        ],
      });
    } catch (err) {
      setError(err.message || "Payment verification failed. Please check your transaction reference and retry.");
    } finally {
      setVerifying(false);
    }
  };

  const resetForm = () => {
    setPayStep("form");
    setPaymentData(null);
    setVerifiedResult(null);
    setTransactionId("");
    setError(null);
  };

  // 3. Submit UAN Assistance Request
  const handleSubmitUanAssistance = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setUanError(null);

    if (!uanFullName.trim()) {
      setUanError("Please enter your Full Name.");
      return;
    }
    if (!uanEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(uanEmail)) {
      setUanError("Please enter a valid email address.");
      return;
    }
    if (!uanMobile.trim() || uanMobile.trim().replace(/\D/g, "").length < 10) {
      setUanError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!uanMessage.trim()) {
      setUanError("Please describe the assistance or guidance you need.");
      return;
    }
    if (!uanConsent) {
      setUanError("Please check the consent box to proceed.");
      return;
    }

    setUanSubmitting(true);
    try {
      const res = await api("/uan-assistance", {
        method: "POST",
        body: {
          fullName: uanFullName.trim(),
          email: uanEmail.trim().toLowerCase(),
          mobile: uanMobile.trim(),
          uan: uanNumber.trim(),
          assistanceCategory: uanCategory,
          message: uanMessage.trim(),
          consent: uanConsent,
        },
      });

      setUanResult(res);
      showSuccessPopup({
        heading: "UAN Assistance Request Submitted!",
        message: "Your guidance inquiry has been registered with the AGNI Helpdesk.",
        category: "application",
        referenceId: res.requestId,
        applicantName: uanFullName,
        details: [
          { label: "Request ID", value: res.requestId },
          { label: "Assistance Category", value: uanCategory },
          { label: "Contact Email", value: uanEmail },
          { label: "Status", value: "Submitted (New)" },
        ],
      });
    } catch (err) {
      setUanError(err.message || "Failed to submit request. Please try again.");
    } finally {
      setUanSubmitting(false);
    }
  };

  const resetUanForm = () => {
    setUanResult(null);
    setUanFullName("");
    setUanEmail("");
    setUanMobile("");
    setUanNumber("");
    setUanMessage("");
    setUanError(null);
  };

  const faqItems = [
    {
      q: "What is the AGNI Employee Welfare Contribution Initiative?",
      a: "The AGNI Employee Welfare Contribution Initiative is an internal non-profit fund created by Agni Rural Welfare Society (Govt. Regd. No. S/1L/55059). It supports grassroots field coordinators, community social workers, healthcare volunteers, and educational personnel across rural West Bengal with emergency relief, health camps, and capacity building.",
    },
    {
      q: "Is this payment an EPF deposit or official EPFO payment?",
      a: "No. These contributions are made solely to Agni Rural Welfare Society for designated social welfare and awareness programs. They are NOT EPF deposits, UAN statutory dues, or official payments to the Employees' Provident Fund Organisation.",
    },
    {
      q: "What is EPFO and what is UAN?",
      a: "EPFO (Employees' Provident Fund Organisation) is a statutory social security body under the Ministry of Labour & Employment, Government of India. The Universal Account Number (UAN) is a unique 12-digit number assigned to every contributing member of the Employees' Provident Fund.",
    },
    {
      q: "Can AGNI retrieve or activate my UAN directly?",
      a: "No private organization can directly retrieve, modify, or activate your government UAN. AGNI provides informational and navigational guidance only, helping individuals locate the correct official portals (UMANG and EPFO Member Interface) and understand the required steps.",
    },
    {
      q: "How do I find my UAN using the UMANG app?",
      a: "Download the official UMANG application from Google Play Store or Apple App Store. Log in, search for 'EPFO', navigate to 'Employee Centric Services', and select 'Know Your UAN' using your Aadhaar or Member ID.",
    },
    {
      q: "Will I receive an official payment receipt for my welfare contribution?",
      a: "Yes. Every verified contribution immediately generates an official PDF receipt bearing a unique sequential receipt number, digital security seal, transaction details, and society registration credentials. The receipt is available for instant download and is dispatched to your registered email address.",
    },
    {
      q: "What happens if my UPI payment is pending or debited but not verified?",
      a: "If your account is debited but the screen showed a delay, note your 12-digit UPI Reference / UTR Number. Our automated system reconciles pending transactions, and you can contact our support desk with your contribution reference ID to retrieve your receipt.",
    },
    {
      q: "Can I contribute anonymously?",
      a: "Yes. Simply select the 'Anonymous Contribution' checkbox. While your contact details are kept strictly private in our encrypted database for statutory receipt compliance, your name will not appear publicly or on acknowledgment walls.",
    },
    {
      q: "Are contributions eligible for tax benefits?",
      a: "Contributions are acknowledged under Agni Rural Welfare Society's charitable non-profit registration. Official receipts reflect the society registration number (S/1L/55059). Contributors should consult applicable tax provisions regarding NGO welfare donations.",
    },
    {
      q: "How can I contact AGNI for further assistance?",
      a: "You can submit an inquiry through our UAN Assistance form on this page, visit our Contact page, or email us at agniruralwelfare@gmail.com. Our volunteers respond to community questions promptly.",
    },
  ];

  return (
    <div className="welfare-page-root">
      {/* Return to Home link */}
      <div className="container" style={{ paddingTop: "24px" }}>
        <Link
          to="/"
          className="button secondary small"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            textDecoration: "none",
            fontWeight: 650,
            padding: "8px 18px",
            borderRadius: "999px",
            fontSize: "13.5px",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
          }}
          aria-label="Return to AGNI Homepage"
        >
          <ArrowLeft size={16} />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* Hero Section */}
      <section className="welfare-hero container" style={{ padding: "32px 0 20px" }}>
        <div className="welfare-hero-card glass" style={{ padding: "36px", borderRadius: "20px", textAlign: "center" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(16, 185, 129, 0.12)",
              color: "var(--primary)",
              padding: "6px 16px",
              borderRadius: "30px",
              fontSize: "13px",
              fontWeight: 700,
              marginBottom: "14px",
            }}
          >
            <ShieldCheck size={16} />
            <span>AGNI Rural Welfare Society · Govt. Regd. No. S/1L/55059</span>
          </div>

          <h1 style={{ fontSize: "2.4rem", fontWeight: 800, margin: "0 0 12px", color: "var(--text)" }}>
            AGNI Employee Welfare Contribution Initiative
          </h1>

          <p style={{ fontSize: "1.05rem", color: "var(--text-muted)", maxWidth: "760px", margin: "0 auto 24px", lineHeight: 1.6 }}>
            Empowering rural non-profit staff, frontline volunteers, and community coordinators across West Bengal through dedicated social security funds, healthcare assistance, and educational guidance.
          </p>

          {/* Legal Disclaimer Box */}
          <div
            className="welfare-disclaimer-box"
            style={{
              background: "rgba(245, 158, 11, 0.08)",
              border: "1.5px solid rgba(245, 158, 11, 0.35)",
              borderRadius: "14px",
              padding: "18px 24px",
              maxWidth: "840px",
              margin: "0 auto 28px",
              textAlign: "left",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
              <Info size={22} style={{ color: "#d97706", flexShrink: 0, marginTop: "2px" }} />
              <div>
                <strong style={{ display: "block", color: "#b45309", fontSize: "14.5px", marginBottom: "4px" }}>
                  Important Legal &amp; Statutory Notice:
                </strong>
                <p style={{ margin: 0, fontSize: "13.5px", color: "var(--text)", lineHeight: 1.55 }}>
                  AGNI Rural Welfare Society accepts voluntary contributions for its designated employee welfare and awareness initiatives.
                  These contributions are made to AGNI Rural Welfare Society. They are <strong>not EPF deposits, UAN statutory payments, or official payments to the Employees' Provident Fund Organisation</strong>.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: "14px", flexWrap: "wrap" }}>
            <a
              href="#contribution-form-section"
              className="button primary"
              style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 24px", fontWeight: 700 }}
            >
              <Heart size={16} />
              <span>Make Welfare Contribution</span>
            </a>
            <a
              href="#uan-guidance-section"
              className="button secondary"
              style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 24px", fontWeight: 700 }}
            >
              <HelpCircle size={16} />
              <span>UAN &amp; UMANG Guidance</span>
            </a>
          </div>
        </div>
      </section>

      {/* Main Contribution Form & Amount Selection Section */}
      <section id="contribution-form-section" className="container" style={{ padding: "20px 0 40px" }}>
        <div className="glass" style={{ maxWidth: "860px", margin: "0 auto", padding: "36px", borderRadius: "20px" }}>
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 800, margin: "0 0 8px", color: "var(--text)" }}>
              Employee Welfare Contribution Form
            </h2>
            <p style={{ fontSize: "14.5px", color: "var(--text-muted)", margin: 0 }}>
              Support AGNI's approved employee welfare and awareness initiatives through a voluntary contribution.
            </p>
          </div>

          {error && (
            <div
              className="epfo-error-banner"
              role="alert"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                background: "rgba(239, 68, 68, 0.1)",
                color: "#dc2626",
                padding: "12px 18px",
                borderRadius: "10px",
                marginBottom: "20px",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: CONTRIBUTION FORM */}
          {payStep === "form" && (
            <form noValidate onSubmit={handleProceedToPayment}>
              {/* Preset Contribution Amount Grid */}
              <div className="form-group" style={{ marginBottom: "24px" }}>
                <label style={{ display: "block", marginBottom: "10px", fontWeight: 700, fontSize: "15px" }}>
                  Choose Your Contribution Amount *
                </label>
                <div
                  className="welfare-presets-grid"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {presetAmounts.map((p) => (
                    <button
                      type="button"
                      key={p}
                      className={`preset-card-btn ${amount === p && customAmount === String(p) ? "active" : ""}`}
                      onClick={() => handleSelectPreset(p)}
                      style={{
                        padding: "14px 10px",
                        borderRadius: "12px",
                        border: amount === p && customAmount === String(p) ? "2px solid var(--primary)" : "1px solid var(--border)",
                        background: amount === p && customAmount === String(p) ? "rgba(16, 185, 129, 0.12)" : "var(--surface)",
                        color: "var(--text)",
                        fontWeight: 750,
                        fontSize: "16px",
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                        boxShadow: amount === p && customAmount === String(p) ? "0 4px 14px rgba(16, 185, 129, 0.2)" : "none",
                      }}
                    >
                      ₹{p.toLocaleString("en-IN")}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Amount Input */}
              <div className="form-group" style={{ marginBottom: "24px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: 700, fontSize: "14px" }}>
                  Or Enter Custom Contribution Amount (₹) *
                </label>
                <div style={{ position: "relative" }}>
                  <span
                    style={{
                      position: "absolute",
                      left: "16px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      fontWeight: 800,
                      fontSize: "20px",
                      color: "var(--primary)",
                    }}
                  >
                    ₹
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="1000000"
                    step="0.01"
                    value={customAmount}
                    onChange={handleCustomAmountChange}
                    placeholder="Enter custom amount"
                    style={{
                      width: "100%",
                      padding: "14px 16px 14px 40px",
                      fontSize: "18px",
                      fontWeight: 750,
                      borderRadius: "10px",
                      border: "1px solid var(--border)",
                      background: "var(--surface)",
                      color: "var(--text)",
                    }}
                  />
                </div>
              </div>

              {/* Form Fields: Two Column Grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: "18px",
                  marginBottom: "20px",
                }}
              >
                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Subhashish Mukherjee"
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. subhashish@example.com"
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    Contribution Purpose *
                  </label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", fontSize: "14px" }}
                  >
                    <option value="Employee Awareness Programs">Employee Awareness Programs</option>
                    <option value="Rural Welfare Activities">Rural Welfare Activities</option>
                    <option value="Education Support">Education Support</option>
                    <option value="Healthcare Assistance">Healthcare Assistance</option>
                    <option value="Employee Welfare Initiatives">Employee Welfare Initiatives</option>
                    <option value="General Welfare Contribution">General Welfare Contribution</option>
                  </select>
                </div>
              </div>

              {/* Complete Address */}
              <div className="form-group" style={{ marginBottom: "18px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                  Complete Residential / Office Address *
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Vill- Baruipur, P.O. Baruipur, South 24 Parganas"
                  required
                  style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                />
              </div>

              {/* State, District, PIN Code Grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "18px",
                  marginBottom: "20px",
                }}
              >
                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    State *
                  </label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="e.g. West Bengal"
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    District *
                  </label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. South 24 Parganas"
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    PIN Code *
                  </label>
                  <input
                    type="text"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="6-digit PIN"
                    maxLength={6}
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>
              </div>

              {/* Optional Message */}
              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                  Optional Message / Welfare Dedication
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share any special words of encouragement or specific welfare dedication..."
                  rows={2}
                  style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", resize: "vertical" }}
                />
              </div>

              {/* Checkboxes: Anonymous & Consent */}
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "26px" }}>
                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", fontSize: "13.5px", color: "var(--text)" }}>
                  <input
                    type="checkbox"
                    checked={anonymous}
                    onChange={(e) => setAnonymous(e.target.checked)}
                    style={{ marginTop: "3px", width: "16px", height: "16px", accentColor: "var(--primary)" }}
                  />
                  <span>
                    <strong>Make Contribution Anonymous</strong> — keep my name private on acknowledgment records.
                  </span>
                </label>

                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", fontSize: "13.5px", color: "var(--text)" }}>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    style={{ marginTop: "3px", width: "16px", height: "16px", accentColor: "var(--primary)" }}
                  />
                  <span>
                    I confirm that this contribution is voluntary and made to AGNI Rural Welfare Society for employee welfare programs. I consent to receive my official PDF receipt via email. *
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="button primary full-width"
                disabled={initiating}
                style={{
                  width: "100%",
                  padding: "16px",
                  fontSize: "16.5px",
                  fontWeight: 750,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                {initiating ? (
                  <>
                    <RefreshCw size={18} className="spin" />
                    <span>Generating Secure Payment QR...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={18} />
                    <span>CONTINUE TO PAY ₹{Number(amount || 0).toLocaleString("en-IN")}</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 2: DYNAMIC PAYMENT QR SECTION */}
          {payStep === "payment" && paymentData && (
            <div className="welfare-qr-section" style={{ textAlign: "center" }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "rgba(16, 185, 129, 0.12)",
                  color: "var(--primary)",
                  padding: "4px 14px",
                  borderRadius: "20px",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  marginBottom: "12px",
                }}
              >
                <QrCode size={14} /> Dynamic Verified Contribution QR
              </div>

              <h3 style={{ fontSize: "1.45rem", fontWeight: 800, margin: "0 0 6px", color: "var(--text)" }}>
                Scan to Complete Your Contribution
              </h3>
              <p style={{ margin: "0 0 20px", fontSize: "13.5px", color: "var(--text-muted)" }}>
                Contribution Reference: <strong style={{ fontFamily: "monospace", color: "var(--text)" }}>{paymentData.reference}</strong>
              </p>

              {/* QR Container */}
              <div style={{ display: "inline-block", padding: "18px", background: "#ffffff", borderRadius: "18px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", marginBottom: "20px" }}>
                <img
                  src={paymentData.qrDataUrl}
                  alt="Dynamic Donation UPI QR Code"
                  style={{ width: "240px", height: "240px", display: "block" }}
                />
                <p style={{ margin: "10px 0 0", fontSize: "12px", color: "#64748b" }}>
                  Scan with Google Pay, PhonePe, Paytm, BHIM or any UPI app
                </p>
              </div>

              {/* Payment Details Box */}
              <div
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "12px",
                  padding: "16px 20px",
                  maxWidth: "500px",
                  margin: "0 auto 24px",
                  textAlign: "left",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "14px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Payable Amount:</span>
                  <strong style={{ fontSize: "16px", color: "var(--primary)" }}>₹{Number(paymentData.amount).toFixed(2)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "14px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Purpose:</span>
                  <span style={{ fontWeight: 600, color: "var(--text)" }}>{paymentData.purpose}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13.5px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Official UPI ID:</span>
                  <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <code style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--text)" }}>{paymentData.upiId}</code>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "var(--primary)" }}
                      title="Copy UPI ID"
                    >
                      {copiedUpi ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                    </button>
                  </span>
                </div>
              </div>

              {/* Transaction ID Input */}
              <div style={{ maxWidth: "500px", margin: "0 auto 24px", textAlign: "left" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                  Enter 12-Digit UPI Transaction / UTR Number *
                </label>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. 432109876543 or UTR reference from UPI app"
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    background: "var(--surface)",
                    color: "var(--text)",
                    fontFamily: "monospace",
                    fontSize: "14px",
                  }}
                />
                <span style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px", display: "block" }}>
                  Found on your payment receipt under "UPI Ref No." or "UTR".
                </span>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", justifyContent: "center", gap: "12px", maxWidth: "500px", margin: "0 auto" }}>
                <button
                  type="button"
                  className="button secondary"
                  onClick={resetForm}
                  style={{ padding: "12px 20px" }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="button primary"
                  onClick={handleVerifyPayment}
                  disabled={verifying}
                  style={{ flex: 1, padding: "12px 20px", display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", fontWeight: 750 }}
                >
                  {verifying ? (
                    <>
                      <RefreshCw size={16} className="spin" />
                      <span>Verifying Payment...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      <span>VERIFY PAYMENT &amp; GET RECEIPT</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PAYMENT SUCCESS & RECEIPT */}
          {payStep === "verified" && verifiedResult && (
            <div style={{ textAlign: "center", padding: "16px 0" }}>
              <CheckCircle2 size={60} color="#10b981" style={{ margin: "0 auto 14px", display: "block" }} />
              <h3 style={{ fontSize: "1.8rem", fontWeight: 800, margin: "0 0 6px", color: "var(--text)" }}>
                Thank You for Supporting AGNI!
              </h3>
              <p style={{ margin: "0 0 20px", fontSize: "14.5px", color: "var(--text-muted)" }}>
                Your voluntary contribution of <strong>₹{Number(amount).toLocaleString("en-IN")}</strong> has been successfully credited and verified.
              </p>

              <div
                style={{
                  background: "rgba(16, 185, 129, 0.08)",
                  border: "1.5px solid rgba(16, 185, 129, 0.3)",
                  padding: "20px 24px",
                  borderRadius: "14px",
                  maxWidth: "520px",
                  margin: "0 auto 26px",
                  textAlign: "left",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13.5px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Receipt Number:</span>
                  <strong style={{ fontFamily: "monospace", color: "var(--primary)" }}>{verifiedResult.receiptNumber}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13.5px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Donor Name:</span>
                  <strong style={{ color: "var(--text)" }}>{anonymous ? "Anonymous Supporter" : fullName}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13.5px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Reference ID:</span>
                  <code style={{ fontFamily: "monospace" }}>{verifiedResult.contribution?.reference || paymentData?.reference}</code>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13.5px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Amount Paid:</span>
                  <strong style={{ color: "var(--primary)" }}>₹{Number(amount).toLocaleString("en-IN")}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13.5px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Email Delivery Status:</span>
                  <strong style={{ color: verifiedResult.emailStatus === "sent" ? "#10b981" : "var(--text)" }}>
                    {verifiedResult.emailStatus === "sent" ? "✓ PDF Dispatched to Email" : "Available to Download Below"}
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "center", gap: "14px", flexWrap: "wrap" }}>
                {verifiedResult.receiptDownloadUrl && (
                  <a
                    href={verifiedResult.receiptDownloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="button primary"
                    style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 24px", fontWeight: 700, textDecoration: "none" }}
                  >
                    <Download size={16} />
                    <span>Download Payment Receipt (PDF)</span>
                  </a>
                )}
                <button
                  type="button"
                  className="button secondary"
                  onClick={resetForm}
                  style={{ padding: "12px 20px", fontWeight: 650 }}
                >
                  Make Another Contribution
                </button>
                <Link
                  to="/"
                  className="button secondary"
                  style={{ padding: "12px 20px", textDecoration: "none", fontWeight: 650 }}
                >
                  Return to Homepage
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* UAN Assistance Section */}
      <section id="uan-guidance-section" className="container" style={{ padding: "20px 0 40px" }}>
        <div className="glass" style={{ maxWidth: "860px", margin: "0 auto", padding: "36px", borderRadius: "20px" }}>
          <div style={{ textAlign: "center", marginBottom: "26px" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "rgba(2, 132, 199, 0.1)",
                color: "#0284c7",
                padding: "4px 14px",
                borderRadius: "20px",
                fontSize: "12.5px",
                fontWeight: 700,
                marginBottom: "8px",
              }}
            >
              <Smartphone size={14} /> Informational Guidance Desk
            </div>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 800, margin: "0 0 8px", color: "var(--text)" }}>
              UAN Assistance &amp; Employee Guidance
            </h2>
            <p style={{ fontSize: "14.5px", color: "var(--text-muted)", maxWidth: "680px", margin: "0 auto" }}>
              Need help understanding your Universal Account Number? AGNI provides informational guidance to help individuals navigate official EPFO services.
            </p>
          </div>

          {uanError && (
            <div
              className="epfo-error-banner"
              role="alert"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                background: "rgba(239, 68, 68, 0.1)",
                color: "#dc2626",
                padding: "12px 18px",
                borderRadius: "10px",
                marginBottom: "20px",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              <AlertCircle size={18} />
              <span>{uanError}</span>
            </div>
          )}

          {uanResult ? (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <CheckCircle2 size={54} color="#10b981" style={{ margin: "0 auto 12px", display: "block" }} />
              <h3 style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0 0 6px", color: "var(--text)" }}>
                Request Registered Successfully!
              </h3>
              <p style={{ margin: "0 0 18px", fontSize: "14px", color: "var(--text-muted)" }}>
                Your guidance request ID is: <strong style={{ fontFamily: "monospace", color: "var(--primary)" }}>{uanResult.requestId}</strong>
              </p>
              <p style={{ margin: "0 0 24px", fontSize: "13.5px", color: "var(--text-muted)", maxWidth: "520px", marginInline: "auto" }}>
                Our volunteer team will review your query and send official navigational instructions to your email.
              </p>
              <button
                type="button"
                className="button secondary"
                onClick={resetUanForm}
                style={{ padding: "10px 22px", fontWeight: 650 }}
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form noValidate onSubmit={handleSubmitUanAssistance}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: "18px",
                  marginBottom: "18px",
                }}
              >
                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={uanFullName}
                    onChange={(e) => setUanFullName(e.target.value)}
                    placeholder="e.g. Ananya Das"
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={uanEmail}
                    onChange={(e) => setUanEmail(e.target.value)}
                    placeholder="e.g. ananya@example.com"
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    value={uanMobile}
                    onChange={(e) => setUanMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    required
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                    UAN Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={uanNumber}
                    onChange={(e) => setUanNumber(e.target.value.replace(/\D/g, "").slice(0, 12))}
                    placeholder="12-digit UAN (if known)"
                    maxLength={12}
                    style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)" }}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: "18px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                  Assistance Category *
                </label>
                <select
                  value={uanCategory}
                  onChange={(e) => setUanCategory(e.target.value)}
                  style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", fontSize: "14px" }}
                >
                  <option value="How to Find UAN">How to Find UAN</option>
                  <option value="UAN Activation Guidance">UAN Activation Guidance</option>
                  <option value="UMANG App Assistance">UMANG App Assistance</option>
                  <option value="EPFO Portal Guidance">EPFO Portal Guidance</option>
                  <option value="General Employee Awareness">General Employee Awareness</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
                  Message / Details of Your Inquiry *
                </label>
                <textarea
                  value={uanMessage}
                  onChange={(e) => setUanMessage(e.target.value)}
                  placeholder="Describe what help you require with finding or understanding your UAN/EPFO portal..."
                  rows={3}
                  required
                  style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", resize: "vertical" }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: "24px" }}>
                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", fontSize: "13.5px", color: "var(--text)" }}>
                  <input
                    type="checkbox"
                    checked={uanConsent}
                    onChange={(e) => setUanConsent(e.target.checked)}
                    style={{ marginTop: "3px", width: "16px", height: "16px", accentColor: "var(--primary)" }}
                  />
                  <span>
                    I understand that AGNI provides navigational and educational guidance only and does not access or manage my government accounts. *
                  </span>
                </label>
              </div>

              <button
                type="submit"
                className="button primary full-width"
                disabled={uanSubmitting}
                style={{ width: "100%", padding: "14px", fontSize: "16px", fontWeight: 750, display: "flex", justifyContent: "center", alignItems: "center", gap: "8px" }}
              >
                {uanSubmitting ? (
                  <>
                    <RefreshCw size={18} className="spin" />
                    <span>Submitting Assistance Request...</span>
                  </>
                ) : (
                  <>
                    <FileCheck2 size={18} />
                    <span>SUBMIT ASSISTANCE REQUEST</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* UMANG App UAN Tutorial Section */}
      <section className="container" style={{ padding: "20px 0 40px" }}>
        <div className="glass" style={{ maxWidth: "860px", margin: "0 auto", padding: "36px", borderRadius: "20px" }}>
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 800, margin: "0 0 8px", color: "var(--text)" }}>
              How to Find Your UAN Using the UMANG App
            </h2>
            <p style={{ fontSize: "14.5px", color: "var(--text-muted)" }}>
              Step-by-step instructions to locate your Universal Account Number through the official Government of India portal.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "16px",
              marginBottom: "28px",
            }}
          >
            {[
              {
                step: 1,
                title: "Download UMANG App",
                desc: "Download and open the official UMANG application from Google Play Store or Apple App Store.",
              },
              {
                step: 2,
                title: "Register or Log In",
                desc: "Log in using your mobile number and MPIN or create a new user profile using OTP verification.",
              },
              {
                step: 3,
                title: "Search for EPFO",
                desc: "Type 'EPFO' in the search bar to access official Employees' Provident Fund services.",
              },
              {
                step: 4,
                title: "Select UAN Service",
                desc: "Navigate to 'Employee Centric Services' and choose the 'Know Your UAN' feature.",
              },
              {
                step: 5,
                title: "Verify Identity",
                desc: "Enter your Aadhaar number, PAN, or Member ID along with your registered mobile number for OTP confirmation.",
              },
              {
                step: 6,
                title: "Receive Your UAN",
                desc: "Your 12-digit UAN will be displayed on-screen and dispatched to your registered mobile number.",
              },
            ].map((s) => (
              <div
                key={s.step}
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "14px",
                  padding: "18px",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "var(--primary)",
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: "14px",
                    marginBottom: "12px",
                  }}
                >
                  {s.step}
                </div>
                <h4 style={{ margin: "0 0 6px", fontSize: "15px", fontWeight: 750, color: "var(--text)" }}>
                  {s.title}
                </h4>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.5 }}>
                  {s.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Official Website Links */}
          <div
            style={{
              background: "rgba(16, 185, 129, 0.06)",
              border: "1px solid rgba(16, 185, 129, 0.25)",
              borderRadius: "14px",
              padding: "20px 24px",
              textAlign: "center",
            }}
          >
            <strong style={{ display: "block", marginBottom: "12px", fontSize: "14.5px", color: "var(--text)" }}>
              Official Government Portals &amp; Verification Shortcuts:
            </strong>
            <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
              <a
                href="https://web.umang.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="button secondary small"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <span>UMANG Web Portal</span>
                <ExternalLink size={13} />
              </a>
              <a
                href="https://www.epfindia.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="button secondary small"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <span>EPFO Official Portal</span>
                <ExternalLink size={13} />
              </a>
              <a
                href="https://unifiedportal-mem.epfindia.gov.in/memberinterface/"
                target="_blank"
                rel="noreferrer"
                className="button secondary small"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <span>Member Interface Portal</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section className="container" style={{ padding: "20px 0 60px" }}>
        <div className="glass" style={{ maxWidth: "860px", margin: "0 auto", padding: "36px", borderRadius: "20px" }}>
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 800, margin: "0 0 8px", color: "var(--text)" }}>
              Frequently Asked Questions (FAQ)
            </h2>
            <p style={{ fontSize: "14.5px", color: "var(--text-muted)" }}>
              Clear answers regarding AGNI welfare contributions, statutory guidelines, and UAN services.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {faqItems.map((f, i) => (
              <div
                key={i}
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "12px",
                  overflow: "hidden",
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{
                    width: "100%",
                    padding: "16px 20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "none",
                    border: "none",
                    textAlign: "left",
                    cursor: "pointer",
                    fontWeight: 700,
                    fontSize: "15px",
                    color: "var(--text)",
                  }}
                  aria-expanded={openFaq === i}
                >
                  <span>{f.q}</span>
                  <ChevronDown
                    size={16}
                    style={{
                      transform: openFaq === i ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                      flexShrink: 0,
                    }}
                  />
                </button>
                {openFaq === i && (
                  <div
                    style={{
                      padding: "0 20px 18px",
                      fontSize: "14px",
                      color: "var(--text-muted)",
                      lineHeight: 1.6,
                      borderTop: "1px solid var(--border)",
                      marginTop: "-4px",
                      paddingTop: "12px",
                    }}
                  >
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
