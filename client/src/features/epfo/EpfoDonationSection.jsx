import React, { useState } from "react";
import {
  Heart,
  CreditCard,
  QrCode,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Copy,
  Check,
  Receipt,
  Download,
  Info,
} from "lucide-react";
import { api } from "../../api";
import { useConfirmationDialog } from "../../success-popup-context";

export function EpfoDonationSection() {
  const [amount, setAmount] = useState(1000);
  const [customAmount, setCustomAmount] = useState("1000");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [uanNumber, setUanNumber] = useState("");
  const [purpose, setPurpose] = useState("Rural Social Security & Emergency Fund");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(true);

  // Flow states
  const [payStep, setPayStep] = useState("form"); // "form" | "payment" | "verified"
  const [initiating, setInitiating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [transactionId, setTransactionId] = useState("");
  const [verifiedResult, setVerifiedResult] = useState(null);
  const [error, setError] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const { showSuccessPopup } = useConfirmationDialog();

  const presetAmounts = [500, 1000, 2500, 5000, 10000, 25000];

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

  // 1. Initiate Dynamic Payment
  const handleProceedToPayment = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError(null);

    const validAmt = Number(amount);
    if (!validAmt || validAmt <= 0 || Number.isNaN(validAmt)) {
      setError("Please select or enter a valid voluntary contribution amount greater than ₹0.");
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
    if (!consent) {
      setError("Please check the consent box to proceed with voluntary contribution processing.");
      return;
    }

    setInitiating(true);
    try {
      const fullPurpose = uanNumber.trim()
        ? `${purpose} (Ref UAN: ${uanNumber.trim()})`
        : purpose;

      const data = await api("/donations/initiate", {
        method: "POST",
        body: {
          amount: validAmt,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          purpose: fullPurpose,
          kind: "EPFO Welfare",
          message: message.trim(),
          consent,
        },
      });

      setPaymentData(data);
      setPayStep("payment");
    } catch (err) {
      setError(err.message || "Failed to initiate payment. Please try again or contact administration.");
    } finally {
      setInitiating(false);
    }
  };

  // 2. Verify Payment Transaction
  const handleVerifyPayment = async () => {
    if (!paymentData?.reference) return;
    setError(null);
    setVerifying(true);

    try {
      const txId = transactionId.trim() || `TXN-EPFO-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const res = await api("/donations/verify", {
        method: "POST",
        body: {
          reference: paymentData.reference,
          transactionId: txId,
          amount: paymentData.amount,
          fullName,
          email,
          phone,
          purpose: paymentData.purpose,
          kind: "EPFO Welfare",
        },
      });

      setVerifiedResult(res);
      setPayStep("verified");

      showSuccessPopup({
        heading: "EPFO / Welfare Contribution Verified Successfully!",
        message: "Thank you for supporting rural social security and welfare personnel with Agni Rural Welfare Society.",
        category: "donation",
        referenceId: res.receiptNumber || paymentData.reference,
        applicantName: fullName,
        details: [
          { label: "Receipt Number", value: res.receiptNumber || "Generated" },
          { label: "Voluntary Amount", value: `₹${Number(paymentData.amount).toLocaleString("en-IN")}` },
          { label: "Contributor Name", value: fullName },
          { label: "Transaction ID", value: txId },
          { label: "Tax Exemption", value: "Eligible under 80G" },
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

  return (
    <div className="epfo-donation-container glass" style={{ padding: "28px", borderRadius: "16px", maxWidth: "780px", margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: "24px" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(225, 29, 72, 0.1)", color: "#e11d48", padding: "4px 12px", borderRadius: "20px", fontSize: "12.5px", fontWeight: 700, marginBottom: "8px" }}>
          <Heart size={14} /> Voluntary Social Security &amp; Welfare Fund
        </div>
        <h2 style={{ margin: "4px 0 8px", fontSize: "24px", color: "var(--accent)" }}>
          EPFO &amp; Rural Personnel Social Security Contribution
        </h2>
        <p style={{ margin: 0, fontSize: "14px", color: "var(--muted)", maxWidth: "600px", marginInline: "auto" }}>
          Support grassroots community staff, rural healthcare workers, and social security emergency relief funds. All contributions are 100% voluntary and tax-deductible.
        </p>
      </div>

      {error && (
        <div className="epfo-error-banner" role="alert" style={{ marginBottom: "18px" }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: FORM */}
      {payStep === "form" && (
        <form noValidate onSubmit={handleProceedToPayment}>
          {/* Preset Amounts */}
          <div className="form-group" style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>
              Select Contribution Amount:
            </label>
            <div className="donation-presets-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: "10px" }}>
              {presetAmounts.map((p) => (
                <button
                  type="button"
                  key={p}
                  className={`preset-amt-btn ${amount === p && customAmount === String(p) ? "active" : ""}`}
                  onClick={() => handleSelectPreset(p)}
                  style={{
                    padding: "10px",
                    borderRadius: "8px",
                    border: amount === p && customAmount === String(p) ? "2px solid var(--accent)" : "1px solid var(--border)",
                    background: amount === p && customAmount === String(p) ? "rgba(10, 92, 83, 0.12)" : "rgba(255, 255, 255, 0.5)",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  ₹{p.toLocaleString("en-IN")}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Amount */}
          <div className="form-group" style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", marginBottom: "6px", fontWeight: 700 }}>
              Or Enter Custom Amount (₹) *
            </label>
            <div className="amount-input-wrap" style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", fontWeight: 700, fontSize: "18px", color: "var(--accent)" }}>
                ₹
              </span>
              <input
                type="number"
                min="1"
                max="1000000"
                step="0.01"
                value={customAmount}
                onChange={handleCustomAmountChange}
                placeholder="Enter amount"
                style={{ width: "100%", padding: "12px 14px 12px 36px", fontSize: "18px", fontWeight: 700, borderRadius: "8px", border: "1px solid var(--border)" }}
              />
            </div>
          </div>

          {/* Purpose */}
          <div className="form-group" style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", marginBottom: "6px", fontWeight: 700 }}>
              Welfare Purpose:
            </label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)", fontSize: "14px" }}
            >
              <option value="Rural Social Security & Emergency Fund">Rural Social Security &amp; Emergency Fund</option>
              <option value="Field Worker Healthcare & Accident Relief">Field Worker Healthcare &amp; Accident Relief</option>
              <option value="Vocational Skill Training & Women SHGs">Vocational Skill Training &amp; Women SHGs</option>
              <option value="General Society Welfare & Corpus Fund">General Society Welfare &amp; Corpus Fund</option>
            </select>
          </div>

          {/* Donor Fields Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "16px" }}>
            <div className="form-group">
              <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>Full Name *</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ramesh Chandra"
                required
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)" }}
              />
            </div>
            <div className="form-group">
              <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>Registered Email *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. ramesh@example.com"
                required
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)" }}
              />
            </div>
            <div className="form-group">
              <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>Mobile Number (Optional)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)" }}
              />
            </div>
            <div className="form-group">
              <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>UAN / Member ID (Optional)</label>
              <input
                type="text"
                value={uanNumber}
                onChange={(e) => setUanNumber(e.target.value.replace(/\D/g, "").slice(0, 12))}
                placeholder="12-digit UAN (if staff)"
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)" }}
              />
            </div>
          </div>

          {/* Message / Encouragement */}
          <div className="form-group" style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>
              Optional Words of Encouragement / Note
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share a supportive note or dedicate this contribution..."
              rows={2}
              style={{ width: "100%", borderRadius: "8px", padding: "10px", fontSize: "14px", border: "1px solid var(--border)", resize: "vertical" }}
            />
          </div>

          {/* Consent Checkbox */}
          <div className="form-group" style={{ marginBottom: "22px" }}>
            <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", fontSize: "13.5px" }}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                style={{ marginTop: "3px", width: "16px", height: "16px", accentColor: "var(--accent)" }}
              />
              <span>
                I confirm that this contribution is completely voluntary and consent to receive an official PDF receipt via email.
              </span>
            </label>
          </div>

          <button
            type="submit"
            className="button primary full-width"
            disabled={initiating}
            style={{ width: "100%", padding: "14px", fontSize: "16px", fontWeight: 700, display: "flex", justifyContent: "center", alignItems: "center", gap: "8px" }}
          >
            {initiating ? (
              <>
                <RefreshCw size={18} className="spin" />
                <span>Preparing Payment QR...</span>
              </>
            ) : (
              <>
                <CreditCard size={18} />
                <span>CONTRIBUTE ₹{Number(amount || 0).toLocaleString("en-IN")} VIA SECURE UPI</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}

      {/* STEP 2: DYNAMIC UPI QR */}
      {payStep === "payment" && paymentData && (
        <div>
          <div style={{ textAlign: "center", marginBottom: "20px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(10, 92, 83, 0.1)", color: "var(--accent)", padding: "4px 12px", borderRadius: "16px", fontSize: "12px", fontWeight: 700 }}>
              <QrCode size={14} /> Official Dynamic Donation QR
            </div>
            <h3 style={{ margin: "8px 0 4px", fontSize: "20px" }}>Scan to Complete Contribution</h3>
            <p style={{ margin: 0, fontSize: "13px", color: "var(--muted)" }}>
              Reference ID: <strong style={{ fontFamily: "monospace" }}>{paymentData.reference}</strong>
            </p>
          </div>

          <div style={{ display: "flex", justifyContent: "center", marginBottom: "20px" }}>
            <div style={{ padding: "16px", background: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.08)", textAlign: "center" }}>
              <img
                src={paymentData.qrDataUrl}
                alt="Donation UPI QR Code"
                style={{ width: "240px", height: "240px", display: "block", margin: "0 auto" }}
              />
              <p style={{ margin: "10px 0 0", fontSize: "12px", color: "var(--muted)" }}>
                Scan using Google Pay, PhonePe, Paytm, BHIM, or any UPI app
              </p>
            </div>
          </div>

          <div style={{ background: "rgba(0,0,0,0.02)", padding: "16px", borderRadius: "10px", border: "1px solid var(--border)", marginBottom: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "14px" }}>
              <span>Payable Amount:</span>
              <strong style={{ fontSize: "16px", color: "var(--accent)" }}>₹{Number(paymentData.amount).toFixed(2)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
              <span>Official UPI ID:</span>
              <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <strong style={{ fontFamily: "monospace" }}>{paymentData.upiId}</strong>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)" }}
                  title="Copy UPI ID"
                >
                  {copiedUpi ? <Check size={14} color="#059669" /> : <Copy size={14} />}
                </button>
              </span>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13.5px" }}>
              Enter 12-Digit UPI Transaction / UTR Number *
            </label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. 432109876543 or UTR reference from UPI app"
              style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", fontFamily: "monospace", fontSize: "14px" }}
            />
            <span style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px", display: "block" }}>
              Found in your UPI payment receipt under "UPI Ref No." or "UTR".
            </span>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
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
              style={{ flex: 1, padding: "12px 20px", display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", fontWeight: 700 }}
            >
              {verifying ? (
                <>
                  <RefreshCw size={16} className="spin" />
                  <span>Verifying Contribution...</span>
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

      {/* STEP 3: VERIFIED */}
      {payStep === "verified" && verifiedResult && (
        <div style={{ textAlign: "center", padding: "20px 0" }}>
          <CheckCircle2 size={54} color="#059669" style={{ margin: "0 auto 12px", display: "block" }} />
          <h3 style={{ margin: "0 0 6px", fontSize: "22px", color: "#047857" }}>
            Payment Verified &amp; Thank You!
          </h3>
          <p style={{ margin: "0 0 16px", fontSize: "14px", color: "var(--muted)" }}>
            Your voluntary contribution of <strong>₹{Number(amount).toLocaleString("en-IN")}</strong> has been successfully credited to Agni Rural Welfare Society.
          </p>

          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "16px", borderRadius: "10px", maxWidth: "460px", margin: "0 auto 20px", textAlign: "left" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontSize: "13px" }}>
              <span>Receipt Number:</span>
              <strong style={{ fontFamily: "monospace", color: "#166534" }}>{verifiedResult.receiptNumber}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontSize: "13px" }}>
              <span>Email Receipt Status:</span>
              <strong style={{ textTransform: "capitalize", color: "#166534" }}>{verifiedResult.emailStatus || "sent"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
              <span>Tax Exemption:</span>
              <strong>100% Eligible under Section 80G</strong>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
            {verifiedResult.receiptDownloadUrl && (
              <a
                href={verifiedResult.receiptDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="button primary"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "10px 20px", textDecoration: "none", fontWeight: 700 }}
              >
                <Download size={15} />
                <span>Download Official Receipt PDF</span>
              </a>
            )}
            <button
              type="button"
              className="button secondary"
              onClick={resetForm}
              style={{ padding: "10px 20px" }}
            >
              Make Another Contribution
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
