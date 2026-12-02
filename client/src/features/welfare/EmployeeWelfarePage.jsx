import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Download,
  Info,
  HelpCircle,
  ExternalLink,
  Smartphone,
  ChevronDown,
  Lock,
  Clock,
} from "lucide-react";
import { api } from "../../api";

const AMOUNT_PRESETS = [100, 500, 1000, 5000, 10000];

const PURPOSE_OPTIONS = [
  "Employee Welfare Initiatives",
  "Employee Awareness Programs",
  "Rural Welfare Activities",
  "Education Support",
  "Healthcare Assistance",
  "General Welfare Contribution",
];

const INDIAN_STATES = [
  "West Bengal", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "Delhi", "Jammu & Kashmir", "Ladakh", "Puducherry", "Chandigarh",
];

const FAQ_ITEMS = [
  {
    q: "Is this an official government EPFO portal or statutory PF payment?",
    a: "No. This is the official portal of AGNI Rural Welfare Society (Govt. Regd. No. S/1L/55059). Contributions made here are voluntary charitable welfare contributions supporting our employee welfare and awareness initiatives—they are not statutory EPF deposits or payments to the Employees' Provident Fund Organisation.",
  },
  {
    q: "Can employers or employees make voluntary welfare contributions?",
    a: "Yes. Employers, salaried employees, partner organizations, and well-wishers can all make voluntary contributions to support worker education, healthcare awareness, and rural staff welfare initiatives conducted by AGNI Rural Welfare Society.",
  },
  {
    q: "What will my contribution be used for?",
    a: "All voluntary contributions fund AGNI Rural Welfare Society's approved employee welfare initiatives, grassroots awareness workshops, rural health camps, and educational empowerment programs.",
  },
  {
    q: "How do I receive an official contribution receipt?",
    a: "As soon as your payment is verified through Razorpay or UPI verification, an official PDF receipt featuring AGNI's registration details, rupee amount in words, IST timestamp, and QR verification code is automatically emailed to you and available for instant download.",
  },
  {
    q: "What if I face an issue while completing payment?",
    a: "If a payment is cancelled, fails, or shows a pending state, your entered form details remain preserved. You can immediately retry payment, check live order status, or write to our support desk referencing your Contribution ID (e.g., AGNI-EWC-...).",
  },
  {
    q: "How can I find my UAN if I don't know it?",
    a: "You can submit the UAN Assistance & Employee Guidance form on our UAN & UMANG Guidance page for free human guidance, or follow the 6-step UMANG mobile app tutorial directly on that page using your Aadhaar-linked mobile number.",
  },
  {
    q: "Can I use UMANG without paying any fee?",
    a: "Yes. UMANG (Unified Mobile Application for New-age Governance) is a completely free official Government of India platform operated by MeitY and NeGD.",
  },
  {
    q: "Does AGNI ask for EPFO passwords or OTPs?",
    a: "Never. AGNI Rural Welfare Society and our coordinators will never ask for your EPFO portal password, UMANG MPIN, or Aadhaar OTP. Keep your credentials strictly confidential.",
  },
  {
    q: "How do I track my welfare contribution or UAN assistance request?",
    a: "You receive a unique tracking reference (AGNI-EWC-... or AGNI-UAN-...) immediately upon submission. Keep that reference for status checks or correspondence with AGNI's support desk.",
  },
  {
    q: "Is my contribution tax-deductible or refundable?",
    a: "All contributions are recorded under AGNI Rural Welfare Society's official registered books of accounts with downloadable receipts. For specific tax exemption queries or erroneous transactions, contact AGNI's treasury team within 7 days.",
  },
];

const UMANG_STEPS = [
  {
    step: 1,
    title: "Download & Install UMANG App",
    desc: "Install the official 'UMANG' app (MeitY, Govt. of India) from Google Play Store or Apple App Store, or open web.umang.gov.in.",
  },
  {
    step: 2,
    title: "Register / Sign In with Mobile",
    desc: "Register or sign in using your active mobile number verified via secure One-Time Password (OTP).",
  },
  {
    step: 3,
    title: "Search & Open EPFO Service",
    desc: "In the UMANG search bar, search for 'EPFO' and select 'Employee Centric Services'.",
  },
  {
    step: 4,
    title: "Select 'Know Your UAN'",
    desc: "Choose 'Know Your UAN' or 'UAN Allotment / Status' under the Employee Centric Services menu.",
  },
  {
    step: 5,
    title: "Verify Aadhaar-Linked Details",
    desc: "Enter your Aadhaar-linked mobile number, Aadhaar or PAN details, and authenticate with the government OTP.",
  },
  {
    step: 6,
    title: "View & Note Your 12-Digit UAN",
    desc: "Your Universal Account Number (UAN) appears on screen and is sent via official EPFO SMS for future reference.",
  },
];

function LegalNoticeBox() {
  return (
    <div className="welfare-disclaimer-box" role="note" aria-label="Important Legal and Statutory Notice">
      <Info size={20} className="welfare-disclaimer-icon" aria-hidden="true" />
      <div className="welfare-disclaimer-body">
        <strong>Important Legal &amp; Statutory Notice:</strong>
        <p>
          AGNI Rural Welfare Society accepts voluntary contributions for its designated employee welfare and awareness initiatives. These contributions are made to AGNI Rural Welfare Society (Govt. Regd. No. S/1L/55059). They are{" "}
          <strong>not EPF deposits, UAN statutory payments, or official payments to the Employees&apos; Provident Fund Organisation.</strong>
        </p>
      </div>
    </div>
  );
}

