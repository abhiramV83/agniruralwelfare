import React, { useEffect, useState, Suspense } from "react";
import {
  Routes,
  Route,
  NavLink,
  Link,
  useLocation,
  Navigate,
} from "react-router-dom";
import { Menu, X, ArrowUpRight, ChevronDown, Heart, Sun, Moon, House, Building2, Landmark, Images, Users, UsersRound, BriefcaseBusiness, MessageSquare, FileText, HandHeart, HandHelping, LogIn, UserPlus, ShieldCheck, UserCheck, Shield, Activity, Droplets, HeartHandshake, Sprout, Lock, Scale, Sparkles, Palette, Check } from "lucide-react";
import { AiLoginIcon, AiRegisterIcon, AiAdminIcon, AdvancedAiLogo } from "./AiIcons";
import { copy as c, Action, replaceSiteCopy } from "./components";
import { subscribeSession, refreshSession, api, setSession } from "./api";
// Route-level code splitting: heavy pages load on-demand for lightning-fast initial page load
const Home = React.lazy(() => import("./pages").then((m) => ({ default: m.Home })));
const About = React.lazy(() => import("./pages").then((m) => ({ default: m.About })));
const GalleryPage = React.lazy(() => import("./pages").then((m) => ({ default: m.GalleryPage })));
const Volunteer = React.lazy(() => import("./pages").then((m) => ({ default: m.Volunteer })));
const Membership = React.lazy(() => import("./pages").then((m) => ({ default: m.Membership })));
const Documentation = React.lazy(() => import("./pages").then((m) => ({ default: m.Documentation })));
const Supporters = React.lazy(() => import("./pages").then((m) => ({ default: m.Supporters })));
const Contact = React.lazy(() => import("./pages").then((m) => ({ default: m.Contact })));
const ComingSoon = React.lazy(() => import("./pages").then((m) => ({ default: m.ComingSoon })));
const JobsPage = React.lazy(() => import("./pages/JobsPage"));
const EmployeeRegistrationForm = React.lazy(() => import("./features/registration/EmployeeRegistrationForm"));

