import React from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  Users,
  GraduationCap,
  Shield,
  ArrowRight,
  Home,
  CheckCircle2,
  HeartHandshake,
  Building,
} from "lucide-react";

export default function JobsPage() {
  const roles = [
    {
      title: "Field Project Coordinator",
      dept: "Rural Welfare & Development",
      type: "Full-Time / Field Staff",
      desc: "Oversee grassroots rural community initiatives, coordinate local panchayat outreach, and lead educational and healthcare awareness campaigns.",
      link: "/employee-registration",
      action: "Apply as Employee",
    },
    {
      title: "Community Social Worker",
      dept: "Women & Child Empowerment",
      type: "Regular / Field Staff",
      desc: "Facilitate self-help groups, vocational training workshops, and nutritional guidance across rural and tribal villages.",
      link: "/employee-registration",
      action: "Apply as Employee",
    },
    {
      title: "Cadet Instructor & Youth Wing Mentor",
      dept: "Youth & Cadet Corps",
      type: "Training & Discipline",
      desc: "Train youth in discipline, disaster relief drills, leadership, civil defence, and nation-building exercises.",
      link: "/enroll",
      action: "Enroll as Cadet",
    },
    {
      title: "Rural Welfare Intern / Research Fellow",
      dept: "Research & Documentation",
      type: "Internship (2 to 6 Months)",
      desc: "Engage in ground-level socio-economic surveys, project impact assessments, and NGO policy documentation.",
      link: "/internship",
      action: "Apply for Internship",
    },
  ];

  return (
    <div className="container page" style={{ maxWidth: "1000px", margin: "0 auto", padding: "30px 16px" }}>
      {/* Top Navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <Link to="/" className="button secondary small" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <Home size={16} /> Back to Home
        </Link>
        <Link to="/employee-registration" className="button primary small" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <Briefcase size={16} /> Direct Employee Onboarding
        </Link>
      </div>

      {/* Hero Header */}
      <div className="card" style={{ padding: "36px 24px", textAlign: "center", marginBottom: "30px", background: "linear-gradient(135deg, rgba(13, 107, 97, 0.08) 0%, rgba(30, 41, 59, 0.04) 100%)", borderRadius: "16px" }}>
        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "54px", height: "54px", borderRadius: "50%", background: "var(--primary, #0d6b61)", color: "#ffffff", marginBottom: "14px", boxShadow: "0 8px 16px rgba(13, 107, 97, 0.25)" }}>
          <Briefcase size={26} />
        </div>
        <h1 style={{ fontSize: "28px", fontWeight: "800", color: "var(--text, #1e293b)", margin: "0 0 10px 0" }}>
          Careers &amp; Work Opportunities
        </h1>
        <p style={{ fontSize: "16px", color: "var(--text-secondary, #64748b)", maxWidth: "680px", margin: "0 auto" }}>
          Join <strong>Agni Rural Welfare Society</strong> (Govt. Regd. No. S/1L/55059). Build an impactful career transforming rural lives through education, social welfare, and sustainable community empowerment.
        </p>
      </div>

      {/* Pathways Overview */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "36px" }}>
        <div className="card" style={{ padding: "20px", textAlign: "center", borderRadius: "12px" }}>
          <Building size={28} color="var(--primary)" style={{ margin: "0 auto 10px auto" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "700", margin: "0 0 6px 0" }}>Employee Onboarding</h3>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "12px" }}>
            Field coordinators, administrative officers, and permanent staff.
          </p>
          <Link to="/employee-registration" className="button primary small" style={{ width: "100%" }}>
            Employee Form
          </Link>
        </div>

        <div className="card" style={{ padding: "20px", textAlign: "center", borderRadius: "12px" }}>
          <HeartHandshake size={28} color="#e11d48" style={{ margin: "0 auto 10px auto" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "700", margin: "0 0 6px 0" }}>Volunteer Mission</h3>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "12px" }}>
            Give back to society through weekend campaigns and relief events.
          </p>
          <Link to="/volunteer" className="button secondary small" style={{ width: "100%" }}>
            Join Volunteers
          </Link>
        </div>

        <div className="card" style={{ padding: "20px", textAlign: "center", borderRadius: "12px" }}>
          <GraduationCap size={28} color="#2563eb" style={{ margin: "0 auto 10px auto" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "700", margin: "0 0 6px 0" }}>Internship &amp; Alumni</h3>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "12px" }}>
            College student internships, field research, and alumni association.
          </p>
          <Link to="/internship" className="button secondary small" style={{ width: "100%" }}>
            Apply for Internship
          </Link>
        </div>

        <div className="card" style={{ padding: "20px", textAlign: "center", borderRadius: "12px" }}>
          <Shield size={28} color="#059669" style={{ margin: "0 auto 10px auto" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "700", margin: "0 0 6px 0" }}>Cadet Training Wing</h3>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "12px" }}>
            Discipline, drill training, disaster response, and fitness.
          </p>
          <Link to="/enroll" className="button secondary small" style={{ width: "100%" }}>
            Cadet Enrollment
          </Link>
        </div>
      </div>

      {/* Open Positions */}
      <h2 style={{ fontSize: "20px", fontWeight: "800", color: "var(--text)", marginBottom: "16px" }}>
        Active Openings &amp; Field Positions
      </h2>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginBottom: "40px" }}>
        {roles.map((role, idx) => (
          <div
            key={idx}
            className="card"
            style={{
              padding: "24px",
              borderRadius: "14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div style={{ maxWidth: "620px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "18px", fontWeight: "800", color: "var(--text)" }}>{role.title}</span>
                <span style={{ fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "10px", background: "rgba(13, 107, 97, 0.12)", color: "var(--primary)" }}>
                  {role.type}
                </span>
              </div>
              <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)", marginBottom: "8px" }}>
                Department: {role.dept}
              </div>
              <p style={{ fontSize: "14px", color: "var(--text)", margin: 0 }}>
                {role.desc}
              </p>
            </div>

            <Link
              to={role.link}
              className="button primary"
              style={{ display: "inline-flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap" }}
            >
              {role.action} <ArrowRight size={16} />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