function FaqAccordionSection() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <section className="welfare-faq-section container" aria-labelledby="epfo-faq-heading">
      <div className="welfare-section-head">
        <h2 id="epfo-faq-heading">Frequently Asked Questions (FAQ)</h2>
        <p>Clear guidance about voluntary welfare contributions, UAN assistance, and receipt verification.</p>
      </div>
      <div className="welfare-faq-list">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div key={item.q} className={`welfare-faq-item glass${isOpen ? " is-open" : ""}`}>
              <button
                type="button"
                className="welfare-faq-trigger"
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                aria-expanded={isOpen}
              >
                <span>{item.q}</span>
                <ChevronDown size={18} className={`welfare-faq-chevron${isOpen ? " rotate" : ""}`} aria-hidden="true" />
              </button>
              {isOpen && (
                <div className="welfare-faq-answer">
                  <p>{item.a}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EpfoLandingView() {
  return (
    <div className="welfare-page-root">
      <div className="container welfare-top-nav">
        <Link to="/" className="button secondary small welfare-back-btn">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      </div>

      <section className="welfare-hero container">
        <div className="welfare-hero-card glass">
          <div className="welfare-hero-badge">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>AGNI Rural Welfare Society · Govt. Regd. No. S/1L/55059</span>
          </div>

          <h1>AGNI Employee Welfare Contribution Initiative</h1>
          <p className="welfare-hero-lead">
            Empowering rural non-profit staff, frontline volunteers, and community coordinators across West Bengal through dedicated social security funds, healthcare assistance, and educational guidance.
          </p>

          <LegalNoticeBox />

          <div className="welfare-hero-actions">
            <Link to="/donate/epfo/welfare-contribution" className="button primary large">
              <Heart size={18} aria-hidden="true" />
              <span>Make Welfare Contribution</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/donate/epfo/uan-guidance" className="button secondary large">
              <HelpCircle size={18} aria-hidden="true" />
              <span>UAN &amp; UMANG Guidance</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <FaqAccordionSection />
    </div>
  );
}

function WelfareContributionView() {
  const [selectedPreset, setSelectedPreset] = useState(1000);
  const [amountInput, setAmountInput] = useState("1000");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [stateVal, setStateVal] = useState("West Bengal");
  const [district, setDistrict] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [purpose, setPurpose] = useState("Employee Welfare Initiatives");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [consent, setConsent] = useState(true);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formBannerError, setFormBannerError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `ewc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  );

  // Payment state machine: "form" | "creating" | "waiting" | "verifying" | "success" | "failed" | "pending"
  const [paymentStage, setPaymentStage] = useState("form");
  const [orderInfo, setOrderInfo] = useState(null);
  const [receiptInfo, setReceiptInfo] = useState(null);
  const [paymentMessage, setPaymentMessage] = useState("");

  const fieldRefs = {
    amount: useRef(null),
    fullName: useRef(null),
    email: useRef(null),
    mobile: useRef(null),
    address: useRef(null),
    state: useRef(null),
    district: useRef(null),
    pinCode: useRef(null),
    consent: useRef(null),
  };

  const resetIdempotency = () => {
    setIdempotencyKey(
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `ewc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    );
  };

  const parsedAmount = (() => {
    const trimmed = String(amountInput || "").trim();
    if (!trimmed) return NaN;
    return Number(trimmed);
  })();

  const handleSelectPreset = (presetAmt) => {
    setSelectedPreset(presetAmt);
    setAmountInput(String(presetAmt));
    setFieldErrors((prev) => {
      if (!prev.amount) return prev;
      const next = { ...prev };
      delete next.amount;
      return next;
    });
    setFormBannerError("");
  };

  const handleCustomAmountChange = (e) => {
    const raw = e.target.value;
    setAmountInput(raw);
    const num = Number(raw);
    if (raw.trim() !== "" && Number.isInteger(num) && AMOUNT_PRESETS.includes(num)) {
      setSelectedPreset(num);
    } else {
      setSelectedPreset(null);
    }
    if (fieldErrors.amount) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.amount;
        return next;
      });
    }
  };

  const clearFieldError = (key) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (formBannerError) setFormBannerError("");
  };

  const validateContributionForm = () => {
    const errs = {};
    const trimmedAmt = String(amountInput || "").trim();
    if (!trimmedAmt || !Number.isFinite(parsedAmount) || parsedAmount < 1) {
      errs.amount = "Please enter a valid whole rupee amount of ₹1 or more.";
    } else if (!Number.isInteger(parsedAmount)) {
      errs.amount = "Contribution amount must be a whole number (no paise decimals).";
    } else if (parsedAmount > 1000000) {
      errs.amount = "Maximum online contribution limit is ₹10,00,000.";
    }

    if (!fullName.trim()) errs.fullName = "Full Name is required.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid email address for receipt delivery.";
    }
    if (mobile.replace(/\D/g, "").length !== 10) {
      errs.mobile = "Please enter a valid 10-digit mobile number.";
    }
    if (!address.trim()) errs.address = "Complete address is required.";
    if (!stateVal.trim()) errs.state = "Please select a state.";
    if (!district.trim()) errs.district = "District is required.";
    if (!/^\d{6}$/.test(pinCode.trim())) {
      errs.pinCode = "Please enter a valid 6-digit PIN code.";
    }
    if (!consent) {
      errs.consent = "Please accept the voluntary contribution confirmation to proceed.";
    }

    setFieldErrors(errs);
    const firstInvalidKey = [
      "amount",
      "fullName",
      "email",
      "mobile",
      "address",
      "state",
      "district",
      "pinCode",
      "consent",
    ].find((k) => Boolean(errs[k]));

    if (firstInvalidKey) {
      setFormBannerError("Please fix the highlighted required fields below before continuing to payment.");
      const el = fieldRefs[firstInvalidKey]?.current;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        if (typeof el.focus === "function") el.focus();
      }
      return false;
    }

    setFormBannerError("");
    return true;
  };

  const handleContinueToPayment = async (e) => {
    e.preventDefault();
    if (paymentStage === "creating" || paymentStage === "verifying") return;
    if (!validateContributionForm()) return;

    setPaymentStage("creating");
    setPaymentMessage("Creating secure payment order...");

    try {
      const res = await api("/welfare-contributions/initiate", {
        method: "POST",
        body: {
          fullName: fullName.trim(),
          email: email.trim(),
          mobile: mobile.trim().replace(/\D/g, ""),
          address: address.trim(),
          state: stateVal.trim(),
          district: district.trim(),
          pinCode: pinCode.trim(),
          purpose,
          message: message.trim(),
          anonymous,
          consent,
          amount: parsedAmount,
          idempotencyKey,
        },
      });

      setOrderInfo(res);
      setPaymentMessage(res.message || "");
      setPaymentStage(res.razorpayConfigured ? "waiting" : "pending");
    } catch (err) {
      setPaymentStage("form");
      setFormBannerError(err.message || "Could not create payment order. Please check details and try again.");
      if (err.field && fieldRefs[err.field]?.current) {
        setFieldErrors((prev) => ({ ...prev, [err.field]: err.message }));
        fieldRefs[err.field].current.scrollIntoView({ behavior: "smooth", block: "center" });
        fieldRefs[err.field].current.focus();
      }
    }
  };

  const handleLaunchRazorpay = () => {
    if (!orderInfo) return;
    const gw = orderInfo.gateway || {};
    if (!orderInfo.razorpayConfigured || !gw.orderId || !gw.keyId) {
      setPaymentMessage(
        "Razorpay payment integration is currently being configured. Your contribution details have been saved, but payment has not been completed."
      );
      setPaymentStage("pending");
      return;
    }

    if (typeof window !== "undefined" && window.Razorpay) {
      const options = {
        key: gw.keyId,
        amount: gw.amountPaise,
        currency: gw.currency || "INR",
        name: "Agni Rural Welfare Society",
        description: `Employee Welfare - ${orderInfo.purpose}`,
        order_id: gw.orderId,
        prefill: {
          name: fullName.trim(),
          email: email.trim(),
          contact: mobile.trim().replace(/\D/g, ""),
        },
        handler: async (response) => {
          setPaymentStage("verifying");
          setPaymentMessage("Verifying payment signature with AGNI server...");
          try {
            const verifyRes = await api("/welfare-contributions/verify", {
              method: "POST",
              body: {
                reference: orderInfo.reference,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            });
            setReceiptInfo(verifyRes);
            setPaymentStage("success");
            setPaymentMessage("");
            resetIdempotency();
          } catch (err) {
            setPaymentStage("failed");
            setPaymentMessage(err.message || "Payment signature verification failed.");
          }
        },
        modal: {
          ondismiss: async () => {
            await api("/welfare-contributions/verify", {
              method: "POST",
              body: {
                reference: orderInfo.reference,
                outcome: "failed",
                failureReason: "Payment checkout dismissed before completion.",
              },
            }).catch(() => {});
            setPaymentStage("failed");
            setPaymentMessage("Payment was cancelled in Razorpay checkout. You can retry anytime.");
          },
        },
        theme: { color: "#059669" },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
      return;
    }

    setPaymentMessage("Razorpay Checkout SDK could not be initialized in the browser. Please reload or verify script access.");
  };

  const handleCheckPendingStatus = async () => {
    if (!orderInfo?.reference) return;
    try {
      const statusRes = await api(`/welfare-contributions/${encodeURIComponent(orderInfo.reference)}`);
      if (statusRes.paymentStatus === "VERIFIED" && statusRes.receiptNumber) {
        setReceiptInfo({
          receiptNumber: statusRes.receiptNumber,
          contribution: {
            reference: statusRes.reference,
            amount: statusRes.amount,
            purpose: statusRes.purpose,
            fullName: statusRes.donorName,
            paidAt: statusRes.paidAt,
          },
          receiptDownloadUrl: `/api/receipts/${encodeURIComponent(statusRes.receiptNumber)}/download`,
        });
        setPaymentStage("success");
      } else if (statusRes.paymentStatus === "FAILED") {
        setPaymentStage("failed");
        setPaymentMessage("Gateway reports payment failed. Please retry your contribution.");
      } else {
        setPaymentStage("pending");
        setPaymentMessage(
          orderInfo.razorpayConfigured
            ? "Payment is still awaiting confirmation from Razorpay."
            : "Razorpay payment integration is currently being configured. Your contribution details have been saved, but payment has not been completed."
        );
      }
    } catch (err) {
      setPaymentMessage(err.message || "Unable to fetch latest payment status.");
    }
  };

  const handleRetryPayment = () => {
    resetIdempotency();
    setPaymentMessage("");
    setPaymentStage("form");
  };

  const handleResetComplete = () => {
    setOrderInfo(null);
    setReceiptInfo(null);
    setPaymentStage("form");
    setPaymentMessage("");
    setMessage("");
    resetIdempotency();
  };

  return (
    <div className="welfare-page-root">
      <div className="container welfare-top-nav">
        <Link to="/donate/epfo" className="button secondary small welfare-back-btn">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to EPFO Donate</span>
        </Link>
      </div>

      <section className="welfare-main-section container">
        <div className="welfare-section-head">
          <div className="welfare-hero-badge">
            <Heart size={14} aria-hidden="true" />
            <span>Voluntary Contribution · Govt. Regd. No. S/1L/55059</span>
          </div>
          <h1>Employee Welfare Contribution Form</h1>
          <p>
            Support AGNI&apos;s approved employee welfare and awareness initiatives through a secure voluntary contribution.
          </p>
        </div>

        <LegalNoticeBox />

        {(paymentStage === "form" || paymentStage === "creating") && (
          <form onSubmit={handleContinueToPayment} className="welfare-card glass" noValidate>
            {formBannerError && (
              <div className="welfare-status-banner is-error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{formBannerError}</span>
              </div>
            )}

            {paymentStage === "creating" && (
              <div className="welfare-status-banner is-info" role="status">
                <RefreshCw size={18} className="spin" aria-hidden="true" />
                <span>Creating payment order... Please wait.</span>
              </div>
            )}

            {/* Amount Presets & Input */}
            <div className="welfare-amount-panel">
              <div className="welfare-panel-label">Select Contribution Preset</div>
              <div className="welfare-preset-grid" role="group" aria-label="Preset contribution amounts">
                {AMOUNT_PRESETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleSelectPreset(amt)}
                    className={`welfare-preset-btn${selectedPreset === amt ? " is-active" : ""}`}
                  >
                    ₹{amt.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>

              <div className="field welfare-amount-input-group">
                <label htmlFor="ewc-amount">
                  Enter Contribution Amount (₹) <span className="required">*</span>
                </label>
                <div className="welfare-currency-wrap">
                  <span className="welfare-currency-prefix" aria-hidden="true">₹</span>
                  <input
                    id="ewc-amount"
                    ref={fieldRefs.amount}
                    type="number"
                    min="1"
                    max="1000000"
                    step="1"
                    inputMode="numeric"
                    value={amountInput}
                    onChange={handleCustomAmountChange}
                    placeholder="Enter whole rupee amount (minimum ₹1)"
                    aria-invalid={Boolean(fieldErrors.amount)}
                    className="welfare-currency-input"
                    required
                  />
                </div>
                {fieldErrors.amount && <small className="field-error">{fieldErrors.amount}</small>}
              </div>
            </div>

            {/* Donor Details Grid */}
            <div className="form-grid welfare-form-grid">
              <div className="field">
                <label htmlFor="ewc-name">Full Name <span className="required">*</span></label>
                <input
                  id="ewc-name"
                  ref={fieldRefs.fullName}
                  type="text"
                  value={fullName}
                  onChange={(e) => { setFullName(e.target.value); clearFieldError("fullName"); }}
                  placeholder="Enter your full legal name"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  required
                />
                {fieldErrors.fullName && <small className="field-error">{fieldErrors.fullName}</small>}
              </div>

              <div className="field">
                <label htmlFor="ewc-email">Email Address (For Receipt) <span className="required">*</span></label>
                <input
                  id="ewc-email"
                  ref={fieldRefs.email}
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clearFieldError("email"); }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  required
                />
                {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
              </div>

              <div className="field">
                <label htmlFor="ewc-mobile">Mobile Number <span className="required">*</span></label>
                <input
                  id="ewc-mobile"
                  ref={fieldRefs.mobile}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                    clearFieldError("mobile");
                  }}
                  placeholder="10-digit mobile number"
                  aria-invalid={Boolean(fieldErrors.mobile)}
                  required
                />
                {fieldErrors.mobile && <small className="field-error">{fieldErrors.mobile}</small>}
              </div>

              <div className="field">
                <label htmlFor="ewc-purpose">Contribution Purpose <span className="required">*</span></label>
                <select
                  id="ewc-purpose"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                >
                  {PURPOSE_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div className="field wide">
                <label htmlFor="ewc-address">Complete Address <span className="required">*</span></label>
                <input
                  id="ewc-address"
                  ref={fieldRefs.address}
                  type="text"
                  value={address}
                  onChange={(e) => { setAddress(e.target.value); clearFieldError("address"); }}
                  placeholder="House/Flat No., Street, Locality"
                  aria-invalid={Boolean(fieldErrors.address)}
                  required
                />
                {fieldErrors.address && <small className="field-error">{fieldErrors.address}</small>}
              </div>

              <div className="field">
                <label htmlFor="ewc-state">State <span className="required">*</span></label>
                <select
                  id="ewc-state"
                  ref={fieldRefs.state}
                  value={stateVal}
                  onChange={(e) => { setStateVal(e.target.value); clearFieldError("state"); }}
                  aria-invalid={Boolean(fieldErrors.state)}
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {fieldErrors.state && <small className="field-error">{fieldErrors.state}</small>}
              </div>

              <div className="field">
                <label htmlFor="ewc-district">District <span className="required">*</span></label>
                <input
                  id="ewc-district"
                  ref={fieldRefs.district}
                  type="text"
                  value={district}
                  onChange={(e) => { setDistrict(e.target.value); clearFieldError("district"); }}
                  placeholder="Enter District"
                  aria-invalid={Boolean(fieldErrors.district)}
                  required
                />
                {fieldErrors.district && <small className="field-error">{fieldErrors.district}</small>}
              </div>

              <div className="field">
                <label htmlFor="ewc-pin">PIN Code <span className="required">*</span></label>
                <input
                  id="ewc-pin"
                  ref={fieldRefs.pinCode}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    clearFieldError("pinCode");
                  }}
                  placeholder="6-digit PIN"
                  aria-invalid={Boolean(fieldErrors.pinCode)}
                  required
                />
                {fieldErrors.pinCode && <small className="field-error">{fieldErrors.pinCode}</small>}
              </div>

              <div className="field wide">
                <label htmlFor="ewc-msg">Remarks / Dedication Note (Optional)</label>
                <textarea
                  id="ewc-msg"
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Optional dedication note or employee welfare remark..."
                />
              </div>
            </div>

            <div className="welfare-checkbox-stack">
              <label className="welfare-checkbox-label">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                />
                <span>Contribute anonymously (Hide my name on public appreciation boards)</span>
              </label>

              <div className="field">
                <label className="welfare-checkbox-label">
                  <input
                    ref={fieldRefs.consent}
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => { setConsent(e.target.checked); clearFieldError("consent"); }}
                    aria-invalid={Boolean(fieldErrors.consent)}
                  />
                  <span>
                    I confirm this is a <strong>voluntary welfare contribution</strong> to AGNI Rural Welfare Society and not a statutory government EPF/UAN deposit. <span className="required">*</span>
                  </span>
                </label>
                {fieldErrors.consent && <small className="field-error">{fieldErrors.consent}</small>}
              </div>
            </div>

            <div className="welfare-cta-center">
              <button
                type="submit"
                disabled={paymentStage === "creating"}
                className="button primary large welfare-submit-btn"
              >
                {paymentStage === "creating" ? (
                  <>
                    <RefreshCw size={18} className="spin" aria-hidden="true" />
                    <span>Creating payment...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={18} aria-hidden="true" />
                    <span>CONTINUE TO PAYMENT</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Razorpay-Only Payment Panel (Dynamic UPI & Fake Payment Simulation Removed) */}
        {(paymentStage === "waiting" || paymentStage === "verifying" || paymentStage === "failed" || paymentStage === "pending") && orderInfo && (
          <div className="welfare-card glass welfare-payment-panel">
            <div className="welfare-payment-header">
              <div className="welfare-payment-badge">
                <Lock size={14} aria-hidden="true" />
                <span>
                  {orderInfo.razorpayConfigured
                    ? "Razorpay Secure Payment Gateway · Order Ready"
                    : "Razorpay Payment Gateway · Pending Configuration"}
                </span>
              </div>
              <h2>Complete Your Voluntary Contribution</h2>
              <p className="welfare-payment-meta">
                Reference: <strong>{orderInfo.reference}</strong>
                {orderInfo.gateway?.orderId ? (
                  <>
                    {" "}· Razorpay Order ID: <code>{orderInfo.gateway.orderId}</code>
                  </>
                ) : (
                  <> · Status: <strong>Pending</strong></>
                )}
              </p>
              <div className="welfare-payment-amount-display">
                ₹{Number(orderInfo.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </div>
            </div>

            {paymentStage === "verifying" && (
              <div className="welfare-status-banner is-info" role="status">
                <RefreshCw size={18} className="spin" aria-hidden="true" />
                <span>{paymentMessage || "Verifying payment with Razorpay backend..."}</span>
              </div>
            )}

            {paymentStage === "waiting" && (
              <div className="welfare-status-banner is-waiting" role="status">
                <Clock size={18} aria-hidden="true" />
                <span>Waiting for Razorpay payment authorization for ₹{Number(orderInfo.amount).toLocaleString("en-IN")}.</span>
              </div>
            )}

            {paymentStage === "pending" && (
              <div className="welfare-status-banner is-warning" role="status">
                <Clock size={18} aria-hidden="true" />
                <span>
                  {paymentMessage ||
                    "Razorpay payment integration is currently being configured. Your contribution details have been saved, but payment has not been completed."}
                </span>
              </div>
            )}

            {paymentStage === "failed" && (
              <div className="welfare-status-banner is-error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{paymentMessage || "Payment failed. No amount was finalized. You can retry safely below."}</span>
              </div>
            )}

            <div className="welfare-payment-single-wrap">
              <div className="welfare-payment-method-card welfare-razorpay-only-card">
                <h3>
                  <CreditCard size={18} aria-hidden="true" />
                  <span>Razorpay Online Payment (Only Payment Option)</span>
                </h3>
                {orderInfo.razorpayConfigured ? (
                  <>
                    <p>
                      Complete your contribution securely via Cards, Netbanking, UPI, or Wallets using Razorpay Checkout.
                    </p>
                    <div className="welfare-method-actions">
                      <button
                        type="button"
                        onClick={handleLaunchRazorpay}
                        disabled={paymentStage === "verifying"}
                        className="button primary large"
                      >
                        <ShieldCheck size={18} aria-hidden="true" />
                        <span>Pay ₹{Number(orderInfo.amount).toLocaleString("en-IN")} via Razorpay</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCheckPendingStatus}
                        disabled={paymentStage === "verifying"}
                        className="button secondary small"
                      >
                        <RefreshCw size={14} aria-hidden="true" />
                        <span>Check Payment Status</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p>
                      Your application record has been saved cleanly with reference <strong>{orderInfo.reference}</strong> and status <strong>Pending</strong>.
                    </p>
                    <div className="welfare-method-actions">
                      <button
                        type="button"
                        disabled
                        className="button primary large"
                        aria-disabled="true"
                      >
                        <Lock size={17} aria-hidden="true" />
                        <span>Razorpay Integration Pending Configuration</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="welfare-cta-center welfare-payment-footer-actions">
              <button
                type="button"
                onClick={handleRetryPayment}
                disabled={paymentStage === "verifying"}
                className="button secondary"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>{paymentStage === "failed" ? "Retry Payment / Edit Form" : "Edit Contribution Details"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Payment Success Receipt View */}
        {paymentStage === "success" && receiptInfo && (
          <div className="welfare-card glass welfare-receipt-card">
            <div className="welfare-receipt-icon">
              <CheckCircle2 size={38} aria-hidden="true" />
            </div>
            <h2>Payment Successful · Thank You!</h2>
            <p className="welfare-receipt-sub">
              Your voluntary welfare contribution has been verified and an official receipt has been issued.
            </p>

            <div className="welfare-receipt-summary">
              <div><span>Receipt No:</span><strong>{receiptInfo.receiptNumber}</strong></div>
              <div><span>Reference ID:</span><strong>{receiptInfo.contribution?.reference || orderInfo?.reference}</strong></div>
              <div><span>Contributor:</span><strong>{receiptInfo.contribution?.fullName || fullName}</strong></div>
              <div><span>Purpose:</span><strong>{receiptInfo.contribution?.purpose || purpose}</strong></div>
              <div>
                <span>Verified Amount:</span>
                <strong>₹{Number(receiptInfo.contribution?.amount || orderInfo?.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
              </div>
              {receiptInfo.contribution?.paymentMode === "test" && (
                <div><span>Gateway Mode:</span><strong>Razorpay Test Mode (Sandbox Verified)</strong></div>
              )}
            </div>

            <div className="welfare-hero-actions">
              {receiptInfo.receiptDownloadUrl && (
                <a
                  href={receiptInfo.receiptDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button primary large"
                >
                  <Download size={18} aria-hidden="true" />
                  <span>Download Official Receipt (PDF)</span>
                </a>
              )}
              <button type="button" onClick={handleResetComplete} className="button secondary large">
                <span>Make Another Contribution</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function UanGuidanceView() {
  const [uanName, setUanName] = useState("");
  const [uanEmail, setUanEmail] = useState("");
  const [uanMobile, setUanMobile] = useState("");
  const [uanNumber, setUanNumber] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [documentConsent, setDocumentConsent] = useState(false);
  const [uanMsg, setUanMsg] = useState("");
  const [uanConsent, setUanConsent] = useState(false);

  const [uanErrors, setUanErrors] = useState({});
  const [uanBannerError, setUanBannerError] = useState("");
  const [uanSubmitting, setUanSubmitting] = useState(false);
  const [uanSubmitted, setUanSubmitted] = useState(null);

  const uanRefs = {
    fullName: useRef(null),
    email: useRef(null),
    mobile: useRef(null),
    uan: useRef(null),
    aadhaar: useRef(null),
    pan: useRef(null),
    documentConsent: useRef(null),
    message: useRef(null),
    consent: useRef(null),
  };

  useEffect(() => {
    // Explicitly ensure optional sensitive IDs never persist in browser storage
    try {
      sessionStorage.removeItem("agni_uan_aadhaar");
      sessionStorage.removeItem("agni_uan_pan");
      localStorage.removeItem("agni_uan_aadhaar");
      localStorage.removeItem("agni_uan_pan");
    } catch {}
  }, []);

  const clearUanErr = (field) => {
    if (uanErrors[field]) {
      setUanErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (uanBannerError) setUanBannerError("");
  };

  const handleUanSubmit = async (e) => {
    e.preventDefault();
    if (uanSubmitting) return;

    const errs = {};
    const cleanMobile = uanMobile.replace(/\D/g, "");
    const cleanUan = uanNumber.replace(/\s+/g, "");
    const cleanAadhaar = aadhaarNumber.replace(/[\s-]+/g, "");
    const cleanPan = panNumber.trim().replace(/\s+/g, "").toUpperCase();

    if (!uanName.trim()) errs.fullName = "Full Name is required.";
    if (!uanEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(uanEmail.trim())) {
      errs.email = "Please enter a valid email address.";
    }
    if (cleanMobile.length !== 10) errs.mobile = "Please enter a valid 10-digit mobile number.";
    if (cleanUan && !/^\d{12}$/.test(cleanUan)) {
      errs.uan = "If provided, UAN must be exactly 12 digits.";
    }
    if (!cleanAadhaar || !/^\d{12}$/.test(cleanAadhaar)) {
      errs.aadhaar = "A valid 12-digit Aadhaar Card Number is required.";
    }
    if (!cleanPan || !/^[A-Z]{5}\d{4}[A-Z]$/.test(cleanPan)) {
      errs.pan = "A valid 10-character PAN Number is required (e.g. ABCDE1234F).";
    }
    if (!documentConsent) {
      errs.documentConsent = "Please acknowledge the privacy consent before submitting Aadhaar and PAN details.";
    }
    if (!uanMsg.trim()) errs.message = "Please describe your UAN or UMANG guidance requirement.";
    if (!uanConsent) errs.consent = "Please accept the guidance consent checkbox to submit.";

    setUanErrors(errs);
    const firstKey = [
      "fullName",
      "email",
      "mobile",
      "uan",
      "aadhaar",
      "pan",
      "documentConsent",
      "message",
      "consent",
    ].find((k) => Boolean(errs[k]));

    if (firstKey) {
      setUanBannerError("Please fix the highlighted fields before submitting your assistance request.");
      const el = uanRefs[firstKey]?.current;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        if (typeof el.focus === "function") el.focus();
      }
      return;
    }

    setUanBannerError("");
    setUanSubmitting(true);

    try {
      const res = await api("/uan-assistance", {
        method: "POST",
        body: {
          fullName: uanName.trim(),
          email: uanEmail.trim(),
          mobile: cleanMobile,
          uan: cleanUan || undefined,
          aadhaar: cleanAadhaar || undefined,
          pan: cleanPan || undefined,
          documentConsent: Boolean(documentConsent || (!cleanAadhaar && !cleanPan ? false : documentConsent)),
          message: uanMsg.trim(),
          consent: uanConsent,
        },
      });
      setUanSubmitted(res);
      // Clear optional sensitive inputs from component memory right after submission
      setAadhaarNumber("");
      setPanNumber("");
      setDocumentConsent(false);
    } catch (err) {
      setUanBannerError(err.message || "Failed to submit UAN assistance request.");
      if (err.field && uanRefs[err.field]?.current) {
        setUanErrors((prev) => ({ ...prev, [err.field]: err.message }));
        uanRefs[err.field].current.scrollIntoView({ behavior: "smooth", block: "center" });
        uanRefs[err.field].current.focus();
      }
    } finally {
      setUanSubmitting(false);
    }
  };

  return (
    <div className="welfare-page-root">
      <div className="container welfare-top-nav">
        <Link to="/donate/epfo" className="button secondary small welfare-back-btn">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to EPFO Donate</span>
        </Link>
      </div>

      <section className="welfare-main-section container">
        <div className="welfare-section-head">
          <div className="welfare-hero-badge">
            <HelpCircle size={14} aria-hidden="true" />
            <span>Free Employee Awareness &amp; UMANG Support</span>
          </div>
          <h1>UAN Assistance &amp; Employee Guidance</h1>
          <p>
            Need help finding your Universal Account Number (UAN) or navigating the UMANG portal? Submit the assistance form first or follow our official UMANG guide directly below.
          </p>
        </div>

        {/* UAN ASSISTANCE FORM */}
        <div className="welfare-card glass welfare-uan-form-card">
          <h2>UAN Assistance &amp; Employee Guidance Form</h2>
          <p className="welfare-card-sub">
            Share your contact details and guidance question below. Assistance is free of cost.
          </p>

          {uanSubmitted ? (
            <div className="welfare-status-banner is-success" role="status">
              <CheckCircle2 size={22} aria-hidden="true" />
              <div className="welfare-success-details">
                <strong>UAN Assistance Request Received ({uanSubmitted.requestId})</strong>
                <p>{uanSubmitted.message}</p>
                {(uanSubmitted.aadhaarMasked || uanSubmitted.panMasked) && (
                  <p className="welfare-masked-note">
                    Optional verification metadata securely encrypted:
                    {uanSubmitted.aadhaarMasked ? ` Aadhaar ${uanSubmitted.aadhaarMasked}` : ""}
                    {uanSubmitted.panMasked ? ` · PAN ${uanSubmitted.panMasked}` : ""}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setUanSubmitted(null);
                    setUanMsg("");
                  }}
                  className="button secondary small"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleUanSubmit} noValidate>
              {uanBannerError && (
                <div className="welfare-status-banner is-error" role="alert">
                  <AlertCircle size={18} aria-hidden="true" />
                  <span>{uanBannerError}</span>
                </div>
              )}

              <div className="form-grid welfare-form-grid">
                <div className="field">
                  <label htmlFor="uan-name">Full Name <span className="required">*</span></label>
                  <input
                    id="uan-name"
                    ref={uanRefs.fullName}
                    type="text"
                    value={uanName}
                    onChange={(e) => { setUanName(e.target.value); clearUanErr("fullName"); }}
                    placeholder="Enter your full name"
                    aria-invalid={Boolean(uanErrors.fullName)}
                    required
                  />
                  {uanErrors.fullName && <small className="field-error">{uanErrors.fullName}</small>}
                </div>

                <div className="field">
                  <label htmlFor="uan-email">Email Address <span className="required">*</span></label>
                  <input
                    id="uan-email"
                    ref={uanRefs.email}
                    type="email"
                    value={uanEmail}
                    onChange={(e) => { setUanEmail(e.target.value); clearUanErr("email"); }}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(uanErrors.email)}
                    required
                  />
                  {uanErrors.email && <small className="field-error">{uanErrors.email}</small>}
                </div>

                <div className="field">
                  <label htmlFor="uan-mobile">Mobile Number <span className="required">*</span></label>
                  <input
                    id="uan-mobile"
                    ref={uanRefs.mobile}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={uanMobile}
                    onChange={(e) => {
                      setUanMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                      clearUanErr("mobile");
                    }}
                    placeholder="10-digit mobile number"
                    aria-invalid={Boolean(uanErrors.mobile)}
                    required
                  />
                  {uanErrors.mobile && <small className="field-error">{uanErrors.mobile}</small>}
                </div>

                <div className="field">
                  <label htmlFor="uan-num">Existing 12-Digit UAN (Optional)</label>
                  <input
                    id="uan-num"
                    ref={uanRefs.uan}
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={uanNumber}
                    onChange={(e) => {
                      setUanNumber(e.target.value.replace(/\D/g, "").slice(0, 12));
                      clearUanErr("uan");
                    }}
                    placeholder="12-digit UAN (if known)"
                    aria-invalid={Boolean(uanErrors.uan)}
                  />
                  {uanErrors.uan && <small className="field-error">{uanErrors.uan}</small>}
                </div>

                <div className="field">
                  <label htmlFor="uan-aadhaar">Aadhaar Card Number <span className="required">*</span></label>
                  <input
                    id="uan-aadhaar"
                    ref={uanRefs.aadhaar}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={14}
                    value={aadhaarNumber}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 12);
                      const grouped = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
                      setAadhaarNumber(grouped);
                      clearUanErr("aadhaar");
                    }}
                    placeholder="12-digit Aadhaar Number (XXXX XXXX XXXX)"
                    aria-invalid={Boolean(uanErrors.aadhaar)}
                    required
                  />
                  {uanErrors.aadhaar && <small className="field-error">{uanErrors.aadhaar}</small>}
                </div>

                <div className="field">
                  <label htmlFor="uan-pan">PAN Number <span className="required">*</span></label>
                  <input
                    id="uan-pan"
                    ref={uanRefs.pan}
                    type="text"
                    autoComplete="off"
                    maxLength={10}
                    value={panNumber}
                    onChange={(e) => {
                      setPanNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10));
                      clearUanErr("pan");
                    }}
                    placeholder="10-character PAN (e.g. ABCDE1234F)"
                    aria-invalid={Boolean(uanErrors.pan)}
                    required
                  />
                  {uanErrors.pan && <small className="field-error">{uanErrors.pan}</small>}
                </div>

                <div className="field wide">
                  <div className="welfare-privacy-box">
                    <Lock size={16} aria-hidden="true" />
                    <div>
                      <strong>Privacy &amp; Data Protection Notice (Mandatory Aadhaar &amp; PAN):</strong>
                      <p>
                        Aadhaar and PAN details are required strictly for identity verification during UAN assistance. Values are transmitted securely over HTTPS, encrypted with AES-256-GCM at rest, masked for administrative review, and never written to browser storage or logs. AGNI never asks for OTPs or passwords.
                      </p>
                      <div className="welfare-doc-consent-field">
                        <label className="welfare-checkbox-label">
                          <input
                            ref={uanRefs.documentConsent}
                            type="checkbox"
                            className="welfare-checkbox-input"
                            checked={documentConsent}
                            onChange={(e) => {
                              setDocumentConsent(e.target.checked);
                              clearUanErr("documentConsent");
                            }}
                            aria-invalid={Boolean(uanErrors.documentConsent)}
                            required
                          />
                          <span>
                            I consent to encrypted storage and masked processing of my Aadhaar and PAN details strictly for UAN guidance. <span className="required">*</span>
                          </span>
                        </label>
                        {uanErrors.documentConsent && <small className="field-error">{uanErrors.documentConsent}</small>}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="field wide">
                  <label htmlFor="uan-msg">
                    Describe Your UAN / UMANG Question <span className="required">*</span>
                  </label>
                  <textarea
                    id="uan-msg"
                    ref={uanRefs.message}
                    rows={3}
                    value={uanMsg}
                    onChange={(e) => { setUanMsg(e.target.value); clearUanErr("message"); }}
                    placeholder="Example: How do I check my active UAN or link mobile number via UMANG?"
                    aria-invalid={Boolean(uanErrors.message)}
                    required
                  />
                  {uanErrors.message && <small className="field-error">{uanErrors.message}</small>}
                </div>
              </div>

              <div className="welfare-checkbox-stack">
                <div className="field">
                  <label className="welfare-checkbox-label">
                    <input
                      ref={uanRefs.consent}
                      type="checkbox"
                      checked={uanConsent}
                      onChange={(e) => { setUanConsent(e.target.checked); clearUanErr("consent"); }}
                      aria-invalid={Boolean(uanErrors.consent)}
                    />
                    <span>
                      I agree to receive free UAN guidance from AGNI Rural Welfare Society coordinators and understand AGNI does not ask for EPFO passwords or OTPs. <span className="required">*</span>
                    </span>
                  </label>
                  {uanErrors.consent && <small className="field-error">{uanErrors.consent}</small>}
                </div>
              </div>

              <div className="welfare-cta-center">
                <button
                  type="submit"
                  disabled={uanSubmitting}
                  className="button primary large welfare-submit-btn"
                >
                  {uanSubmitting ? (
                    <>
                      <RefreshCw size={18} className="spin" aria-hidden="true" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <span>SUBMIT ASSISTANCE REQUEST</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* SECTION B: UMANG APP TUTORIAL (DIRECTLY BELOW FORM) */}
        <section className="welfare-umang-section" aria-labelledby="umang-guide-heading">
          <div className="welfare-section-head">
            <div className="welfare-hero-badge">
              <Smartphone size={14} aria-hidden="true" />
              <span>Official Step-by-Step Guide</span>
            </div>
            <h2 id="umang-guide-heading">How to Find Your UAN Using the UMANG App</h2>
            <p>
              Follow these 6 simple steps on the official Government of India UMANG app to check your UAN directly on your mobile phone.
            </p>
          </div>

          <div className="welfare-umang-grid">
            {UMANG_STEPS.map((st) => (
              <div key={st.step} className="welfare-umang-card glass">
                <div className="welfare-umang-step-num">{st.step}</div>
                <h3>{st.title}</h3>
                <p>{st.desc}</p>
              </div>
            ))}
          </div>

          <div className="welfare-hero-actions welfare-portal-links">
            <a
              href="https://web.umang.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="button primary"
            >
              <span>Open UMANG Portal (Official)</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
            <a
              href="https://www.epfindia.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="button secondary"
            >
              <span>EPFO Member Portal</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
      </section>
    </div>
  );
}

export function EmployeeWelfarePage({ view = "landing" }) {
  if (view === "welfare") return <WelfareContributionView />;
  if (view === "uan") return <UanGuidanceView />;
  return <EpfoLandingView />;
}

export default EmployeeWelfarePage;
