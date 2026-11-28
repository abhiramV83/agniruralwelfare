import nodemailer from "nodemailer";

/**
 * Parses and returns the active SMTP configuration from environment variables.
 */
export function getSmtpConfig() {
  let host = (process.env.SMTP_HOST || "").trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secureStr = String(process.env.SMTP_SECURE || (port === 465 ? "true" : "false")).toLowerCase();
  const secure = secureStr === "true" || secureStr === "1";
  const user = (process.env.SMTP_USER || "").trim();
  let pass = (process.env.SMTP_PASS || "").trim();

  // Defensive auto-healing: if host was accidentally set to an app password or invalid host while using Gmail
  if ((!host || host.includes(" ") || /^[a-z]{4}\s+[a-z]{4}\s+[a-z]{4}\s+[a-z]{4}$/i.test(host)) && user.endsWith("@gmail.com")) {
    if (/^[a-z]{4}\s+[a-z]{4}\s+[a-z]{4}\s+[a-z]{4}$/i.test(host)) {
      pass = host.replace(/\s+/g, "");
    }
    host = "smtp.gmail.com";
  }

  // Strip whitespace from 16-character Google App Passwords
  if (/^[a-z]{4}\s+[a-z]{4}\s+[a-z]{4}\s+[a-z]{4}$/i.test(pass)) {
    pass = pass.replace(/\s+/g, "");
  }

  const fromName = (process.env.MAIL_FROM_NAME || "Agni Rural Welfare Society").trim();
  const fromAddress = (process.env.EMAIL_FROM || process.env.MAIL_FROM || user || "noreply@agnirural.org").trim();
  const replyTo = (process.env.MAIL_REPLY_TO || fromAddress).trim();

  return {
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromAddress,
    replyTo,
    fromFormatted: `"${fromName}" <${fromAddress}>`,
  };
}

/**
 * Checks whether SMTP delivery is genuinely configured and ready to be used.
 * Filters out empty values and placeholder strings.
 */
export function isSmtpConfigured() {
  const { host, user, pass } = getSmtpConfig();
  if (!host || !user || !pass) return false;
  const isPlaceholder = /(?:your-dedicated-mailbox|your-google-app-password|example\.com|<[^>]+>|placeholder|replace)/i;
  if (isPlaceholder.test(host) || isPlaceholder.test(user) || isPlaceholder.test(pass)) {
    return false;
  }
  return true;
}

let cachedTransporter = null;
let lastTransporterConfigKey = "";

/**
 * Returns a cached Nodemailer transporter or creates a new one if configuration changed.
 */
export function getTransporter() {
  const cfg = getSmtpConfig();
  const configKey = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;

  if (cachedTransporter && lastTransporterConfigKey === configKey) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  lastTransporterConfigKey = configKey;
  return cachedTransporter;
}

/**
 * Verifies the SMTP connection on server startup and logs diagnostic status.
 * Never prints passwords or credentials to the console.
 */
export async function verifySmtpConnection() {
  if (!isSmtpConfigured()) {
    console.log("[EMAIL] SMTP configuration missing. Email delivery is unavailable.");
    return { ok: false, reason: "missing_config" };
  }

  try {
    const transporter = getTransporter();
    await transporter.verify();
    console.log("[EMAIL] SMTP connection verified successfully.");
    return { ok: true };
  } catch (err) {
    console.error(`[EMAIL] SMTP connection failed. Check SMTP host, port and authentication settings. (${err.message || "Connection refused"})`);
    return { ok: false, error: err.message };
  }
}

/**
 * Core sendEmail function using Nodemailer.
 */
