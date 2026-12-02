import React, { useState } from "react";
import {
  Sparkles,
  Landmark,
  ExternalLink,
  FileText,
  ShieldCheck,
  Shield,
  HelpCircle,
  CheckCircle2,
  Lock,
} from "lucide-react";

export function UanInformationPanel() {
  const [activeGuideTab, setActiveGuideTab] = useState("about"); // about | find | activate | security

  return (
    <div
      className="epfo-uan-panel glass"
      style={{
        padding: "24px",
        borderRadius: "16px",
        marginBottom: "28px",
        border: "1px solid var(--border)",
        background: "rgba(255, 255, 255, 0.8)",
      }}
    >
      {/* Top Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "12px",
          borderBottom: "1px solid var(--border)",
          paddingBottom: "16px",
          marginBottom: "16px",
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(10, 92, 83, 0.1)",
              color: "var(--accent)",
              padding: "4px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            <Sparkles size={14} /> Universal Account Number (UAN) Guide
          </div>
          <h3 style={{ margin: "8px 0 4px", fontSize: "20px", color: "var(--accent)" }}>
            Understanding Your Universal Account Number (UAN)
          </h3>
          <p style={{ margin: 0, fontSize: "13.5px", color: "var(--muted)" }}>
            Official guide, recovery procedure, and statutory clarification under the Ministry of Labour &amp; Employment, Govt. of India.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <a
            href="https://www.epfindia.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="button secondary small"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px", textDecoration: "none" }}
          >
            <Landmark size={14} />
            <span>EPFO Portal</span>
            <ExternalLink size={12} />
          </a>
          <a
            href="https://unifiedportal-mem.epfindia.gov.in/memberinterface/"
            target="_blank"
            rel="noreferrer"
            className="button primary small"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px", textDecoration: "none" }}
          >
            <ExternalLink size={14} />
            <span>Member e-Sewa</span>
          </a>
        </div>
      </div>

      {/* Mini Nav for UAN Panel */}
      <div className="tab-bar" style={{ marginBottom: "18px" }}>
        <button
          type="button"
          className={activeGuideTab === "about" ? "active" : ""}
          onClick={() => setActiveGuideTab("about")}
        >
          What is UAN &amp; Why It's Used
        </button>
        <button
          type="button"
          className={activeGuideTab === "find" ? "active" : ""}
          onClick={() => setActiveGuideTab("find")}
        >
          Where to Find Your UAN
        </button>
        <button
          type="button"
          className={activeGuideTab === "activate" ? "active" : ""}
          onClick={() => setActiveGuideTab("activate")}
        >
          How to Activate / Recover UAN
        </button>
        <button
          type="button"
          className={activeGuideTab === "security" ? "active" : ""}
          onClick={() => setActiveGuideTab("security")}
        >
          Statutory Compliance &amp; Safety
        </button>
      </div>

      {/* Tab 1: What is UAN */}
      {activeGuideTab === "about" && (
        <div style={{ fontSize: "14px", lineHeight: "1.6", color: "var(--text)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
            <div style={{ padding: "16px", background: "rgba(10, 92, 83, 0.04)", borderRadius: "10px", borderLeft: "4px solid var(--accent)" }}>
              <h4 style={{ margin: "0 0 6px", fontSize: "15px", color: "var(--accent)" }}>What is a UAN?</h4>
              <p style={{ margin: 0, fontSize: "13.5px" }}>
                The <strong>Universal Account Number (UAN)</strong> is a unique 12-digit permanent identification number allotted by the Employees' Provident Fund Organisation (EPFO) under the Ministry of Labour and Employment, Government of India. It acts as an umbrella identifier for all Member IDs (PF Account numbers) allocated to an individual by various employers throughout their employment lifecycle.
              </p>
            </div>
            <div style={{ padding: "16px", background: "rgba(10, 92, 83, 0.04)", borderRadius: "10px", borderLeft: "4px solid #10b981" }}>
              <h4 style={{ margin: "0 0 6px", fontSize: "15px", color: "#047857" }}>Why is UAN Used?</h4>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px" }}>
                <li><strong>Unified PF Tracking:</strong> Consolidates all previous and present provident fund accounts in one central ledger.</li>
                <li><strong>Hassle-Free Account Transfer:</strong> Automatically links your PF balance when changing employers without manual transfer forms.</li>
                <li><strong>Online Passbook &amp; Claims:</strong> Enables instant download of electronic EPF passbooks and online claim settlements.</li>
                <li><strong>Transparency:</strong> Employees receive monthly SMS notifications whenever an employer deposits statutory contributions.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Where to Find */}
      {activeGuideTab === "find" && (
        <div style={{ fontSize: "14px", lineHeight: "1.6" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
            <div style={{ padding: "16px", background: "#f8fafc", borderRadius: "10px", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "var(--accent)", marginBottom: "6px" }}>
                <FileText size={16} /> 1. Monthly Payslip
              </div>
              <p style={{ margin: 0, fontSize: "13px", color: "var(--muted)" }}>
                Most employers print your 12-digit UAN alongside your Employee ID, PF Account Number, and PAN details on monthly salary slips.
              </p>
            </div>
            <div style={{ padding: "16px", background: "#f8fafc", borderRadius: "10px", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "var(--accent)", marginBottom: "6px" }}>
                <ShieldCheck size={16} /> 2. Form 16 / Tax Certificate
              </div>
              <p style={{ margin: 0, fontSize: "13px", color: "var(--muted)" }}>
                Part A or B of your annual Form 16 tax certificate issued by your employer frequently lists your registered UAN identifier.
              </p>
            </div>
            <div style={{ padding: "16px", background: "#f8fafc", borderRadius: "10px", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "var(--accent)", marginBottom: "6px" }}>
                <Landmark size={16} /> 3. Official EPFO Portal
              </div>
              <p style={{ margin: 0, fontSize: "13px", color: "var(--muted)" }}>
                Visit the EPFO Member Portal and click "Know your UAN". Enter your registered mobile number and Aadhaar/PAN to view your UAN via SMS.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Activation / Recovery Steps */}
      {activeGuideTab === "activate" && (
        <div style={{ fontSize: "14px", lineHeight: "1.6" }}>
          <div style={{ background: "rgba(0,0,0,0.02)", padding: "16px", borderRadius: "10px", border: "1px solid var(--border)" }}>
            <h4 style={{ margin: "0 0 12px", fontSize: "15px", color: "var(--accent)" }}>Step-by-Step UAN Activation Procedure:</h4>
            <ol style={{ margin: 0, paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "13.5px" }}>
              <li>
                <strong>Step 1:</strong> Navigate to the official EPFO Unified Member Portal at{" "}
                <a
                  href="https://unifiedportal-mem.epfindia.gov.in/memberinterface/"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "var(--accent)", fontWeight: 700 }}
                >
                  unifiedportal-mem.epfindia.gov.in
                </a>.
              </li>
              <li>
                <strong>Step 2:</strong> Under the <em>Important Links</em> section on the bottom right, select <strong>"Activate UAN"</strong> (or "Know your UAN" if forgotten).
              </li>
              <li>
                <strong>Step 3:</strong> Input your 12-digit UAN (or Member ID), Aadhaar Number, Full Name (strictly matching Aadhaar), Date of Birth, and Mobile Number linked to Aadhaar.
              </li>
              <li>
                <strong>Step 4:</strong> Check the declaration box and click <strong>"Get Authorization PIN"</strong>. An OTP will be dispatched to your Aadhaar-linked mobile.
              </li>
              <li>
                <strong>Step 5:</strong> Enter the OTP and click <strong>"Validate OTP and Activate UAN"</strong>. Your portal password will be delivered via SMS.
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* Tab 4: Statutory Compliance & Safety */}
      {activeGuideTab === "security" && (
        <div style={{ fontSize: "14px", lineHeight: "1.6" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
            <div style={{ padding: "16px", background: "#fef2f2", borderRadius: "10px", border: "1px solid #fecaca" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "#991b1b", marginBottom: "6px" }}>
                <Shield size={16} /> Statutory Independence
              </div>
              <p style={{ margin: 0, fontSize: "13px", color: "#7f1d1d" }}>
                <strong>Agni Rural Welfare Society (Govt. Regd. No. S/1L/55059)</strong> is an independent non-profit registered charitable society. This portal is maintained solely for non-profit employee record assistance, training, and social welfare facilitation. It is not owned or operated by EPFO.
              </p>
            </div>
            <div style={{ padding: "16px", background: "#f0fdf4", borderRadius: "10px", border: "1px solid #bbf7d0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "#166534", marginBottom: "6px" }}>
                <ShieldCheck size={16} /> Privacy &amp; Credential Protection
              </div>
              <p style={{ margin: 0, fontSize: "13px", color: "#14532d" }}>
                Providing your UAN on this website <strong>does NOT</strong> authorize any withdrawals or deductions from your government EPF account. We <strong>NEVER</strong> request your EPFO password, login credentials, OTPs, or biometrics. Never disclose these credentials to anyone.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