const AuthPage = React.lazy(() => import("./workflows").then((m) => ({ default: m.AuthPage })));
const ForgotPasswordPage = React.lazy(() => import("./features/auth/PasswordResetPages").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = React.lazy(() => import("./features/auth/PasswordResetPages").then((m) => ({ default: m.ResetPasswordPage })));
const Donate = React.lazy(() => import("./workflows").then((m) => ({ default: m.Donate })));
const EmployeeWelfarePage = React.lazy(() => import("./features/welfare/EmployeeWelfarePage").then((m) => ({ default: m.EmployeeWelfarePage })));
const InternshipForm = React.lazy(() => import("./workflows").then((m) => ({ default: m.InternshipForm })));
const Enrollment = React.lazy(() => import("./workflows").then((m) => ({ default: m.Enrollment })));
const Member = React.lazy(() => import("./workflows").then((m) => ({ default: m.Member })));
const Verify = React.lazy(() => import("./workflows").then((m) => ({ default: m.Verify })));
const Admin = React.lazy(() => import("./workflows").then((m) => ({ default: m.Admin })));
const EpfoModule = React.lazy(() => import("./EpfoModule").then((m) => ({ default: m.EpfoModule })));
import { AuthContext, useAuth } from "./auth-context";
import { ToastProvider } from "./toast-context";
import { AiNgoAssistant } from "./components/AiNgoAssistant";
import { THEMES, getCurrentTheme, applyThemeToDOM, getCurrentSubthemeMode, setSubthemeMode, setTheme } from "./theme-manager";
import { FestiveBanner } from "./components/FestivalDecorations";
import { SeasonalThemeProvider } from "./themes";
import "./content/seasonal-festive.css";
const navIcons = {
  "/": House,
  "/about": Building2,
  "/cadet-corps": Shield,
  "/gallery": Images,
  "/membership": UsersRound,
  "/supporters": HandHeart,
  "/feedback": MessageSquare,
  "/contact": MessageSquare,
  "/jobs": BriefcaseBusiness,
  "/documentation": FileText,
  "/volunteer": HandHelping,
  "/activities": Activity,
  "/blood-donation": Droplets,
  "/organ-pledge": HeartHandshake,
  "/plant-pledge": Sprout,
  "/privacy": Lock,
  "/terms": Scale,
  "/login": AiLoginIcon,
  "/register": AiRegisterIcon,
  "/admin": AiAdminIcon,
  "/admin/login": AiAdminIcon,
};

function renderNavIcon(path) {
  const IconComponent = navIcons[path] || Sparkles;
  return <IconComponent size={16} aria-hidden="true" />;
}
function Protected({ admin = false, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <p className="container loading" role="status">
        {c.demo.loading}
      </p>
    );
  if (!user) {
    const next = `${location.pathname}${location.search || ""}`;
    const target = `${admin ? "/admin/login" : "/login"}?next=${encodeURIComponent(next)}`;
    return <Navigate to={target} replace />;
  }
  if (admin && user.role !== "admin") {
    return (
      <div className="container page">
        <h1>Access Denied</h1>
        <p>You do not have administrator permissions to view this page.</p>
        <div className="actions-row" style={{ display: "flex", gap: "12px", marginTop: "16px", flexWrap: "wrap" }}>
          <Action to="/member">Member Portal</Action>
          <Action to="/" className="secondary">{c.demo.home}</Action>
        </div>
      </div>
    );
  }
  return children;
}
function NormalizePath() {
  const location = useLocation();
  const collapsed = location.pathname.replace(/\/{2,}/g, "/");
  const normalized = collapsed.length > 1 ? collapsed.replace(/\/+$/, "") : collapsed;
  if (normalized !== location.pathname) {
    return <Navigate to={`${normalized}${location.search}${location.hash}`} replace />;
  }
  return null;
}
class Boundary extends React.Component {
  state = { failed: false, isChunkError: false };
  static getDerivedStateFromError(err) {
    const msg = String(err?.message || err || "");
    const isChunkError = /ChunkLoadError|dynamically imported module|Loading chunk|Failed to fetch/i.test(msg);
    return { failed: true, isChunkError };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container page">
        <h1>{this.state.isChunkError ? "An update is available" : c.demo.genericError}</h1>
        {this.state.isChunkError && <p>An update is available. Reload the application.</p>}
        <div style={{ display: "flex", gap: "12px", marginTop: "16px", flexWrap: "wrap" }}>
          {this.state.isChunkError && (
            <button type="button" className="button" onClick={() => window.location.reload()}>
              Reload Application
            </button>
          )}
          <a className="button secondary" href="/">
            {c.demo.home}
          </a>
        </div>
      </div>
    );
  }
}
export default function App() {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [menu, setMenu] = useState(false),
    [loginDropdownOpen, setLoginDropdownOpen] = useState(false),
    [donateDropdownOpen, setDonateDropdownOpen] = useState(false),
    [currentTheme, setCurrentTheme] = useState(() => getCurrentTheme()),
    [subthemeMode, setSubthemeModeState] = useState(() => getCurrentSubthemeMode(currentTheme?.mode)),
    [, setContentVersion] = useState(0);
  const location = useLocation();
  const loginDropdownRef = React.useRef(null);
  const donateDropdownRef = React.useRef(null);
  const mobileDonateDropdownRef = React.useRef(null);

  const handleSubthemeChange = (mode) => {
    const nextMode = setSubthemeMode(mode);
    setSubthemeModeState(nextMode);
  };

  // Synchronize state when theme is changed from any component
  useEffect(() => {
    const handleThemeEvent = (e) => {
      if (e.detail?.theme) setCurrentTheme(e.detail.theme);
      if (e.detail?.mode) setSubthemeModeState(e.detail.mode);
    };
    window.addEventListener("agni-theme-changed", handleThemeEvent);
    return () => window.removeEventListener("agni-theme-changed", handleThemeEvent);
  }, []);

  // Close Login & Donate dropdowns on outside click, Escape key, or route navigation
  useEffect(() => {
    if (!loginDropdownOpen && !donateDropdownOpen) return;
    const handleOutsideClick = (e) => {
      if (loginDropdownRef.current && !loginDropdownRef.current.contains(e.target)) {
        setLoginDropdownOpen(false);
      }
      const inDesktopDonate = donateDropdownRef.current && donateDropdownRef.current.contains(e.target);
      const inMobileDonate = mobileDonateDropdownRef.current && mobileDonateDropdownRef.current.contains(e.target);
      if (!inDesktopDonate && !inMobileDonate) {
        setDonateDropdownOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setLoginDropdownOpen(false);
        setDonateDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick, { passive: true });
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [loginDropdownOpen, donateDropdownOpen]);

  useEffect(() => {
    setLoginDropdownOpen(false);
    setDonateDropdownOpen(false);
  }, [location.pathname]);
  const primaryLinks = [
    { label: "Home", to: "/" },
    { label: "About", to: "/about" },
    { label: "Gallery", to: "/gallery" },
    { label: "Membership", to: "/membership" },
    { label: "Volunteer", to: "/volunteer" },
    { label: "Jobs", to: "/jobs" },
    { label: "Contact", to: "/contact" },
  ];
  const moreLinks = [
    { label: "Documentation", to: "/documentation" },
    { label: "Supporters", to: "/supporters" },
  ];
  const [scrolled, setScrolled] = useState(false);
  const [sectionFocus, setSectionFocus] = useState(location.pathname);
  const [footerVisible, setFooterVisible] = useState(false);
  const isEpfoRoute = location.pathname === "/epfo-donate" || location.pathname.startsWith("/donate/epfo");
  const mobileDonateHidden = footerVisible || isEpfoRoute || location.pathname.startsWith("/epfo") || ["/donate", "/login", "/register", "/admin/login", "/admin", "/member", "/enroll", "/internship", "/forgot-password", "/reset-password"].includes(location.pathname);

  const renderDonateDropdownMenu = () => (
    <div className="login-dropdown-menu donate-dropdown-menu" role="menu" aria-label="Donation destinations">
      <Link
        to="/donate"
        className={`login-dropdown-item${location.pathname === "/donate" ? " current" : ""}`}
        role="menuitem"
        onClick={() => { setDonateDropdownOpen(false); setMenu(false); }}
      >
        <span className="dropdown-ai-icon-pill donate-pill">
          <Heart size={18} aria-hidden="true" />
        </span>
        <div className="dropdown-item-details">
          <span className="dropdown-item-label">Donate Now</span>
          <span className="dropdown-item-hint">Support Agni Rural Welfare Society</span>
        </div>
      </Link>

      <Link
        to="/donate/epfo"
        className={`login-dropdown-item${isEpfoRoute ? " current" : ""}`}
        role="menuitem"
        onClick={() => { setDonateDropdownOpen(false); setMenu(false); }}
      >
        <span className="dropdown-ai-icon-pill epfo-pill">
          <ShieldCheck size={18} aria-hidden="true" />
        </span>
        <div className="dropdown-item-details">
          <span className="dropdown-item-label">EPFO Donate</span>
          <span className="dropdown-item-hint">Employee Welfare &amp; UAN Guidance</span>
        </div>
      </Link>
    </div>
  );
  useEffect(() => {
    let live = true;
    try {
      const cached = sessionStorage.getItem("agni_site_content_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.content) {
          replaceSiteCopy(parsed.content);
        }
      }
    } catch {}
    api("/site-content").then(({ content, updatedAt }) => {
      if (!live || !content) return;
      try {
        sessionStorage.setItem("agni_site_content_cache", JSON.stringify({ content, updatedAt }));
      } catch {}
      replaceSiteCopy(content);
      setContentVersion((version) => version + 1);
    }).catch(() => {});
    return () => { live = false; };
  }, []);
  useEffect(() => {
    const unsub = subscribeSession(setUser);
    refreshSession().finally(() => setLoading(false));
    return unsub;
  }, []);
  useEffect(() => {
    applyThemeToDOM(currentTheme, subthemeMode);
  }, [currentTheme, subthemeMode]);
  useEffect(() => {
    if (!menu) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menu]);
  useEffect(() => {
    setMenu(false);
    document.querySelector(".nav-more")?.removeAttribute("open");
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("main")?.focus({ preventScroll: true });
    document.title = `${c.nav.find((n) => n.to === location.pathname)?.label || c.brand.name} · ${c.brand.name}`;
  }, [location.pathname]);
  useEffect(() => {
    const disclosure = document.querySelector(".nav-more");
    if (!disclosure) return;
    const closeOnOutsideClick = (event) => {
      if (!disclosure.contains(event.target)) disclosure.removeAttribute("open");
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && disclosure.open) {
        disclosure.removeAttribute("open");
        disclosure.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("click", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("click", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  useEffect(() => {
    if (location.pathname !== "/") {
      setSectionFocus(location.pathname);
      return;
    }
    const sections = [...document.querySelectorAll("[data-scroll-nav]")];
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const marker = window.innerHeight * 0.38;
        const current = sections.find((section) => {
          const rect = section.getBoundingClientRect();
          return rect.top <= marker && rect.bottom > marker;
        }) || sections[0];
        setSectionFocus(current?.dataset.scrollNav || "/");
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, [location.pathname]);
  useEffect(() => {
    document.body.classList.toggle("menu-open", menu);
    return () => document.body.classList.remove("menu-open");
  }, [menu]);
  useEffect(() => {
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } finally {
      setSession(null);
    }
  }
  return (
    <ToastProvider>
    <SeasonalThemeProvider>
    <AuthContext.Provider value={{ user, loading, logout }}>
      <a href="#main" className="skip-link">
        {c.demo.skipContent}
      </a>
      <div className="ambient" aria-hidden="true" />
      <FestiveBanner />
      <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="header-inner">
          <Link className="wordmark" to="/" aria-label="AGNI Rural Welfare Society">
            <img src="/assets/logo.png" alt="AGNI Logo" className="wordmark-logo" />
            <div className="wordmark-text">
              <span className="wordmark-title">{c.brand.name}</span>
              <span className="wordmark-tagline">Govt. Regd. No. S/1L/55059</span>
            </div>
          </Link>
          <nav
            id="primary-nav"
            className={menu ? "open" : ""}
            aria-label="Primary"
          >
            {primaryLinks.map((n) => {
              const isSecondary = n.to === "/jobs" || n.to === "/contact" || n.to === "/supporters" || n.to === "/feedback";
              return (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === "/"}
                  className={({ isActive }) =>
                    `nav-link-item ${isSecondary ? "nav-link-secondary" : ""} ${
                      (location.pathname === "/" ? sectionFocus === n.to : isActive) ? "active" : ""
                    }`.trim()
                  }
                  onClick={() => setMenu(false)}
                >
                  {renderNavIcon(n.to)}
                  <span>{n.label}</span>
                </NavLink>
              );
            })}
            <details className={`nav-more ${[...moreLinks, { to: "/jobs" }, { to: "/contact" }, { to: "/supporters" }, { to: "/feedback" }].some((n) => n.to === location.pathname) ? "active" : ""}`}>
              <summary aria-label="More pages">More <ChevronDown size={15} /></summary>
              <div className="more-menu">
                <NavLink
                  to="/jobs"
                  className="more-link-compact"
                  onClick={(event) => { setMenu(false); event.currentTarget.closest("details")?.removeAttribute("open"); }}
                >
                  {renderNavIcon("/jobs")}
                  <span>Jobs</span>
                </NavLink>
                <NavLink
                  to="/contact"
                  className="more-link-compact"
                  onClick={(event) => { setMenu(false); event.currentTarget.closest("details")?.removeAttribute("open"); }}
                >
                  {renderNavIcon("/contact")}
                  <span>Contact</span>
                </NavLink>
                <NavLink
                  to="/supporters"
                  className="more-link-compact"
                  onClick={(event) => { setMenu(false); event.currentTarget.closest("details")?.removeAttribute("open"); }}
                >
                  {renderNavIcon("/supporters")}
                  <span>Supporters</span>
                </NavLink>
                <NavLink
                  to="/feedback"
                  className="more-link-compact"
                  onClick={(event) => { setMenu(false); event.currentTarget.closest("details")?.removeAttribute("open"); }}
                >
                  {renderNavIcon("/feedback")}
                  <span>Feedback</span>
                </NavLink>
                {moreLinks.map((n) => (
                  <NavLink key={n.to} to={n.to} onClick={(event) => { setMenu(false); event.currentTarget.closest("details")?.removeAttribute("open"); }}>
                    {renderNavIcon(n.to)}
                    <span>{n.label}</span>
                  </NavLink>
                ))}
              </div>
            </details>
            <div className="mobile-nav-actions">
              <div className="mobile-theme-toggle-wrap">
                <button
                  type="button"
                  className="theme-mode-toggle-single mobile-theme-toggle"
                  onClick={() => handleSubthemeChange(subthemeMode === "light" ? "dark" : "light")}
                  aria-label={`Switch to ${subthemeMode === "light" ? "Dark" : "Light"} theme`}
                >
                  {subthemeMode === "light" ? (
                    <>
                      <Moon size={15} className="theme-toggle-icon" aria-hidden="true" />
                      <span>Switch to Dark Mode</span>
                    </>
                  ) : (
                    <>
                      <Sun size={15} className="theme-toggle-icon" aria-hidden="true" />
                      <span>Switch to Light Mode</span>
                    </>
                  )}
                </button>
              </div>
              {user ? (
                <>
                  <Link className="button secondary" to={user.role === "admin" ? "/admin" : "/member"} onClick={() => setMenu(false)}>
                    {user.role === "admin" ? <AiAdminIcon size={16} aria-hidden="true" /> : <UserCheck size={16} aria-hidden="true" />}
                    <span>{user.role === "admin" ? "Admin" : "Profile"}</span>
                  </Link>
                  <button type="button" className="button secondary" onClick={() => { logout(); setMenu(false); }}>
                    <LogIn size={15} aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <div className="mobile-account-buttons">
                  <Link className="button secondary" to="/login" onClick={() => setMenu(false)}>
                    <AiLoginIcon size={16} aria-hidden="true" />
                    <span>Login</span>
                  </Link>
                  <Link className="button secondary" to="/register" onClick={() => setMenu(false)}>
                    <AiRegisterIcon size={16} aria-hidden="true" />
                    <span>Register</span>
                  </Link>
                  <Link className="button secondary" to="/admin/login" onClick={() => setMenu(false)}>
                    <AiAdminIcon size={16} aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                </div>
              )}
              <div className="mobile-nav-donate-block">
                <Link className="button donate-btn" to="/donate" onClick={() => setMenu(false)}>
                  <Heart size={16} className="donate-heart-icon" aria-hidden="true" />
                  <span>Donate Now</span>
                </Link>
                <Link className="button secondary donate-membership-btn" to="/donate/epfo" onClick={() => setMenu(false)}>
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>EPFO Donate</span>
                </Link>
              </div>
            </div>
          </nav>
          <div className="header-actions">
            {/* Single Compact Sun/Moon Theme Toggle Button */}
            <button
              type="button"
              className="theme-mode-toggle-single"
              onClick={() => handleSubthemeChange(subthemeMode === "light" ? "dark" : "light")}
              aria-label={`Switch to ${subthemeMode === "light" ? "Dark" : "Light"} theme`}
              title={`Switch to ${subthemeMode === "light" ? "Dark" : "Light"} theme`}
            >
              {subthemeMode === "light" ? (
                <>
                  <Moon size={15} className="theme-toggle-icon" aria-hidden="true" />
                  <span className="theme-toggle-label">Dark</span>
                </>
              ) : (
                <>
                  <Sun size={15} className="theme-toggle-icon" aria-hidden="true" />
                  <span className="theme-toggle-label">Light</span>
                </>
              )}
            </button>
            {user ? (
              <div className="login-dropdown-wrapper" ref={loginDropdownRef}>
                <button
                  type="button"
                  className={`button secondary login-dropdown-toggle${loginDropdownOpen ? " active" : ""}`}
                  onClick={() => setLoginDropdownOpen((v) => !v)}
                  aria-expanded={loginDropdownOpen}
                  aria-haspopup="true"
                  aria-label="Account menu"
                >
                  {user.role === "admin" ? <AiAdminIcon size={16} aria-hidden="true" /> : <UserCheck size={16} aria-hidden="true" />}
                  <span>{user.role === "admin" ? "Admin" : "Account"}</span>
                  <ChevronDown size={13} className={`dropdown-caret${loginDropdownOpen ? " rotate" : ""}`} aria-hidden="true" />
                </button>
                {loginDropdownOpen && (
                  <div className="login-dropdown-menu" role="menu">
                    <Link
                      to={user.role === "admin" ? "/admin" : "/member"}
                      className="login-dropdown-item"
                      role="menuitem"
                      onClick={() => setLoginDropdownOpen(false)}
                    >
                      <span className="dropdown-ai-icon-pill admin-pill">
                        {user.role === "admin" ? <AiAdminIcon size={18} aiSize={11} aria-hidden="true" /> : <UserCheck size={18} aria-hidden="true" />}
                      </span>
                      <div className="dropdown-item-details">
                        <span className="dropdown-item-label">{user.role === "admin" ? "Admin Portal" : "Member Profile"}</span>
                        <span className="dropdown-item-hint">Dashboard &amp; Identity</span>
                      </div>
                    </Link>
                    <button
                      type="button"
                      className="login-dropdown-item logout-action"
                      role="menuitem"
                      onClick={() => {
                        logout();
                        setLoginDropdownOpen(false);
                      }}
                    >
                      <span className="dropdown-ai-icon-pill logout-pill">
                        <LogIn size={16} aria-hidden="true" />
                      </span>
                      <div className="dropdown-item-details">
                        <span className="dropdown-item-label">Logout</span>
                        <span className="dropdown-item-hint">Sign out of session</span>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="login-dropdown-wrapper" ref={loginDropdownRef}>
                <button
                  type="button"
                  className={`button secondary login-dropdown-toggle${loginDropdownOpen ? " active" : ""}`}
                  onClick={() => setLoginDropdownOpen((v) => !v)}
                  aria-expanded={loginDropdownOpen}
                  aria-haspopup="true"
                  aria-label="Login and account options"
                >
                  <AiLoginIcon size={16} className="login-btn-icon" aria-hidden="true" />
                  <span>Login</span>
                  <ChevronDown size={13} className={`dropdown-caret${loginDropdownOpen ? " rotate" : ""}`} aria-hidden="true" />
                </button>
                {loginDropdownOpen && (
                  <div className="login-dropdown-menu" role="menu">
                    <Link
                      to="/login"
                      className={`login-dropdown-item${location.pathname === "/login" ? " current" : ""}`}
                      role="menuitem"
                      onClick={() => setLoginDropdownOpen(false)}
                    >
                      <span className="dropdown-ai-icon-pill login-pill">
                        <AiLoginIcon size={18} aria-hidden="true" />
                      </span>
                      <div className="dropdown-item-details">
                        <span className="dropdown-item-label">Login</span>
                        <span className="dropdown-item-hint">Sign in to your member or admin account</span>
                      </div>
                    </Link>

                    <Link
                      to="/register"
                      className={`login-dropdown-item${location.pathname === "/register" ? " current" : ""}`}
                      role="menuitem"
                      onClick={() => setLoginDropdownOpen(false)}
                    >
                      <span className="dropdown-ai-icon-pill register-pill">
                        <AiRegisterIcon size={18} aria-hidden="true" />
                      </span>
                      <div className="dropdown-item-details">
                        <span className="dropdown-item-label">Register</span>
                        <span className="dropdown-item-hint">Members, Cadets, Volunteers &amp; Interns</span>
                      </div>
                    </Link>

                    <Link
                      to="/admin/login"
                      className={`login-dropdown-item${location.pathname === "/admin/login" || location.pathname === "/admin" ? " current" : ""}`}
                      role="menuitem"
                      onClick={() => setLoginDropdownOpen(false)}
                    >
                      <span className="dropdown-ai-icon-pill admin-pill">
                        <AiAdminIcon size={18} aria-hidden="true" />
                      </span>
                      <div className="dropdown-item-details">
                        <span className="dropdown-item-label">Admin</span>
                        <span className="dropdown-item-hint">Administrative &amp; verification portal</span>
                      </div>
                    </Link>
                  </div>
                )}
              </div>
            )}
            {/* Donate & EPFO Dropdown beside Login */}
            <div className="donate-dropdown-wrapper" ref={donateDropdownRef}>
              <button
                type="button"
                className={`button donate-action-btn donate-dropdown-toggle${donateDropdownOpen ? " active" : ""}`}
                onClick={() => {
                  setLoginDropdownOpen(false);
                  setDonateDropdownOpen((v) => !v);
                }}
                aria-expanded={donateDropdownOpen}
                aria-haspopup="menu"
                aria-label="Donation and EPFO options"
              >
                <span className="donate-icon-bubble">
                  <Heart size={14} className="donate-heart-icon" aria-hidden="true" />
                </span>
                <span className="donate-btn-text">Donate</span>
                <ChevronDown size={13} className={`dropdown-caret${donateDropdownOpen ? " rotate" : ""}`} aria-hidden="true" />
              </button>
              {donateDropdownOpen && renderDonateDropdownMenu()}
            </div>
          </div>
          <div className="header-mobile-right">
            <button
              type="button"
              className="mobile-header-theme-btn"
              onClick={() => handleSubthemeChange(subthemeMode === "light" ? "dark" : "light")}
              title={`Switch to ${subthemeMode === "light" ? "Dark" : "Light"} Theme`}
              aria-label={`Toggle theme: currently ${subthemeMode} mode`}
            >
              {subthemeMode === "light" ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
            </button>
            {user ? (
              <Link className="button secondary mobile-header-login" to={user.role === "admin" ? "/admin" : "/member"} aria-label={user.role === "admin" ? "Admin Portal" : "Member Profile"}>
                {user.role === "admin" ? <AiAdminIcon size={15} aria-hidden="true" /> : <UserCheck size={15} aria-hidden="true" />}
                <span>{user.role === "admin" ? "Admin" : "Profile"}</span>
              </Link>
            ) : (
              <Link className="button secondary mobile-header-login" to="/login" aria-label="Sign In to Your Account">
                <AiLoginIcon size={15} aria-hidden="true" />
                <span>Login</span>
              </Link>
            )}
            <div className="donate-dropdown-wrapper mobile-donate-dropdown-wrapper" ref={mobileDonateDropdownRef}>
              <button
                type="button"
                className={`button donate-action-btn mobile-header-donate donate-dropdown-toggle${donateDropdownOpen ? " active" : ""}`}
                onClick={() => {
                  setMenu(false);
                  setDonateDropdownOpen((v) => !v);
                }}
                aria-expanded={donateDropdownOpen}
                aria-haspopup="menu"
                aria-label="Donation and EPFO options"
              >
                <span className="donate-icon-bubble">
                  <Heart size={13} className="donate-heart-icon" aria-hidden="true" />
                </span>
                <span className="donate-btn-text">Donate</span>
                <ChevronDown size={12} className={`dropdown-caret${donateDropdownOpen ? " rotate" : ""}`} aria-hidden="true" />
              </button>
              {donateDropdownOpen && renderDonateDropdownMenu()}
            </div>
            <button
              className="icon-button menu-button"
              aria-label={c.demo.menu}
              aria-expanded={menu}
              aria-controls="primary-nav"
              onClick={() => {
                setDonateDropdownOpen(false);
                setMenu(!menu);
              }}
            >
              {menu ? <X /> : <Menu />}
              <span className="sr-only">{menu ? "Close menu" : "Open menu"}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Boundary key={location.pathname}>
          <Suspense
            fallback={
              <div className="container page" style={{ minHeight: "50vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div className="spin-loader" /> Loading...
              </div>
            }
          >
            <NormalizePath />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/employee-registration" element={<EmployeeRegistrationForm />} />
              <Route path="/documentation" element={<Documentation />} />
              <Route path="/membership" element={<Membership />} />
              <Route path="/volunteer" element={<Volunteer />} />
              <Route path="/supporters" element={<Supporters />} />
              <Route path="/donate" element={<Donate />} />
              <Route path="/donate/epfo" element={<EmployeeWelfarePage view="landing" />} />
              <Route path="/donate/epfo/welfare-contribution" element={<EmployeeWelfarePage view="welfare" />} />
              <Route path="/donate/epfo/uan-guidance" element={<EmployeeWelfarePage view="uan" />} />
              <Route path="/epfo-donate" element={<EmployeeWelfarePage view="landing" />} />
              <Route path="/epfo" element={<Protected admin><EpfoModule /></Protected>} />
              <Route path="/epfo/*" element={<Protected admin><EpfoModule /></Protected>} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route
                path="/register"
                element={<AuthPage initialTab="Register" />}
              />
              <Route
                path="/admin/login"
                element={<AuthPage initialTab="Admin" />}
              />
              <Route path="/internship" element={<InternshipForm />} />
              <Route
                path="/enroll"
                element={<Protected><Enrollment /></Protected>}
              />
              <Route
                path="/member"
                element={
                  <Protected>
                    <Member />
                  </Protected>
                }
              />
              <Route
                path="/admin"
                element={
                  <Protected admin>
                    <Admin />
                  </Protected>
                }
              />
              <Route path="/verify/:id" element={<Verify />} />
              <Route
                path="*"
                element={
                  <div className="container page">
                    <h1>{c.demo.notFound}</h1>
                    <Action to="/">{c.demo.home}</Action>
                  </div>
                }
              />
            </Routes>
          </Suspense>
        </Boundary>
      </main>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-brand">
            <img src="/assets/logo.png" alt="" />
            <div><strong>{c.brand.name}</strong><span>{c.brand.tagline}</span></div>
          </div>
          <div className="footer-links">
            <strong>Quick links</strong>
            <Link to="/about">About</Link><Link to="/gallery">Activities</Link><Link to="/membership">Membership</Link><Link to="/contact">Contact</Link>
          </div>
          <div className="footer-contact">
            <strong>{c.contact.heading}</strong>
            <a href={`tel:${c.contact.phone.replaceAll(" ", "")}`}>{c.contact.phone}</a>
            <a href={`mailto:${c.contact.email}`}>{c.contact.email}</a>
          </div>
          <p className="footer-copyright">{c.brand.footer}</p>
          <p className="footer-permission">{c.brand.permission}</p>
          {user && (
            <div className="session-links">
              <Link to={user.role === "admin" ? "/admin" : "/member"}>
                {user.role === "admin" ? c.demo.admin : "My account"}
                <ArrowUpRight size={15} />
              </Link>
              <button onClick={logout}>{c.demo.logout}</button>
            </div>
          )}
        </div>
      </footer>
      {!mobileDonateHidden && <Link className="mobile-donate" to="/donate" aria-label="Donate"><Heart size={20} aria-hidden="true" /><span className="sr-only">Donate</span></Link>}
      <button className={`back-top ${scrolled ? "visible" : ""}`} type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>↑</button>
      <AiNgoAssistant />
    </AuthContext.Provider>
    </SeasonalThemeProvider>
    </ToastProvider>
  );
}