export async function sendEmail({ to, subject, text, html, attachments = [] }) {
  if (!to || !subject || !text) {
    return { success: false, error: "Recipient email, subject, and body text are required." };
  }

  const cleanRecipient = String(to).trim();
  if (!cleanRecipient.includes("@") || !cleanRecipient.includes(".")) {
    return { success: false, error: `Invalid recipient email address: "${cleanRecipient}".` };
  }

  if (!isSmtpConfigured()) {
    return {
      success: false,
      notConfigured: true,
      error: "SMTP credentials not configured. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env.",
    };
  }

  const cfg = getSmtpConfig();

  try {
    const transporter = getTransporter();
    const mailOptions = {
      from: cfg.fromFormatted,
      to: cleanRecipient,
      subject,
      text,
      html: html || undefined,
      replyTo: cfg.replyTo,
      attachments: attachments.map((att) => ({
        filename: att.filename,
        content: att.content,
        contentType: att.contentType || "application/octet-stream",
      })),
    };

    const info = await transporter.sendMail(mailOptions);
    return {
      success: true,
      messageId: info.messageId,
      accepted: info.accepted,
      response: info.response,
    };
  } catch (err) {
    return {
      success: false,
      error: err.message || "Failed to deliver email through SMTP server.",
      code: err.code || null,
    };
  }
}

/**
 * Dispatches an official Acceptance Email with optional ID card PDF attachment.
 */
export async function sendAcceptanceEmail({
  to,
  name,
  type = "Member",
  registrationNumber,
  applicationId,
  validFrom,
  validUntil,
  pdfBuffer,
}) {
  const regNo = registrationNumber || applicationId || "AGNI-MEM-2026-0001";
  const subject = "Your Registration Has Been Approved – AGNI Rural Welfare Society";

  let validitySection = "";
  if (validFrom && validUntil) {
    validitySection = `\nOfficial Validity: ${validFrom} to ${validUntil}\n`;
  }

  const text = `Dear ${name},

Congratulations!

We are pleased to inform you that your registration application for ${type} has been officially verified and approved by the Executive Committee of AGNI Rural Welfare Society.

Official Registration Number: ${regNo}${validitySection}
Welcome to the AGNI family! We are honored to have your dedication, energy, and commitment toward rural empowerment, community health, and social welfare.

${pdfBuffer ? "Your official digital Identity Card (PDF) has been attached to this email. You may also download it anytime from the Member Portal." : "Your official digital Identity Card has been generated and is available through the Member Portal."}

Thank you for your trust and support in our mission to serve humanity.

Warm regards,
Administrator & Executive Council
AGNI Rural Welfare Society
Govt. Reg. No. S/1L/75855
Website: https://agnirural.org | Contact: contact@agnirural.org
"Service to humanity is service to God"`;

  const attachments = pdfBuffer ? [
    {
      filename: `agni-id-card-${regNo}.pdf`,
      content: pdfBuffer,
      contentType: "application/pdf",
    },
  ] : [];

  return sendEmail({ to, subject, text, attachments });
}

/**
 * Dispatches an official Rejection Email with feedback or rejection rationale.
 */
export async function sendRejectionEmail({
  to,
  name,
  type = "Member",
  applicationId,
  reason,
}) {
  const regNo = applicationId || "—";
  const subject = "Registration Application Update – AGNI Rural Welfare Society";
  const reasonText = reason && String(reason).trim()
    ? `\nReason / Assessment Notes:\n${String(reason).trim()}\n`
    : "";

  const text = `Dear ${name},

Thank you for your interest in joining AGNI Rural Welfare Society and submitting your ${type} registration application (Reference: ${regNo}).

After a comprehensive review of the submitted information and eligibility documentation, we regret to inform you that your application could not be approved at this time.
${reasonText}
If you believe there was an error in the documentation submitted, or if you would like to apply for another program or volunteering initiative, please feel free to reach out to our administrative office.

We deeply appreciate your passion for social welfare and wish you the very best in your future endeavors.

Sincerely,
Administrative Office
AGNI Rural Welfare Society
Govt. Reg. No. S/1L/75855
Website: https://agnirural.org | Contact: contact@agnirural.org`;

  return sendEmail({ to, subject, text, attachments: [] });
}

/**
 * Dispatches an official Password Reset Email with a secure, expiring token link.
 */
