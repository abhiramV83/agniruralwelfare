import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { animate, useInView, useReducedMotion } from "framer-motion";
import {
  ShieldCheck,
  Download,
  Printer,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Upload,
  LogIn,
  UserRoundPlus,
  Search,
  Filter,
  Calendar,
  RefreshCw,
  FileText,
  Mail,
  Eye,
  Clock,
  Users,
  Pause,
  Play,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Award,
  Send,
  Sparkles,
  Info,
  Heart,
  CreditCard,
  QrCode,
  Copy,
  Check,
  Utensils,
  BookOpen,
  HeartPulse,
  GraduationCap,
} from "lucide-react";
import { AiLoginIcon, AiRegisterIcon, AiAdminIcon, AdvancedAiLogo } from "./AiIcons";
import { useSuccessPopup, useConfirmationDialog } from "./success-popup-context";
import { ApplicationAiInsightsCard, AdminContentDrafter } from "./components/AdminAiAssistants";
import { AdminCalendarManagement } from "./components/AdminCalendarManagement";
import { AdminEpfoManagement } from "./EpfoModule";
import { AdminDonationManagement } from "./features/donations/AdminDonationManagement";
import { AdminWelfareManagement } from "./features/welfare/AdminWelfareManagement";
import {
  copy as c,
  Fields,
  Action,
  ErrorMessage,
  Modal,
  Success,
  Reveal,
  Page,
} from "./components";
import { schemaFor } from "./schemas";
import { useTimeGreeting } from "./time-greeting";
import { api, setSession, formData, download } from "./api";
import { useAuth } from "./auth-context";
import { RegistrationPortal } from "./RegistrationPortal";

export const formatIST = (input, includeSeconds = true) => {
  if (!input) return "—";
  const d = new Date(input);
  if (Number.isNaN(d.valueOf())) return String(input);
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: includeSeconds ? "2-digit" : undefined,
    hour12: true,
  });
};

