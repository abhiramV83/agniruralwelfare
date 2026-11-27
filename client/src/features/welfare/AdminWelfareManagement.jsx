import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  Filter,
  Download,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Receipt,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  HelpCircle,
  Mail,
  Phone,
  Calendar,
  RefreshCw,
  FileText,
  DollarSign,
  ShieldCheck,
  Building,
  Check,
  X,
  CreditCard,
} from "lucide-react";
import { api } from "../../api";

export function AdminWelfareManagement() {
  const [activeSubTab, setActiveSubTab] = useState("contributions"); // 'contributions' | 'uan'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Analytics
  const [analytics, setAnalytics] = useState(null);

  // Contributions state
  const [contributions, setContributions] = useState([]);
  const [contribPagination, setContribPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });
  const [contribSearch, setContribSearch] = useState("");
  const [contribStatus, setContribStatus] = useState("all");
  const [contribPurpose, setContribPurpose] = useState("all");
  const [contribPage, setContribPage] = useState(1);

  // UAN Assistance state
  const [uanRequests, setUanRequests] = useState([]);
  const [uanPagination, setUanPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });
  const [uanSearch, setUanSearch] = useState("");
  const [uanStatus, setUanStatus] = useState("all");
  const [uanPage, setUanPage] = useState(1);

  // Status update modal for UAN request
  const [selectedUan, setSelectedUan] = useState(null);
  const [updatingUan, setUpdatingUan] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [actionSuccess, setActionSuccess] = useState(null);

  const fetchAnalytics = async () => {
    try {
      const data = await api("/admin/welfare-contributions/analytics");
      if (data && data.success) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error("Failed to load welfare analytics:", err);
    }
  };

  const fetchContributions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(contribPage),
        limit: "10",
        status: contribStatus,
        purpose: contribPurpose,
        search: contribSearch,
      });
      const data = await api(`/admin/welfare-contributions?${params.toString()}`);
      if (data && data.success) {
        setContributions(data.contributions || []);
        setContribPagination(data.pagination || { total: 0, page: 1, limit: 10, pages: 1 });
      }
    } catch (err) {
      setError("Failed to fetch welfare contributions.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUanRequests = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(uanPage),
        limit: "10",
        status: uanStatus,
        search: uanSearch,
      });
      const data = await api(`/admin/uan-assistance?${params.toString()}`);
      if (data && data.success) {
        setUanRequests(data.requests || []);
        setUanPagination(data.pagination || { total: 0, page: 1, limit: 10, pages: 1 });
      }
    } catch (err) {
      setError("Failed to fetch UAN assistance requests.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  useEffect(() => {
    if (activeSubTab === "contributions") {
      fetchContributions();
    } else {
      fetchUanRequests();
    }
  }, [activeSubTab, contribPage, contribStatus, contribPurpose, contribSearch, uanPage, uanStatus, uanSearch]);

  const handleUpdateUanStatus = async (e) => {
    e.preventDefault();
    if (!selectedUan) return;
    setUpdatingUan(true);
    setActionSuccess(null);
    try {
      const res = await api(`/admin/uan-assistance/${selectedUan._id}`, {
        method: "PATCH",
        body: { status: newStatus, adminNotes },
      });
      if (res && res.success) {
        setActionSuccess(`✓ Request ${selectedUan.requestId} status updated to ${newStatus}`);
        fetchUanRequests();
        setTimeout(() => {
          setSelectedUan(null);
          setActionSuccess(null);
        }, 1500);
      }
    } catch (err) {
      alert("Failed to update status: " + (err.message || "Unknown error"));
    } finally {
      setUpdatingUan(false);
    }
  };

  const handleExportContributions = () => {
    const token = localStorage.getItem("agni_token") || localStorage.getItem("token") || "";
    const url = `/api/admin/welfare-contributions/export?status=${contribStatus}&token=${encodeURIComponent(token)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="admin-welfare-wrap" style={{ marginTop: "20px" }}>
      {/* Statutory Disclaimer Pill */}
      <div
        className="glass"
        style={{
          padding: "12px 18px",
          marginBottom: "20px",
          borderRadius: "8px",
          borderLeft: "4px solid #f59e0b",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          background: "rgba(245, 158, 11, 0.08)",
        }}
      >
        <ShieldCheck size={20} style={{ color: "#d97706", flexShrink: 0 }} />
        <span style={{ fontSize: "13px", color: "var(--text)", lineHeight: 1.4 }}>
          <strong>Statutory Governance Notice:</strong> Contributions recorded here are voluntary donations to the
          AGNI Employee Welfare Initiative (Regd. No. S/1L/55059). They are NOT statutory EPFO provident fund deposits.
        </span>
      </div>

      {/* Analytics Highlights */}
      {analytics?.overview && (
        <div className="admin-stats-overview" style={{ marginBottom: "24px" }}>
          <div className="admin-stat-card">
            <span className="stat-num">₹{(analytics.overview.verifiedAmount || 0).toLocaleString("en-IN")}</span>
            <span className="stat-label">Verified Welfare Funds</span>
          </div>
          <div className="admin-stat-card stat-accepted">
            <span className="stat-num">{analytics.overview.verifiedContributions || 0}</span>
            <span className="stat-label">Verified Donors</span>
          </div>
          <div className="admin-stat-card stat-pending">
            <span className="stat-num">{analytics.overview.pendingContributions || 0}</span>
            <span className="stat-label">Pending Verification</span>
          </div>
          <div className="admin-stat-card">
            <span className="stat-num">{uanPagination.total || 0}</span>
            <span className="stat-label">UAN Inquiries</span>
          </div>
        </div>
      )}

      {/* Sub Tabs: Welfare Contributions vs UAN Inquiries */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          borderBottom: "1px solid var(--border)",
          paddingBottom: "12px",
          marginBottom: "20px",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveSubTab("contributions")}
          style={{
            padding: "8px 18px",
            borderRadius: "6px",
            border: "1px solid",
            borderColor: activeSubTab === "contributions" ? "var(--primary)" : "var(--border)",
            background: activeSubTab === "contributions" ? "var(--primary)" : "transparent",
            color: activeSubTab === "contributions" ? "#ffffff" : "var(--text)",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CreditCard size={16} />
          Welfare Contributions ({contribPagination.total})
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("uan")}
          style={{
            padding: "8px 18px",
            borderRadius: "6px",
            border: "1px solid",
            borderColor: activeSubTab === "uan" ? "var(--primary)" : "var(--border)",
            background: activeSubTab === "uan" ? "var(--primary)" : "transparent",
            color: activeSubTab === "uan" ? "#ffffff" : "var(--text)",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <HelpCircle size={16} />
          UAN Assistance Requests ({uanPagination.total})
        </button>
      </div>

      {/* SUB-TAB 1: WELFARE CONTRIBUTIONS */}
      {activeSubTab === "contributions" && (
        <div>
          {/* Controls Bar */}
          <div
            className="glass"
            style={{
              padding: "16px",
              borderRadius: "10px",
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "16px",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
              <div style={{ position: "relative", minWidth: "220px" }}>
                <Search
                  size={16}
                  style={{ position: "absolute", left: "10px", top: "10px", color: "var(--muted)" }}
                />
                <input
                  type="text"
                  placeholder="Search name, ref, UTR, UAN..."
                  value={contribSearch}
                  onChange={(e) => {
                    setContribSearch(e.target.value);
                    setContribPage(1);
                  }}
                  style={{
                    paddingLeft: "32px",
                    paddingTop: "6px",
                    paddingBottom: "6px",
                    fontSize: "14px",
                    width: "100%",
                  }}
                />
              </div>

              <select
                value={contribStatus}
                onChange={(e) => {
                  setContribStatus(e.target.value);
                  setContribPage(1);
                }}
                style={{ padding: "7px 12px", fontSize: "14px", borderRadius: "6px" }}
              >
                <option value="all">All Statuses</option>
                <option value="VERIFIED">Verified Only</option>
                <option value="PENDING">Pending Only</option>
                <option value="FAILED">Failed</option>
              </select>

              <select
                value={contribPurpose}
                onChange={(e) => {
                  setContribPurpose(e.target.value);
                  setContribPage(1);
                }}
                style={{ padding: "7px 12px", fontSize: "14px", borderRadius: "6px" }}
              >
                <option value="all">All Purposes</option>
                <option value="Employee Emergency Medical Relief">Emergency Medical</option>
                <option value="Children Education Aid for Workers">Education Aid</option>
                <option value="Retirement Transition Support">Retirement Transition</option>
                <option value="Workplace Safety & Welfare Fund">Safety & Welfare</option>
                <option value="General Worker Welfare & Legal Aid">General Welfare</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="button secondary"
                onClick={fetchContributions}
                title="Refresh table"
                style={{ padding: "7px 12px", fontSize: "13px" }}
              >
                <RefreshCw size={14} /> Refresh
              </button>
              <button
                type="button"
                className="button primary"
                onClick={handleExportContributions}
                style={{ padding: "7px 14px", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}
              >
                <Download size={14} /> Export CSV
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="table-wrap glass">
            {loading ? (
              <p style={{ padding: "24px", textAlign: "center" }}>Loading welfare contributions...</p>
            ) : contributions.length === 0 ? (
              <p style={{ padding: "24px", textAlign: "center", color: "var(--muted)" }}>
                No welfare contribution records found matching current filters.
              </p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--border)", textAlign: "left" }}>
                    <th style={{ padding: "10px" }}>Ref No.</th>
                    <th style={{ padding: "10px" }}>Contributor</th>
                    <th style={{ padding: "10px" }}>Amount</th>
                    <th style={{ padding: "10px" }}>Purpose</th>
                    <th style={{ padding: "10px" }}>UTR / Txn ID</th>
                    <th style={{ padding: "10px" }}>Status</th>
                    <th style={{ padding: "10px" }}>Date</th>
                    <th style={{ padding: "10px" }}>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {contributions.map((c) => (
                    <tr key={c._id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px", fontWeight: 700, fontSize: "13px" }}>
                        <code>{c.referenceNumber}</code>
                      </td>
                      <td style={{ padding: "10px" }}>
                        <div style={{ fontWeight: 600 }}>{c.contributorName}</div>
                        <div style={{ fontSize: "12px", color: "var(--muted)" }}>{c.email}</div>
                        {c.uanNumber && (
                          <div style={{ fontSize: "11px", color: "var(--primary)" }}>UAN: {c.uanNumber}</div>
                        )}
                      </td>
                      <td style={{ padding: "10px", fontWeight: 800, color: "var(--primary)" }}>
                        ₹{c.amount?.toLocaleString("en-IN")}
                      </td>
                      <td style={{ padding: "10px", fontSize: "13px" }}>
                        <div>{c.welfarePurpose}</div>
                        {c.employerName && (
                          <div style={{ fontSize: "11px", color: "var(--muted)" }}>Org: {c.employerName}</div>
                        )}
                      </td>
                      <td style={{ padding: "10px", fontSize: "12px" }}>
                        {c.paymentDetails?.bankReference ? (
                          <code>{c.paymentDetails.bankReference}</code>
                        ) : (
                          <span style={{ color: "var(--muted)" }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: "10px" }}>
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontSize: "12px",
                            fontWeight: 700,
                            background:
                              c.paymentStatus === "VERIFIED"
                                ? "rgba(16, 185, 129, 0.15)"
                                : c.paymentStatus === "FAILED"
                                ? "rgba(239, 68, 68, 0.15)"
                                : "rgba(245, 158, 11, 0.15)",
                            color:
                              c.paymentStatus === "VERIFIED"
                                ? "#059669"
                                : c.paymentStatus === "FAILED"
                                ? "#dc2626"
                                : "#d97706",
                          }}
                        >
                          {c.paymentStatus}
                        </span>
                      </td>
                      <td style={{ padding: "10px", fontSize: "12px", color: "var(--muted)" }}>
                        {new Date(c.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td style={{ padding: "10px" }}>
                        {c.receiptNumber ? (
                          <a
                            href={`/api/donations/receipt/${c.receiptNumber}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="button secondary"
                            style={{ padding: "4px 8px", fontSize: "11px", display: "inline-flex", gap: "4px" }}
                          >
                            <FileText size={12} /> PDF
                          </a>
                        ) : (
                          <span style={{ color: "var(--muted)", fontSize: "12px" }}>Pending</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {contribPagination.pages > 1 && (
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
              <button
                type="button"
                className="button secondary"
                disabled={contribPage <= 1}
                onClick={() => setContribPage((p) => p - 1)}
                style={{ padding: "4px 10px", fontSize: "12px" }}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <span style={{ alignSelf: "center", fontSize: "13px" }}>
                Page {contribPage} of {contribPagination.pages}
              </span>
              <button
                type="button"
                className="button secondary"
                disabled={contribPage >= contribPagination.pages}
                onClick={() => setContribPage((p) => p + 1)}
                style={{ padding: "4px 10px", fontSize: "12px" }}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: UAN ASSISTANCE REQUESTS */}
      {activeSubTab === "uan" && (
        <div>
          {/* Controls Bar */}
          <div
            className="glass"
            style={{
              padding: "16px",
              borderRadius: "10px",
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "16px",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
              <div style={{ position: "relative", minWidth: "220px" }}>
                <Search
                  size={16}
                  style={{ position: "absolute", left: "10px", top: "10px", color: "var(--muted)" }}
                />
                <input
                  type="text"
                  placeholder="Search name, phone, UAN, request ID..."
                  value={uanSearch}
                  onChange={(e) => {
                    setUanSearch(e.target.value);
                    setUanPage(1);
                  }}
                  style={{
                    paddingLeft: "32px",
                    paddingTop: "6px",
                    paddingBottom: "6px",
                    fontSize: "14px",
                    width: "100%",
                  }}
                />
              </div>

              <select
                value={uanStatus}
                onChange={(e) => {
                  setUanStatus(e.target.value);
                  setUanPage(1);
                }}
                style={{ padding: "7px 12px", fontSize: "14px", borderRadius: "6px" }}
              >
                <option value="all">All Request Statuses</option>
                <option value="NEW">New Inquiries</option>
                <option value="UNDER REVIEW">Under Review</option>
                <option value="IN PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            <button
              type="button"
              className="button secondary"
              onClick={fetchUanRequests}
              style={{ padding: "7px 12px", fontSize: "13px" }}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {/* Table */}
          <div className="table-wrap glass">
            {loading ? (
              <p style={{ padding: "24px", textAlign: "center" }}>Loading UAN inquiries...</p>
            ) : uanRequests.length === 0 ? (
              <p style={{ padding: "24px", textAlign: "center", color: "var(--muted)" }}>
                No UAN assistance requests found matching filters.
              </p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--border)", textAlign: "left" }}>
                    <th style={{ padding: "10px" }}>Req ID</th>
                    <th style={{ padding: "10px" }}>Worker Name</th>
                    <th style={{ padding: "10px" }}>Contact</th>
                    <th style={{ padding: "10px" }}>UAN / Member ID</th>
                    <th style={{ padding: "10px" }}>Assistance Category</th>
                    <th style={{ padding: "10px" }}>Status</th>
                    <th style={{ padding: "10px" }}>Received</th>
                    <th style={{ padding: "10px" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {uanRequests.map((r) => (
                    <tr key={r._id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px", fontWeight: 700, fontSize: "13px" }}>
                        <code>{r.requestId}</code>
                      </td>
                      <td style={{ padding: "10px", fontWeight: 600 }}>{r.fullName}</td>
                      <td style={{ padding: "10px", fontSize: "12px" }}>
                        <div>{r.phone}</div>
                        {r.email && <div style={{ color: "var(--muted)" }}>{r.email}</div>}
                      </td>
                      <td style={{ padding: "10px", fontSize: "12px" }}>
                        {r.uanNumber ? <code>{r.uanNumber}</code> : <span style={{ color: "var(--muted)" }}>—</span>}
                        {r.establishmentName && (
                          <div style={{ fontSize: "11px", color: "var(--muted)" }}>{r.establishmentName}</div>
                        )}
                      </td>
                      <td style={{ padding: "10px", fontSize: "13px" }}>{r.assistanceType}</td>
                      <td style={{ padding: "10px" }}>
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontSize: "12px",
                            fontWeight: 700,
                            background:
                              r.status === "RESOLVED"
                                ? "rgba(16, 185, 129, 0.15)"
                                : r.status === "IN PROGRESS" || r.status === "UNDER REVIEW"
                                ? "rgba(59, 130, 246, 0.15)"
                                : r.status === "REJECTED"
                                ? "rgba(239, 68, 68, 0.15)"
                                : "rgba(245, 158, 11, 0.15)",
                            color:
                              r.status === "RESOLVED"
                                ? "#059669"
                                : r.status === "IN PROGRESS" || r.status === "UNDER REVIEW"
                                ? "#2563eb"
                                : r.status === "REJECTED"
                                ? "#dc2626"
                                : "#d97706",
                          }}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td style={{ padding: "10px", fontSize: "12px", color: "var(--muted)" }}>
                        {new Date(r.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </td>
                      <td style={{ padding: "10px" }}>
                        <button
                          type="button"
                          className="button secondary"
                          onClick={() => {
                            setSelectedUan(r);
                            setNewStatus(r.status);
                            setAdminNotes(r.adminNotes || "");
                            setActionSuccess(null);
                          }}
                          style={{ padding: "4px 10px", fontSize: "12px" }}
                        >
                          Review &amp; Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {uanPagination.pages > 1 && (
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
              <button
                type="button"
                className="button secondary"
                disabled={uanPage <= 1}
                onClick={() => setUanPage((p) => p - 1)}
                style={{ padding: "4px 10px", fontSize: "12px" }}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <span style={{ alignSelf: "center", fontSize: "13px" }}>
                Page {uanPage} of {uanPagination.pages}
              </span>
              <button
                type="button"
                className="button secondary"
                disabled={uanPage >= uanPagination.pages}
                onClick={() => setUanPage((p) => p + 1)}
                style={{ padding: "4px 10px", fontSize: "12px" }}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Detail / Status Modal */}
      {selectedUan && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <div
            className="glass"
            style={{
              maxWidth: "600px",
              width: "100%",
              borderRadius: "12px",
              padding: "24px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ margin: 0, fontSize: "1.1rem" }}>UAN Inquiry Review: {selectedUan.requestId}</h3>
              <button
                type="button"
                onClick={() => setSelectedUan(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--text)" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
              <div>
                <label style={{ fontSize: "12px", color: "var(--muted)" }}>Worker Full Name</label>
                <div style={{ fontWeight: 600 }}>{selectedUan.fullName}</div>
              </div>
              <div>
                <label style={{ fontSize: "12px", color: "var(--muted)" }}>Contact Phone</label>
                <div>{selectedUan.phone}</div>
              </div>
              <div>
                <label style={{ fontSize: "12px", color: "var(--muted)" }}>Email Address</label>
                <div>{selectedUan.email || "Not provided"}</div>
              </div>
              <div>
                <label style={{ fontSize: "12px", color: "var(--muted)" }}>UAN / Member ID</label>
                <div>{selectedUan.uanNumber || "Not provided"}</div>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ fontSize: "12px", color: "var(--muted)" }}>Assistance Category</label>
                <div style={{ fontWeight: 600, color: "var(--primary)" }}>{selectedUan.assistanceType}</div>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ fontSize: "12px", color: "var(--muted)" }}>Inquiry Description</label>
                <div
                  style={{
                    background: "var(--surface)",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid var(--border)",
                    fontSize: "13px",
                    lineHeight: 1.5,
                  }}
                >
                  {selectedUan.description}
                </div>
              </div>
            </div>

            <form onSubmit={handleUpdateUanStatus}>
              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13px" }}>
                  Update Processing Status:
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px" }}
                >
                  <option value="NEW">NEW - Newly Submitted</option>
                  <option value="UNDER REVIEW">UNDER REVIEW - Being evaluated by legal desk</option>
                  <option value="IN PROGRESS">IN PROGRESS - Contacting worker or EPFO helpdesk</option>
                  <option value="RESOLVED">RESOLVED - Advisory provided to worker</option>
                  <option value="REJECTED">REJECTED - Non-actionable or invalid request</option>
                </select>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700, fontSize: "13px" }}>
                  Internal Case Notes:
                </label>
                <textarea
                  rows="3"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record case findings, phone conversation notes, or next action steps..."
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", fontSize: "13px" }}
                />
              </div>

              {actionSuccess && (
                <div style={{ color: "#059669", fontWeight: 600, marginBottom: "14px", fontSize: "13px" }}>
                  {actionSuccess}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setSelectedUan(null)}
                  disabled={updatingUan}
                >
                  Cancel
                </button>
                <button type="submit" className="button primary" disabled={updatingUan}>
                  {updatingUan ? "Updating..." : "Save Case Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
