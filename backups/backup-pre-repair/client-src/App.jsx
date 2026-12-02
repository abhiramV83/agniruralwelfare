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
  if (loading)
    return (
      <p className="container loading" role="status">
        {c.demo.loading}
      </p>
    );
  if (!user) return <Navigate to={admin ? "/admin/login" : "/login"} replace />;
  if (admin && user.role !== "admin") return <Navigate to="/member" replace />;
  return children;
}
class Boundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="container page">
        <h1>{c.demo.genericError}</h1>
        <a className="button" href="/">
          {c.demo.home}
        </a>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function App() {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [menu, setMenu] = useState(false),
    [loginDropdownOpen, setLoginDropdownOpen] = useState(false),
    [donateDropdownOpen, setDonateDropdownOpen] = useState(false),
    [themeDropdownOpen, setThemeDropdownOpen] = useState(false),
    [mobileThemeDropdownOpen, setMobileThemeDropdownOpen] = useState(false),
    [currentTheme, setCurrentTheme] = useState(() => getCurrentTheme()),
    [subthemeMode, setSubthemeModeState] = useState(() => getCurrentSubthemeMode(currentTheme?.mode)),
    [, setContentVersion] = useState(0);
  const location = useLocation();
  const loginDropdownRef = React.useRef(null);
  const donateDropdownRef = React.useRef(null);
  const themeDropdownRef = React.useRef(null);
  const mobileThemeDropdownRef = React.useRef(null);

  const handleSubthemeChange = (mode) => {
    const nextMode = setSubthemeMode(mode);
    setSubthemeModeState(nextMode);
  };

  const handleThemeSelect = (themeId) => {
    const res = setTheme(themeId, subthemeMode);
    if (res) {
      setCurrentTheme(res.theme);
      setSubthemeModeState(res.mode);
    }
    setThemeDropdownOpen(false);
    setMobileThemeDropdownOpen(false);
  };

  // Synchronize state when theme is changed from Homepage or any other component
  useEffect(() => {
    const handleThemeEvent = (e) => {
      if (e.detail?.theme) setCurrentTheme(e.detail.theme);
      if (e.detail?.mode) setSubthemeModeState(e.detail.mode);
    };
    window.addEventListener("agni-theme-changed", handleThemeEvent);
    return () => window.removeEventListener("agni-theme-changed", handleThemeEvent);
  }, []);

  // Close Login, Donate & Theme dropdowns on outside click, Escape key, or route navigation
  useEffect(() => {
    if (!loginDropdownOpen && !donateDropdownOpen && !themeDropdownOpen && !mobileThemeDropdownOpen) return;
    const handleOutsideClick = (e) => {
      if (loginDropdownRef.current && !loginDropdownRef.current.contains(e.target)) {
        setLoginDropdownOpen(false);
      }
      if (donateDropdownRef.current && !donateDropdownRef.current.contains(e.target)) {
        setDonateDropdownOpen(false);
      }
      if (themeDropdownRef.current && !themeDropdownRef.current.contains(e.target)) {
        setThemeDropdownOpen(false);
      }
      if (mobileThemeDropdownRef.current && !mobileThemeDropdownRef.current.contains(e.target)) {
        setMobileThemeDropdownOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setLoginDropdownOpen(false);
        setDonateDropdownOpen(false);
        setThemeDropdownOpen(false);
        setMobileThemeDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [loginDropdownOpen, donateDropdownOpen, themeDropdownOpen, mobileThemeDropdownOpen]);

  useEffect(() => {
    setLoginDropdownOpen(false);
    setDonateDropdownOpen(false);
    setThemeDropdownOpen(false);
    setMobileThemeDropdownOpen(false);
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
  const mobileDonateHidden = footerVisible || location.pathname.startsWith("/epfo") || ["/donate", "/epfo-donate", "/login", "/register", "/admin/login", "/admin", "/member", "/enroll", "/internship", "/forgot-password", "/reset-password"].includes(location.pathname);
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
              <div className="mobile-theme-selector-wrap" ref={mobileThemeDropdownRef}>
                <button
                  type="button"
                  className="mobile-theme-selector-btn"
                  onClick={() => setMobileThemeDropdownOpen(!mobileThemeDropdownOpen)}
                  aria-expanded={mobileThemeDropdownOpen}
                  aria-label="Select website theme"
                >
                  <Palette size={14} aria-hidden="true" />
                  <span>{currentTheme?.name || "Theme"}</span>
                  <span className={`theme-category-pill ${currentTheme?.category === "ai" ? "badge-ai" : "badge-normal"}`}>
                    {currentTheme?.category === "ai" ? "AI" : "Normal"}
                  </span>
                  <ChevronDown size={13} className={`theme-caret ${mobileThemeDropdownOpen ? "rotate" : ""}`} aria-hidden="true" />
                </button>
                {mobileThemeDropdownOpen && (
                  <div className="theme-selector-menu mobile-theme-menu" role="menu">
                    <div className="theme-menu-header">
                      <span className="theme-menu-title">Select Website Theme</span>
                      <span className="theme-menu-count">{THEMES.length} Themes</span>
                    </div>
                    <div className="theme-group-label">AI Themes ({THEMES.filter(t => t.category === "ai").length})</div>
                    <div className="theme-options-grid">
                      {THEMES.filter((t) => t.category === "ai").map((theme) => {
                        const isSelected = currentTheme?.id === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            className={`theme-option-item ${isSelected ? "selected" : ""}`}
                            onClick={() => handleThemeSelect(theme.id)}
                            role="menuitem"
                          >
                            <span
                              className="theme-swatch-pip"
                              style={{
                                background: Array.isArray(theme.swatch)
                                  ? `linear-gradient(135deg, ${theme.swatch.join(", ")})`
                                  : theme.accentColor
                              }}
                              aria-hidden="true"
                            />
                            <div className="theme-option-text">
                              <span className="theme-option-name">{theme.name}</span>
                              <span className="theme-option-tagline">{theme.tagline}</span>
                            </div>
                            {isSelected && <Check size={14} className="theme-check-icon" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="theme-group-label" style={{ marginTop: "10px" }}>
                      Normal Themes ({THEMES.filter(t => t.category === "normal").length})
                    </div>
                    <div className="theme-options-grid">
                      {THEMES.filter((t) => t.category === "normal").map((theme) => {
                        const isSelected = currentTheme?.id === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            className={`theme-option-item ${isSelected ? "selected" : ""}`}
                            onClick={() => handleThemeSelect(theme.id)}
                            role="menuitem"
                          >
                            <span
                              className="theme-swatch-pip"
                              style={{
                                background: Array.isArray(theme.swatch)
                                  ? `linear-gradient(135deg, ${theme.swatch.join(", ")})`
                                  : theme.accentColor
                              }}
                              aria-hidden="true"
                            />
                            <div className="theme-option-text">
                              <span className="theme-option-name">{theme.name}</span>
                              <span className="theme-option-tagline">{theme.tagline}</span>
                            </div>
                            {isSelected && <Check size={14} className="theme-check-icon" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              <div className="subtheme-toggle-cluster mobile-subtheme-cluster" role="group" aria-label="Theme mode: Light or Dark">
                <button
                  type="button"
                  className={`subtheme-btn ${subthemeMode === "light" ? "active" : ""}`}
                  onClick={() => handleSubthemeChange("light")}
                  aria-pressed={subthemeMode === "light"}
                  title={`Switch to ${currentTheme?.name || "Theme"} Light Mode`}
                >
                  <Sun size={13} aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  className={`subtheme-btn ${subthemeMode === "dark" ? "active" : ""}`}
                  onClick={() => handleSubthemeChange("dark")}
                  aria-pressed={subthemeMode === "dark"}
                  title={`Switch to ${currentTheme?.name || "Theme"} Dark Mode`}
                >
                  <Moon size={13} aria-hidden="true" />
                  <span>Dark</span>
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
                <Link className="button secondary donate-membership-btn" to="/epfo-donate" onClick={() => setMenu(false)}>
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>EPFO Donate</span>
                </Link>
              </div>
            </div>
          </nav>
          <div className="header-actions">
            {/* Theme Selector Dropdown */}
            <div className="theme-selector-dropdown-wrapper" ref={themeDropdownRef}>
              <button
                type="button"
                className={`theme-selector-toggle-btn ${themeDropdownOpen ? "active" : ""}`}
                onClick={() => setThemeDropdownOpen((v) => !v)}
                aria-expanded={themeDropdownOpen}
                aria-haspopup="true"
                aria-label={`Current Theme: ${currentTheme?.name || "Theme"}. Click to change theme.`}
                title="Choose Website Theme"
              >
                <Palette size={14} className="theme-palette-icon" aria-hidden="true" />
                <span className="theme-current-name">{currentTheme?.name || "Theme"}</span>
                <span className={`theme-category-pill ${currentTheme?.category === "ai" ? "badge-ai" : "badge-normal"}`}>
                  {currentTheme?.category === "ai" ? "AI" : "Normal"}
                </span>
                <ChevronDown size={12} className={`theme-caret ${themeDropdownOpen ? "rotate" : ""}`} aria-hidden="true" />
              </button>
              {themeDropdownOpen && (
                <div className="theme-selector-menu" role="menu">
                  <div className="theme-menu-header">
                    <span className="theme-menu-title">Select Website Theme</span>
                    <span className="theme-menu-count">{THEMES.length} Themes</span>
                  </div>

                  <div className="theme-group-label">AI Themes ({THEMES.filter(t => t.category === "ai").length})</div>
                  <div className="theme-options-grid">
                    {THEMES.filter((t) => t.category === "ai").map((theme) => {
                      const isSelected = currentTheme?.id === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          className={`theme-option-item ${isSelected ? "selected" : ""}`}
                          onClick={() => handleThemeSelect(theme.id)}
                          role="menuitem"
                          title={theme.tagline}
                        >
                          <span
                            className="theme-swatch-pip"
                            style={{
                              background: Array.isArray(theme.swatch)
                                ? `linear-gradient(135deg, ${theme.swatch.join(", ")})`
                                : theme.accentColor
                            }}
                            aria-hidden="true"
                          />
                          <div className="theme-option-text">
                            <span className="theme-option-name">{theme.name}</span>
                            <span className="theme-option-tagline">{theme.tagline}</span>
                          </div>
                          {isSelected && <Check size={14} className="theme-check-icon" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="theme-group-label" style={{ marginTop: "10px" }}>
                    Normal Themes ({THEMES.filter(t => t.category === "normal").length})
                  </div>
                  <div className="theme-options-grid">
                    {THEMES.filter((t) => t.category === "normal").map((theme) => {
                      const isSelected = currentTheme?.id === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          className={`theme-option-item ${isSelected ? "selected" : ""}`}
                          onClick={() => handleThemeSelect(theme.id)}
                          role="menuitem"
                          title={theme.tagline}
                        >
                          <span
                            className="theme-swatch-pip"
                            style={{
                              background: Array.isArray(theme.swatch)
                                ? `linear-gradient(135deg, ${theme.swatch.join(", ")})`
                                : theme.accentColor
                            }}
                            aria-hidden="true"
                          />
                          <div className="theme-option-text">
                            <span className="theme-option-name">{theme.name}</span>
                            <span className="theme-option-tagline">{theme.tagline}</span>
                          </div>
                          {isSelected && <Check size={14} className="theme-check-icon" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Light / Dark Segmented Control (One clean outer container, two buttons) */}
            <div className="theme-mode-segmented-control" role="group" aria-label="Theme mode: Light or Dark">
              <button
                type="button"
                className={`theme-mode-btn mode-light ${subthemeMode === "light" ? "active" : ""}`}
                onClick={() => handleSubthemeChange("light")}
                aria-pressed={subthemeMode === "light"}
                title="Switch to Light Theme"
                aria-label="Light Theme"
              >
                <Sun size={14} aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                className={`theme-mode-btn mode-dark ${subthemeMode === "dark" ? "active" : ""}`}
                onClick={() => handleSubthemeChange("dark")}
                aria-pressed={subthemeMode === "dark"}
                title="Switch to Dark Theme"
                aria-label="Dark Theme"
              >
                <Moon size={14} aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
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
                onClick={() => setDonateDropdownOpen((v) => !v)}
                aria-expanded={donateDropdownOpen}
                aria-haspopup="true"
                aria-label="Donation and EPFO options"
              >
                <span className="donate-icon-bubble">
                  <Heart size={14} className="donate-heart-icon" aria-hidden="true" />
                </span>
                <span className="donate-btn-text">Donate</span>
                <ChevronDown size={13} className={`dropdown-caret${donateDropdownOpen ? " rotate" : ""}`} aria-hidden="true" />
              </button>
              {donateDropdownOpen && (
                <div className="login-dropdown-menu donate-dropdown-menu" role="menu">
                  <Link
                    to="/donate"
                    className={`login-dropdown-item${location.pathname === "/donate" ? " current" : ""}`}
                    role="menuitem"
                    onClick={() => setDonateDropdownOpen(false)}
                  >
                    <span className="dropdown-ai-icon-pill donate-pill">
                      <Heart size={18} aria-hidden="true" />
                    </span>
                    <div className="dropdown-item-details">
                      <span className="dropdown-item-label">Donate Now</span>
                      <span className="dropdown-item-hint">Support rural welfare &amp; education</span>
                    </div>
                  </Link>
                  <Link
                    to="/epfo-donate"
                    className={`login-dropdown-item${location.pathname === "/epfo-donate" ? " current" : ""}`}
                    role="menuitem"
                    onClick={() => setDonateDropdownOpen(false)}
                  >
                    <span className="dropdown-ai-icon-pill register-pill" style={{ background: "rgba(16, 185, 129, 0.15)", color: "#10b981" }}>
                      <ShieldCheck size={18} aria-hidden="true" />
                    </span>
                    <div className="dropdown-item-details">
                      <span className="dropdown-item-label">EPFO Donate</span>
                      <span className="dropdown-item-hint">Employee Welfare Contribution Initiative</span>
                    </div>
                  </Link>
                </div>
              )}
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
            <Link className="button donate-action-btn mobile-header-donate" to="/donate" aria-label="Support our mission – Donate">
              <span className="donate-icon-bubble">
                <Heart size={13} className="donate-heart-icon" aria-hidden="true" />
              </span>
              <span className="donate-btn-text">Donate</span>
            </Link>
            <button
              className="icon-button menu-button"
              aria-label={c.demo.menu}
              aria-expanded={menu}
              aria-controls="primary-nav"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
              <span className="sr-only">{menu ? "Close menu" : "Open menu"}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Boundary>
          <Suspense
            fallback={
              <div className="container page" style={{ minHeight: "50vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div className="spin-loader" /> Loading...
              </div>
            }
          >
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
              <Route path="/epfo-donate" element={<EmployeeWelfarePage />} />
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
