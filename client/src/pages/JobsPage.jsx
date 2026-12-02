import React from "react";
import { Link } from "react-router-dom";
import { Briefcase, Clock, Home, BellRing, HeartHandshake } from "lucide-react";

export default function JobsPage() {
  return (
    <div className="container page jobs-coming-soon-page">
      <div className="jobs-top-nav">
        <Link to="/" className="button secondary small jobs-back-btn">
          <Home size={16} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      </div>

      <section className="jobs-coming-soon-card glass" aria-labelledby="jobs-coming-soon-heading">
        <div className="jobs-coming-soon-badge">
          <Clock size={15} aria-hidden="true" />
          <span>Careers &amp; Recruitment</span>
        </div>

        <div className="jobs-coming-soon-icon" aria-hidden="true">
          <Briefcase size={34} />
        </div>

        <h1 id="jobs-coming-soon-heading">Career Opportunities Coming Soon</h1>

        <p className="jobs-coming-soon-lead">
          We are preparing new opportunities for passionate individuals who want to contribute to community welfare, social development, education, and empowerment. Please visit us again soon for future openings.
        </p>

        <div className="jobs-coming-soon-highlights">
          <div className="jobs-highlight-pill">
            <BellRing size={16} aria-hidden="true" />
            <span>Verified Vacancy Updates Coming Soon</span>
          </div>
          <div className="jobs-highlight-pill">
            <HeartHandshake size={16} aria-hidden="true" />
            <span>Community Welfare &amp; Empowerment Mission</span>
          </div>
        </div>

        <p className="jobs-coming-soon-note">
          AGNI Rural Welfare Society (Govt. Regd. No. S/1L/55059) will publish official role descriptions, eligibility details, and application schedules here once upcoming positions open.
        </p>

        <div className="jobs-coming-soon-actions">
          <Link to="/" className="button primary">
            <Home size={16} aria-hidden="true" />
            <span>Return to Homepage</span>
          </Link>
          <Link to="/contact" className="button secondary">
            <span>Contact Organization</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
