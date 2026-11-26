import React, { useState, useEffect } from "react";
import {
  Heart,
  CreditCard,
  Search,
  Filter,
  Calendar,
  RefreshCw,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Users,
  FileText,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Receipt,
  Check,
  X,
} from "lucide-react";
import { api } from "../../api";

export function AdminDonationManagement() {
  const [overview, setOverview] = useState(null);
  const [donations, setDonations] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [activeAnalyticsTab, setActiveAnalyticsTab] = useState("today"); // today | weekly | monthly | yearly
  const [periodFilter, setPeriodFilter] = useState("all"); // all | today | week | month | year | custom
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [purposeFilter, setPurposeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Detail Modal
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Fetch overview analytics
  const fetchOverview = async () => {
    try {
      const data = await api("/admin/donations/overview");
      if (data && data.success) {
        setOverview(data);
      }
    } catch (err) {
      console.error("Failed to load donation overview:", err);
    }
  };

  // Fetch donations list
  const fetchDonations = async (currentPage = page) => {
    try {
      setError(null);
      const params = new URLSearchParams();
      if (periodFilter && periodFilter !== "all") params.set("period", periodFilter);
      if (periodFilter === "custom") {
        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);
      }
      if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
      if (purposeFilter && purposeFilter !== "all") params.set("purpose", purposeFilter);
      if (search && search.trim()) params.set("search", search.trim());
      params.set("page", String(currentPage));
      params.set("limit", "15");

      const res = await api(`/admin/donations?${params.toString()}`);
      if (res && res.success) {
        setDonations(res.donations || []);
        setPagination(res.pagination || { total: 0, page: 1, limit: 15, pages: 1 });
      }
    } catch (err) {
      setError(err.message || "Failed to load donations list.");
    }
  };

  // Initial load
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([fetchOverview(), fetchDonations(1)]).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // When filters or search change
  useEffect(() => {
    setPage(1);
    fetchDonations(1);
  }, [periodFilter, startDate, endDate, statusFilter, purposeFilter, search]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchOverview(), fetchDonations(page)]);
    setRefreshing(false);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.pages) {
      setPage(newPage);
      fetchDonations(newPage);
    }
  };

  const handleViewDetails = async (donationId) => {
    setDetailLoading(true);
    setSelectedDonation(null);
    try {
      const res = await api(`/admin/donations/${donationId}`);
      if (res && res.success) {
        setSelectedDonation({
          ...res.donation,
          receiptData: res.receipt,
        });
      }
    } catch (err) {
      alert("Failed to load donation details: " + err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  // Export filtered donations as CSV
  const handleExportCsv = () => {
    if (!donations || donations.length === 0) {
      alert("No donation records to export.");
      return;
    }

    const headers = [
      "Reference",
      "Donor Name",
      "Email",
      "Phone",
      "Amount (INR)",
      "Purpose",
      "Category",
      "Status",
      "Transaction ID",
      "PAN Number",
      "Address",
      "Donor Message",
      "Submitted (IST)",
      "Verified (IST)",
    ];

    const rows = donations.map((d) => [
      `"${d.reference || ""}"`,
      `"${(d.fullName || "").replace(/"/g, '""')}"`,
      `"${d.email || ""}"`,
      `"${d.phone || ""}"`,
      d.amount || 0,
      `"${(d.purpose || "").replace(/"/g, '""')}"`,
      `"${d.kind || "Donate"}"`,
      `"${d.paymentStatus || (d.verified ? "Paid" : "Pending")}"`,
      `"${d.transactionId || ""}"`,
      `"${d.panNumber || ""}"`,
      `"${(d.address || "").replace(/"/g, '""')}"`,
      `"${(d.message || "").replace(/"/g, '""')}"`,
      `"${d.createdIST || ""}"`,
      `"${d.paidIST || ""}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGNI_Donations_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const metrics = overview?.metrics || {
    totalDonations: 0,
    totalSuccessfulAmount: 0,
    successfulCount: 0,
    pendingCount: 0,
    failedCount: 0,
    uniqueDonors: 0,
  };

  const analytics = overview?.analytics || {};

  return (
    <div className="admin-donation-management-root">
      {/* Top Header & Refresh Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "22px", display: "flex", alignItems: "center", gap: "10px", color: "var(--accent)" }}>
            <Heart size={24} style={{ color: "#e11d48" }} />
            Donation & Contribution Management
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--muted)" }}>
            Real-time donation tracking, verified payment analytics, tax receipts, and donor contributions in Indian Standard Time (IST).
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            className="button secondary"
            onClick={handleRefresh}
            disabled={refreshing}
            style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px" }}
          >
            <RefreshCw size={16} className={refreshing ? "spin" : ""} />
            <span>{refreshing ? "Refreshing..." : "Refresh Data"}</span>
          </button>
          <button
            type="button"
            className="button primary"
            onClick={handleExportCsv}
            style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px" }}
          >
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 6 OVERVIEW METRICS CARDS */}
      <div className="admin-metrics-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", marginBottom: "24px" }}>
        <div className="glass metric-card" style={{ padding: "16px", borderRadius: "12px", borderLeft: "4px solid var(--accent)" }}>
          <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--muted)", fontWeight: 700 }}>
            Total Donations
          </span>
          <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "6px", color: "var(--text)" }}>
            {metrics.totalDonations.toLocaleString("en-IN")}
          </div>
          <span style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px", display: "block" }}>
            All-time registered contributions
          </span>
        </div>

        <div className="glass metric-card" style={{ padding: "16px", borderRadius: "12px", borderLeft: "4px solid #10b981" }}>
          <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "#10b981", fontWeight: 700 }}>
            Total Collected (₹)
          </span>
          <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "6px", color: "#10b981" }}>
            ₹{Number(metrics.totalSuccessfulAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px", display: "block" }}>
            Verified &amp; settled funds
          </span>
        </div>

        <div className="glass metric-card" style={{ padding: "16px", borderRadius: "12px", borderLeft: "4px solid #059669" }}>
          <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "#059669", fontWeight: 700 }}>
            Successful Count
          </span>
          <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "6px", color: "#059669" }}>
            {metrics.successfulCount.toLocaleString("en-IN")}
          </div>
          <span style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px", display: "block" }}>
            Receipts issued
          </span>
        </div>

        <div className="glass metric-card" style={{ padding: "16px", borderRadius: "12px", borderLeft: "4px solid #f59e0b" }}>
          <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "#f59e0b", fontWeight: 700 }}>
            Pending Count
          </span>
          <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "6px", color: "#f59e0b" }}>
            {metrics.pendingCount.toLocaleString("en-IN")}
          </div>
          <span style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px", display: "block" }}>
            Awaiting verification
          </span>
        </div>

        <div className="glass metric-card" style={{ padding: "16px", borderRadius: "12px", borderLeft: "4px solid #ef4444" }}>
          <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "#ef4444", fontWeight: 700 }}>
            Failed Count
          </span>
          <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "6px", color: "#ef4444" }}>
            {metrics.failedCount.toLocaleString("en-IN")}
          </div>
          <span style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px", display: "block" }}>
            Incomplete or declined
          </span>
        </div>

        <div className="glass metric-card" style={{ padding: "16px", borderRadius: "12px", borderLeft: "4px solid #6366f1" }}>
          <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "#6366f1", fontWeight: 700 }}>
            Unique Donors
          </span>
          <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "6px", color: "#6366f1" }}>
            {metrics.uniqueDonors.toLocaleString("en-IN")}
          </div>
          <span style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px", display: "block" }}>
            Distinct contributors
          </span>
        </div>
      </div>

      {/* 4 ANALYTICS VIEWS (Today, Weekly, Monthly, Yearly) */}
      <div className="glass" style={{ padding: "20px", borderRadius: "14px", marginBottom: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
          <h3 style={{ margin: 0, fontSize: "17px", display: "flex", alignItems: "center", gap: "8px" }}>
            <TrendingUp size={18} style={{ color: "var(--accent)" }} />
            Donation Analytics Breakdown (Asia/Kolkata IST)
          </h3>
          <div className="tab-bar" style={{ margin: 0 }}>
            <button
              type="button"
              className={activeAnalyticsTab === "today" ? "active" : ""}
              onClick={() => setActiveAnalyticsTab("today")}
            >
              Today (Daily)
            </button>
            <button
              type="button"
              className={activeAnalyticsTab === "weekly" ? "active" : ""}
              onClick={() => setActiveAnalyticsTab("weekly")}
            >
              Weekly
            </button>
            <button
              type="button"
              className={activeAnalyticsTab === "monthly" ? "active" : ""}
              onClick={() => setActiveAnalyticsTab("monthly")}
            >
              Monthly
            </button>
            <button
              type="button"
              className={activeAnalyticsTab === "yearly" ? "active" : ""}
              onClick={() => setActiveAnalyticsTab("yearly")}
            >
              Yearly
            </button>
          </div>
        </div>

        {/* Analytics Tab 1: Today */}
        {activeAnalyticsTab === "today" && (
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: "220px", padding: "16px", background: "rgba(10, 92, 83, 0.06)", borderRadius: "10px" }}>
              <span style={{ fontSize: "13px", color: "var(--muted)" }}>Date (IST):</span>
              <div style={{ fontSize: "18px", fontWeight: 700, margin: "4px 0" }}>{analytics.today?.dateIST || "Today"}</div>
              <div style={{ fontSize: "14px", color: "var(--muted)" }}>
                Verified Count: <strong>{analytics.today?.count || 0}</strong>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: "220px", padding: "16px", background: "rgba(16, 185, 129, 0.08)", borderRadius: "10px" }}>
              <span style={{ fontSize: "13px", color: "#047857" }}>Total Collected Today:</span>
              <div style={{ fontSize: "28px", fontWeight: 800, color: "#047857", margin: "4px 0" }}>
                ₹{Number(analytics.today?.totalAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </div>
              <span style={{ fontSize: "12px", color: "var(--muted)" }}>Directly credited to society accounts</span>
            </div>
          </div>
        )}

        {/* Analytics Tab 2: Weekly */}
        {activeAnalyticsTab === "weekly" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", fontSize: "14px", color: "var(--muted)" }}>
              <span>Period: <strong>{analytics.weekly?.startDateIST}</strong> to <strong>{analytics.weekly?.endDateIST}</strong></span>
              <span>Total This Week: <strong style={{ color: "var(--accent)" }}>₹{Number(analytics.weekly?.totalAmount || 0).toLocaleString("en-IN")} ({analytics.weekly?.count || 0} donations)</strong></span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px" }}>
              {(analytics.weekly?.dailyBreakdown || []).map((day) => (
                <div key={day.dateIST} style={{ padding: "12px", background: "rgba(0,0,0,0.02)", border: "1px solid var(--border)", borderRadius: "8px", textAlign: "center" }}>
                  <div style={{ fontSize: "13px", fontWeight: 700 }}>{day.dayName}</div>
                  <div style={{ fontSize: "11px", color: "var(--muted)", marginBottom: "6px" }}>{day.dateIST}</div>
                  <div style={{ fontSize: "15px", fontWeight: 800, color: day.amount > 0 ? "var(--accent)" : "var(--muted)" }}>
                    ₹{Number(day.amount || 0).toLocaleString("en-IN")}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--muted)" }}>{day.count || 0} trans.</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analytics Tab 3: Monthly */}
        {activeAnalyticsTab === "monthly" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", fontSize: "14px", color: "var(--muted)" }}>
              <span>Current Month: <strong>{analytics.monthly?.monthName}</strong></span>
              <span>Total This Month: <strong style={{ color: "var(--accent)" }}>₹{Number(analytics.monthly?.totalAmount || 0).toLocaleString("en-IN")} ({analytics.monthly?.count || 0} donations)</strong></span>
            </div>
            <div style={{ maxHeight: "200px", overflowY: "auto", border: "1px solid var(--border)", borderRadius: "8px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "rgba(0,0,0,0.03)", textAlign: "left" }}>
                    <th style={{ padding: "8px 12px" }}>Date (IST)</th>
                    <th style={{ padding: "8px 12px" }}>Total Amount (₹)</th>
                    <th style={{ padding: "8px 12px" }}>Verified Donations</th>
                  </tr>
                </thead>
                <tbody>
                  {(analytics.monthly?.dailyBreakdown || []).map((row) => (
                    <tr key={row.dateIST} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "8px 12px" }}>{row.dateIST}</td>
                      <td style={{ padding: "8px 12px", fontWeight: row.amount > 0 ? 700 : 400, color: row.amount > 0 ? "var(--accent)" : "inherit" }}>
                        ₹{Number(row.amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td style={{ padding: "8px 12px" }}>{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Analytics Tab 4: Yearly */}
        {activeAnalyticsTab === "yearly" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", fontSize: "14px", color: "var(--muted)" }}>
              <span>Year: <strong>{analytics.yearly?.year}</strong></span>
              <span>Total This Year: <strong style={{ color: "var(--accent)" }}>₹{Number(analytics.yearly?.totalAmount || 0).toLocaleString("en-IN")} ({analytics.yearly?.count || 0} donations)</strong></span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px" }}>
              {(analytics.yearly?.monthlyBreakdown || []).map((m) => (
                <div key={m.month} style={{ padding: "12px", background: "rgba(0,0,0,0.02)", border: "1px solid var(--border)", borderRadius: "8px", textAlign: "center" }}>
                  <div style={{ fontSize: "13px", fontWeight: 700 }}>{m.month}</div>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: m.amount > 0 ? "var(--accent)" : "var(--muted)", margin: "4px 0" }}>
                    ₹{Number(m.amount || 0).toLocaleString("en-IN")}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--muted)" }}>{m.count || 0} trans.</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* FILTER & SEARCH TOOLBAR */}
      <div className="glass" style={{ padding: "16px", borderRadius: "12px", marginBottom: "20px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
          {/* Search Box */}
          <div style={{ flex: "2", minWidth: "240px", position: "relative" }}>
            <Search size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
            <input
              type="search"
              placeholder="Search donor name, email, phone, reference, or txn ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: "100%", padding: "10px 10px 10px 36px", borderRadius: "8px", border: "1px solid var(--border)", fontSize: "14px" }}
            />
          </div>

          {/* Period Filter */}
          <div style={{ flex: "1", minWidth: "150px" }}>
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)", fontSize: "14px" }}
            >
              <option value="all">All Time</option>
              <option value="today">Today Only</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {/* Custom Date Pickers */}
          {periodFilter === "custom" && (
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{ padding: "8px", borderRadius: "8px", border: "1px solid var(--border)", fontSize: "13px" }}
              />
              <span style={{ color: "var(--muted)" }}>to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{ padding: "8px", borderRadius: "8px", border: "1px solid var(--border)", fontSize: "13px" }}
              />
            </div>
          )}

          {/* Status Filter */}
          <div style={{ flex: "1", minWidth: "140px" }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)", fontSize: "14px" }}
            >
              <option value="all">All Statuses</option>
              <option value="Paid">Paid / Verified</option>
              <option value="Pending Verification">Pending Verification</option>
              <option value="Failed">Failed</option>
            </select>
          </div>

          {/* Purpose Filter */}
          <div style={{ flex: "1.5", minWidth: "180px" }}>
            <select
              value={purposeFilter}
              onChange={(e) => setPurposeFilter(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)", fontSize: "14px" }}
            >
              <option value="all">All Purposes &amp; Categories</option>
              <option value="Rural Education & Youth Empowerment">Rural Education</option>
              <option value="Cadet Corps & Leadership Training">Cadet Corps</option>
              <option value="Community Healthcare & Disaster Relief">Community Healthcare</option>
              <option value="Women Self-Help Groups & Skill Centers">Women Self-Help</option>
              <option value="General Society Welfare & Corpus Fund">General Welfare</option>
              <option value="Membership">Society Membership</option>
            </select>
          </div>
        </div>
      </div>

      {/* ERROR NOTICE */}
      {error && (
        <div className="epfo-error-banner" role="alert" style={{ marginBottom: "16px" }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* DONATIONS TABLE */}
      <div className="glass" style={{ borderRadius: "12px", overflow: "hidden", border: "1px solid var(--border)" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
            <thead>
              <tr style={{ background: "rgba(10, 92, 83, 0.08)", borderBottom: "2px solid var(--border)", textAlign: "left" }}>
                <th style={{ padding: "12px 14px" }}>Donor &amp; Contact</th>
                <th style={{ padding: "12px 14px" }}>Amount (₹)</th>
                <th style={{ padding: "12px 14px" }}>Purpose / Type</th>
                <th style={{ padding: "12px 14px" }}>Reference / Txn ID</th>
                <th style={{ padding: "12px 14px" }}>Submission (IST)</th>
                <th style={{ padding: "12px 14px" }}>Status</th>
                <th style={{ padding: "12px 14px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "var(--muted)" }}>
                    <RefreshCw size={24} className="spin" style={{ margin: "0 auto 10px", display: "block" }} />
                    Loading donation records...
                  </td>
                </tr>
              ) : donations.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "var(--muted)" }}>
                    No donations found matching the selected filters.
                  </td>
                </tr>
              ) : (
                donations.map((d) => {
                  const isPaid = d.verified || d.paymentStatus === "Paid";
                  return (
                    <tr key={d._id} style={{ borderBottom: "1px solid var(--border)" }}>
                      {/* Donor Name & Contact */}
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 700, color: "var(--text)" }}>{d.fullName || "Anonymous"}</div>
                        <div style={{ fontSize: "12px", color: "var(--muted)" }}>{d.email}</div>
                        {d.phone && <div style={{ fontSize: "11px", color: "var(--muted)" }}>+91 {d.phone}</div>}
                      </td>

                      {/* Amount */}
                      <td style={{ padding: "12px 14px", fontWeight: 800, fontSize: "15px", color: isPaid ? "var(--accent)" : "inherit" }}>
                        ₹{Number(d.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* Purpose */}
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontSize: "13px", fontWeight: 600 }}>{d.purpose || "General Welfare"}</div>
                        <span style={{ fontSize: "11px", padding: "2px 6px", borderRadius: "4px", background: "rgba(0,0,0,0.05)", color: "var(--muted)" }}>
                          {d.kind || "Donate"} {d.membershipType ? `(${d.membershipType})` : ""}
                        </span>
                      </td>

                      {/* Reference & Txn ID */}
                      <td style={{ padding: "12px 14px", fontFamily: "monospace", fontSize: "12px" }}>
                        <div style={{ fontWeight: 700 }}>{d.reference}</div>
                        {d.transactionId && (
                          <div style={{ color: "var(--muted)", fontSize: "11px" }}>
                            Txn: {d.transactionId}
                          </div>
                        )}
                      </td>

                      {/* Submission Date / Time IST */}
                      <td style={{ padding: "12px 14px", fontSize: "12px" }}>
                        <div>{d.createdIST || "—"}</div>
                        {isPaid && d.paidIST && (
                          <div style={{ color: "#059669", fontSize: "11px" }}>
                            Paid: {d.paidIST}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td style={{ padding: "12px 14px" }}>
                        {isPaid ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", background: "rgba(16, 185, 129, 0.15)", color: "#047857", padding: "4px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: 700 }}>
                            <CheckCircle2 size={13} />
                            Paid
                          </span>
                        ) : d.paymentStatus === "Failed" ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", background: "rgba(239, 68, 68, 0.15)", color: "#b91c1c", padding: "4px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: 700 }}>
                            <XCircle size={13} />
                            Failed
                          </span>
                        ) : (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", background: "rgba(245, 158, 11, 0.15)", color: "#b45309", padding: "4px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: 700 }}>
                            <Clock size={13} />
                            Pending
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end", alignItems: "center" }}>
                          <button
                            type="button"
                            className="button secondary"
                            onClick={() => handleViewDetails(d._id)}
                            style={{ padding: "6px 10px", fontSize: "12px", display: "flex", alignItems: "center", gap: "4px" }}
                            title="View Full Details"
                          >
                            <Eye size={13} />
                            <span>Details</span>
                          </button>
                          {isPaid && d.receiptUrl && (
                            <a
                              href={d.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="button primary"
                              style={{ padding: "6px 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "4px", textDecoration: "none" }}
                              title="Download Tax Receipt PDF"
                            >
                              <Receipt size={13} />
                              <span>Receipt</span>
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", fontSize: "13px" }}>
          <div style={{ color: "var(--muted)" }}>
            Showing <strong>{donations.length}</strong> of <strong>{pagination.total}</strong> donations (Page {pagination.page} of {pagination.pages})
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              className="button secondary"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              style={{ padding: "6px 12px", display: "flex", alignItems: "center", gap: "4px" }}
            >
              <ChevronLeft size={14} />
              Previous
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= pagination.pages}
              style={{ padding: "6px 12px", display: "flex", alignItems: "center", gap: "4px" }}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* FULL DONATION DETAILS MODAL */}
      {selectedDonation && (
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
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            className="glass"
            style={{
              background: "#ffffff",
              color: "#1e293b",
              borderRadius: "16px",
              maxWidth: "680px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              padding: "24px",
              position: "relative",
            }}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setSelectedDonation(null)}
              style={{
                position: "absolute",
                top: "18px",
                right: "18px",
                border: "none",
                background: "rgba(0,0,0,0.06)",
                borderRadius: "50%",
                width: "32px",
                height: "32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
              aria-label="Close details"
            >
              <X size={18} />
            </button>

            {/* Modal Header */}
            <div style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: "16px", marginBottom: "20px" }}>
              <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "1px", color: "var(--accent)", fontWeight: 700 }}>
                Donation Verification Dossier
              </span>
              <h3 style={{ margin: "6px 0 0", fontSize: "20px", color: "#0f172a" }}>
                {selectedDonation.fullName} — ₹{Number(selectedDonation.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </h3>
              <div style={{ fontSize: "13px", color: "#64748b", marginTop: "4px" }}>
                Reference ID: <strong style={{ fontFamily: "monospace" }}>{selectedDonation.reference}</strong>
              </div>
            </div>

            {/* Dossier Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "20px" }}>
              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Donor Full Name</label>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>{selectedDonation.fullName || "—"}</div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Registered Email</label>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>{selectedDonation.email || "—"}</div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Mobile Number</label>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>{selectedDonation.phone ? `+91 ${selectedDonation.phone}` : "Not Provided"}</div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>PAN Number (80G Exemption)</label>
                <div style={{ fontSize: "14px", fontWeight: 600, fontFamily: "monospace" }}>{selectedDonation.panNumber || "Not Provided"}</div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Category &amp; Kind</label>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>{selectedDonation.kind || "Donate"} {selectedDonation.membershipType ? `(${selectedDonation.membershipType})` : ""}</div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Purpose</label>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>{selectedDonation.purpose || "General Welfare"}</div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Transaction / UTR Reference</label>
                <div style={{ fontSize: "14px", fontWeight: 600, fontFamily: "monospace" }}>{selectedDonation.transactionId || "Pending Verification"}</div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Payment Status</label>
                <div style={{ fontSize: "14px", fontWeight: 700, color: (selectedDonation.verified || selectedDonation.paymentStatus === "Paid") ? "#047857" : "#b45309" }}>
                  {selectedDonation.verified || selectedDonation.paymentStatus === "Paid" ? "Payment Successful & Verified" : (selectedDonation.paymentStatus || "Pending")}
                </div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Submission Timestamp (IST)</label>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>{selectedDonation.createdIST || "—"}</div>
              </div>

              <div>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Verified Timestamp (IST)</label>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>{selectedDonation.paidIST || "Pending Verification"}</div>
              </div>
            </div>

            {/* Address */}
            {selectedDonation.address && (
              <div style={{ marginBottom: "16px", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>Donor Address</label>
                <div style={{ fontSize: "13.5px", marginTop: "2px" }}>{selectedDonation.address}</div>
              </div>
            )}

            {/* Message / Encouragement */}
            {selectedDonation.message && (
              <div style={{ marginBottom: "16px", padding: "12px", background: "rgba(10, 92, 83, 0.04)", borderRadius: "8px", borderLeft: "3px solid var(--accent)" }}>
                <label style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--accent)", fontWeight: 700 }}>Donor Message / Words of Encouragement</label>
                <div style={{ fontSize: "13.5px", marginTop: "2px", fontStyle: "italic" }}>"{selectedDonation.message}"</div>
              </div>
            )}

            {/* Official Receipt Block */}
            {selectedDonation.receiptData ? (
              <div style={{ marginTop: "20px", padding: "16px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <span style={{ fontSize: "11px", textTransform: "uppercase", color: "#166534", fontWeight: 700 }}>Official Receipt Generated</span>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#15803d" }}>
                      Receipt #{selectedDonation.receiptData.receiptNumber}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      Email Status: <strong style={{ textTransform: "capitalize" }}>{selectedDonation.receiptData.emailStatus || "sent"}</strong>
                    </div>
                  </div>
                  <a
                    href={`/api/admin/receipts/${encodeURIComponent(selectedDonation.receiptData.receiptNumber)}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="button primary"
                    style={{ padding: "8px 16px", fontSize: "13px", display: "inline-flex", alignItems: "center", gap: "6px", textDecoration: "none" }}
                  >
                    <Download size={14} />
                    <span>Download Official PDF</span>
                  </a>
                </div>
              </div>
            ) : selectedDonation.receiptUrl ? (
              <div style={{ marginTop: "20px", textAlign: "right" }}>
                <a
                  href={selectedDonation.receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="button primary"
                  style={{ padding: "8px 16px", fontSize: "13px", display: "inline-flex", alignItems: "center", gap: "6px", textDecoration: "none" }}
                >
                  <Receipt size={14} />
                  <span>View / Download Receipt</span>
                </a>
              </div>
            ) : null}

            {/* Modal Footer */}
            <div style={{ marginTop: "24px", paddingTop: "16px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="button secondary"
                onClick={() => setSelectedDonation(null)}
                style={{ padding: "8px 20px" }}
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