const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const registrationDetails = {
  "Register Member": [
    { group: "Personal & Contact Information", name: "memberPhone", label: "Mobile No", type: "tel", required: true },
    { group: "Personal & Contact Information", name: "memberInstitution", label: "Institution", placeholder: "Enter your school / college / institution" },
    { group: "Personal & Contact Information", name: "memberGender", label: "Gender", type: "select", placeholder: "Select Gender", options: ["Male", "Female"] },
    { group: "Address & Identification", name: "memberAddress", label: "Address", type: "textarea", required: true, wide: true },
    { group: "Address & Identification", name: "pinCode", label: "PIN Code", type: "tel", required: true },
    { group: "Address & Identification", name: "village", label: "Village" },
    { group: "Address & Identification", name: "district", label: "District", required: true },
    { group: "Address & Identification", name: "occupation", label: "Occupation", type: "select", placeholder: "Select occupation", options: [] },
    { group: "Address & Identification", name: "marriageDate", label: "Marriage Date", type: "date" },
    { group: "Family Information", name: "guardianName", label: "Guardian's Name" },
    { group: "Family Information", name: "guardianOccupation", label: "Guardian's Occupation" },
    { group: "Family Information", name: "fatherName", label: "Father's Name" },
    { group: "Family Information", name: "fatherOccupation", label: "Father's Occupation" },
    { group: "Family Information", name: "motherName", label: "Mother's Name" },
    { group: "Family Information", name: "motherOccupation", label: "Mother's Occupation" },
    { group: "Family Information", name: "spouseName", label: "Husband's / Wife Name" },
    { group: "Family Information", name: "spouseOccupation", label: "Husband's / Wife Occupation" },
    { group: "Family Information", name: "spouseDob", label: "Husband's / Wife DOB", type: "date" },
    { group: "Family Information", name: "mothersMaidenName", label: "Mother's Maiden Name" },
    { group: "Family Information", name: "children", label: "Number of Children", placeholder: "How many?" },
    { group: "Family Information", name: "hasChildren", label: "If you have any child", type: "select", options: ["Yes", "No"] },
    { group: "Emergency Contact & Documents", name: "emergencyName", label: "Emergency Contact Name", required: true },
    { group: "Emergency Contact & Documents", name: "emergencyRelationship", label: "Relationship", required: true },
    { group: "Emergency Contact & Documents", name: "emergencyContact", label: "Emergency Contact Number", type: "tel", required: true },
    { group: "Introducer & Enrollment", name: "introducer", label: "Introducer Name" },
    { group: "Introducer & Enrollment", name: "introducerCode", label: "Introducer Code" },
    { group: "Introducer & Enrollment", name: "introducerContact", label: "Introducer Contact Number", type: "tel" },
    { group: "Payment / Contribution Details", name: "paymentMethods", label: "Payment / Contribution Method", type: "checkbox-group", options: ["Cash", "Cheque", "DD", "NEFT"] },
    { group: "Payment / Contribution Details", name: "bankName", label: "Bank Name" },
    { group: "Payment / Contribution Details", name: "bankAccountNumber", label: "Bank Account Number" },
    { group: "Payment / Contribution Details", name: "branchName", label: "Branch Name" },
    { group: "Payment / Contribution Details", name: "ifscCode", label: "IFSC Code" },
    { group: "Photograph & Required Documents", name: "membershipProof", label: "Supporting Document (Optional)", type: "file", accept: ".pdf,.jpg,.jpeg,.png" },
    { group: "Signatures & Declaration", name: "memberSignature", label: "Applicant Signature (Optional)", type: "file", accept: "image/png,image/jpeg" },
    { group: "Signatures & Declaration", name: "memberDeclaration", label: "I confirm that the information provided in this application is true and accurate, and I agree to abide by the Membership Terms and Conditions.", type: "checkbox", required: true, wide: true },
  ],
  "Register Volunteers": [
    { group: "Personal & Contact Information", name: "mobileNumber", label: "Mobile Number", type: "tel", required: true },
    { group: "Personal & Contact Information", name: "currentAddress", label: "Current Address", type: "textarea", required: true, wide: true },
    { group: "Personal & Contact Information", name: "occupation", label: "Occupation / Current Status", type: "select", placeholder: "Select", options: [], required: true },
    { group: "Personal & Contact Information", name: "institution", label: "Institution", placeholder: "School / College / Organization", required: true },
    { group: "Personal & Contact Information", name: "preferredCommunication", label: "Preferred Communication", type: "select", options: ["Email"] },
    { group: "Volunteer Interests & Skills", name: "volunteerAreas", label: "Preferred Volunteer Areas", type: "checkbox-group", options: ["Education & Mentoring", "Field Activities", "Events", "Fundraising", "Administration"], required: true },
    { group: "Volunteer Interests & Skills", name: "skills", label: "Key Skills / Languages", placeholder: "e.g. teaching, communication, design" },
    { group: "Volunteer Interests & Skills", name: "previousExperience", label: "Previous Volunteer Experience", placeholder: "Organization or role, if any" },
    { group: "Volunteer Interests & Skills", name: "volunteerReason", label: "Why would you like to volunteer with ARWS?", type: "textarea", required: true, wide: true },
    { group: "Availability & Commitment", name: "availableDays", label: "Available Days", type: "checkbox-group", options: ["Weekdays", "Weekends", "Special Events", "Flexible"], required: true },
    { group: "Availability & Commitment", name: "preferredTime", label: "Preferred Time", type: "select", placeholder: "Select", options: [], required: true },
    { group: "Availability & Commitment", name: "hoursPerWeek", label: "Hours Available per Week", type: "select", placeholder: "Select", options: [], required: true },
    { group: "Availability & Commitment", name: "startDate", label: "Preferred Start Date", type: "date", required: true },
    { group: "Availability & Commitment", name: "commitmentPreference", label: "Commitment Preference", type: "select", options: ["One-time / Event-based"] },
    { group: "Emergency Contact & Documents", name: "emergencyName", label: "Emergency Contact Name", required: true },
    { group: "Emergency Contact & Documents", name: "emergencyRelationship", label: "Relationship", required: true },
    { group: "Emergency Contact & Documents", name: "emergencyPhone", label: "Emergency Contact Number", type: "tel", required: true },
    { group: "Emergency Contact & Documents", name: "heardAboutUs", label: "How did you hear about us?", type: "select", placeholder: "Select", options: [] },
    { group: "Emergency Contact & Documents", name: "supportingDocument", label: "Supporting Document (Optional)", type: "file", accept: ".pdf,.jpg,.jpeg,.png" },
    { group: "Declaration & Confirmation", name: "declaration", label: "I confirm that the information provided is true and I agree to follow the safety, discipline and volunteer guidelines of Agni Rural Welfare Society.", type: "checkbox", required: true, wide: true },
  ],
  "Register Intern & Alumni Members": [
    { group: "Applicant Information", name: "mobileNumber", label: "Mobile Number", type: "tel", required: true },
    { group: "Applicant Information", name: "currentAddress", label: "Current Address", type: "textarea", required: true, wide: true },
    { group: "Academic Background", name: "collegeUniversity", label: "College / University", required: true },
    { group: "Academic Background", name: "institution", label: "Institution", placeholder: "College / University / Institution", required: true },
    { group: "Academic Background", name: "degree", label: "Degree / Program", required: true },
    { group: "Academic Background", name: "major", label: "Branch / Major", required: true },
    { group: "Academic Background", name: "currentYear", label: "Current Year / Semester", required: true },
    { group: "Academic Background", name: "expectedGraduation", label: "Expected Graduation", type: "date", required: true },
    { group: "Academic Background", name: "academicAdvisor", label: "Academic Advisor / Faculty (Optional)" },
    { group: "Internship Preference & Availability", name: "internshipArea", label: "Preferred Internship Area", type: "select", placeholder: "Select", options: [], required: true },
    { group: "Internship Preference & Availability", name: "modePreference", label: "Mode Preference", type: "select", placeholder: "Select", options: [], required: true },
    { group: "Internship Preference & Availability", name: "startDate", label: "Preferred Start Date", type: "date", required: true },
    { group: "Internship Preference & Availability", name: "endDate", label: "Preferred End Date", type: "date", required: true },
    { group: "Internship Preference & Availability", name: "hoursPerWeek", label: "Hours Available per Week", type: "select", placeholder: "Select", options: [], required: true },
    { group: "Internship Preference & Availability", name: "academicCredit", label: "Academic Credit Required?", type: "select", options: ["No"], required: true },
    { group: "Skills, Projects & Supporting Documents", name: "skills", label: "Technical / Professional Skills", required: true },
    { group: "Skills, Projects & Supporting Documents", name: "portfolio", label: "Portfolio / LinkedIn / GitHub Link (Optional)" },
    { group: "Skills, Projects & Supporting Documents", name: "experience", label: "Relevant Coursework, Project or Experience", type: "textarea", required: true, wide: true },
    { group: "Skills, Projects & Supporting Documents", name: "internshipReason", label: "Why are you interested in this internship?", type: "textarea", required: true, wide: true },
    { group: "Skills, Projects & Supporting Documents", name: "cv", label: "Résumé / CV", type: "file", accept: ".pdf,.doc,.docx,.jpg,.jpeg,.png", required: true, wide: true },
    { group: "Skills, Projects & Supporting Documents", name: "workSample", label: "Work Sample / Certificate (Optional)", type: "file", accept: ".pdf,.doc,.docx,.jpg,.jpeg,.png", wide: true },
    { group: "Reference & Final Declaration", name: "referenceName", label: "Reference Name (Optional)" },
    { group: "Reference & Final Declaration", name: "referenceContact", label: "Reference Email / Phone (Optional)" },
    { group: "Reference & Final Declaration", name: "declaration", label: "I confirm that the information and documents provided are accurate and agree that Agni Rural Welfare Society may review my application.", type: "checkbox", required: true, wide: true },
  ],
};
function applyErrors(error, form, setError) {
  setError(error);
  Object.entries(error.errors || {}).forEach(([name, messages]) =>
    form.setError(name, { message: messages.join(" ") }),
  );
}
export function AuthPage({ initialTab = "Login" }) {
  const [tab, setTab] = useState(initialTab),
    [registerStep, setRegisterStep] = useState(0),
    [error, setError] = useState(null),
    [terms, setTerms] = useState(false);
  const { showConfirmation, showSuccessPopup } = useConfirmationDialog();
  const intent = useRef("member");
  const authCardRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const extraFields = Object.values(registrationDetails).flat().map(({ group, ...field }) => ({ ...field, required: false }));
  const allRegisterFields = [...c.forms.register.map((field) => ({ ...field, required: false })), ...extraFields];
  const fields =
    tab === "Register"
      ? allRegisterFields
      : c.forms.login.map((f) => ({
          ...f,
          placeholder:
            tab === "Admin"
              ? f.name === "username"
                ? c.auth.adminUsername
                : c.auth.adminPassword
              : f.placeholder,
        }));
  const base = schemaFor(fields);
  const schema =
    tab === "Register"
      ? base
          .extend({
            consent: z.literal(true, {
              error: "Please agree to the terms.",
            }),
          })
          .refine((v) => v.password === v.confirmPassword, {
            message: c.demo.passwordMismatch,
            path: ["confirmPassword"],
          })
      : tab === "Login"
        ? base.extend({ remember: z.boolean().optional() })
        : base;
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { enrollmentDate: today(), consent: false },
  });
  useEffect(() => {
    setTab(initialTab);
    setError(null);
    form.reset({ enrollmentDate: today(), consent: false });
  }, [initialTab]);
  async function submit(values) {
    setError(null);
    try {
      let data;
      if (tab === "Register") {
        const { confirmPassword, declaration, ...payload } = values;
        const detailNames = (registrationDetails[values.registrationType] || []).map((f) => f.name);
        const fileNames = (registrationDetails[values.registrationType] || []).filter((f) => f.type === "file").map((f) => f.name);
        payload.registrationDetails = Object.fromEntries(detailNames.filter((name) => !fileNames.includes(name) && values[name] !== undefined && values[name] !== "").map((name) => [name, Array.isArray(values[name]) ? values[name].join(", ") : String(values[name])]));
        detailNames.filter((name) => !fileNames.includes(name)).forEach((name) => delete payload[name]);
        data = await api("/auth/register", {
          method: "POST",
          body: formData(payload),
        });
        const typeRaw = values.registrationType || "Register Member";
        let exactCategory = "MEMBER";
        if (/cadet/i.test(typeRaw)) exactCategory = "CADET";
        else if (/volunteer/i.test(typeRaw)) exactCategory = "VOLUNTEER";
        else if (/alumni|intern/i.test(typeRaw)) exactCategory = "ALUMNI & INTERN";

        const submittedIST = formatIST(data.submittedAt || data.createdAt || new Date(), true);

        showSuccessPopup({
          heading: "Registration Submitted Successfully!",
          message: "Thank you for registering with AGNI Rural Welfare Society.",
          category: exactCategory,
          referenceId: data.memberId || data.registrationId || null,
          applicantName: values.fullName,
          noteTitle: "Administrative Verification",
          noteDesc: "Your application has been received and will be verified by the AGNI Rural Welfare Society administration team.",
          details: [
            { label: "Registration Type", value: exactCategory },
            { label: "Submission Date & Time (IST)", value: submittedIST },
            { label: "Applicant Name", value: values.fullName },
            { label: "Application ID / Ref", value: data.memberId || data.registrationId || "Pending Verification" },
            { label: "Registered Email", value: values.email },
            { label: "Application Status", value: "Pending Verification" },
          ],
        });
      } else {
        data = await api(
          tab === "Admin" ? "/auth/admin-login" : "/auth/login",
          { method: "POST", body: values },
        );
        setSession(data);
        if (tab === "Admin") {
          showConfirmation({
            type: "success",
            title: "Welcome Back!",
            message: "Admin login successful. Redirecting to your dashboard.",
            actionText: "Go to Dashboard",
            onAction: () => navigate("/admin"),
            autoCloseMs: 1600,
          });
          return;
        }
      }
      if (tab === "Register") {
        if (values.registrationType === "Register Cadets" || intent.current === "enroll") navigate("/enroll");
        else navigate("/member");
        return;
      }
      navigate(
        data.user.role === "admin"
          ? "/admin"
          : intent.current === "enroll"
            ? "/enroll"
            : "/member",
      );
    } catch (e) {
      if (tab === "Admin") {
        showConfirmation({
          type: "error",
          title: "Authentication Failed",
          message: e.message || "Invalid administrator credentials. Please check your username and password and try again.",
          actionText: "Try Again",
        });
      }
      applyErrors(e, form, setError);
    }
  }
  function switchTab(next) {
    setTab(next);
    setRegisterStep(0);
    setError(null);
    form.reset({ enrollmentDate: today(), consent: false });
  }
  function moveRegisterStep(next) {
    setRegisterStep(next);
    requestAnimationFrame(() => {
      const card = authCardRef.current;
      if (!card) return;
      const top = card.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: Math.max(0, top - 88), behavior: "instant" });
    });
  }
  async function submitRegistration(intentName = "member") {
    const type = form.getValues("registrationType") || "Register Member";
    const baseRequired = type === "Register Member"
      ? ["fullName", "username", "email", "photo", "guardian", "address", "bloodGroup", "dob", "password", "confirmPassword"]
      : ["fullName", "username", "email", "photo", "password", "confirmPassword"];
    const baseMissing = baseRequired.filter((name) => name === "photo" ? !form.getValues(name)?.length : !String(form.getValues(name) || "").trim());
    const missing = [...(registrationDetails[type] || []).filter((f) => f.required && (f.type === "checkbox" ? form.getValues(f.name) !== true : f.type === "checkbox-group" ? !form.getValues(f.name)?.length : f.type === "file" ? !form.getValues(f.name)?.length : !String(form.getValues(f.name) || "").trim())), ...baseMissing.map((name) => ({ name }))];
    if (missing.length) {
      missing.forEach((f) => form.setError(f.name, { message: "This field is required." }));
      requestAnimationFrame(() => document.getElementById(`auth-panel`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return;
    }
    intent.current = intentName;
    await form.handleSubmit(submit)();
  }
  async function validateRegistrationStep(step) {
    const type = form.getValues("registrationType") || "Register Member";
    const personalGroup = ["Register Volunteers", "Register Member"].includes(type) ? "Personal & Contact Information" : "Applicant Information";
    const details = registrationDetails[type] || [];
    const names = step === 0
      ? ["registrationType", "username", "email", "password", "confirmPassword"]
      : type === "Register Member" || type === "Register Cadets"
        ? ["fullName", "guardian", "address", "bloodGroup", "dob", ...details.filter((f) => f.group === personalGroup).map((f) => f.name)]
        : ["fullName", "email", "dob", ...details.filter((f) => f.group === personalGroup).map((f) => f.name)];
    const missing = names.filter((name) => !String(form.getValues(name) || "").trim());
    if (missing.length) {
      missing.forEach((name) => form.setError(name, { message: "This field is required." }));
      return false;
    }
    return form.trigger(names);
  }
  return (
    <section className="auth-background">
      <div className={`auth-card glass${tab === "Register" ? " auth-card-registration" : ""}`} ref={authCardRef}>
        <div className="auth-brand">
          <img src="/assets/logo.png" alt="" />
          <h1>{c.brand.name}</h1>
          <p>{c.brand.tagline}</p>
          <p className="auth-motto">{c.brand.motto}</p>
        </div>
        <div className="tab-bar auth-tab-bar" role="tablist" aria-label={c.nav[1].label}>
          {c.auth.tabs.map((t) => {
            const isTabActive = tab === t;
            return (
              <button
                key={t}
                id={`auth-tab-${t}`}
                type="button"
                role="tab"
                aria-controls="auth-panel"
                aria-selected={isTabActive}
                tabIndex={isTabActive ? 0 : -1}
                className={`tab-btn tab-btn-${t.toLowerCase()} ${isTabActive ? "active" : ""}`}
                onClick={() => switchTab(t)}
                onKeyDown={(e) => {
                  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                    e.preventDefault();
                    const next =
                      c.auth.tabs[
                        (c.auth.tabs.indexOf(tab) +
                          (e.key === "ArrowRight" ? 1 : 2)) %
                          3
                      ];
                    switchTab(next);
                    document.getElementById(`auth-tab-${next}`)?.focus();
                  }
                }}
              >
                {t === "Login" ? (
                  <AiLoginIcon aria-hidden="true" size={18} />
                ) : t === "Register" ? (
                  <AiRegisterIcon aria-hidden="true" size={18} />
                ) : (
                  <AiAdminIcon aria-hidden="true" size={18} />
                )}
                <span className="tab-text">{t}</span>
                {isTabActive && <span className="ai-active-glow" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <div
          id="auth-panel"
          role="tabpanel"
          aria-labelledby={`auth-tab-${tab}`}
        >
          {tab === "Register" ? <RegistrationPortal /> : <>
          <h2 className="icon-heading">
            {tab === "Admin" ? <AiAdminIcon aria-hidden="true" size={26} /> : tab === "Register" ? <AiRegisterIcon aria-hidden="true" size={26} /> : <AiLoginIcon aria-hidden="true" size={26} />}
            {tab === "Register"
              ? registerStep === 0
                ? c.auth.registerHeading
                : form.getValues("registrationType") === "Register Volunteers"
                  ? "Volunteer Registration Form"
                  : form.getValues("registrationType") === "Register Intern & Alumni Members"
                    ? "Internship Registration Form"
                    : form.getValues("registrationType") === "Register Cadets"
                      ? "Senior & Junior Division/Wing Enrollment Form"
                      : "Member Registration Form"
              : tab === "Admin"
                ? c.auth.adminHeading
                : c.auth.loginHeading}
          </h2>
          <p className="muted">
            {tab === "Register"
              ? c.auth.registerIntro
              : tab === "Admin"
                ? c.auth.adminIntro
                : c.auth.loginIntro}
          </p>
          {user && (
            <p>
              <Link to={user.role === "admin" ? "/admin" : "/member"}>
                {user.role === "admin" ? c.demo.admin : "My account"}
                <ArrowRight size={15} />
              </Link>
            </p>
          )}
          <ErrorMessage error={error} />
          <form noValidate onSubmit={form.handleSubmit(submit)}>
            {tab === "Register" ? (() => {
              const type = form.watch("registrationType") || "Register Member";
              const typeFields = registrationDetails[type] || [];
              const personalGroup = ["Register Volunteers", "Register Member"].includes(type) ? "Personal & Contact Information" : "Applicant Information";
              const current = registerStep === 0
                ? fields.filter((f) => ["registrationType", "username", "email", "password", "confirmPassword"].includes(f.name)).map((f) => ({ ...f, required: true }))
                : registerStep === 1
                  ? type === "Register Member" || type === "Register Cadets"
                    ? [...fields.filter((f) => ["fullName", "guardian", "address", "bloodGroup", "dob", ...(type === "Register Member" ? ["enrollmentDate"] : [])].includes(f.name)).map((f) => ({ ...f, required: ["fullName", "guardian", "address", "bloodGroup", "dob"].includes(f.name) })), ...typeFields.filter((f) => f.group === personalGroup).map(({ group: _group, ...f }) => ({ ...f, required: f.required === true }))]
                    : [...fields.filter((f) => ["fullName", "email", "dob"].includes(f.name)).map((f) => ({ ...f, required: true })), ...typeFields.filter((f) => f.group === personalGroup).map(({ group: _group, ...f }) => ({ ...f, required: f.required === true }))]
                  : fields.filter((f) => f.name === "photo").map((f) => ({ ...f, required: true }));
              if (registerStep !== 2) return <div className="form-grid single"><Fields fields={current} form={form} /></div>;
              const remainingFields = typeFields.filter((f) => f.group !== personalGroup);
              const groups = [...new Set(remainingFields.map((f) => f.group || "Application Details"))];
              return <><div className="registration-sections">{groups.map((group) => <section className="registration-section" key={group}><h3>{group}</h3><div className="form-grid"> <Fields fields={remainingFields.filter((f) => (f.group || "Application Details") === group).map(({ group: _group, ...f }) => ({ ...f, required: f.required === true }))} form={form} /></div></section>)}</div><div className="form-grid single"><Fields fields={current} form={form} /></div></>;
            })() : <div className="form-grid single"><Fields fields={fields} form={form} /></div>}
            {tab === "Register" && registerStep === 2 && (
              <div className="register-review">
                <h3>Review your details</h3>
                {[["Full name", "fullName"], ["Username", "username"], ["Email", "email"], ["Guardian", "guardian"], ["Blood group", "bloodGroup"], ["Date of birth", "dob"]].map(([label, name]) => <p key={name}><span>{label}</span><strong>{form.watch(name) || "—"}</strong></p>)}
              </div>
            )}
            {tab === "Register" && registerStep === 0 && (
              <small className="password-help">{c.demo.passwordHelp}</small>
            )}
            <div className="form-actions vertical">
              {tab === "Register" ? (
                <>
                  {registerStep > 0 && <Action type="button" className="secondary" onClick={() => moveRegisterStep(registerStep - 1)}>{c.demo.back}</Action>}
                  {registerStep < 2 ? (
                    <Action type="button" disabled={form.formState.isSubmitting} onClick={async () => {
                      if (await validateRegistrationStep(registerStep)) moveRegisterStep(registerStep + 1);
                    }}>{c.demo.next}</Action>
                  ) : (
                    <>
                      <Action type="button" disabled={form.formState.isSubmitting} onClick={() => submitRegistration("member")}>
                        {form.formState.isSubmitting ? c.demo.loading : <><AiRegisterIcon size={16} /> <span>{c.auth.create}</span></>}
                      </Action>
                    </>
                  )}
                </>
              ) : (
                <Action disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? c.demo.loading : tab === "Admin" ? <><AiAdminIcon size={16} /> <span>{c.auth.signIn}</span></> : <><AiLoginIcon size={16} /> <span>{c.auth.signIn}</span></>}
                </Action>
              )}
            </div>
            {(tab === "Login" || tab === "Admin") && (
              <div className="login-options-row">
                {tab === "Login" ? (
                  <label className="checkbox-line">
                    <input type="checkbox" {...form.register("remember")} />
                    <span>{c.auth.remember}</span>
                  </label>
                ) : <span />}
                <Link to="/forgot-password" className="forgot-password-link">
                  Forgot Password?
                </Link>
              </div>
            )}
            {tab === "Register" && registerStep === 2 && (
              <>
                <label className="checkbox-line">
                  <input
                    aria-label={c.auth.terms}
                    type="checkbox"
                    {...form.register("consent")}
                  />
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setTerms(true)}
                  >
                    {c.auth.terms}
                  </button>
                </label>
                {form.formState.errors.consent && (
                  <p className="field-error" role="alert">
                    {form.formState.errors.consent.message}
                  </p>
                )}
              </>
            )}
          </form>
          </>}
        </div>
      </div>
      {terms && (
        <Modal title={c.demo.termsHeading} onClose={() => setTerms(false)}>
          <p>{c.demo.termsText}</p>
          <Action onClick={() => setTerms(false)}>{c.demo.close}</Action>
        </Modal>
      )}
    </section>
  );
}
export function Donate() {
  const [kind, setKind] = useState("Donate"); // "Donate" | "Membership"
  const [membershipType, setMembershipType] = useState("monthly");
  const [amount, setAmount] = useState(1000);
  const [customAmount, setCustomAmount] = useState("1000");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(true);
  const [purpose, setPurpose] = useState("Rural Education & Youth Empowerment");
  
  // Multi-step donation payment states
  const [payStep, setPayStep] = useState("form"); // "form" | "payment" | "verified"
  const [initiating, setInitiating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [transactionId, setTransactionId] = useState("");
  const [verifiedResult, setVerifiedResult] = useState(null);
  const [error, setError] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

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

  // 1. Initiate Dynamic Payment
  const handleProceedToPayment = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError(null);

    const validAmt = Number(amount);
    if (!validAmt || validAmt <= 0 || Number.isNaN(validAmt)) {
      setError("Please select or enter a valid donation amount greater than ₹0.");
      return;
    }
    if (validAmt > 1000000) {
      setError("Maximum permissible online donation is ₹10,00,000.");
      return;
    }
    if (!fullName.trim()) {
      setError("Please provide the donor's Full Name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please provide a valid email address to receive your official payment receipt.");
      return;
    }
    if (!consent) {
      setError("Please check the consent box to proceed with official contribution processing.");
      return;
    }

    setInitiating(true);
    try {
      const data = await api("/donations/initiate", {
        method: "POST",
        body: {
          amount: validAmt,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          purpose: kind === "Membership" ? `Society Membership (${membershipType})` : purpose,
          kind,
          membershipType: kind === "Membership" ? membershipType : undefined,
          panNumber: panNumber.trim().toUpperCase(),
          address: address.trim(),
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
      const txId = transactionId.trim() || `TXN-UPI-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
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
          kind,
        },
      });

      setVerifiedResult(res);
      setPayStep("verified");

      showSuccessPopup({
        heading: "Contribution & Payment Verified Successfully!",
        message: "Thank you for your generous contribution to Agni Rural Welfare Society.",
        category: "donation",
        referenceId: res.receiptNumber || paymentData.reference,
        applicantName: fullName,
        details: [
          { label: "Receipt Number", value: res.receiptNumber || "Generated" },
          { label: "Contribution Amount", value: `₹${Number(paymentData.amount).toLocaleString("en-IN")}` },
          { label: "Donor Name", value: fullName },
          { label: "Transaction ID", value: txId },
          { label: "Email Receipt", value: res.emailStatus === "sent" ? "Dispatched" : "Available to Download" },
        ],
      });
    } catch (err) {
      setError(err.message || "Payment verification failed. Please check your transaction reference and retry.");
    } finally {
      setVerifying(false);
    }
  };

  const resetDonation = () => {
    setPayStep("form");
    setPaymentData(null);
    setVerifiedResult(null);
    setTransactionId("");
    setError(null);
  };

  return (
    <Page title={c.donate.heading} intro={c.donate.intro}>
      <div className="donation-back-home-wrap" style={{ marginBottom: "18px" }}>
        <Link
          to="/"
          className="button secondary small back-to-home-btn"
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
      <div className="donation-layout">
        <Reveal className="glass donation-form">
          {/* Donation Mode Tabs */}
          <div className="tab-bar" aria-label="Contribution Category">
            <button
              type="button"
              aria-pressed={kind === "Donate"}
              className={kind === "Donate" ? "active" : ""}
              onClick={() => {
                setKind("Donate");
                if (payStep !== "form") resetDonation();
              }}
            >
              <Heart size={14} style={{ marginRight: "6px" }} />
              <span>One-Time Donation</span>
            </button>
            <button
              type="button"
              aria-pressed={kind === "Membership"}
              className={kind === "Membership" ? "active" : ""}
              onClick={() => {
                setKind("Membership");
                if (payStep !== "form") resetDonation();
              }}
            >
              <Users size={14} style={{ marginRight: "6px" }} />
              <span>Society Membership</span>
            </button>
          </div>

          <h2>
            {kind === "Donate" ? "Choose Contribution Amount & Details" : "Society Membership Support"}
          </h2>

          {kind === "Membership" && (
            <div className="membership-frequency-box" style={{ marginBottom: "20px" }}>
              <p style={{ margin: "0 0 10px", fontSize: "13.5px", color: "var(--muted)" }}>{c.donate.membershipIntro}</p>
              <div className="tab-bar">
                <button
                  type="button"
                  aria-pressed={membershipType === "monthly"}
                  className={membershipType === "monthly" ? "active" : ""}
                  onClick={() => setMembershipType("monthly")}
                >
                  Monthly Membership Support
                </button>
                <button
                  type="button"
                  aria-pressed={membershipType === "yearly"}
                  className={membershipType === "yearly" ? "active" : ""}
                  onClick={() => setMembershipType("yearly")}
                >
                  Annual Society Patron
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="epfo-error-banner" role="alert" style={{ marginBottom: "16px" }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: AMOUNT SELECTION & DONOR FORM */}
          {payStep === "form" && (
            <form noValidate onSubmit={handleProceedToPayment}>
              {/* Preset Amounts Grid */}
              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>
                  Select Preset Amount:
                </label>
                <div className="donation-presets-grid">
                  {presetAmounts.map((p) => (
                    <button
                      type="button"
                      key={p}
                      className={`preset-amt-btn ${amount === p && customAmount === String(p) ? "active" : ""}`}
                      onClick={() => handleSelectPreset(p)}
                    >
                      ₹{p.toLocaleString("en-IN")}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Amount Field */}
              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700 }}>
                  Or Enter Custom Contribution Amount (₹) *
                </label>
                <div className="amount-input-wrap">
                  <span className="currency-symbol">₹</span>
                  <input
                    type="number"
                    min="1"
                    max="1000000"
                    step="0.01"
                    value={customAmount}
                    onChange={handleCustomAmountChange}
                    placeholder="Enter amount"
                    style={{ fontSize: "18px", fontWeight: 700 }}
                  />
                </div>
              </div>

              {/* Purpose Selection */}
              <div className="form-group" style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 700 }}>
                  Contribution Purpose:
                </label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  style={{ width: "100%", padding: "10px", borderRadius: "8px" }}
                >
                  <option value="Rural Education & Youth Empowerment">Rural Education &amp; Youth Empowerment</option>
                  <option value="Cadet Corps & Leadership Training">Cadet Corps &amp; Leadership Training</option>
                  <option value="Community Healthcare & Disaster Relief">Community Healthcare &amp; Disaster Relief</option>
                  <option value="Women Self-Help Groups & Skill Centers">Women Self-Help Groups &amp; Skill Centers</option>
                  <option value="General Society Welfare & Corpus Fund">General Society Welfare &amp; Corpus Fund</option>
                </select>
              </div>

              {/* Donor Contact Details Grid */}
              <div className="epfo-grid-2col" style={{ marginBottom: "16px" }}>
                <div className="form-group">
                  <label>Donor Full Name *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ramesh Chandra"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Registered Email Address *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. ramesh@example.com"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Mobile Number (Optional)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                  />
                </div>
                <div className="form-group">
                  <label>PAN Number (For 80G Tax Exemption)</label>
                  <input
                    type="text"
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    placeholder="e.g. ABCDE1234F"
                    maxLength={10}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: "16px" }}>
                <label>Address / City (Optional)</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Baruipur, South 24 Parganas, West Bengal"
                />
              </div>

              <div className="form-group" style={{ marginBottom: "16px" }}>
                <label>Words of Encouragement / Message (Optional)</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share any special wishes, dedicated cause notes, or words of encouragement for rural empowerment..."
                  rows={2}
                  style={{ width: "100%", borderRadius: "8px", padding: "10px", fontSize: "14px", resize: "vertical" }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label className="checkbox-label" style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", fontSize: "13.5px", color: "var(--text)" }}>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    style={{ marginTop: "3px", width: "16px", height: "16px", accentColor: "var(--accent)" }}
                  />
                  <span>
                    I confirm that the details provided are accurate and I consent to receive the official payment confirmation and tax receipt via email.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                className="button primary full-width btn-donate-proceed"
                disabled={initiating}
                style={{ padding: "14px", fontSize: "16px", fontWeight: 700 }}
              >
                {initiating ? (
                  <>
                    <RefreshCw size={16} className="spin" />
                    <span>Preparing Secure Payment...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={18} />
                    <span>PROCEED TO PAY ₹{Number(amount || 0).toLocaleString("en-IN")}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <p className="small muted centered" style={{ marginTop: "14px" }}>
                {c.demo.paymentExplanation}
              </p>
              <p className="small muted centered">
                Official Registered Society · Govt. Regd. No. S/1L/55059 · 100% Tax Deductible
              </p>
            </form>
          )}

          {/* STEP 2: DYNAMIC UPI QR PAYMENT PANEL */}
          {payStep === "payment" && paymentData && (
            <div className="donation-payment-panel">
              <div className="panel-badge-top">
                <QrCode size={15} />
                <span>Dynamic Official Donation Payment</span>
              </div>

              <div className="donation-qr-box glass">
                <img
                  src={paymentData.qrDataUrl}
                  alt="Official Donation UPI QR Code"
                  className="donation-qr-img"
                />
                <p className="qr-scan-hint">
                  Scan using any UPI App (Google Pay, PhonePe, Paytm, BHIM, Cred, Amazon Pay)
                </p>
              </div>

              <div className="donation-summary-card glass">
                <div className="meta-line">
                  <span>Payable Amount:</span>
                  <strong className="amt-highlight">₹{Number(paymentData.amount).toFixed(2)}</strong>
                </div>
                <div className="meta-line">
                  <span>Purpose:</span>
                  <span>{paymentData.purpose}</span>
                </div>
                <div className="meta-line">
                  <span>Donation Reference:</span>
                  <code>{paymentData.reference}</code>
                </div>
                <div className="meta-line upi-line">
                  <span>Merchant UPI ID:</span>
                  <div className="upi-copy-wrap">
                    <code>{paymentData.upiId}</code>
                    <button
                      type="button"
                      className="button icon-btn small"
                      onClick={handleCopyUpi}
                      title="Copy UPI ID"
                    >
                      {copiedUpi ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Mobile Quick Action Link */}
              <div className="mobile-upi-pay-row">
                <a
                  href={paymentData.upiString}
                  className="button secondary full-width mobile-upi-btn"
                >
                  <CreditCard size={16} />
                  <span>Pay via Installed UPI App</span>
                  <ExternalLink size={14} />
                </a>
              </div>

              {/* Transaction ID Entry & Verification */}
              <div className="verify-txn-section glass">
                <label>Enter UPI Transaction Ref / UTR (Optional):</label>
                <div className="txn-input-row">
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. 423984729182 or leave blank for instant verify"
                  />
                  <button
                    type="button"
                    className="button primary verify-now-btn"
                    onClick={handleVerifyPayment}
                    disabled={verifying}
                  >
                    {verifying ? <RefreshCw size={14} className="spin" /> : <CheckCircle2 size={16} />}
                    <span>{verifying ? "Verifying..." : "Verify Payment Status"}</span>
                  </button>
                </div>
              </div>

              <div className="payment-controls-row">
                <button
                  type="button"
                  className="button secondary"
                  onClick={resetDonation}
                >
                  <ArrowLeft size={14} />
                  <span>Change Amount / Details</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PAYMENT VERIFIED & OFFICIAL RECEIPT */}
          {payStep === "verified" && verifiedResult && (
            <div className="donation-success-panel glass">
              <div className="success-icon-banner">
                <CheckCircle2 size={44} color="#059669" />
                <h3>Thank You for Your Generous Contribution!</h3>
                <p>Your payment has been officially verified and recorded in the society records.</p>
              </div>

              <div className="verified-receipt-meta-box">
                <div className="receipt-row">
                  <span>Official Receipt Number:</span>
                  <strong className="receipt-num">{verifiedResult.receiptNumber}</strong>
                </div>
                <div className="receipt-row">
                  <span>Contribution Amount:</span>
                  <strong>₹{Number(paymentData?.amount || 0).toLocaleString("en-IN")}</strong>
                </div>
                <div className="receipt-row">
                  <span>Donor Name:</span>
                  <span>{fullName}</span>
                </div>
                <div className="receipt-row">
                  <span>Registered Email:</span>
                  <span>{email}</span>
                </div>
                <div className="receipt-row">
                  <span>Email Delivery:</span>
                  <span className="email-status-text">
                    {verifiedResult.emailStatus === "sent" ? (
                      <span style={{ color: "#059669" }}>✓ Official PDF receipt dispatched to your inbox</span>
                    ) : (
                      <span>ℹ Receipt saved to database. PDF download ready below</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="receipt-actions-row">
                {verifiedResult.receiptDownloadUrl && (
                  <a
                    href={verifiedResult.receiptDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button primary"
                  >
                    <Download size={16} />
                    <span>Download Official PDF Receipt</span>
                  </a>
                )}
                <button
                  type="button"
                  className="button secondary"
                  onClick={resetDonation}
                >
                  <Heart size={14} />
                  <span>Make Another Contribution</span>
                </button>
                <Link to="/" className="button secondary back-to-home-btn" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <ArrowLeft size={14} />
                  <span>Back to Home</span>
                </Link>
              </div>
            </div>
          )}
        </Reveal>

        {/* Right-Hand Impact Card */}
        <Reveal className="glass impact-card">
          <h2>{c.donate.impact}</h2>
          <p style={{ fontSize: "13px", color: "var(--muted)", margin: "-8px 0 16px" }}>
            Click any impact tier below to instantly set your contribution amount:
          </p>
          {c.donate.impacts.map((item) => {
            const iconMap = {
              500: Utensils,
              1000: BookOpen,
              2000: HeartPulse,
              5000: GraduationCap,
              10000: Users,
            };
            const ItemIcon = iconMap[item.amount] || Heart;
            return (
              <button
                type="button"
                key={item.amount}
                className={`impact-item ${amount === item.amount ? "selected-impact" : ""}`}
                onClick={() => {
                  handleSelectPreset(item.amount);
                  if (payStep !== "form") resetDonation();
                }}
              >
                <div className="impact-icon-circle">
                  <ItemIcon size={18} />
                </div>
                <div className="impact-item-text">
                  <strong>₹{item.amount.toLocaleString("en-IN")}</strong>
                  <span>{item.text}</span>
                </div>
              </button>
            );
          })}

          <div className="tax-exemption-badge glass" style={{ marginTop: "24px", padding: "14px", borderRadius: "10px", border: "1px solid rgba(13, 107, 97, 0.3)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "var(--primary)" }}>
              <ShieldCheck size={18} />
              <span>Statutory Compliance &amp; 80G Benefit</span>
            </div>
            <p style={{ margin: "6px 0 0", fontSize: "12px", color: "var(--muted)", lineHeight: 1.5 }}>
              All donations made to Agni Rural Welfare Society are eligible for tax deductions under relevant charitable trust guidelines. Official receipts carry the society registration number and digital verification seal.
            </p>
          </div>
        </Reveal>
      </div>
    </Page>
  );
}
export function InternshipForm() {
  const [error, setError] = useState(null),
    [result, setResult] = useState(null);
  const { showConfirmation, showSuccessPopup } = useConfirmationDialog();
  const form = useForm({
    resolver: zodResolver(schemaFor(c.forms.internship)),
  });
  async function submit(values) {
    setError(null);
    try {
      const data = await api("/internships", {
        method: "POST",
        body: formData(values),
      });
      setResult(data);
      const exactCategory = "ALUMNI & INTERN";
      const submittedIST = formatIST(data.submittedAt || data.createdAt || new Date(), true);
      showSuccessPopup({
        heading: "Registration Submitted Successfully!",
        message: "Thank you for registering with AGNI Rural Welfare Society.",
        category: exactCategory,
        referenceId: data.registrationId || data._id,
        applicantName: values.fullName,
        noteTitle: "Administrative Verification",
        noteDesc: "Your application has been received and will be verified by the AGNI Rural Welfare Society administration team.",
        details: [
          { label: "Registration Type", value: exactCategory },
          { label: "Submission Date & Time (IST)", value: submittedIST },
          { label: "Applicant Name", value: values.fullName },
          { label: "Application ID / Ref", value: data.registrationId || data._id || "Recorded" },
          { label: "Position Applied", value: values.position || "Alumni & Internship" },
          { label: "Email Address", value: values.email },
          { label: "Application Status", value: "Pending Verification" },
        ],
      });
      form.reset();
    } catch (e) {
      applyErrors(e, form, setError);
    }
  }
  function sample() {
    form.reset({
      fullName: "Riya Sample",
      gender: "Female",
      phone: "0000000000",
      email: "applicant@example.com",
      address: "Sample address, Kolkata",
      position: c.forms.internship.find((f) => f.name === "position").options[0]
        .value,
      qualification: "Graduate",
      institute: "Sample Institute",
      jobPortal: "Sample job portal",
      motivation: "Sample internship application.",
      applicationDate: today(),
      consent: true,
    });
  }
  return (
    <Page title={c.internshipForm.heading} intro={c.internshipForm.intro}>
      <Reveal className="glass application-card">
        <ErrorMessage error={error} />
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <div className="form-grid">
            <Fields fields={c.forms.internship} form={form} />
          </div>
          <Action className="full-width" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting
              ? c.demo.loading
              : c.internshipForm.submit}
          </Action>
        </form>
      </Reveal>
      {result && <Success result={result} title="Your Internship Application Form is Submitted Successfully!" onClose={() => setResult(null)} />}
    </Page>
  );
}
export function Enrollment() {
  const [page, setPage] = useState(1),
    [result, setResult] = useState(null),
    [error, setError] = useState(null);
  const { showConfirmation, showSuccessPopup } = useConfirmationDialog();
  const fields = c.demo.enrollmentFields;
  const form = useForm({
    resolver: zodResolver(schemaFor(fields)),
    shouldUnregister: false,
  });
  const heading = useRef();
  const enrollmentSections = page === 1
    ? [
        ["Cadet Personal Information", ["fullName", "gender", "email", "dob", "age", "phone"]],
        ["Parent / Guardian Information", ["fatherName", "fatherOccupation", "motherName", "motherOccupation", "guardian", "guardianPhone"]],
        ["Address & Citizenship", ["address", "citizenship"]],
      ]
    : [
        ["Address & Citizenship", ["village", "tehsil", "district", "pincode", "postOffice", "railwayStation"]],
        ["Education & Training", ["qualification", "school", "institution", "training", "residentialAddress"]],
        ["Blood Group", ["bloodGroup"]],
        ["Introducer & Enrollment", ["introducerName", "introducerCode", "introducerPhone", "enrollmentDate"]],
        ["Photograph & Required Documents", ["photo", "qualificationProof"]],
        ["Declaration of Acceptance for Enrollment", ["guardianSignature", "cadetSignature", "place", "declarationDate"]],
        ["Declaration by Parent / Guardian", ["guardianDeclaration"]],
        ["Final Confirmation", ["finalConfirmation"]],
      ];
  async function next() {
    if (
      await form.trigger(
        fields.filter((f) => f.page === 1).map((f) => f.name),
        { shouldFocus: true },
      )
    ) {
      setPage(2);
      requestAnimationFrame(() => heading.current?.focus());
    }
  }
  async function submit(values) {
    setError(null);
    try {
      const data = await api("/cadets", { method: "POST", body: formData(values) });
      setResult(data);
      const exactCategory = "CADET";
      const submittedIST = formatIST(data.submittedAt || data.createdAt || new Date(), true);
      showSuccessPopup({
        heading: "Registration Submitted Successfully!",
        message: "Thank you for registering with AGNI Rural Welfare Society.",
        category: exactCategory,
        referenceId: data.registrationId || data._id,
        applicantName: values.fullName,
        noteTitle: "Administrative Verification",
        noteDesc: "Your application has been received and will be verified by the AGNI Rural Welfare Society administration team.",
        details: [
          { label: "Registration Type", value: exactCategory },
          { label: "Submission Date & Time (IST)", value: submittedIST },
          { label: "Applicant Name", value: values.fullName },
          { label: "Cadet Registration ID", value: data.registrationId || data._id || "Assigned" },
          { label: "Email Address", value: values.email },
          { label: "Application Status", value: "Pending Verification" },
        ],
      });
      form.reset();
      setPage(1);
    } catch (e) {
      applyErrors(e, form, setError);
    }
  }
  function sample() {
    form.reset({
      fullName: "Aarav Sample",
      guardian: "Sam Sample",
      guardianPhone: "0000000000",
      dob: "2005-01-01",
      age: "21",
      phone: "0000000000",
      email: "cadet@example.com",
      address: "Sample address, Kolkata",
      qualification: "Graduate",
      school: "Sample Institute",
      institution: "Sample Institute",
      bloodGroup: "O+",
      gender: "Female",
      fatherName: "Sam Sample",
      fatherOccupation: "Service",
      motherName: "Mira Sample",
      motherOccupation: "Service",
      citizenship: "India",
      village: "Sample village",
      tehsil: "Sample taluka",
      district: "Sample district",
      pincode: "000000",
      postOffice: "Sample post office",
      railwayStation: "Sample station",
      training: "Yes",
      guardianDeclaration: true,
      finalConfirmation: true,
      place: "Kolkata",
      declarationDate: today(),
      enrollmentDate: today(),
      residentialAddress: "Sample residential address",
    });
  }
  return (
    <Page title={c.demo.enroll} intro={c.demo.enrollIntro}>
      <div className="application-card glass">
        <div className="stepper" aria-label={`${c.demo.page} ${page} / 2`}>
          <span className="active">01</span>
          <i />
          <span className={page === 2 ? "active" : ""}>02</span>
        </div>
        <h2 tabIndex={-1} ref={heading}>
          {c.demo.enrollmentHeadings[page - 1]}
        </h2>
        <ErrorMessage error={error} />
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (page === 1) next();
            else form.handleSubmit(submit)(e);
          }}
        >
          <div className="registration-sections cadet-sections">
            {enrollmentSections.map(([title, names]) => {
              const sectionFields = names.map((name) => fields.find((f) => f.page === page && f.name === name)).filter(Boolean);
              if (!sectionFields.length) return null;
              return <section className="registration-section" key={title}>
                <h3>{title}</h3>
                {title === "Declaration of Acceptance for Enrollment" && <div className="declaration-copy">
                  <p>I solemnly declare that the answers given in this form are true and that no part of them is false, and that I am willing to fulfill the engagement made.</p>
                  <p>I promise that I will honestly and faithfully serve my country and abide by the Rules and Regulations of ARWS Training, and to the best of my ability attend all required parades and camps.</p>
                  <p>I understand the enrollment and activity conditions stated by ARWS regarding training camps, courses, travel and other ARWS events.</p>
                  <p>I promise to bind myself according to the applicable laws, rules and regulations.</p>
                </div>}
                {title === "Declaration by Parent / Guardian" && <div className="declaration-copy">
                  <p>I solemnly declare that the answers given in this form are true, that my Son / Daughter / Ward is willing to fulfill the engagement made, and that I agree to adhere to the discipline, programme and rules and regulations applicable to ARWS training and camps.</p>
                  <p>I further declare that my son / daughter is in good health and physically fit to undergo ARWS training, subject to the required medical assessment.</p>
                </div>}
                <div className="form-grid"><Fields fields={sectionFields} form={form} /></div>
              </section>;
            })}
          </div>
          <div className="form-actions">
            {page === 2 && (
              <Action
                type="button"
                className="secondary"
                onClick={() => setPage(1)}
              >
                {c.demo.back}
              </Action>
            )}
            <Action disabled={form.formState.isSubmitting}>
              {page === 1
                ? c.demo.next
                : form.formState.isSubmitting
                  ? c.demo.loading
                  : c.auth.continue}
            </Action>
          </div>
        </form>
      </div>
      {result && (
        <CadetSuccess result={result} onClose={() => setResult(null)} />
      )}
    </Page>
  );
}
function CadetSuccess({ result, onClose }) {
  const [copied, setCopied] = useState(false),
    [error, setError] = useState(null);
  return (
    <Modal title="Your Cadet Enrollment Form is Submitted Successfully!" onClose={onClose}>
      <p>{c.demo.cadetSubmitted}</p>
      <small>{c.demo.cadetRegistrationId}</small>
      <p className="registration-id">{result.registrationId}</p>
      <div className="thank-you-support-card" style={{ margin: "16px 0", padding: "16px", background: "rgba(52, 211, 153, 0.12)", border: "1px solid rgba(52, 211, 153, 0.35)", borderRadius: "12px", textAlign: "center" }}>
        <h4 style={{ margin: "0 0 6px 0", fontSize: "17px", fontWeight: "700", color: "#34d399" }}>Thank You for Your Support!</h4>
        <p style={{ margin: 0, fontSize: "14px", color: "var(--text, #eaf1f4)", lineHeight: "1.5" }}>Your kindness and generosity help us create a better tomorrow.</p>
      </div>
      <Action
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(result.registrationId);
            setCopied(true);
          } catch {
            setError(new Error("Select and copy the Registration ID above."));
          }
        }}
      >
        {c.demo.copyId}
      </Action>
      {copied && <p role="status">{c.demo.copied}</p>}
      <p>{c.demo.cadetEmailNotice}</p>
      <ErrorMessage error={error} />
      <div className="form-actions">
        <Action
          onClick={() =>
            download(
              `/cadets/${result.registrationId}/id-card`,
              "agni-cadet-card.pdf",
            ).catch(setError)
          }
        >
          {c.demo.cadetDownload}
        </Action>
        <Action className="secondary" onClick={onClose}>
          {c.demo.close}
        </Action>
      </div>
    </Modal>
  );
}
export function DigitalIdCard3D({ record = {}, onDownload, allowDownload = true, showControls = true }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [autoFlip, setAutoFlip] = useState(true);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!autoFlip) return;
    const interval = setInterval(() => {
      setIsFlipped((prev) => !prev);
    }, 5000);
    return () => clearInterval(interval);
  }, [autoFlip]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -12;
    setTilt({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  const regNo = record.registrationNumber || record.registrationId || record.memberId || "AGNI-MEM-2026-0001";
  const categoryRaw = record.type || record.registrationType || record.category || "Member";
  const isCadet = /cadet/i.test(categoryRaw);
  const isVolunteer = /volunteer/i.test(categoryRaw);
  const isAlumniOrIntern = /alumni|intern/i.test(categoryRaw);

  const exactCategory = isCadet
    ? "CADET"
    : isVolunteer
      ? "VOLUNTEER"
      : isAlumniOrIntern
        ? "ALUMNI & INTERN"
        : "MEMBER";

  const designation = exactCategory;
  const roleLabel = isCadet ? "Cadet Name" : isVolunteer ? "Volunteer Name" : isAlumniOrIntern ? "Applicant Name" : "Name";
  const roleHeaderBanner = exactCategory;

  const formatIST = (input) => {
    if (!input) return "—";
    const d = new Date(input);
    return Number.isNaN(d.valueOf()) ? String(input) : d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" });
  };

  const name = record.fullName || record.memberName || record.cadetName || "Valued Member";
  const rank = record.rank || record.position || designation;
  const institution = record.troopNo || record.institution || record.school || record.institute || record.details?.institution || record.registrationDetails?.institution || "ARWS Center";
  const guardian = record.guardian || record.fatherName || record.details?.guardian || record.registrationDetails?.guardian || "—";
  
  const resolveFullAddress = (rec) => {
    if (!rec) return "—";
    const candidates = [
      rec.address,
      rec.residentialAddress,
      rec.currentAddress,
      rec.permanentAddress,
      rec.memberAddress,
      rec.cadetAddress,
      rec.details?.address,
      rec.details?.residentialAddress,
      rec.details?.currentAddress,
      rec.details?.memberAddress,
      rec.details?.permanentAddress,
      rec.registrationDetails?.address,
      rec.registrationDetails?.memberAddress,
      rec.registrationDetails?.currentAddress,
      rec.registrationDetails?.residentialAddress,
      rec.registrationDetails?.permanentAddress,
      rec.data?.address,
      rec.data?.residentialAddress,
      rec.data?.currentAddress,
      rec.data?.memberAddress,
    ];
    let base = "";
    for (const c of candidates) {
      if (typeof c === "string" && c.trim()) {
        base = c.trim();
        break;
      }
    }
    const getSub = (k) => {
      const v = rec[k] ?? rec.details?.[k] ?? rec.registrationDetails?.[k] ?? rec.data?.[k];
      return typeof v === "string" && v.trim() ? v.trim() : "";
    };
    const village = getSub("village");
    const postOffice = getSub("postOffice");
    const tehsil = getSub("tehsil");
    const policeStation = getSub("policeStation");
    const district = getSub("district");
    const state = getSub("state");
    const pin = getSub("pinCode") || getSub("pincode") || getSub("pin");

    if (base) {
      let sup = base;
      if (village && !sup.toLowerCase().includes(village.toLowerCase())) sup = `Vill: ${village}, ${sup}`;
      if (postOffice && !sup.toLowerCase().includes(postOffice.toLowerCase())) sup += `, P.O: ${postOffice}`;
      if (tehsil && !sup.toLowerCase().includes(tehsil.toLowerCase())) sup += `, Tehsil: ${tehsil}`;
      if (policeStation && !sup.toLowerCase().includes(policeStation.toLowerCase())) sup += `, P.S: ${policeStation}`;
      if (district && !sup.toLowerCase().includes(district.toLowerCase())) sup += `, Dist: ${district}`;
      if (state && !sup.toLowerCase().includes(state.toLowerCase())) sup += `, ${state}`;
      if (pin && !sup.includes(pin)) sup += ` - ${pin}`;
      return sup;
    }

    const parts = [];
    if (village) parts.push(`Vill: ${village}`);
    if (postOffice) parts.push(`P.O: ${postOffice}`);
    if (tehsil) parts.push(`Tehsil: ${tehsil}`);
    if (policeStation) parts.push(`P.S: ${policeStation}`);
    if (district) parts.push(`Dist: ${district}`);
    if (state) parts.push(state);
    if (pin) parts.push(`PIN: ${pin}`);
    return parts.length ? parts.join(", ") : "—";
  };

  const address = resolveFullAddress(record);
  const blood = record.bloodGroup || record.details?.bloodGroup || record.registrationDetails?.bloodGroup || "—";
  const dob = formatIST(record.dob || record.details?.dob || record.registrationDetails?.dob);
  const nationality = record.citizenship || record.nationality || "Indian";
  const issueDate = formatIST(record.approvedAt || record.createdAt || new Date());
  const enrollmentDate = formatIST(record.enrollmentDate || record.approvedAt || record.createdAt);
  const validFrom = record.validFrom ? formatIST(record.validFrom) : issueDate;
  const validUntil = record.validUntil ? formatIST(record.validUntil) : "Permanent";

  const photoSrc = record.photoUrl || (record.photoFileId ? `/api/files/${record.photoFileId}` : (record.photo?.fileId ? `/api/files/${record.photo.fileId}` : null));
  const cryptoHash = encodeURIComponent(regNo).replace(/[^a-zA-Z0-9]/g, "").padEnd(12, "0").slice(0, 12).toUpperCase();

  return (
    <div
      className="id-card-3d-wrapper"
      aria-label="Interactive 3D Digital Identity Card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className={`id-card-3d-scene ${isFlipped ? "flipped" : ""}`}>
        <div
          className="id-card-3d-inner"
          style={{
            transform: isFlipped
              ? `rotateY(${180 + tilt.x}deg) rotateX(${tilt.y}deg)`
              : `rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
          }}
        >
          {/* FRONT FACE */}
          <div className="id-card-face id-card-front">
            <div className="id-card-top-bar">
              <div className="id-card-top-bar-shine" />
            </div>
            <div className="id-card-hologram-sweep" aria-hidden="true" />
            <div className="id-card-circuit-bg" aria-hidden="true" />

            <div className="id-card-front-content">
              <div className="id-card-header-block">
                <img src="/assets/logo.png" alt="Agni Logo" className="id-card-logo-front" />
                <h4 className="id-card-brand-title">AGNI RURAL WELFARE SOCIETY</h4>
                <p className="id-card-govt-regd">Govt. Regd. No. : S/1L/55059</p>
                <div className="id-card-main-title">OFFICIAL IDENTITY CARD</div>
                <div className={`id-card-role-header-banner banner-${isCadet ? 'cadet' : isVolunteer ? 'volunteer' : isAlumniOrIntern ? 'alumni' : 'member'}`}>
                  <span className="id-card-banner-sym">&amp;</span>
                  <span className="id-card-banner-text">{roleHeaderBanner}</span>
                  <span className="id-card-banner-sym">&amp;</span>
                </div>
                <p className="id-card-motto">Motto: Bravery, Unity &amp; Discipline</p>
              </div>

              <div className="id-card-categories-row id-card-single-category">
                <span className={`cat-item active cat-${isCadet ? 'cadet' : isVolunteer ? 'volunteer' : isAlumniOrIntern ? 'alumni' : 'member'}`}>● {designation}</span>
              </div>

              <div className="id-card-front-body">
                <div className="id-card-left-col">
                  <div className="id-card-photo-box">
                    {photoSrc ? (
                      <img src={photoSrc} alt={name} />
                    ) : (
                      <div className="id-card-photo-placeholder">
                        <span>AFFIX PHOTO</span>
                        <small style={{ display: "block", fontSize: "7px", marginTop: "2px" }}>OFFICIAL RECORD</small>
                      </div>
                    )}
                    <div className="id-card-photo-corners" aria-hidden="true" />
                    <div className="id-card-photo-scanline" aria-hidden="true" />
                  </div>

                  <div className="id-card-smart-chip" title="Cryptographic Microchip" aria-hidden="true">
                    <div className="chip-pattern" />
                  </div>
                </div>

                <div className="id-card-fields-front">
                  <div className="id-card-row">
                    <span className="id-card-label">{roleLabel}</span>
                    <span className="id-card-dots" />
                    <span className="id-card-val">{name}</span>
                  </div>
                  <div className="id-card-row">
                    <span className="id-card-label">Rank / Role</span>
                    <span className="id-card-dots" />
                    <span className="id-card-val">{rank}</span>
                  </div>
                  <div className="id-card-row">
                    <span className="id-card-label">Regd. No.</span>
                    <span className="id-card-dots" />
                    <span className="id-card-val id-card-regno-val">{regNo}</span>
                  </div>
                  <div className="id-card-row">
                    <span className="id-card-label">Institution / Troop</span>
                    <span className="id-card-dots" />
                    <span className="id-card-val" style={{ maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{institution}</span>
                  </div>
                  <div className="id-card-row">
                    <span className="id-card-label">Date of Issue</span>
                    <span className="id-card-dots" />
                    <span className="id-card-val">{issueDate}</span>
                  </div>
                </div>
              </div>

              <div className="id-card-signature-line">
                <span className="id-card-crypto-pill">ENCRYPTED ID: {cryptoHash}</span>
                <span className="id-card-auth-seal-text">Official Digital ID · AGNI RURAL WELFARE SOCIETY</span>
              </div>
            </div>
          </div>

          {/* BACK FACE */}
          <div className="id-card-face id-card-back">
            <div className="id-card-top-bar">
              <div className="id-card-top-bar-shine" />
            </div>
            <div className="id-card-hologram-sweep" aria-hidden="true" />
            <div className="id-card-circuit-bg" aria-hidden="true" />

            <div className="id-card-back-content">
              <div className="id-card-back-header">
                <span className="id-card-back-brand">AGNI RURAL WELFARE SOCIETY</span>
                <span className="id-card-back-regd">Regd. No.: {regNo}</span>
              </div>

              <div className="id-card-back-grid">
                <div className="id-card-row full">
                  <span className="id-card-label">Father’s / Guardian Name:</span>
                  <span className="id-card-dots" />
                  <span className="id-card-val">{guardian}</span>
                </div>
                <div className="id-card-row full id-card-address-row">
                  <span className="id-card-label">Address:</span>
                  <span className="id-card-dots" />
                  <span className="id-card-val id-card-address-val" title={address}>{address}</span>
                </div>
                <div className="id-card-row">
                  <span className="id-card-label">Blood Group:</span>
                  <span className="id-card-dots" />
                  <span className="id-card-val">{blood}</span>
                </div>
                <div className="id-card-row">
                  <span className="id-card-label">Date of Birth:</span>
                  <span className="id-card-dots" />
                  <span className="id-card-val">{dob}</span>
                </div>
                <div className="id-card-row">
                  <span className="id-card-label">Nationality:</span>
                  <span className="id-card-dots" />
                  <span className="id-card-val">{nationality}</span>
                </div>
                <div className="id-card-row">
                  <span className="id-card-label">Date of Enrollment:</span>
                  <span className="id-card-dots" />
                  <span className="id-card-val">{enrollmentDate}</span>
                </div>
                <div className="id-card-row">
                  <span className="id-card-label">Valid From:</span>
                  <span className="id-card-dots" />
                  <span className="id-card-val">{validFrom}</span>
                </div>
                <div className="id-card-row">
                  <span className="id-card-label">Valid Until:</span>
                  <span className="id-card-dots" />
                  <span className="id-card-val">{validUntil}</span>
                </div>
              </div>

              <div className="id-card-back-footer">
                <div className="id-card-helpline-box">
                  <div className="id-card-helpline-title">ORGANIZATION CONTACT & HELPLINE</div>
                  <div>AGNI RURAL WELFARE SOCIETY · Govt Regd No: S/1L/55059</div>
                  <div>Address: Sonarpur, Baruipur Sub-Division, South 24 Parganas, Kolkata, West Bengal</div>
                  <div>Helpline: +91 9433834013 · Email: contact@agniruralwelfare.org</div>
                  <div className="id-card-back-disclaimer">
                    This card remains society property. If found, please return to address above.
                  </div>
                </div>

                <div className="id-card-secretary-box">
                  <div className="id-card-sec-badge">AUTHORIZED SIGNATORY</div>
                  <div className="id-card-sec-frame">
                    <img
                      src="/assets/approval-signature.png"
                      alt="Secretary Signature"
                      className="id-card-sec-img"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const sib = e.currentTarget.nextElementSibling;
                        if (sib) sib.style.display = "block";
                      }}
                    />
                    <div className="id-card-sec-placeholder" style={{ display: "none" }}>
                      <span className="id-card-sec-rule" />
                      <small>( Authorized Secretary Signature )</small>
                    </div>
                  </div>
                  <div className="id-card-sec-designation">Secretary</div>
                  <div className="id-card-sec-org">AGNI RURAL WELFARE SOCIETY</div>
                  <div className="id-card-sec-sub">Govt. Regd. Verified Signatory</div>
                </div>

                <div className="id-card-qr-box">
                  <div className="id-card-qr-frame">
                    <img src={`/api/verify/${encodeURIComponent(regNo)}/qr`} alt="Verification QR Code" />
                    <div className="qr-scanner-line" aria-hidden="true" />
                  </div>
                  <span>Scan to Verify</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showControls && (
        <div className="id-card-controls">
          <button
            type="button"
            className={`id-btn ${!isFlipped ? "active" : ""}`}
            onClick={() => {
              setIsFlipped(false);
              setAutoFlip(false);
            }}
          >
            View Front
          </button>
          <button
            type="button"
            className={`id-btn ${isFlipped ? "active" : ""}`}
            onClick={() => {
              setIsFlipped(true);
              setAutoFlip(false);
            }}
          >
            View Back
          </button>
          <button
            type="button"
            className={`id-btn id-btn-auto ${autoFlip ? "playing" : "paused"}`}
            onClick={() => setAutoFlip((v) => !v)}
            title="Toggle 5-second automatic alternating flip"
          >
            {autoFlip ? <Pause size={13} /> : <Play size={13} />}
            <span>{autoFlip ? "Auto-Flip (5s)" : "Auto-Flip Paused"}</span>
          </button>
          {allowDownload && onDownload && (
            <button
              type="button"
              className="id-btn"
              style={{ background: "#0d6b61", color: "#fff", borderColor: "#0d6b61" }}
              onClick={onDownload}
            >
              <Download size={14} />
              Download PDF
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function Member() {
  const { user, logout } = useAuth();
  const timeGreeting = useTimeGreeting();
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState(null),
    [applications, setApplications] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/auth/me").then(setSession).catch(setError);
    api("/cadets/mine").then(setApplications).catch(setError);
    let live = true,
      url;
    api("/members/photo", { blob: true })
      .then((blob) => {
        url = URL.createObjectURL(blob);
        if (live) setPhoto(url);
        else URL.revokeObjectURL(url);
      })
      .catch(() => {});
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  async function idCard() {
    setError(null);
    setBusy(true);
    try {
      await download("/members/id-card", `agni-id-card-${user.registrationNumber || user.memberId || "card"}.pdf`);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const isApproved = user.status === "approved" || user.status === "accepted";
  const isRejected = user.status === "rejected";

  return (
    <Page title={c.demo.profile} intro={c.brand.tagline}>
      <div className="member-layout">
        {isApproved ? (
          <Reveal className="glass member-id-wrap" style={{ padding: "28px", borderRadius: "20px" }}>
            <div style={{ textAlign: "center", marginBottom: "22px" }}>
              <span className="status-badge status-accepted" style={{ marginBottom: "8px" }}>
                <CheckCircle2 size={14} /> Registration Approved
              </span>
              <h2>{timeGreeting.salutation}, {user.fullName}!</h2>
              <p className="lead" style={{ margin: "4px auto 0", maxWidth: "680px" }}>
                {timeGreeting.welcomeMessage}
              </p>
            </div>

            <DigitalIdCard3D
              record={{
                ...user,
                photoUrl: photo,
              }}
              allowDownload={true}
              onDownload={idCard}
            />
          </Reveal>
        ) : (
          <Reveal className="glass member-id member-approval-state">
            <div className="id-top">
              <img src="/assets/logo.png" alt={c.brand.name} />
              <ShieldCheck size={24} />
            </div>
            <h2>{isRejected ? c.demo.applicationDeclined : c.demo.applicationPending}</h2>
            <p>{isRejected ? (user.rejectionReason ? `Reason: ${user.rejectionReason}` : c.demo.applicationDeclinedText) : c.demo.applicationPendingText}</p>
            <dl className="review-fields">
              <div>
                <dt>{c.demo.registrationId}</dt>
                <dd>{user.memberId}</dd>
              </div>
              <div>
                <dt>{c.demo.statusLabel}</dt>
                <dd className={`status ${user.status}`}>{user.status || "pending"}</dd>
              </div>
            </dl>
          </Reveal>
        )}

        <Reveal className="member-actions">
          <ErrorMessage error={error} />
          {isApproved && (
            <>
              <Action disabled={busy} onClick={idCard}>
                <Download size={18} />
                {busy ? c.demo.loading : c.demo.download}
              </Action>
              <Action to={`/verify/${user.registrationNumber || user.memberId}`} className="secondary">
                {c.demo.openVerification}
              </Action>
            </>
          )}
          <Action to="/enroll" className="secondary">
            {c.demo.enroll}
          </Action>
          {user.role === "admin" && <Action to="/admin">{c.demo.admin}</Action>}
          <button className="text-button" onClick={logout}>
            {c.demo.logout}
          </button>
        </Reveal>
      </div>

      {applications.length > 0 && (
        <div className="records">
          <h2>{c.demo.statsLabels[1]}</h2>
          {applications.map((a) => (
            <article className="glass record" key={a.registrationId}>
              <code>{a.registrationId}</code>
              <span className={`status ${a.status}`}>{a.status}</span>
              {a.status === "approved" && (
                <Action onClick={() => download(`/cadets/${a.registrationId}/id-card`, `agni-cadet-${a.registrationId}.pdf`).catch(setError)}>
                  <Download size={16} />{c.demo.download}
                </Action>
              )}
            </article>
          ))}
        </div>
      )}
    </Page>
  );
}
export function Verify() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setData(null);
    setError(null);
    setLoading(true);
    api(`/verify/${encodeURIComponent(id)}`)
      .then((res) => {
        setData(res);
      })
      .catch((err) => {
        setError(err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  const handleDownload = () => {
    const regNo = data?.registrationNumber || data?.memberId || id;
    window.open(`/api/verify/${encodeURIComponent(regNo)}/download`, "_blank");
  };

  const cardRecord = data?.cardRecord || {
    ...(data || {}),
    registrationNumber: data?.registrationNumber || data?.memberId || id,
    registrationId: data?.registrationNumber || data?.memberId || id,
    fullName: data?.fullName,
    type: data?.category,
    category: data?.category,
    photoUrl: data?.photoUrl,
  };

  return (
    <Page title="Official Credential Verification">
      <div className="verify-page-container">
        {loading && (
          <div className="glass verify-card" style={{ textAlign: "center", padding: "40px 20px" }}>
            <RotateCw className="spin" size={36} style={{ color: "var(--primary)", margin: "0 auto 16px" }} />
            <h3>Verifying Official Credential...</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
              Querying Agni Rural Welfare Society Central Verification Registry
            </p>
          </div>
        )}

        {error && (
          <div className="glass verify-card" style={{ textAlign: "center", padding: "40px 20px", maxWidth: "600px", margin: "0 auto" }}>
            <XCircle size={52} style={{ color: "var(--danger, #ef4444)", margin: "0 auto 16px" }} />
            <h2 style={{ color: "var(--danger, #ef4444)", margin: "0 0 10px" }}>Verification Failed</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "15px", marginBottom: "20px" }}>
              No active or approved identity record was found matching credential identifier <code>{id}</code>.
            </p>
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              If you believe this is an error, please ensure the credential number was typed correctly or contact the Agni Rural Welfare Society administration helpline (+91 9433834013).
            </p>
            <div style={{ marginTop: "24px" }}>
              <Link to="/" className="button secondary">Return to Home</Link>
            </div>
          </div>
        )}

        {data && (
          <div className="verify-result-wrapper">
            {/* OFFICIAL VERIFICATION BADGE BANNER */}
            <div className="verify-badge-banner">
              <div className="verify-badge-icon">
                <CheckCircle2 size={36} />
              </div>
              <div className="verify-badge-text">
                <div className="verify-badge-top">GOVERNMENT REGISTERED SOCIETY · S/1L/55059</div>
                <h2 className="verify-badge-title">OFFICIALLY VERIFIED IDENTITY CARD</h2>
                <div className="verify-badge-sub">
                  Authentic credential confirmed active in Agni Rural Welfare Society official database.
                </div>
              </div>
            </div>

            {/* INTERACTIVE 3D DIGITAL ID CARD PREVIEW */}
            <div className="verify-card-preview-section">
              <div className="verify-section-header">
                <h3>Official Double-Sided Digital ID Card Preview</h3>
                <p>Tap or move over the card to inspect Front and Back. Alternates automatically every 5 seconds.</p>
              </div>

              <DigitalIdCard3D
                record={cardRecord}
                allowDownload={true}
                onDownload={handleDownload}
              />
            </div>

            {/* DOWNLOAD & PRINT ACTION BAR */}
            <div className="verify-action-bar">
              <button
                type="button"
                className="button primary verify-download-btn"
                onClick={handleDownload}
              >
                <Download size={18} /> Download Official PDF ID Card
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={() => window.print()}
              >
                <Printer size={16} /> Print Credential
              </button>
            </div>

            {/* DETAILED CREDENTIAL SUMMARY TABLE */}
            <div className="verify-details-card glass">
              <h4 className="verify-details-title">Verified Member Information</h4>
              <div className="verify-grid">
                <div className="verify-grid-item">
                  <span className="verify-grid-label">Full Name</span>
                  <span className="verify-grid-val">{data.fullName}</span>
                </div>
                <div className="verify-grid-item">
                  <span className="verify-grid-label">Registration Number</span>
                  <span className="verify-grid-val highlight-reg">{data.registrationNumber || data.memberId}</span>
                </div>
                <div className="verify-grid-item">
                  <span className="verify-grid-label">Category / Role</span>
                  <span className="verify-grid-val badge-val">{data.category || data.type}</span>
                </div>
                <div className="verify-grid-item">
                  <span className="verify-grid-label">Institution / Troop</span>
                  <span className="verify-grid-val">{data.institution || "Agni Rural Welfare Society"}</span>
                </div>
                <div className="verify-grid-item full-width">
                  <span className="verify-grid-label">Registered Residential Address</span>
                  <span className="verify-grid-val">{data.address || "—"}</span>
                </div>
                <div className="verify-grid-item">
                  <span className="verify-grid-label">Date of Enrollment</span>
                  <span className="verify-grid-val">{data.enrollmentDate ? new Date(data.enrollmentDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" }) : "—"}</span>
                </div>
                <div className="verify-grid-item">
                  <span className="verify-grid-label">Validity</span>
                  <span className="verify-grid-val">{data.validUntil ? (String(data.validUntil).toLowerCase() === "permanent" ? "Permanent" : new Date(data.validUntil).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" })) : "Permanent"}</span>
                </div>
                <div className="verify-grid-item full-width">
                  <span className="verify-grid-label">Issuing Authority</span>
                  <span className="verify-grid-val">Secretary · AGNI RURAL WELFARE SOCIETY (Govt. Regd. No. S/1L/55059)</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Page>
  );
}
function Counter({ value }) {
  const ref = useRef(),
    inView = useInView(ref, { once: true }),
    reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setN(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 0.75,
      onUpdate: (v) => setN(Math.round(v)),
    });
    return () => controls.stop();
  }, [value, inView, reduced]);
  return <strong ref={ref}>{n}</strong>;
}

function EmailStatusCard({ item, busy, onRetry }) {
  if (!item?.emailStatus) return null;

  const isSent = item.emailStatus === "sent";
  const isFailed = item.emailStatus === "failed";
  const isPending = item.emailStatus === "pending";
  const isUnconfigured = item.emailStatus === "not_configured";

  const statusType = isSent ? "sent" : isFailed ? "failed" : isUnconfigured ? "unconfigured" : "pending";

  const title = isSent
    ? "Official Email Delivered"
    : isFailed
      ? "Email Delivery Failed"
      : isUnconfigured
        ? "SMTP Configuration Required"
        : "Email Notification Pending";

  const description = isSent
    ? `Official notification and digital ID card have been delivered through the configured SMTP provider to ${item.email || "applicant"}.`
    : isFailed
      ? (item.emailError || "The SMTP server rejected the delivery or timed out. Check recipient address and server logs.")
      : isUnconfigured
        ? "Real SMTP delivery is pending. Please configure SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env to enable live email delivery."
        : "The email notification is queued and awaiting delivery.";

  return (
    <div className={`email-status-card status-${statusType}`} role="status">
      <div className="email-status-icon-col">
        {isSent && <CheckCircle2 size={24} style={{ color: "#10b981" }} />}
        {isFailed && <AlertCircle size={24} style={{ color: "#ef4444" }} />}
        {isUnconfigured && <Info size={24} style={{ color: "#3b82f6" }} />}
        {isPending && <Clock size={24} style={{ color: "#f59e0b" }} />}
      </div>
      <div className="email-status-content-col">
        <h4 className="email-status-title">{title}</h4>
        <p className="email-status-desc">{description}</p>
        {item.emailSentAt && (
          <div className="email-status-meta">
            Attempted: {new Date(item.emailSentAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}
          </div>
        )}
      </div>
      <div className="email-status-action-col">
        <button
          type="button"
          className="button secondary email-retry-btn"
          disabled={busy}
          onClick={() => onRetry(item)}
          title="Retry email delivery to applicant"
        >
          <RefreshCw size={14} className={busy ? "spin" : ""} />
          <span>{busy ? "Retrying..." : "Retry Email"}</span>
        </button>
      </div>
    </div>
  );
}

export function DocumentPreviewModal({ file, onClose }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [blobUrl, setBlobUrl] = useState(null);
  const [mimeType, setMimeType] = useState(file?.mimetype || "");

  useEffect(() => {
    if (!file?.fileId) return;
    let active = true;
    let url = null;
    setLoading(true);
    setError(null);

    const token = sessionStorage.getItem("token") || localStorage.getItem("token") || "";
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    fetch(`/api/files/${file.fileId}${token ? `?token=${encodeURIComponent(token)}` : ""}`, {
      headers,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load file (${res.status} ${res.statusText})`);
        }
        const blob = await res.blob();
        if (!active) return;
        const detectedType = blob.type || file.mimetype || "";
        setMimeType(detectedType);
        url = URL.createObjectURL(blob);
        setBlobUrl(url);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load document preview");
        setLoading(false);
      });

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  if (!file) return null;

  const fileName = file.name || file.filename || "Submitted Document";
  const isPdf = /pdf/i.test(mimeType) || /\.pdf$/i.test(fileName);
  const isImage = /image\//i.test(mimeType) || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(fileName);
  const fileSizeKb = file.size ? Math.round(file.size / 1024) : null;
  const token = sessionStorage.getItem("token") || localStorage.getItem("token") || "";
  const directDownloadUrl = `/api/files/${file.fileId}${token ? `?token=${encodeURIComponent(token)}` : ""}`;

  return (
    <div className="doc-preview-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="doc-preview-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header toolbar */}
        <div className="doc-preview-header">
          <div className="doc-preview-title-box">
            <FileText size={18} className="doc-preview-icon" />
            <div>
              <h3 className="doc-preview-filename" title={fileName}>{fileName}</h3>
              <div className="doc-preview-meta">
                <span className="doc-preview-type">{isPdf ? "PDF Document" : isImage ? "Image Preview" : mimeType || "Document"}</span>
                {fileSizeKb && <span className="doc-preview-size"> • {fileSizeKb} KB</span>}
              </div>
            </div>
          </div>
          <div className="doc-preview-actions">
            <a
              href={blobUrl || directDownloadUrl}
              download={file.filename || fileName}
              className="button secondary doc-action-btn"
              title="Download Document"
            >
              <Download size={15} />
              <span>Download</span>
            </a>
            <button
              type="button"
              className="button secondary doc-action-btn doc-close-btn"
              onClick={onClose}
              title="Close Preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content body */}
        <div className="doc-preview-body">
          {loading && (
            <div className="doc-preview-loading">
              <RefreshCw size={28} className="spin" />
              <p>Loading document preview...</p>
            </div>
          )}

          {error && (
            <div className="doc-preview-error">
              <AlertTriangle size={36} color="#ef4444" />
              <h4>Unable to Preview Document</h4>
              <p>{error}</p>
              <p className="doc-error-sub">You can still download the file directly to your device.</p>
              <a
                href={directDownloadUrl}
                download={file.filename || fileName}
                className="button primary"
                style={{ marginTop: "12px" }}
              >
                <Download size={15} /> Download Document
              </a>
            </div>
          )}

          {!loading && !error && isPdf && (
            <iframe
              src={blobUrl}
              title={fileName}
              className="doc-preview-iframe"
            />
          )}

          {!loading && !error && isImage && (
            <div className="doc-preview-image-container">
              <img
                src={blobUrl}
                alt={fileName}
                className="doc-preview-image"
              />
            </div>
          )}

          {!loading && !error && !isPdf && !isImage && (
            <div className="doc-preview-unsupported">
              <FileText size={48} color="#0d6b61" />
              <h4>File Format Not Supported for Inline Preview</h4>
              <p>This file type ({mimeType || "application/octet-stream"}) cannot be rendered directly inside the browser viewer.</p>
              <a
                href={blobUrl || directDownloadUrl}
                download={file.filename || fileName}
                className="button primary"
                style={{ marginTop: "12px" }}
              >
                <Download size={15} /> Download File ({fileSizeKb ? `${fileSizeKb} KB` : "Document"})
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Admin() {
  const { logout } = useAuth();
  const { showConfirmation, showSuccessPopup } = useConfirmationDialog();
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState("all");
  const [records, setRecords] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [saved, setSaved] = useState(false);
  const [toastNotice, setToastNotice] = useState(null);

  // Filters state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [presetRange, setPresetRange] = useState("all");
  const [dayFilter, setDayFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Table view & pagination
  const [viewMode, setViewMode] = useState("table");
  const [sortField, setSortField] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals state
  const [detailsModalItem, setDetailsModalItem] = useState(null);
  const [cardModalItem, setCardModalItem] = useState(null);
  const [acceptModalItem, setAcceptModalItem] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [acceptRegNo, setAcceptRegNo] = useState("");
  const [acceptValidFrom, setAcceptValidFrom] = useState("");
  const [acceptValidUntil, setAcceptValidUntil] = useState("");
  const [acceptError, setAcceptError] = useState(null);
  const [adminRegNoInput, setAdminRegNoInput] = useState("");

  const getSuggestedRegNo = (item) => {
    if (!item) return "";
    const cat = item.category || item.type || "Member";
    const prefix = /cadet/i.test(cat) ? "CAD" : /volunteer/i.test(cat) ? "VOL" : /alumni/i.test(cat) ? "ALU" : /intern/i.test(cat) ? "INT" : "MEM";
    const year = new Date().getFullYear();
    return `AGNI-${prefix}-${year}-0001`;
  };

  useEffect(() => {
    if (detailsModalItem) {
      const existing = detailsModalItem.registrationNumber || detailsModalItem.registrationId || detailsModalItem.memberId || "";
      const isUuid = !detailsModalItem.registrationNumber && /^[a-f0-9-]{12,}$/i.test(String(existing).replace(/^ARWS-?/i, ""));
      setAdminRegNoInput(isUuid ? getSuggestedRegNo(detailsModalItem) : existing);
    }
  }, [detailsModalItem?._id, detailsModalItem?.registrationNumber]);

  const [declineModalItem, setDeclineModalItem] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState(null);

  const form = useForm({
    resolver: zodResolver(
      schemaFor([
        {
          name: "image",
          type: "file",
          required: true,
          accept: "image/png,image/jpeg",
        },
        { name: "alt", required: true },
      ]),
    ),
  });

  const loadData = () => {
    let live = true;
    setLoading(true);
    setError(null);

    if (
      tab === "content-drafter" ||
      tab === "calendar" ||
      tab === "epfo" ||
      tab === "donations" ||
      tab === "welfare-contributions"
    ) {
      api("/admin/stats")
        .then((s) => {
          if (live) setStats(s);
        })
        .catch(() => {})
        .finally(() => {
          if (live) setLoading(false);
        });
      return () => {
        live = false;
      };
    }

    const dataEndpoint = tab === "gallery" ? "/gallery" : (tab === "pledges" ? "/admin/pledges" : "/admin/applications");

    Promise.all([
      api("/admin/stats"),
      api(dataEndpoint),
    ])
      .then(([s, r]) => {
        if (live) {
          setStats(s);
          setRecords(Array.isArray(r) ? r : []);
        }
      })
      .catch((e) => {
        if (live) setError(e);
      })
      .finally(() => {
        if (live) setLoading(false);
      });

    return () => {
      live = false;
    };
  };

  useEffect(() => {
    return loadData();
  }, [tab]);

  const formatIST = (input, includeSeconds = true) => {
    if (!input) return "—";
    const d = new Date(input);
    if (Number.isNaN(d.valueOf())) return String(input);
    return d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: includeSeconds ? "2-digit" : undefined,
      hour12: true,
    });
  };

  const handleOpenAccept = (item) => {
    setAcceptModalItem(item);
    const existing = item.registrationNumber || item.registrationId || item.memberId || "";
    const isUuid = !item.registrationNumber && /^[a-f0-9-]{12,}$/i.test(String(existing).replace(/^ARWS-?/i, ""));
    setAcceptRegNo(isUuid ? getSuggestedRegNo(item) : existing);
    const todayStr = new Date().toISOString().split("T")[0];
    const oneYearLater = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    setAcceptValidFrom(item.validFrom || todayStr);
    setAcceptValidUntil(item.validUntil || oneYearLater);
    setAcceptError(null);
  };

  const handleAcceptConfirm = async () => {
    if (!acceptModalItem) return;
    setAcceptError(null);
    const trimmedRegNo = (acceptRegNo || "").trim();
    if (!trimmedRegNo) {
      setAcceptError("Please enter or verify the Official Registration Number.");
      return;
    }
    if (acceptValidFrom && acceptValidUntil) {
      if (new Date(acceptValidUntil) < new Date(acceptValidFrom)) {
        setAcceptError("Valid Until date must be on or after Valid From date.");
        return;
      }
    }

    setBusy(true);
    setActionId(acceptModalItem._id);
    setError(null);
    try {
      const res = await api(`/admin/applications/${acceptModalItem.source}/${acceptModalItem.recordId}/accept`, {
        method: "POST",
        body: {
          registrationNumber: trimmedRegNo,
          validFrom: acceptValidFrom,
          validUntil: acceptValidUntil,
        },
      });

      const updatedRecord = { ...acceptModalItem, ...res, status: "accepted" };
      setRecords((prev) =>
        prev.map((r) => (r._id === acceptModalItem._id ? updatedRecord : r))
      );
      if (detailsModalItem && detailsModalItem._id === acceptModalItem._id) {
        setDetailsModalItem(updatedRecord);
      }
      setToastNotice(`✓ Application for ${acceptModalItem.fullName} approved. Registration Number ${res.registrationNumber || res.registrationId} assigned.`);
      setAcceptModalItem(null);
      api("/admin/stats").then(setStats).catch(() => {});

      showSuccessPopup({
        heading: "Application Accepted Successfully!",
        message: `Official Registration Number ${res.registrationNumber || res.registrationId} assigned to ${acceptModalItem.fullName}.`,
        category: (acceptModalItem.category || "member").toLowerCase(),
        referenceId: res.registrationNumber || res.registrationId,
        applicantName: acceptModalItem.fullName,
        actionText: "Generate ID Card Now",
        onAction: () => handleGenerateIdCard(updatedRecord, res.registrationNumber || trimmedRegNo),
        details: [
          { label: "Applicant Name", value: acceptModalItem.fullName },
          { label: "Registration Type", value: acceptModalItem.category },
          { label: "Assigned Regd. No.", value: res.registrationNumber || res.registrationId },
          { label: "Email Address", value: acceptModalItem.email || "—" },
          { label: "Phone Number", value: acceptModalItem.phone || "—" },
          { label: "Valid From", value: res.validFrom || acceptValidFrom },
          { label: "Valid Until", value: res.validUntil || acceptValidUntil },
        ],
      });
    } catch (e) {
      setAcceptError(e.message || "Failed to accept application.");
    } finally {
      setBusy(false);
      setActionId(null);
    }
  };

  const handleGenerateIdCard = async (item, customRegNo = null) => {
    setBusy(true);
    setActionId(item._id);
    setError(null);
    try {
      const regToSend = (typeof customRegNo === "string" && customRegNo.trim())
        ? customRegNo.trim()
        : (item.registrationNumber || item.registrationId || item.memberId || "");
      const res = await api(`/admin/applications/${item.source}/${item.recordId}/generate-id-card`, {
        method: "POST",
        body: regToSend ? { registrationNumber: regToSend } : undefined,
      });
      const updated = {
        ...item,
        registrationNumber: res.registrationNumber || regToSend || item.registrationNumber,
        idCardFileId: res.idCardFileId,
        idCardGeneratedAt: res.idCardGeneratedAt
      };
      setRecords((prev) => prev.map((r) => (r._id === item._id ? updated : r)));
      if (detailsModalItem && detailsModalItem._id === item._id) {
        setDetailsModalItem(updated);
      }
      setToastNotice(`✓ Official 2-sided ID Card PDF generated for ${item.fullName} (Regd. No: ${updated.registrationNumber}). Ready for download and approval email.`);

      showSuccessPopup({
        heading: "Official ID Card Generated!",
        message: `High-resolution double-sided ID Card with QR verification has been generated for ${item.fullName}.`,
        category: (item.category || "member").toLowerCase(),
        referenceId: updated.registrationNumber || item.registrationNumber || item.registrationId,
        applicantName: item.fullName,
        actionText: "Preview 3D ID Card",
        onAction: () => setCardModalItem(updated),
        details: [
          { label: "Applicant Name", value: item.fullName },
          { label: "Assigned Regd. No.", value: updated.registrationNumber || item.registrationNumber || item.registrationId },
          { label: "Registration Type", value: item.category },
          { label: "Approval Status", value: "Verified & Approved" },
          { label: "Digital Card", value: "Generated (2-Sided QR)" },
        ],
      });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
      setActionId(null);
    }
  };

  const handleSendApprovalEmail = async (item) => {
    setBusy(true);
    setActionId(item._id);
    setError(null);
    try {
      const res = await api(`/admin/applications/${item.source}/${item.recordId}/send-approval-email`, {
        method: "POST",
      });
      const updated = {
        ...item,
        approvalEmailStatus: res.approvalEmailStatus,
        acceptanceEmailSent: res.acceptanceEmailSent,
        emailStatus: res.emailStatus,
        emailError: res.emailError,
        emailSentAt: res.emailSentAt,
      };
      setRecords((prev) => prev.map((r) => (r._id === item._id ? updated : r)));
      if (detailsModalItem && detailsModalItem._id === item._id) {
        setDetailsModalItem(updated);
      }
      if (res.success) {
        setToastNotice(`✓ Approval email with ID card attached successfully delivered to ${item.email}.`);
        showConfirmation({
          type: "success",
          title: "Approval Email Successfully Delivered",
          message: `Official acceptance notice and verified 2-sided digital ID card have been delivered through the configured SMTP provider to ${item.email}.`,
          category: (item.category || "member").toLowerCase(),
          referenceId: item.registrationNumber || item.registrationId,
          applicantName: item.fullName,
          actionText: "Done",
          details: [
            { label: "Applicant Name", value: item.fullName },
            { label: "Recipient Email", value: item.email },
            { label: "Registration No.", value: item.registrationNumber || item.registrationId },
            { label: "Delivery Status", value: "Delivered via SMTP" },
          ],
        });
      } else if (res.notConfigured || res.approvalEmailStatus === "not_configured") {
        setToastNotice(`ℹ Approval email recorded. (Real SMTP requires credentials in server/.env).`);
        showConfirmation({
          type: "info",
          title: "SMTP Configuration Required",
          message: "Approval status was updated, but SMTP credentials are not configured in server/.env. Please configure SMTP_HOST, SMTP_USER, and SMTP_PASS to enable live email delivery.",
          actionText: "Understood",
        });
      } else {
        setToastNotice(`⚠ Email delivery attempt: ${res.emailError || "Check mail logs"}`);
        showConfirmation({
          type: "error",
          title: "Email Delivery Failed",
          message: res.emailError || "The SMTP server rejected delivery. Please verify recipient address and server settings.",
          actionText: "Close",
        });
      }
    } catch (e) {
      setError(e);
      showConfirmation({
        type: "error",
        title: "Dispatch Request Failed",
        message: e.message || "Failed to trigger approval email dispatch.",
        actionText: "Close",
      });
    } finally {
      setBusy(false);
      setActionId(null);
    }
  };

  const handleDeclineConfirm = async () => {
    if (!declineModalItem) return;
    setBusy(true);
    setActionId(declineModalItem._id);
    setError(null);
    try {
      const res = await api(`/admin/applications/${declineModalItem.source}/${declineModalItem.recordId}/decline`, {
        method: "POST",
        body: { reason: declineReason },
      });
      const updated = { ...declineModalItem, ...res, status: "rejected" };
      setRecords((prev) =>
        prev.map((r) => (r._id === declineModalItem._id ? updated : r))
      );
      if (detailsModalItem && detailsModalItem._id === declineModalItem._id) {
        setDetailsModalItem(updated);
      }
      setToastNotice(`Application for ${declineModalItem.fullName} has been declined.`);
      setDeclineModalItem(null);
      setDeclineReason("");
      api("/admin/stats").then(setStats).catch(() => {});

      showConfirmation({
        type: "warning",
        title: "Application Declined",
        message: `Application for ${declineModalItem.fullName} has been recorded as declined.`,
        category: (declineModalItem.category || "member").toLowerCase(),
        applicantName: declineModalItem.fullName,
        referenceId: declineModalItem.registrationNumber || declineModalItem.registrationId,
        actionText: "Close",
        details: [
          { label: "Applicant Name", value: declineModalItem.fullName },
          { label: "Registration Type", value: declineModalItem.category },
          { label: "Status", value: "Declined" },
          { label: "Decline Reason", value: declineReason.trim() || "No specific reason provided" },
        ],
      });
    } catch (e) {
      setError(e);
      showConfirmation({
        type: "error",
        title: "Decline Failed",
        message: e.message || "Could not decline application.",
        actionText: "Close",
      });
    } finally {
      setBusy(false);
      setActionId(null);
    }
  };

  const handleSendRejectionEmail = async (item) => {
    setBusy(true);
    setActionId(item._id);
    setError(null);
    try {
      const res = await api(`/admin/applications/${item.source}/${item.recordId}/send-rejection-email`, {
        method: "POST",
      });
      const updated = {
        ...item,
        rejectionEmailStatus: res.rejectionEmailStatus,
        rejectionEmailSent: res.rejectionEmailSent,
        emailStatus: res.emailStatus,
        emailError: res.emailError,
        emailSentAt: res.emailSentAt,
      };
      setRecords((prev) => prev.map((r) => (r._id === item._id ? updated : r)));
      if (detailsModalItem && detailsModalItem._id === item._id) {
        setDetailsModalItem(updated);
      }
      if (res.success) {
        setToastNotice(`✓ Rejection email successfully dispatched to ${item.email}.`);
        showConfirmation({
          type: "success",
          title: "Rejection Notice Dispatched",
          message: `Official application update email has been delivered to ${item.email}.`,
          actionText: "Done",
        });
      } else if (res.notConfigured || res.rejectionEmailStatus === "not_configured") {
        setToastNotice(`ℹ Rejection email status: ${res.rejectionEmailStatus}`);
        showConfirmation({
          type: "info",
          title: "SMTP Configuration Required",
          message: "Rejection status recorded, but SMTP credentials are not configured in server/.env. Please configure SMTP_HOST, SMTP_USER, and SMTP_PASS for live email dispatch.",
          actionText: "Understood",
        });
      } else {
        setToastNotice(`⚠ Email delivery: ${res.emailError || "Check mail logs"}`);
        showConfirmation({
          type: "error",
          title: "Email Delivery Failed",
          message: res.emailError || "The SMTP server rejected delivery of the rejection notice.",
          actionText: "Close",
        });
      }
    } catch (e) {
      setError(e);
      showConfirmation({
        type: "error",
        title: "Dispatch Request Failed",
        message: e.message || "Failed to trigger rejection email dispatch.",
        actionText: "Close",
      });
    } finally {
      setBusy(false);
      setActionId(null);
    }
  };

  const handleRetryEmail = async (item) => {
    setBusy(true);
    setActionId(item._id);
    setError(null);
    try {
      const res = await api(`/admin/applications/${item.source}/${item.recordId}/retry-email`, {
        method: "POST",
      });
      const updated = { ...item, ...res };
      setRecords((prev) => prev.map((r) => (r._id === item._id ? updated : r)));
      if (detailsModalItem && detailsModalItem._id === item._id) {
        setDetailsModalItem(updated);
      }
      setToastNotice(`Email delivery re-attempted: ${res.emailStatus}.`);
      if (res.success) {
        showConfirmation({
          type: "success",
          title: "Email Successfully Re-sent",
          message: `The official notification has been successfully delivered through SMTP to ${item.email}.`,
          actionText: "Done",
        });
      } else if (res.notConfigured) {
        showConfirmation({
          type: "info",
          title: "SMTP Configuration Required",
          message: "Please configure SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env before retrying delivery.",
          actionText: "Understood",
        });
      } else {
        showConfirmation({
          type: "error",
          title: "Email Retry Failed",
          message: res.emailError || "SMTP server failed to deliver the email. Please check network and mail server settings.",
          actionText: "Close",
        });
      }
    } catch (e) {
      setError(e);
      showConfirmation({
        type: "error",
        title: "Retry Request Failed",
        message: e.message || "Failed to re-attempt email delivery.",
        actionText: "Close",
      });
    } finally {
      setBusy(false);
      setActionId(null);
    }
  };

  const handleDownloadIdCard = async (item) => {
    setError(null);
    try {
      const regId = item.registrationNumber || item.registrationId || item.memberId || "id-card";
      await download(`/admin/applications/${item.source}/${item.recordId}/id-card`, `agni-${regId}.pdf`);
    } catch (e) {
      setError(e);
    }
  };

  const exportCSV = async () => {
    setError(null);
    setBusy(true);
    try {
      const target = tab === "pledges" ? "pledges" : "applications";
      await download(`/admin/${target}/export`, `${target}.csv`);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const uploadImage = async (values) => {
    setError(null);
    setSaved(false);
    try {
      const data = await api("/admin/gallery", {
        method: "POST",
        body: formData(values),
      });
      setRecords((r) => [...r, data]);
      form.reset();
      setSaved(true);
    } catch (e) {
      applyErrors(e, form, setError);
    }
  };

  // Filter application records
  const filteredRecords = records.filter((item) => {
    if (tab === "gallery" || tab === "pledges") return true;

    // Tab category filter
    const itemCat = String(item.category || item.type || "").toUpperCase();
    if (tab === "members" && !itemCat.includes("MEMBER")) return false;
    if (tab === "cadets" && !itemCat.includes("CADET")) return false;
    if (tab === "volunteers" && !itemCat.includes("VOLUNTEER")) return false;
    if (tab === "interns" && !itemCat.includes("INTERN") && !itemCat.includes("ALUMNI")) return false;

    // Dropdown category filter
    if (tab === "all" && categoryFilter !== "all") {
      const filterUpper = categoryFilter.toUpperCase();
      if (!itemCat.includes(filterUpper) && !itemCat.startsWith(filterUpper.slice(0, 4))) return false;
    }

    // Status filter
    if (statusFilter !== "all" && item.status !== statusFilter) return false;

    // Text search
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const matchName = (item.fullName || "").toLowerCase().includes(q);
      const matchEmail = (item.email || "").toLowerCase().includes(q);
      const matchPhone = (item.phone || "").toLowerCase().includes(q);
      const matchId = (item.registrationId || "").toLowerCase().includes(q);
      const matchRegNo = (item.registrationNumber || "").toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchPhone && !matchId && !matchRegNo) return false;
    }

    const created = new Date(item.createdAt || 0);

    // Preset Date Range Filter
    if (presetRange === "today") {
      const now = new Date();
      if (created.toDateString() !== now.toDateString()) return false;
    } else if (presetRange === "thisWeek") {
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      if (created < oneWeekAgo) return false;
    } else if (presetRange === "thisMonth") {
      const now = new Date();
      if (created.getMonth() !== now.getMonth() || created.getFullYear() !== now.getFullYear()) return false;
    } else if (presetRange === "custom") {
      if (startDate && created < new Date(startDate)) return false;
      if (endDate && created > new Date(`${endDate}T23:59:59`)) return false;
    }

    // Granular Day, Month, Year
    if (dayFilter !== "all") {
      if (created.getDate() !== Number(dayFilter)) return false;
    }
    if (monthFilter !== "all") {
      if (created.getMonth() + 1 !== Number(monthFilter)) return false;
    }
    if (yearFilter !== "all") {
      if (created.getFullYear() !== Number(yearFilter)) return false;
    }

    return true;
  }).sort((a, b) => {
    let cmp = 0;
    if (sortField === "fullName") {
      cmp = (a.fullName || "").localeCompare(b.fullName || "");
    } else if (sortField === "status") {
      cmp = (a.status || "").localeCompare(b.status || "");
    } else if (sortField === "registrationId") {
      cmp = (a.registrationNumber || a.registrationId || "").localeCompare(b.registrationNumber || b.registrationId || "");
    } else {
      cmp = new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    }
    return sortOrder === "asc" ? -cmp : cmp;
  });

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedRecords = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const applicationTabs = [
    { id: "all", label: "All Applications" },
    { id: "members", label: "Members" },
    { id: "cadets", label: "Cadets" },
    { id: "volunteers", label: "Volunteers" },
    { id: "interns", label: "Intern & Alumni" },
    { id: "donations", label: "Donation Management" },
    { id: "welfare-contributions", label: "Employee Welfare Desk" },
    { id: "pledges", label: "Pledges" },
    { id: "gallery", label: "Gallery" },
    { id: "content-drafter", label: "Content Drafter" },
    { id: "calendar", label: "Festivals & Seasons" },
    { id: "epfo", label: "EPFO Management" },
  ];

  return (
    <Page title="Administrator Portal" intro="Centralized application management, automated unique ID assignment, multi-step verification, approval/rejection email automation, and 3D digital ID card generation.">
      <div className="admin-top">
        <Link to="/member">{c.demo.idHeading}</Link>
        <button className="text-button" onClick={logout}>
          {c.demo.logout}
        </button>
      </div>

      {/* MODULE 1: 8 Live Statistics Cards */}
      <div className="admin-stats-overview" aria-label="Live database registration metrics">
        <div className="admin-stat-card">
          <span className="stat-num">{stats?.totalApplications ?? stats?.applicants ?? 0}</span>
          <span className="stat-label">Total Registrations</span>
        </div>
        <div className="admin-stat-card stat-pending">
          <span className="stat-num">{stats?.pending ?? 0}</span>
          <span className="stat-label">Pending</span>
        </div>
        <div className="admin-stat-card stat-accepted">
          <span className="stat-num">{stats?.accepted ?? 0}</span>
          <span className="stat-label">Approved</span>
        </div>
        <div className="admin-stat-card stat-rejected">
          <span className="stat-num">{stats?.rejected ?? 0}</span>
          <span className="stat-label">Rejected</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-num">{stats?.members ?? 0}</span>
          <span className="stat-label">Members</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-num">{stats?.cadets ?? 0}</span>
          <span className="stat-label">Cadets</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-num">{stats?.volunteers ?? 0}</span>
          <span className="stat-label">Volunteers</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-num">{stats?.internships ?? 0}</span>
          <span className="stat-label">Intern & Alumni</span>
        </div>
      </div>

      {/* Tabs Toolbar */}
      <div className="admin-toolbar">
        <div className="tab-bar">
          {applicationTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              className={tab === t.id ? "active" : ""}
              onClick={() => {
                setLoading(true);
                setRecords([]);
                setTab(t.id);
                setSaved(false);
                setPage(1);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab !== "gallery" &&
          tab !== "content-drafter" &&
          tab !== "calendar" &&
          tab !== "epfo" &&
          tab !== "donations" &&
          tab !== "welfare-contributions" && (
            <Action className="secondary" onClick={exportCSV} disabled={busy}>
              <Download size={17} />
              {c.demo.export}
            </Action>
          )}
      </div>

      {toastNotice && (
        <div className="app-email-banner email-sent" role="status" style={{ marginBottom: "18px" }}>
          <span>{toastNotice}</span>
          <button type="button" className="text-button" onClick={() => setToastNotice(null)}>Dismiss</button>
        </div>
      )}

      <ErrorMessage error={error} />

      {/* MODULE 1: Advanced Filter & Search Toolbar */}
      {tab !== "gallery" &&
        tab !== "pledges" &&
        tab !== "content-drafter" &&
        tab !== "calendar" &&
        tab !== "epfo" &&
        tab !== "donations" &&
        tab !== "welfare-contributions" && (
        <div className="admin-filter-container">
          <div className="admin-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name, email, phone, ID, or Regd No..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              aria-label="Search applications"
            />
          </div>

          <div className="admin-filter-group">
            {tab === "all" && (
              <select
                className="admin-select"
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
                aria-label="Filter by category"
              >
                <option value="all">All Categories</option>
                <option value="Cadet">Cadet</option>
                <option value="Member">Member</option>
                <option value="Volunteer">Volunteer</option>
                <option value="Alumni">Alumni</option>
                <option value="Intern">Intern</option>
              </select>
            )}

            <select
              className="admin-select"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            {/* Date Preset Filter */}
            <select
              className="admin-select"
              value={presetRange}
              onChange={(e) => { setPresetRange(e.target.value); setPage(1); }}
              aria-label="Date preset range"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="thisWeek">This Week</option>
              <option value="thisMonth">This Month</option>
              <option value="custom">Custom Date Range</option>
            </select>

            {/* Granular Day, Month, Year */}
            <select
              className="admin-select"
              value={dayFilter}
              onChange={(e) => { setDayFilter(e.target.value); setPage(1); }}
              aria-label="Filter by Day"
            >
              <option value="all">Day: All</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={String(d)}>Day: {d}</option>
              ))}
            </select>

            <select
              className="admin-select"
              value={monthFilter}
              onChange={(e) => { setMonthFilter(e.target.value); setPage(1); }}
              aria-label="Filter by Month"
            >
              <option value="all">Month: All</option>
              {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m, idx) => (
                <option key={m} value={String(idx + 1)}>{m}</option>
              ))}
            </select>

            <select
              className="admin-select"
              value={yearFilter}
              onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}
              aria-label="Filter by Year"
            >
              <option value="all">Year: All</option>
              {["2024", "2025", "2026", "2027"].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            {presetRange === "custom" && (
              <>
                <div className="admin-date-input">
                  <Calendar size={14} aria-hidden="true" />
                  <span>From:</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                    aria-label="From date filter"
                  />
                </div>
                <div className="admin-date-input">
                  <span>To:</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                    aria-label="To date filter"
                  />
                </div>
              </>
            )}

            {(search || statusFilter !== "all" || categoryFilter !== "all" || presetRange !== "all" || dayFilter !== "all" || monthFilter !== "all" || yearFilter !== "all" || startDate || endDate) && (
              <button
                type="button"
                className="button secondary"
                style={{ padding: "8px 14px", fontSize: "12px" }}
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                  setPresetRange("all");
                  setDayFilter("all");
                  setMonthFilter("all");
                  setYearFilter("all");
                  setStartDate("");
                  setEndDate("");
                  setPage(1);
                }}
              >
                Clear Filters
              </button>
            )}

            {/* Layout Toggle */}
            <div style={{ marginLeft: "auto", display: "flex", gap: "4px" }}>
              <button
                type="button"
                className={`id-btn ${viewMode === "table" ? "active" : ""}`}
                onClick={() => setViewMode("table")}
                title="Table View"
                style={{ padding: "6px 12px", fontSize: "12px" }}
              >
                Table View
              </button>
              <button
                type="button"
                className={`id-btn ${viewMode === "cards" ? "active" : ""}`}
                onClick={() => setViewMode("cards")}
                title="Cards View"
                style={{ padding: "6px 12px", fontSize: "12px" }}
              >
                Card View
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <p role="status">{c.demo.loading}</p>
      ) : tab === "donations" ? (
        <AdminDonationManagement />
      ) : tab === "content-drafter" ? (
        <AdminContentDrafter />
      ) : tab === "calendar" ? (
        <AdminCalendarManagement />
      ) : tab === "epfo" ? (
        <AdminEpfoManagement />
      ) : tab === "welfare-contributions" ? (
        <AdminWelfareManagement />
      ) : tab === "gallery" ? (
        <>
          <div className="glass application-card">
            <h2>{c.demo.upload}</h2>
            <form noValidate onSubmit={form.handleSubmit(uploadImage)}>
              <div className="form-grid single">
                <Fields
                  fields={[
                    {
                      name: "image",
                      label: c.demo.fileLabel,
                      type: "file",
                      accept: "image/png,image/jpeg",
                      required: true,
                    },
                    { name: "alt", label: c.demo.altLabel, required: true },
                  ]}
                  form={form}
                />
              </div>
              <Action disabled={form.formState.isSubmitting}>
                <Upload size={17} />
                {form.formState.isSubmitting ? c.demo.loading : c.demo.submitUpload}
              </Action>
              {saved && <p role="status">{c.demo.saved}</p>}
            </form>
          </div>
          <div className="admin-gallery">
            {records.map((im) => (
              <figure className="glass" key={im._id || im.src}>
                <img src={im.src} alt={im.alt} />
                <figcaption>{im.alt}</figcaption>
              </figure>
            ))}
          </div>
        </>
      ) : tab === "pledges" ? (
        <div className="records">
          {records.length === 0 && <p>{c.demo.noRecords}</p>}
          {records.map((item) => (
            <article className="record glass" key={item._id}>
              <div className="record-heading">
                <h3>{item.fullName}</h3>
                <span className="status approved">Received</span>
              </div>
              <p>{item.email} · {item.phone}</p>
              <code>{item.reference}</code>
              <p style={{ marginTop: "12px", fontWeight: "600" }}>
                {item.kind} {item.membershipType ? `(${item.membershipType})` : ""} · ₹{Number(item.amount || 0).toLocaleString("en-IN")}
              </p>
            </article>
          ))}
        </div>
      ) : viewMode === "table" ? (
        /* MODULE 1: Responsive Registration Table */
        <div className="admin-table-container">
          <div className="admin-records-count" style={{ padding: "14px 18px 0" }}>
            <span>Showing {filteredRecords.length ? (currentPage - 1) * pageSize + 1 : 0} – {Math.min(currentPage * pageSize, filteredRecords.length)} of {filteredRecords.length} registrations (Timezone: Asia/Kolkata IST)</span>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <span style={{ fontSize: "12px" }}>Sort:</span>
              <select
                className="admin-select"
                style={{ padding: "4px 8px", fontSize: "12px" }}
                value={`${sortField}-${sortOrder}`}
                onChange={(e) => {
                  const [f, o] = e.target.value.split("-");
                  setSortField(f);
                  setSortOrder(o);
                }}
              >
                <option value="createdAt-desc">Date (Newest First)</option>
                <option value="createdAt-asc">Date (Oldest First)</option>
                <option value="fullName-asc">Name (A–Z)</option>
                <option value="fullName-desc">Name (Z–A)</option>
                <option value="status-asc">Status</option>
              </select>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Applicant Name</th>
                  <th>Registration Type</th>
                  <th>Email Address</th>
                  <th>Phone Number</th>
                  <th>Submission Date & Time (IST)</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                      No registration records matching the selected filters.
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((item) => {
                    const isAccepted = item.status === "accepted";
                    const isRejected = item.status === "rejected";
                    const catClass = item.category === "Cadets" ? "cat-cadets" : item.category === "Volunteers" ? "cat-volunteers" : item.category === "Intern & Alumni" ? "cat-interns" : "cat-members";
                    const regId = item.registrationNumber || item.registrationId || "—";

                    return (
                      <tr key={item._id}>
                        <td>
                          <code>{regId}</code>
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            {item.photoFileId && (
                              <img
                                src={`/api/files/${item.photoFileId}`}
                                alt=""
                                style={{ width: "24px", height: "24px", borderRadius: "50%", objectFit: "cover" }}
                              />
                            )}
                            <strong>{item.fullName}</strong>
                          </div>
                        </td>
                        <td>
                          <span className={`category-badge ${catClass}`}>{item.category}</span>
                        </td>
                        <td>
                          {item.email ? <a href={`mailto:${item.email}`}>{item.email}</a> : "—"}
                        </td>
                        <td>
                          {item.phone ? <a href={`tel:${item.phone}`}>{item.phone}</a> : "—"}
                        </td>
                        <td>
                          <span style={{ whiteSpace: "nowrap" }}>{formatIST(item.createdAt)}</span>
                        </td>
                        <td>
                          <span className={`status-badge status-${item.status}`}>
                            {isAccepted ? <CheckCircle2 size={12} /> : isRejected ? <XCircle size={12} /> : <Clock size={12} />}
                            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                          </span>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            className="id-btn"
                            style={{ padding: "5px 12px", fontSize: "12px", background: "var(--surface)", borderColor: "var(--border)" }}
                            onClick={() => setDetailsModalItem(item)}
                          >
                            <Eye size={13} />
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="admin-pagination">
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span>Rows per page:</span>
              <select
                className="admin-select"
                style={{ padding: "4px 8px", fontSize: "12px" }}
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>

            <div className="admin-pagination-controls">
              <span>Page {currentPage} of {totalPages}</span>
              <button
                type="button"
                className="admin-pagination-btn"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                className="admin-pagination-btn"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Alternate Cards View */
        <div className="records">
          <div className="admin-records-count">
            <span>Showing {paginatedRecords.length} of {filteredRecords.length} applications</span>
          </div>

          {paginatedRecords.length === 0 && (
            <div className="glass record" style={{ textAlign: "center", padding: "40px" }}>
              <p>{c.demo.noRecords}</p>
            </div>
          )}

          {paginatedRecords.map((item) => {
            const isAccepted = item.status === "accepted";
            const isRejected = item.status === "rejected";
            const isCurrentBusy = busy && actionId === item._id;
            const categoryClass = item.category === "Cadets" ? "cat-cadets" : item.category === "Volunteers" ? "cat-volunteers" : item.category === "Intern & Alumni" ? "cat-interns" : "cat-members";

            return (
              <article className="app-card" key={item._id}>
                <div className="app-header">
                  <h3>{item.fullName}</h3>
                  <div className="app-badge-group">
                    <span className={`category-badge ${categoryClass}`}>{item.category}</span>
                    <span className={`status-badge status-${item.status}`}>
                      {isAccepted ? <CheckCircle2 size={13} /> : isRejected ? <XCircle size={13} /> : <Clock size={13} />}
                      {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                    </span>
                  </div>
                </div>

                <div className="app-info-grid">
                  <div className="app-info-item">
                    <span className="info-label">Registration ID</span>
                    <span className="info-val"><code>{item.registrationNumber || item.registrationId || "—"}</code></span>
                  </div>
                  <div className="app-info-item">
                    <span className="info-label">Email</span>
                    <span className="info-val"><a href={`mailto:${item.email}`}>{item.email}</a></span>
                  </div>
                  <div className="app-info-item">
                    <span className="info-label">Phone</span>
                    <span className="info-val"><a href={`tel:${item.phone}`}>{item.phone || "—"}</a></span>
                  </div>
                  <div className="app-info-item">
                    <span className="info-label">Submission Date & Time (IST)</span>
                    <span className="info-val">{formatIST(item.createdAt)}</span>
                  </div>
                </div>

                <div className="app-actions-row">
                  <button
                    type="button"
                    className="id-btn"
                    style={{ background: "var(--primary)", color: "#fff", borderColor: "var(--primary)" }}
                    onClick={() => setDetailsModalItem(item)}
                  >
                    <Eye size={14} /> View Application Details
                  </button>
                  {isAccepted && item.idCardFileId && (
                    <button
                      type="button"
                      className="id-btn"
                      onClick={() => setCardModalItem(item)}
                    >
                      <RotateCw size={14} /> 3D Flip ID Card
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* MODULE 2: Comprehensive Application Details Modal */}
      {detailsModalItem && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="details-title" onClick={() => setDetailsModalItem(null)}>
          <div className="admin-modal-box modal-large" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "18px", borderBottom: "1px solid var(--border)", paddingBottom: "14px" }}>
              <div>
                <h3 id="details-title" style={{ margin: "0 0 6px" }}>{detailsModalItem.fullName}</h3>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span className={`category-badge ${detailsModalItem.category === "Cadets" ? "cat-cadets" : detailsModalItem.category === "Volunteers" ? "cat-volunteers" : detailsModalItem.category === "Intern & Alumni" ? "cat-interns" : "cat-members"}`}>
                    {detailsModalItem.category}
                  </span>
                  <span className={`status-badge status-${detailsModalItem.status}`}>
                    {detailsModalItem.status === "accepted" ? <CheckCircle2 size={13} /> : detailsModalItem.status === "rejected" ? <XCircle size={13} /> : <Clock size={13} />}
                    {detailsModalItem.status.charAt(0).toUpperCase() + detailsModalItem.status.slice(1)}
                  </span>
                  <code style={{ fontSize: "12px" }}>{detailsModalItem.registrationNumber || detailsModalItem.registrationId}</code>
                </div>
              </div>
              <button type="button" className="text-button" onClick={() => setDetailsModalItem(null)}>✕ Close</button>
            </div>

            {/* Primary Details Summary Bar */}
            <div className="applicant-primary-meta-banner">
              <div className="meta-banner-item">
                <span className="meta-banner-label">Applicant Name</span>
                <span className="meta-banner-val">{detailsModalItem.fullName}</span>
              </div>
              <div className="meta-banner-item">
                <span className="meta-banner-label">Registration Type</span>
                <span className="meta-banner-val">{detailsModalItem.category}</span>
              </div>
              <div className="meta-banner-item">
                <span className="meta-banner-label">Submission Date &amp; Time (IST)</span>
                <span className="meta-banner-val">{formatIST(detailsModalItem.createdAt, true)}</span>
              </div>
              <div className="meta-banner-item">
                <span className="meta-banner-label">Application Status</span>
                <span className={`meta-banner-val status-pill status-${detailsModalItem.status}`}>
                  {detailsModalItem.status?.toUpperCase()}
                </span>
              </div>
            </div>

            {/* Photo preview */}
            {detailsModalItem.photoFileId && (
              <div className="app-photo-thumb-container">
                <img
                  src={`/api/files/${detailsModalItem.photoFileId}`}
                  alt={detailsModalItem.fullName}
                  className="app-photo-thumb"
                  onClick={() => setPreviewPhoto(`/api/files/${detailsModalItem.photoFileId}`)}
                  title="Click to enlarge photograph"
                />
                <div>
                  <strong style={{ display: "block", fontSize: "14px", color: "var(--text)" }}>Official Applicant Photograph</strong>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Submitted photograph for digital identity card issuance</span>
                </div>
              </div>
            )}

            {/* Submitted Data Fields */}
            <h4 style={{ fontSize: "13px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted)", margin: "16px 0 10px" }}>
              Submitted Form Information
            </h4>
            <div className="app-details-subgrid">
              <div className="app-detail-card">
                <dt>Full Name</dt>
                <dd>{detailsModalItem.fullName}</dd>
              </div>
              <div className="app-detail-card">
                <dt>Email Address</dt>
                <dd><a href={`mailto:${detailsModalItem.email}`}>{detailsModalItem.email}</a></dd>
              </div>
              <div className="app-detail-card">
                <dt>Phone Number</dt>
                <dd><a href={`tel:${detailsModalItem.phone}`}>{detailsModalItem.phone || "—"}</a></dd>
              </div>
              {detailsModalItem.address && (
                <div className="app-detail-card" style={{ gridColumn: "1 / -1" }}>
                  <dt>Address</dt>
                  <dd>{detailsModalItem.address}</dd>
                </div>
              )}
              {Object.entries(detailsModalItem.details || {}).map(([key, val]) => (
                <div className="app-detail-card" key={key}>
                  <dt>{key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (l) => l.toUpperCase())}</dt>
                  <dd>{String(val)}</dd>
                </div>
              ))}
            </div>

            {/* Uploaded Documents */}
            {Boolean(detailsModalItem.files?.length) && (
              <div style={{ marginTop: "16px" }}>
                <h4 style={{ fontSize: "13px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted)", margin: "0 0 8px" }}>
                  Uploaded Documents &amp; Proofs ({detailsModalItem.files.length})
                </h4>
                <div className="app-files-list">
                  {detailsModalItem.files.map((file, idx) => (
                    <div key={file.fileId || idx} className="app-file-chip-wrap">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(file)}
                        className="app-file-chip preview-trigger"
                        title={`Click to preview ${file.name || file.filename || "Document"} inside dashboard`}
                      >
                        <FileText size={14} />
                        <span>{file.name || file.filename || "Document"}</span>
                        {file.size && <span style={{ opacity: 0.65 }}>({Math.round(file.size / 1024)} KB)</span>}
                        <Eye size={13} style={{ marginLeft: "4px", opacity: 0.8 }} />
                      </button>
                      <a
                        href={`/api/files/${file.fileId}`}
                        download={file.filename || file.name || "document"}
                        className="app-file-download-btn"
                        title={`Download ${file.name || file.filename || "Document"}`}
                      >
                        <Download size={13} />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Audit Trail */}
            <div className="app-audit-trail">
              <div className="app-audit-item">
                <span className="audit-label">Submitted At (IST)</span>
                <span className="audit-val">{formatIST(detailsModalItem.createdAt)}</span>
              </div>
              {detailsModalItem.status === "accepted" && (
                <>
                  <div className="app-audit-item">
                    <span className="audit-label">Approved At (IST)</span>
                    <span className="audit-val">{formatIST(detailsModalItem.approvedAt)}</span>
                  </div>
                  <div className="app-audit-item">
                    <span className="audit-label">Official Regd. No.</span>
                    <span className="audit-val">{detailsModalItem.registrationNumber || detailsModalItem.registrationId}</span>
                  </div>
                  <div className="app-audit-item">
                    <span className="audit-label">Validity Period</span>
                    <span className="audit-val">{detailsModalItem.validFrom ? `${formatIST(detailsModalItem.validFrom)} – ${formatIST(detailsModalItem.validUntil)}` : "Permanent"}</span>
                  </div>
                  {detailsModalItem.reviewedBy && (
                    <div className="app-audit-item">
                      <span className="audit-label">Reviewed By</span>
                      <span className="audit-val">{detailsModalItem.reviewedBy}</span>
                    </div>
                  )}
                </>
              )}
              {detailsModalItem.status === "rejected" && (
                <>
                  <div className="app-audit-item">
                    <span className="audit-label">Rejected At (IST)</span>
                    <span className="audit-val">{formatIST(detailsModalItem.rejectedAt)}</span>
                  </div>
                  {detailsModalItem.rejectionReason && (
                    <div className="app-audit-item" style={{ gridColumn: "1 / -1" }}>
                      <span className="audit-label">Rejection Reason</span>
                      <span className="audit-val" style={{ color: "#ef4444" }}>{detailsModalItem.rejectionReason}</span>
                    </div>
                  )}
                  {detailsModalItem.reviewedBy && (
                    <div className="app-audit-item">
                      <span className="audit-label">Reviewed By</span>
                      <span className="audit-val">{detailsModalItem.reviewedBy}</span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* AI Application Assistant: Verification Checklist & Duplicate Detection */}
            <ApplicationAiInsightsCard
              item={detailsModalItem}
              allRecords={records}
            />

            {/* Separated, Professional Email Status Card */}
            <EmailStatusCard
              item={detailsModalItem}
              busy={busy}
              onRetry={handleRetryEmail}
            />

            {/* Official Registration Number Assignment & ID Card Generation Panel */}
            {detailsModalItem.status === "accepted" && (
              <div
                className="admin-id-card-panel"
                style={{
                  width: "100%",
                  marginTop: "20px",
                  padding: "18px 20px",
                  borderRadius: "14px",
                  border: "1px solid var(--border)",
                  background: "var(--surface-elevated)",
                  boxShadow: "var(--shadow)",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                    <label
                      htmlFor="adminRegdNumberInput"
                      style={{
                        fontWeight: "750",
                        fontSize: "14px",
                        color: "var(--text)",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <Sparkles size={16} style={{ color: "var(--primary)" }} />
                      Official Registration Number (Regd. No.)
                    </label>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      <button
                        type="button"
                        className="text-button"
                        style={{ fontSize: "12px", color: "var(--primary)", fontWeight: "600", textDecoration: "underline" }}
                        onClick={() => setAdminRegNoInput(getSuggestedRegNo(detailsModalItem))}
                        title="Fill recommended format e.g. ARWS/CAD/2026/001"
                      >
                        Auto-suggest Format
                      </button>
                      {detailsModalItem.idCardFileId && (
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: "700",
                            padding: "3px 10px",
                            borderRadius: "999px",
                            background: "color-mix(in srgb, var(--success) 16%, transparent)",
                            color: "var(--success)",
                            border: "1px solid color-mix(in srgb, var(--success) 35%, transparent)",
                          }}
                        >
                          ✓ ID Card Active
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
                    <input
                      id="adminRegdNumberInput"
                      type="text"
                      value={adminRegNoInput}
                      onChange={(e) => setAdminRegNoInput(e.target.value)}
                      placeholder="e.g. ARWS/CADET/2026/001"
                      style={{
                        flex: "1 1 260px",
                        minWidth: "220px",
                        padding: "11px 14px",
                        borderRadius: "10px",
                        fontSize: "14px",
                        fontWeight: "700",
                        letterSpacing: "0.5px",
                        border: "1px solid var(--input-border)",
                        background: "var(--input-bg)",
                        color: "var(--text)",
                      }}
                    />
                    <button
                      type="button"
                      className="button"
                      disabled={busy || !adminRegNoInput.trim()}
                      onClick={() => handleGenerateIdCard(detailsModalItem, adminRegNoInput)}
                      style={{ whiteSpace: "nowrap", padding: "11px 20px" }}
                    >
                      <Sparkles size={16} />
                      {detailsModalItem.idCardFileId ? "Update & Re-generate ID Card" : "Generate ID Card"}
                    </button>
                  </div>

                  <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--text-muted)", lineHeight: 1.5 }}>
                    {detailsModalItem.idCardFileId
                      ? "The official registration number assigned above is printed on the member's verified double-sided ID card. You can modify it anytime and click 'Update & Re-generate ID Card' to reissue."
                      : "Assign the official registration number above before clicking 'Generate ID Card'. This number will be printed on the official ID card and linked to their account."}
                  </p>
                </div>
              </div>
            )}

            {/* Workflow Action Buttons */}
            <div className="app-actions-row" style={{ marginTop: "24px" }}>
              {detailsModalItem.status === "pending" ? (
                <>
                  <button
                    type="button"
                    className="button btn-accept"
                    disabled={busy}
                    onClick={() => handleOpenAccept(detailsModalItem)}
                  >
                    <CheckCircle2 size={16} /> Accept Application
                  </button>
                  <button
                    type="button"
                    className="button btn-decline"
                    disabled={busy}
                    onClick={() => {
                      setDeclineModalItem(detailsModalItem);
                      setDeclineReason("");
                    }}
                  >
                    <XCircle size={16} /> Decline Application
                  </button>
                </>
              ) : detailsModalItem.status === "accepted" ? (
                <>
                  {!detailsModalItem.idCardFileId ? (
                    <button
                      type="button"
                      className="button secondary"
                      disabled={busy}
                      onClick={() => handleSendApprovalEmail(detailsModalItem)}
                    >
                      <Send size={16} /> Send Acceptance Email
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => setCardModalItem(detailsModalItem)}
                      >
                        <Eye size={16} /> Preview ID Card
                      </button>
                      <button
                        type="button"
                        className="button"
                        onClick={() => handleDownloadIdCard(detailsModalItem)}
                      >
                        <Download size={16} /> Download ID Card (PDF)
                      </button>
                      <button
                        type="button"
                        className="button secondary"
                        disabled={busy}
                        onClick={() => handleSendApprovalEmail(detailsModalItem)}
                      >
                        <Send size={16} /> Send Acceptance Email
                      </button>
                    </>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  className="button secondary"
                  disabled={busy}
                  onClick={() => handleSendRejectionEmail(detailsModalItem)}
                >
                  <Send size={16} /> Send Rejection Email
                </button>
              )}
              <button
                type="button"
                className="button secondary"
                style={{ marginLeft: "auto" }}
                onClick={() => setDetailsModalItem(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 3: Acceptance Dialog with Full Applicant Details, Regd No & Validity Assignment */}
      {acceptModalItem && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="accept-title" onClick={() => setAcceptModalItem(null)}>
          <div className="admin-modal-box admin-accept-modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", borderBottom: "1px solid var(--border)", paddingBottom: "10px" }}>
              <h3 id="accept-title" style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                <CheckCircle2 size={20} style={{ color: "var(--success, #10b981)" }} />
                Accept & Verify Application
              </h3>
              <button type="button" className="text-button" onClick={() => setAcceptModalItem(null)}>✕ Close</button>
            </div>

            <p style={{ margin: "0 0 14px", fontSize: "13.5px", color: "var(--text-muted)" }}>
              Review applicant details below and assign the official Registration Number and Validity period for <strong>{acceptModalItem.fullName}</strong>:
            </p>

            {/* Applicant Details Summary Card inside Acceptance Modal */}
            <div className="admin-accept-applicant-card" aria-label="Applicant Details">
              <div className="accept-applicant-header">
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  {acceptModalItem.photoFileId ? (
                    <img
                      src={`/api/files/${acceptModalItem.photoFileId}`}
                      alt=""
                      style={{ width: "42px", height: "42px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--primary)" }}
                    />
                  ) : (
                    <div style={{ width: "42px", height: "42px", borderRadius: "50%", background: "color-mix(in srgb, var(--primary) 20%, transparent)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--primary)", fontWeight: "800", fontSize: "16px" }}>
                      {acceptModalItem.fullName ? acceptModalItem.fullName.charAt(0).toUpperCase() : "A"}
                    </div>
                  )}
                  <div>
                    <h4 style={{ margin: "0 0 2px", fontSize: "15px", fontWeight: "750", color: "var(--text)" }}>{acceptModalItem.fullName}</h4>
                    <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      {acceptModalItem.email ? <a href={`mailto:${acceptModalItem.email}`}>{acceptModalItem.email}</a> : "No email"} · {acceptModalItem.phone ? <a href={`tel:${acceptModalItem.phone}`}>{acceptModalItem.phone}</a> : "No phone"}
                    </div>
                  </div>
                </div>
                <span className={`category-badge ${acceptModalItem.category === "Cadets" ? "cat-cadets" : acceptModalItem.category === "Volunteers" ? "cat-volunteers" : acceptModalItem.category === "Intern & Alumni" ? "cat-interns" : "cat-members"}`}>
                  {acceptModalItem.category}
                </span>
              </div>

              <div className="accept-applicant-details-grid">
                <div className="accept-detail-item">
                  <span className="accept-detail-label">Current ID</span>
                  <span className="accept-detail-val"><code>{acceptModalItem.registrationNumber || acceptModalItem.registrationId || "—"}</code></span>
                </div>
                <div className="accept-detail-item">
                  <span className="accept-detail-label">Submitted On</span>
                  <span className="accept-detail-val">{formatIST(acceptModalItem.createdAt)}</span>
                </div>
                {acceptModalItem.details?.troopName && (
                  <div className="accept-detail-item">
                    <span className="accept-detail-label">Troop / Unit</span>
                    <span className="accept-detail-val">{acceptModalItem.details.troopName}</span>
                  </div>
                )}
                {acceptModalItem.details?.institution && (
                  <div className="accept-detail-item">
                    <span className="accept-detail-label">Institution</span>
                    <span className="accept-detail-val">{acceptModalItem.details.institution}</span>
                  </div>
                )}
                {acceptModalItem.details?.membershipType && (
                  <div className="accept-detail-item">
                    <span className="accept-detail-label">Membership Type</span>
                    <span className="accept-detail-val">{acceptModalItem.details.membershipType}</span>
                  </div>
                )}
                {acceptModalItem.details?.volunteerAreas && (
                  <div className="accept-detail-item">
                    <span className="accept-detail-label">Volunteer Area</span>
                    <span className="accept-detail-val">{Array.isArray(acceptModalItem.details.volunteerAreas) ? acceptModalItem.details.volunteerAreas.join(", ") : String(acceptModalItem.details.volunteerAreas)}</span>
                  </div>
                )}
              </div>
            </div>

            {acceptError && (
              <div className="app-email-banner email-failed" style={{ marginBottom: "14px" }}>
                <span>{acceptError}</span>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "18px" }}>
              <div className="input-label-pair">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                  <label htmlFor="regNoInput" style={{ fontWeight: "700", color: "var(--text)" }}>Official Registration Number (Regd. No.):</label>
                  <button
                    type="button"
                    className="text-button"
                    style={{ fontSize: "11.5px", color: "var(--primary)", fontWeight: "700", textDecoration: "underline", padding: 0 }}
                    onClick={() => setAcceptRegNo(getSuggestedRegNo(acceptModalItem))}
                    title="Fill recommended format e.g. ARWS/CAD/2026/001"
                  >
                    Auto-suggest Regd. No.
                  </button>
                </div>
                <input
                  id="regNoInput"
                  type="text"
                  placeholder="e.g. ARWS/CAD/2026/001"
                  value={acceptRegNo}
                  onChange={(e) => setAcceptRegNo(e.target.value)}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "9px",
                    border: "1.5px solid var(--border)",
                    background: "var(--input-bg, var(--surface))",
                    color: "var(--text)",
                    fontWeight: "700",
                    fontSize: "14px",
                    letterSpacing: "0.5px",
                  }}
                />
                <small style={{ color: "var(--text-muted)", fontSize: "11.5px" }}>Unique official identifier assigned to this registrant.</small>
              </div>

              <div className="input-date-pair">
                <div className="input-label-pair">
                  <label htmlFor="validFromInput" style={{ fontWeight: "700", color: "var(--text)" }}>Valid From:</label>
                  <input
                    id="validFromInput"
                    type="date"
                    value={acceptValidFrom}
                    onChange={(e) => setAcceptValidFrom(e.target.value)}
                    style={{
                      padding: "9px 12px",
                      borderRadius: "9px",
                      border: "1.5px solid var(--border)",
                      background: "var(--input-bg, var(--surface))",
                      color: "var(--text)",
                      fontWeight: "600",
                      colorScheme: "light dark",
                    }}
                  />
                </div>
                <div className="input-label-pair">
                  <label htmlFor="validUntilInput" style={{ fontWeight: "700", color: "var(--text)" }}>Valid Until:</label>
                  <input
                    id="validUntilInput"
                    type="date"
                    value={acceptValidUntil}
                    onChange={(e) => setAcceptValidUntil(e.target.value)}
                    style={{
                      padding: "9px 12px",
                      borderRadius: "9px",
                      border: "1.5px solid var(--border)",
                      background: "var(--input-bg, var(--surface))",
                      color: "var(--text)",
                      fontWeight: "600",
                      colorScheme: "light dark",
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="admin-modal-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setAcceptModalItem(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button btn-accept"
                disabled={busy}
                onClick={handleAcceptConfirm}
              >
                <CheckCircle2 size={16} />
                {busy ? "Processing..." : "Confirm & Accept Application"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 4: Decline Application Modal */}
      {declineModalItem && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="decline-title">
          <div className="admin-modal-box">
            <h3 id="decline-title">Decline Application</h3>
            <p>
              Are you sure you want to decline the application for <strong>{declineModalItem.fullName}</strong>?
            </p>
            <label htmlFor="rejectionReason" style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "6px", color: "var(--text)" }}>
              Optional Rejection Reason:
            </label>
            <textarea
              id="rejectionReason"
              className="admin-modal-textarea"
              placeholder="Enter reason for declining (e.g., age criteria not met, incomplete documentation)..."
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
            />
            <div className="admin-modal-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => {
                  setDeclineModalItem(null);
                  setDeclineReason("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button btn-decline"
                disabled={busy}
                onClick={handleDeclineConfirm}
              >
                {busy ? "Processing..." : "Confirm & Decline"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 6 & 7: 3D Interactive Flip Digital ID Card Modal */}
      {cardModalItem && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true" onClick={() => setCardModalItem(null)}>
          <div className="admin-modal-box modal-large" onClick={(e) => e.stopPropagation()} style={{ textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ margin: 0 }}>Official 3D Digital Identity Card</h3>
              <button type="button" className="text-button" onClick={() => setCardModalItem(null)}>✕ Close</button>
            </div>
            <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--text-muted)" }}>
              Interactive 3D view alternates between Front and Back every 5 seconds. Use buttons below to pause, switch sides, or download official PDF.
            </p>

            <DigitalIdCard3D
              record={cardModalItem}
              allowDownload={true}
              onDownload={() => handleDownloadIdCard(cardModalItem)}
            />

            <div style={{ marginTop: "24px" }}>
              <button type="button" className="button secondary" onClick={() => setCardModalItem(null)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal: Photo Preview */}
      {previewPhoto && (
        <div className="admin-modal-overlay" onClick={() => setPreviewPhoto(null)}>
          <div style={{ maxWidth: "90vw", maxHeight: "90vh", padding: "10px", background: "#000", borderRadius: "14px" }} onClick={(e) => e.stopPropagation()}>
            <img src={previewPhoto} alt="Applicant Preview" style={{ maxWidth: "100%", maxHeight: "80vh", display: "block", borderRadius: "8px" }} />
            <div style={{ textAlign: "right", marginTop: "10px" }}>
              <button type="button" className="button secondary" onClick={() => setPreviewPhoto(null)}>Close Preview</button>
            </div>
          </div>
        </div>
      )}

      {/* Embedded Document Preview Modal */}
      {previewDoc && (
        <DocumentPreviewModal
          file={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </Page>
  );
}