export async function sendPasswordResetEmail({
  to,
  name = "Valued Member",
  resetUrl,
  expiresInMinutes = 20,
}) {
  const subject = "Reset Your AGNI Rural Welfare Society Account Password";

  const text = `Dear ${name},

We received a request to reset the password for your AGNI Rural Welfare Society account (${to}).

If you initiated this request, please click the secure link below to create a new password:
${resetUrl}

SECURITY NOTICE:
• This link is valid for ${expiresInMinutes} minutes and can only be used once.
• If you did not request a password reset, you can safely ignore this email. Your account password remains unchanged and secure.
• AGNI Rural Welfare Society will NEVER ask for your existing password by email or phone.

Warm regards,
Security & Member Services Team
AGNI Rural Welfare Society
Govt. Regd. No. S/1L/55059
Website: https://agnirural.org | Contact: contact@agnirural.org
"Service to humanity is service to God"`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px 12px; color: #1e293b; line-height: 1.6; }
    .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #064e3b 0%, #065f46 50%, #047857 100%); padding: 32px 24px; text-align: center; color: #ffffff; }
    .logo-badge { display: inline-block; background: #ffffff; border-radius: 50%; padding: 4px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); margin-bottom: 12px; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
    .header p { margin: 4px 0 0; font-size: 12px; color: #a7f3d0; text-transform: uppercase; letter-spacing: 0.05em; }
    .body { padding: 32px 28px; }
    .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 16px; }
    .button-wrap { text-align: center; margin: 32px 0; }
    .btn-reset { display: inline-block; background: #059669; color: #ffffff !important; padding: 14px 32px; font-size: 15px; font-weight: 700; border-radius: 999px; text-decoration: none; box-shadow: 0 4px 14px rgba(5, 150, 105, 0.35); }
    .btn-reset:hover { background: #047857; }
    .notice-box { background: #f0fdf4; border-left: 4px solid #10b981; border-radius: 8px; padding: 14px 18px; margin: 24px 0; font-size: 13.5px; color: #065f46; }
    .security-box { background: #fffbeb; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 14px 18px; margin: 24px 0; font-size: 13px; color: #92400e; }
    .link-fallback { word-break: break-all; font-size: 12px; color: #64748b; background: #f1f5f9; padding: 12px; border-radius: 8px; margin-top: 12px; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center; font-size: 12px; color: #64748b; }
    .footer strong { color: #334155; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>AGNI Rural Welfare Society</h1>
      <p>Govt. Regd. No. S/1L/55059 • Serving Society with Responsibility</p>
    </div>
    <div class="body">
      <div class="greeting">Dear ${name},</div>
      <p>We received a request to reset the password associated with your account (<strong>${to}</strong>).</p>
      <p>If you initiated this request, click the button below to set a new, secure password:</p>
      
      <div class="button-wrap">
        <a href="${resetUrl}" class="btn-reset" target="_blank" rel="noopener noreferrer">Reset Password</a>
      </div>

      <div class="notice-box">
        ⏱ <strong>Time-Sensitive Link:</strong> This password reset link will expire in <strong>${expiresInMinutes} minutes</strong> and is strictly single-use.
      </div>

      <div class="security-box">
        🔒 <strong>Security Reminder:</strong> If you did not request a password reset, you can safely ignore this email. Your existing password remains completely unchanged and secure.<br><br>
        <em>Note: AGNI Rural Welfare Society representatives will NEVER ask for your password by email, phone, or messaging platforms.</em>
      </div>

      <p style="font-size: 13px; color: #64748b; margin-top: 20px;">If the button above does not work, copy and paste this secure link directly into your browser:</p>
      <div class="link-fallback">${resetUrl}</div>
    </div>
    <div class="footer">
      <strong>AGNI Rural Welfare Society</strong><br>
      Govt. Regd. No. S/1L/55059 | West Bengal, India<br>
      Website: <a href="https://agnirural.org" style="color: #059669; text-decoration: none;">https://agnirural.org</a> | Email: <a href="mailto:contact@agnirural.org" style="color: #059669; text-decoration: none;">contact@agnirural.org</a><br>
      <em>"Service to humanity is service to God"</em>
    </div>
  </div>
</body>
</html>`;

  return sendEmail({ to, subject, text, html });
}
