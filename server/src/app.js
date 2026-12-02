import express from "express";
import zlib from "node:zlib";
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import cookieParser from "cookie-parser";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import QRCode from "qrcode";
import { sendIdCard, generateIdCardPdf, resolveFullAddress } from "./id-card.js";
import { sendAcceptanceEmail, sendRejectionEmail, sendPasswordResetEmail, isSmtpConfigured } from "./email.js";
import { getNextRegistrationId } from "./registration-id.js";
import { registerAccount, submitRegistrationApplication } from "./modules/registration/registration.controller.js";
import { answerNgoInquiry, getApplicationAiInsights, draftContentForAdmin } from "./ai-service.js";
import {
  getCalendarOverview,
  INDIAN_SEASONS,
  INDIAN_FESTIVALS,
  getIndianDate,
  getCurrentSeason,
  getActiveFestival,
  getUpcomingFestivals,
  getFestivalById
} from "./services/indian-calendar.js";

import { stringify } from "csv-stringify/sync";
import { ZodError } from "zod";
import { User, Session, PasswordReset, Cadet, Internship, RegistrationApplication, Pledge, Gallery, SiteContent, ContactMessage } from "./models.js";
import {
  authMiddleware,
  adminOnly,
  issueSession,
  hashToken,
  clearSessionCookie,
  publicUser,
} from "./auth.js";
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  cadetSchema,
  internshipSchema,
  pledgeSchema,
} from "./validation.js";
import { upload, saveUpload, removeUpload, getFileInfo, getFileBuffer, pipeGridFile, saveBufferAsFile } from "./uploads.js";
import { encryptSensitiveFields, maskSensitiveFields } from "./field-encryption.js";
import {
  submitEpfoApplication,
  handleInitiatePayment,
  handleVerifyPayment,
  handleDownloadAcknowledgement,
  handleCalculatePf,
  handleAssistanceRequest,
  getEmployeeDashboard,
  adminGetEpfoApplications,
  adminUpdateApplicationStatus,
  adminGetPfContributions,
  adminAddPfContribution,
  adminGetEpfoStats,
  adminExportEpfoCsv,
} from "./modules/epfo/epfo.controller.js";
import {
  handleDownloadReceiptPdf,
  handleVerifyReceipt,
  adminGetReceipts,
  adminResendReceipt,
} from "./modules/receipt/receipt.controller.js";
import { createAndSendPaymentReceipt } from "./modules/receipt/receipt.service.js";
import {
  adminGetDonationOverview,
  adminGetDonationsList,
  adminGetDonationDetails,
} from "./modules/donation/donation.controller.js";
import {
  initiateWelfareContribution,
  verifyWelfareContribution,
  handleWelfareRazorpayWebhook,
  getWelfareContributionStatus,
  submitUanAssistance,
  getUanAssistanceStatus,
  adminGetWelfareContributions,
  adminExportWelfareContributionsCsv,
  adminGetUanAssistanceRequests,
  adminUpdateUanAssistanceRequest,
  adminGetWelfareAnalytics,
} from "./modules/welfare/welfare.controller.js";
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
const readSiteCopy = async () => {
  const row = await SiteContent.findOne({ key: "site" }).lean();
  if (!row?.content) throw Object.assign(new Error("Site content has not been seeded."), { status: 503 });
  return row.content;
};
export function createApp(cfg) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet({ crossOriginResourcePolicy: { policy: "same-origin" } }));
  const devOrigins = cfg.production
    ? []
    : [
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:5000",
        "http://localhost:5000",
        "http://127.0.0.1:3000",
        "http://localhost:3000",
        "http://127.0.0.1:4173",
        "http://localhost:4173",
        "http://127.0.0.1:5001",
        "http://localhost:5001",
      ];
  const allowedOrigins = [
    ...(cfg.clientOrigins || [cfg.origin]),
    ...devOrigins,
  ].map((o) => (o ? o.trim().replace(/\/$/, "").toLowerCase() : "")).filter(Boolean);
  const isPrivateOrLoopbackHost = (hostname) => {
    if (!hostname) return false;
    const clean = hostname.replace(/^\[|\]$/g, "").toLowerCase();
    return (
      clean === "localhost" ||
      clean === "127.0.0.1" ||
      clean === "0.0.0.0" ||
      clean === "::1" ||
      clean.endsWith(".local") ||
      /^127\.\d+\.\d+\.\d+$/.test(clean) ||
      /^10\.\d+\.\d+\.\d+$/.test(clean) ||
      /^192\.168\.\d+\.\d+$/.test(clean) ||
      /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(clean)
    );
  };
  const isOriginAllowed = (requestOrigin, reqHost = null) => {
    if (!requestOrigin) return true;
    if (requestOrigin === "null") return !cfg.production;
    const cleanOrigin = requestOrigin.trim().replace(/\/$/, "").toLowerCase();
    if (allowedOrigins.includes(cleanOrigin)) return true;
    try {
      const url = new URL(requestOrigin);
      // Loopback/localhost and private RFC1918 IPs on ANY port are allowed only in non-production
      if (!cfg.production && isPrivateOrLoopbackHost(url.hostname)) {
        return true;
      }
      if (reqHost) {
        const cleanHost = reqHost.split(":")[0].toLowerCase();
        const urlHost = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
        if (urlHost === cleanHost) return true;
        if (!cfg.production && isPrivateOrLoopbackHost(cleanHost) && isPrivateOrLoopbackHost(urlHost)) {
          return true;
        }
      }
    } catch {}
    return false;
  };
  app.use(cors({
    origin: (requestOrigin, callback) => callback(null, isOriginAllowed(requestOrigin)),
    credentials: true,
  }));
  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60000,
      limit: cfg.rateLimitMax || 300,
      standardHeaders: "draft-7",
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: "100kb" }), cookieParser(), mongoSanitize());
  // High-performance gzip response compression for payloads >= 1KB
  app.use((req, res, next) => {
    const enc = req.headers["accept-encoding"] || "";
    if (!enc.includes("gzip") || req.method === "HEAD") return next();
    const originalSend = res.send;
    res.send = function (body) {
      if (res.headersSent || !body) return originalSend.call(this, body);
      const isBuffer = Buffer.isBuffer(body);
      const isString = typeof body === "string";
      if (!isBuffer && !isString) return originalSend.call(this, body);
      const buf = isBuffer ? body : Buffer.from(body);
      if (buf.length < 1024) return originalSend.call(this, body);
      const contentType = res.getHeader("content-type") || "";
      if (!/(?:json|text|javascript|css|html|xml|svg)/i.test(String(contentType))) {
        return originalSend.call(this, body);
      }
      zlib.gzip(buf, (err, compressed) => {
        if (err) return originalSend.call(res, body);
        res.removeHeader("content-length");
        res.setHeader("Content-Encoding", "gzip");
        res.setHeader("Vary", "Accept-Encoding");
        originalSend.call(res, compressed);
      });
    };
    next();
  });
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.headers.origin &&
      !isOriginAllowed(req.headers.origin, req.headers.host)
    )
      return res.status(403).json({ message: "Origin not allowed." });
    next();
  });
  const auth = authMiddleware(cfg);
  const authLimit = rateLimit({
    windowMs: 15 * 60000,
    limit: !cfg.production && cfg.rateLimitMax ? cfg.rateLimitMax : 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });
  const submissionLimit = rateLimit({
    windowMs: 60 * 60000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });
  app.get("/api/health", (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
      success: connected,
      status: connected ? "healthy" : "degraded",
      database: connected ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
      service: "agni-backend",
      version: "1.0.0",
    });
  });

  // Fast in-memory cache for high-traffic site-content and calendar APIs
  let siteContentCache = { data: null, expiresAt: 0 };
  let calendarSettingsCache = { data: null, expiresAt: 0 };

  app.get("/api/site-content", wrap(async (_req, res) => {
    const now = Date.now();
    if (siteContentCache.data && now < siteContentCache.expiresAt) {
      res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
      return res.json(siteContentCache.data);
    }
    const content = await SiteContent.findOne({ key: "site" }).lean();
    if (!content) return res.status(503).json({ message: "Site content has not been seeded yet." });
    const payload = { content: content.content, updatedAt: content.updatedAt };
    siteContentCache = { data: payload, expiresAt: now + 30000 };
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    res.json(payload);
  }));

  const getCalendarSettings = async () => {
    const now = Date.now();
    if (calendarSettingsCache.data && now < calendarSettingsCache.expiresAt) {
      return calendarSettingsCache.data;
    }
    try {
      const row = await SiteContent.findOne({ key: "calendar_settings" }).lean();
      const settings = row?.content || {
        enableFestiveBanner: true,
        enableSeasonalAccents: true,
        overrideFestivalId: "auto",
        customMessage: "",
        customDates: {}
      };
      calendarSettingsCache = { data: settings, expiresAt: now + 60000 };
      return settings;
    } catch (_err) {
      return {
        enableFestiveBanner: true,
        enableSeasonalAccents: true,
        overrideFestivalId: "auto",
        customMessage: "",
        customDates: {}
      };
    }
  };

  app.get("/api/calendar/status", wrap(async (_req, res) => {
    const settings = await getCalendarSettings();
    const overview = getCalendarOverview(new Date(), settings);
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    res.json(overview);
  }));

  app.get("/api/calendar/upcoming", wrap(async (req, res) => {
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 6));
    const settings = await getCalendarSettings();
    const upcoming = getUpcomingFestivals(new Date(), limit, settings);
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    res.json({ upcoming, count: upcoming.length });
  }));
  const aiAssistantLimiter = rateLimit({
    windowMs: 15 * 60000,
    limit: 200,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });

  app.post("/api/ai/assistant", aiAssistantLimiter, wrap(async (req, res) => {
    let payload = req.body;
    if (typeof payload === "string") {
      try { payload = JSON.parse(payload); } catch (_) { payload = { message: payload }; }
    }
    const message = payload?.message || payload?.query || payload?.text || payload?.prompt || "";
    const result = await answerNgoInquiry({ message, history: payload?.history });
    res.json(result);
  }));
  app.get("/api/files/:id", wrap(async (req, res, next) => {
    const fileId = req.params.id.replace(/\.[a-zA-Z0-9]+$/, "");
    const info = await getFileInfo(fileId);
    if (!info) return res.status(404).json({ message: "File not found." });
    if (info.bucketName === "privateFiles") return auth(req, res, () => {
      const id = fileId;
      const ownsFile = async () => {
        if (req.user.role === "admin") return true;
        const [account, cadet, internship, application] = await Promise.all([
          User.exists({ _id: req.user._id, $or: ["photo", "cv", "membershipProof", "memberSignature", "supportingDocument", "workSample"].map((field) => ({ [`${field}.fileId`]: id })) }),
          Cadet.exists({ user: req.user._id, recordKind: "cadetEnrollment", $or: ["photo", "qualificationProof", "guardianSignature", "cadetSignature"].map((field) => ({ [`${field}.fileId`]: id })) }),
          Internship.exists({ email: req.user.email, "cv.fileId": id }),
          RegistrationApplication.exists({ recordKind: "formRegistration", "attachments.fileId": id, $or: [{ "data.email": req.user.email }, { "data.memberEmail": req.user.email }] }),
        ]);
        return Boolean(account || cadet || internship || application);
      };
      ownsFile().then((allowed) => allowed ? pipeGridFile(info, res) : res.status(403).json({ message: "Access denied." })).catch(next);
    });
    pipeGridFile(info, res);
  }));
  app.post(
    "/api/auth/register",
    authLimit,
    upload.fields([
      { name: "photo", maxCount: 1 }, { name: "cv", maxCount: 1 },
      { name: "membershipProof", maxCount: 1 }, { name: "memberSignature", maxCount: 1 },
      { name: "supportingDocument", maxCount: 1 }, { name: "workSample", maxCount: 1 },
    ]),
    wrap((req, res) => registerAccount(req, res, cfg)),
  );
  for (const [route, role] of [
    ["login", "member"],
    ["admin-login", "admin"],
  ])
    app.post(
      `/api/auth/${route}`,
      authLimit,
      wrap(async (req, res) => {
        const data = loginSchema.parse(req.body);
        const user = await User.findOne({
          $or: [
            { username: data.username },
            { email: data.username },
          ],
        }).select("+passwordHash");
        if (
          !user ||
          user.role !== role ||
          !(await bcrypt.compare(data.password, user.passwordHash))
        )
          return res
            .status(401)
            .json({ message: "Username or password is incorrect." });
        if (role === "member" && user.status === "rejected")
          return res.status(403).json({ message: "This registration was declined. Please contact Agni Rural Welfare Society for assistance." });
        res.json(await issueSession(user, res, cfg, data.remember === true));
      }),
    );
  app.post(
    "/api/auth/refresh",
    authLimit,
    wrap(async (req, res) => {
      const token = req.cookies.agni_refresh;
      if (!token) return res.status(401).json({ message: "Please sign in." });
      const session = await Session.findOneAndDelete({
        tokenHash: hashToken(token),
        expiresAt: { $gt: new Date() },
      });
      if (!session) {
        clearSessionCookie(res, cfg);
        return res.status(401).json({ message: "Please sign in again." });
      }
      const user = await User.findById(session.user);
      if (!user) {
        clearSessionCookie(res, cfg);
        return res.status(401).json({ message: "Please sign in again." });
      }
      res.json(await issueSession(user, res, cfg, session.remember));
    }),
  );
  app.post(
    "/api/auth/logout",
    wrap(async (req, res) => {
      if (req.cookies.agni_refresh)
        await Session.deleteOne({
          tokenHash: hashToken(req.cookies.agni_refresh),
        });
      clearSessionCookie(res, cfg);
      res.status(204).end();
    }),
  );

  // Dedicated rate limiter for forgot password requests (prevents abuse)
  const forgotPasswordLimit = rateLimit({
    windowMs: 15 * 60000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many password reset requests. Please try again after 15 minutes." },
  });

  app.post(
    "/api/auth/forgot-password",
    forgotPasswordLimit,
    wrap(async (req, res) => {
      const data = forgotPasswordSchema.parse(req.body);
      const email = data.email.toLowerCase();

      // Look up user by registered email
      const user = await User.findOne({ email });

      // Always return generic response to prevent email enumeration attacks
      const genericResponse = {
        success: true,
        message: "If an account exists with this email address, password reset instructions have been sent.",
      };

      if (!user) {
        return res.json(genericResponse);
      }

      // Invalidate any existing unused reset tokens for this user
      await PasswordReset.updateMany(
        { userId: user._id, used: false },
        { used: true, usedAt: new Date() }
      );

      // Generate cryptographically secure random 32-byte token (64 hex characters)
      const rawToken = randomBytes(32).toString("hex");
      const tokenHash = hashToken(rawToken);
      const expiresInMinutes = 20;
      const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

      // Store hashed token in database (raw token is never stored in DB)
      await PasswordReset.create({
        userId: user._id,
        email: user.email,
        tokenHash,
        expiresAt,
        used: false,
        ip: req.ip || "",
        userAgent: (req.headers["user-agent"] || "").slice(0, 300),
      });

      // Construct reset URL using configured trusted frontend URL
      const frontendUrl = (process.env.FRONTEND_URL || cfg.origin || "http://localhost:5173").replace(/\/$/, "");
      const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

      // Dispatch password reset email
      try {
        await sendPasswordResetEmail({
          to: user.email,
          name: user.fullName || user.username || "Member",
          resetUrl,
          expiresInMinutes,
        });
      } catch (err) {
        console.error("[AUTH] Failed to send password reset email:", err.message);
      }

      res.json(genericResponse);
    }),
  );

  app.get(
    "/api/auth/verify-reset-token/:token",
    wrap(async (req, res) => {
      const { token } = req.params;
      if (!token || typeof token !== "string" || token.length < 32 || token.length > 128) {
        return res.status(400).json({ valid: false, message: "Invalid password reset token format." });
      }

      const tokenHash = hashToken(token.trim());
      const resetDoc = await PasswordReset.findOne({
        tokenHash,
        used: false,
        expiresAt: { $gt: new Date() },
      });

      if (!resetDoc) {
        return res.status(400).json({
          valid: false,
          message: "This password reset link is invalid, expired, or has already been used.",
        });
      }

      res.json({ valid: true });
    }),
  );

  app.post(
    "/api/auth/reset-password",
    authLimit,
    wrap(async (req, res) => {
      const data = resetPasswordSchema.parse(req.body);
      const tokenHash = hashToken(data.token.trim());

      const resetDoc = await PasswordReset.findOne({
        tokenHash,
        used: false,
        expiresAt: { $gt: new Date() },
      });

      if (!resetDoc) {
        return res.status(400).json({
          success: false,
          message: "This password reset link is invalid, expired, or has already been used. Please request a new link.",
        });
      }

      const user = await User.findById(resetDoc.userId);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: "The account associated with this reset link no longer exists.",
        });
      }

      // Hash the new password with bcrypt (12 rounds)
      const passwordHash = await bcrypt.hash(data.password, 12);
      user.passwordHash = passwordHash;
      await user.save();

      // Mark this token as used
      resetDoc.used = true;
      resetDoc.usedAt = new Date();
      await resetDoc.save();

      // Invalidate all remaining reset tokens for this user
      await PasswordReset.updateMany(
        { userId: user._id, used: false },
        { used: true, usedAt: new Date() }
      );

      // Invalidate existing sessions
      await Session.deleteMany({ user: user._id });
      clearSessionCookie(res, cfg);

      res.json({
        success: true,
        message: "Your password has been successfully reset. You may now log in with your new password.",
      });
    }),
  );

  app.get("/api/auth/me", auth, (req, res) =>
    res.json({ user: publicUser(req.user) }),
  );
  app.get("/api/members/photo", auth, wrap(async (req, res) => {
    if (!req.user.photo)
      return res.status(404).json({ message: "No photo uploaded." });
    const info = await getFileInfo(req.user.photo.fileId);
    if (!info || info.bucketName !== "privateFiles") return res.status(404).json({ message: "No photo uploaded." });
    return pipeGridFile(info, res);
  }));
  app.get(
    "/api/members/id-card",
    auth,
    wrap(async (req, res) => {
      if (req.user.role !== "admin" && req.user.status && req.user.status !== "approved")
        return res.status(403).json({ message: "Your identity card will be available after administrator approval." });
      await sendIdCard(res, { ...req.user.toObject(), photoBuffer: await getFileBuffer(req.user.photo) }, cfg, await readSiteCopy());
    }),
  );
  async function findVerifiedRecord(rawId) {
    if (!rawId || typeof rawId !== "string") return null;
    const cleanId = decodeURIComponent(rawId).trim();
    const escapeRegex = (s) => String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const idRegex = new RegExp(`^${escapeRegex(cleanId)}$`, "i");
    const isObjectId = mongoose.isValidObjectId(cleanId);

    const idOr = [
      { registrationNumber: idRegex },
      { registrationId: idRegex },
      { memberId: idRegex },
      ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(cleanId) }] : []),
    ];

    // 1. User (Members & Registered Users)
    const user = await User.findOne({ $or: idOr }).lean();
    if (user && (["approved", "accepted"].includes(user.status) || user.idCardFileId)) {
      const regId = user.registrationNumber || user.memberId || user.registrationId || cleanId;
      const cat = getApplicationCategory("accounts", user);
      return {
        item: user,
        source: "accounts",
        fullName: user.fullName || "Valued Member",
        memberId: regId,
        registrationNumber: regId,
        registrationId: regId,
        category: cat,
        designation: cat,
        type: user.registrationType || cat,
        rank: user.rank || user.position || cat,
        institution: user.troopNo || user.institution || user.registrationDetails?.institution || "ARWS Center",
        guardian: user.guardian || user.fatherName || user.registrationDetails?.guardian || "—",
        address: resolveFullAddress(user),
        bloodGroup: user.bloodGroup || user.registrationDetails?.bloodGroup || "—",
        dob: user.dob || user.registrationDetails?.dob,
        nationality: user.citizenship || user.nationality || "Indian",
        enrollmentDate: user.enrollmentDate || user.approvedAt || user.createdAt,
        approvedAt: user.approvedAt || user.createdAt,
        validFrom: user.validFrom,
        validUntil: user.validUntil || "Permanent",
        photoFileId: user.photo?.fileId,
        idCardFileId: user.idCardFileId,
        status: "Verified",
      };
    }

    // 2. Cadet
    const cadet = await Cadet.findOne({ $or: idOr }).lean();
    if (cadet && (["approved", "accepted"].includes(cadet.status) || cadet.idCardFileId)) {
      const regId = cadet.registrationNumber || cadet.registrationId || cleanId;
      const cat = "CADET";
      return {
        item: cadet,
        source: "cadets",
        fullName: cadet.fullName || "Cadet",
        memberId: regId,
        registrationNumber: regId,
        registrationId: regId,
        category: cat,
        designation: cat,
        type: "Cadet",
        rank: cadet.rank || "Cadet",
        institution: cadet.troopNo || cadet.institution || cadet.school || "ARWS Battalion",
        guardian: cadet.guardian || cadet.fatherName || "—",
        address: resolveFullAddress(cadet),
        bloodGroup: cadet.bloodGroup || "—",
        dob: cadet.dob,
        nationality: cadet.citizenship || cadet.nationality || "Indian",
        enrollmentDate: cadet.enrollmentDate || cadet.approvedAt || cadet.createdAt,
        approvedAt: cadet.approvedAt || cadet.createdAt,
        validFrom: cadet.validFrom,
        validUntil: cadet.validUntil || "Permanent",
        photoFileId: cadet.photo?.fileId,
        idCardFileId: cadet.idCardFileId,
        status: "Verified",
      };
    }

    // 3. Internship (Interns & Alumni)
    const internship = await Internship.findOne({ $or: idOr }).lean();
    if (internship && (["approved", "accepted"].includes(internship.status) || internship.idCardFileId)) {
      const regId = internship.registrationNumber || internship.registrationId || cleanId;
      const cat = getApplicationCategory("internships", internship);
      return {
        item: internship,
        source: "internships",
        fullName: internship.fullName || "Intern / Alumni Member",
        memberId: regId,
        registrationNumber: regId,
        registrationId: regId,
        category: cat,
        designation: cat,
        type: internship.type || cat,
        rank: internship.position || cat,
        institution: internship.collegeUniversity || internship.institution || "ARWS Center",
        guardian: internship.guardian || internship.fatherName || "—",
        address: resolveFullAddress(internship),
        bloodGroup: internship.bloodGroup || "—",
        dob: internship.dob,
        nationality: internship.citizenship || internship.nationality || "Indian",
        enrollmentDate: internship.approvedAt || internship.createdAt,
        approvedAt: internship.approvedAt || internship.createdAt,
        validFrom: internship.validFrom,
        validUntil: internship.validUntil || "Permanent",
        photoFileId: null,
        idCardFileId: internship.idCardFileId,
        status: "Verified",
      };
    }

    // 4. RegistrationApplication (Generic Form Registrations)
    const appRecord = await RegistrationApplication.findOne({ $or: idOr }).lean();
    if (appRecord && (["approved", "accepted"].includes(appRecord.status) || appRecord.idCardFileId)) {
      const regId = appRecord.registrationNumber || appRecord.registrationId || cleanId;
      const cat = getApplicationCategory("submissions", appRecord);
      const name = appRecord.data?.fullName || appRecord.data?.memberName || appRecord.data?.cadetName || "Verified Member";
      const photoAtt = (appRecord.attachments || []).find((f) => f.mimetype?.startsWith("image/") || /photo/i.test(f.name || ""));
      return {
        item: appRecord,
        source: "submissions",
        fullName: name,
        memberId: regId,
        registrationNumber: regId,
        registrationId: regId,
        category: cat,
        designation: cat,
        type: appRecord.type || cat,
        rank: appRecord.data?.rank || appRecord.data?.position || cat,
        institution: appRecord.data?.institution || appRecord.data?.troopNo || appRecord.data?.school || "ARWS Center",
        guardian: appRecord.data?.guardian || appRecord.data?.fatherName || "—",
        address: resolveFullAddress(appRecord),
        bloodGroup: appRecord.data?.bloodGroup || "—",
        dob: appRecord.data?.dob,
        nationality: appRecord.data?.citizenship || appRecord.data?.nationality || "Indian",
        enrollmentDate: appRecord.approvedAt || appRecord.createdAt,
        approvedAt: appRecord.approvedAt || appRecord.createdAt,
        validFrom: appRecord.validFrom,
        validUntil: appRecord.validUntil || "Permanent",
        photoFileId: photoAtt?.fileId || null,
        idCardFileId: appRecord.idCardFileId,
        status: "Verified",
      };
    }

    return null;
  }

  app.get(
    "/api/verify/:id",
    wrap(async (req, res) => {
      const record = await findVerifiedRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ message: "Record not found or not yet approved." });
      }

      const photoUrl = record.photoFileId ? `/api/files/${record.photoFileId}` : null;

      const cardRecord = {
        fullName: record.fullName,
        registrationNumber: record.registrationNumber,
        registrationId: record.registrationId,
        memberId: record.memberId,
        category: record.category,
        type: record.type,
        rank: record.rank,
        institution: record.institution,
        guardian: record.guardian,
        address: record.address,
        bloodGroup: record.bloodGroup,
        dob: record.dob,
        nationality: record.nationality,
        enrollmentDate: record.enrollmentDate,
        approvedAt: record.approvedAt,
        validFrom: record.validFrom,
        validUntil: record.validUntil,
        photoUrl,
        photoFileId: record.photoFileId,
      };

      return res.json({
        fullName: record.fullName,
        memberId: record.registrationNumber || record.memberId || record.registrationId,
        registrationNumber: record.registrationNumber || record.memberId || record.registrationId,
        registrationId: record.registrationNumber || record.memberId || record.registrationId,
        category: record.category,
        type: record.type,
        designation: record.designation,
        rank: record.rank,
        institution: record.institution,
        guardian: record.guardian,
        bloodGroup: record.bloodGroup,
        dob: record.dob,
        enrollmentDate: record.enrollmentDate || record.approvedAt,
        approvedAt: record.approvedAt,
        validFrom: record.validFrom,
        validUntil: record.validUntil,
        status: "Verified",
        valid: true,
        photoUrl,
        cardRecord,
        downloadUrl: `/api/verify/${encodeURIComponent(record.registrationNumber || record.memberId || req.params.id)}/download`,
      });
    }),
  );

  app.get(
    "/api/verify/:id/download",
    wrap(async (req, res) => {
      const record = await findVerifiedRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ message: "Identity card record not found." });
      }

      const siteCopy = await readSiteCopy().catch(() => ({
        brand: { name: "Agni Rural Welfare Society", motto: "Bravery, Unity & Discipline" },
      }));

      let photoBuffer = null;
      if (record.photoFileId) {
        try { photoBuffer = await getFileBuffer({ fileId: record.photoFileId }); } catch {}
      }

      // If existing PDF file is stored in GridFS
      if (record.idCardFileId) {
        try {
          const storedBuf = await getFileBuffer({ fileId: record.idCardFileId, bucket: "privateFiles" });
          if (storedBuf && storedBuf.length) {
            const filename = `AGNI-${(record.category || "CARD").slice(0, 3)}-${record.registrationNumber || "ID"}.pdf`;
            res.set({
              "Content-Type": "application/pdf",
              "Content-Disposition": `attachment; filename="${filename}"`,
              "Content-Length": String(storedBuf.length),
              "Cache-Control": "public, max-age=3600",
            });
            return res.send(storedBuf);
          }
        } catch {}
      }

      // Generate high-resolution PDF on the fly
      await sendIdCard(
        res,
        {
          ...(record.item?.toObject ? record.item.toObject() : record.item || {}),
          ...record,
          photoBuffer,
        },
        cfg,
        siteCopy
      );
    }),
  );

  app.get(
    "/api/verify/:id/qr",
    wrap(async (req, res) => {
      const id = req.params.id;
      const host = req.get("host") || "127.0.0.1:5173";
      const protocol = req.protocol === "https" || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
      const origin = cfg?.origin || process.env.CLIENT_ORIGIN || `${protocol}://${host}`;
      const qrUrl = `${origin}/verify/${encodeURIComponent(id)}`;
      const qrBuffer = await QRCode.toBuffer(qrUrl, { width: 280, margin: 1, color: { dark: "#17231f", light: "#fffafc" } });
      res.set({ "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" });
      res.send(qrBuffer);
    }),
  );
  app.post(
    "/api/cadets",
    auth,
    submissionLimit,
    upload.fields([
      { name: "photo", maxCount: 1 },
      { name: "qualificationProof", maxCount: 1 },
      { name: "guardianSignature", maxCount: 1 },
      { name: "cadetSignature", maxCount: 1 },
    ]),
    wrap(async (req, res) => {
      const data = cadetSchema.parse(req.body);
      if (!req.files?.photo?.[0])
        return res
          .status(400)
          .json({ message: "Upload a passport photo." });
      const photo = await saveUpload(req.files.photo[0], "photos");
      const saved = [photo];
      let item;
      try {
        const qualificationProof = await saveUpload(req.files?.qualificationProof?.[0], "cv"); saved.push(qualificationProof);
        const guardianSignature = await saveUpload(req.files?.guardianSignature?.[0], "photos"); saved.push(guardianSignature);
        const cadetSignature = await saveUpload(req.files?.cadetSignature?.[0], "photos"); saved.push(cadetSignature);
        item = await Cadet.create({ ...data, recordKind: "cadetEnrollment", photo, qualificationProof, guardianSignature, cadetSignature, user: req.user._id });
      } catch (error) {
        await Promise.all(saved.map((file) => removeUpload(file)));
        throw error;
      }
      res
        .status(201)
        .json({
          registrationId: item.registrationId,
          status: item.status,
          submittedAt: item.createdAt,
          createdAt: item.createdAt,
          category: "CADET",
          registrationType: "CADET",
        });
    }),
  );
  app.get(
    "/api/cadets/:id/id-card",
    auth,
    wrap(async (req, res) => {
      const item = await Cadet.findOne({ registrationId: req.params.id, recordKind: "cadetEnrollment" });
      if (!item) return res.status(404).json({ message: "Record not found" });
      if (req.user.role !== "admin" && item.status !== "approved")
        return res.status(403).json({ message: "The cadet identity card will be available after administrator approval." });
      if (item.user.toString() !== req.user.id && req.user.role !== "admin")
        return res.status(403).json({ message: "Access denied" });
      await sendIdCard(res, { ...item.toObject(), photoBuffer: await getFileBuffer(item.photo) }, cfg, await readSiteCopy(), true);
    }),
  );
  app.get(
    "/api/cadets/mine",
    auth,
    wrap(async (req, res) =>
      res.json(
        await Cadet.find({ user: req.user._id, recordKind: "cadetEnrollment" })
          .select("registrationId status createdAt")
          .sort({ createdAt: -1 }),
      ),
    ),
  );
  app.post(
    "/api/internships",
    submissionLimit,
    upload.single("cv"),
    wrap(async (req, res) => {
      const data = internshipSchema.parse(req.body);
      if (!req.file)
        return res.status(400).json({ message: "Upload your CV." });
      const cv = await saveUpload(req.file, "cv");
      try {
        const item = await Internship.create({ ...data, cv });
        res
          .status(201)
          .json({
            registrationId: item.registrationId,
            status: item.status,
            submittedAt: item.createdAt,
            createdAt: item.createdAt,
            category: "ALUMNI & INTERN",
            registrationType: "ALUMNI & INTERN",
          });
      } catch (e) {
        await removeUpload(cv);
        throw e;
      }
    }),
  );
  app.post(
    "/api/registration-applications",
    submissionLimit,
    upload.array("attachments", 6),
    wrap((req, res) => submitRegistrationApplication(req, res, cfg)),
  );
  app.post(
    "/api/pledges",
    submissionLimit,
    wrap(async (req, res) => {
      const data = pledgeSchema.parse(req.body);
      const item = await Pledge.create(data);
      res.status(201).json({
        reference: item.reference,
        message: "Payment processing is unavailable; your pledge was recorded without charge.",
      });
    }),
  );
  app.post(
    "/api/contact",
    submissionLimit,
    wrap(async (req, res) => {
      const { fullName, email, phone, category, subject, message, rating } = req.body || {};
      if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
        return res.status(400).json({ message: "Full name is required." });
      }
      if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ message: "A valid email address is required." });
      }
      if (!message || typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ message: "Message content is required." });
      }
      const isFeedback = category === "feedback" || /feedback/i.test(subject || "");
      const item = await ContactMessage.create({
        fullName: fullName.trim().slice(0, 100),
        email: email.trim().toLowerCase().slice(0, 254),
        phone: typeof phone === "string" ? phone.trim().slice(0, 30) : "",
        category: isFeedback ? "feedback" : (["enquiry", "volunteer", "general"].includes(category) ? category : "contact"),
        subject: typeof subject === "string" ? subject.trim().slice(0, 200) : (isFeedback ? "User Feedback" : "General Message"),
        message: message.trim().slice(0, 5000),
        rating: Number(rating) >= 1 && Number(rating) <= 5 ? Number(rating) : undefined,
      });

      const responseHeading = isFeedback ? "Your Voice Matters!" : "Message Received Successfully!";
      const responseMessage = isFeedback
        ? "Thank you for sharing your valuable feedback. We appreciate your contribution to improving our organization."
        : "Thank you for reaching out to AGNI Rural Welfare Society. Our team appreciates your message and will get back to you if a response is required.";

      res.status(201).json({
        success: true,
        reference: item.reference,
        heading: responseHeading,
        message: responseMessage,
      });
    }),
  );
  app.get(
    "/api/gallery",
    wrap(async (_req, res) =>
      res.json(await Gallery.find().sort({ order: 1, createdAt: 1 })),
    ),
  );

  // EPFO & Employee PF Management Routes — Protected by Server-Side Admin Authorization
  app.use("/api/epfo", auth, adminOnly);
  app.post(
    "/api/epfo/apply",
    upload.array("documents", 5),
    wrap((req, res) => submitEpfoApplication(req, res, cfg))
  );
  app.post("/api/epfo/payment/initiate", wrap(handleInitiatePayment));
  app.post("/api/epfo/payment/verify", wrap((req, res) => handleVerifyPayment(req, res, cfg)));
  app.post("/api/epfo/calculate", wrap(handleCalculatePf));
  app.post("/api/epfo/assistance", wrap(handleAssistanceRequest));
  app.get("/api/epfo/applications/:id/acknowledgement", wrap((req, res) => handleDownloadAcknowledgement(req, res, cfg)));
  app.get("/api/epfo/dashboard/mine", wrap(getEmployeeDashboard));

  // Public Payment Receipt Routes
  app.get("/api/receipts/:receiptNumber/download", wrap((req, res) => handleDownloadReceiptPdf(req, res, cfg)));
  app.get("/api/receipts/verify/:receiptNumber", wrap(handleVerifyReceipt));
  app.get("/api/receipts/:receiptNumber", wrap(handleVerifyReceipt));

  // Razorpay Donation & Membership Initiation (Pending until real Razorpay verification)
  app.post(
    "/api/donations/initiate",
    submissionLimit,
    wrap(async (req, res) => {
      const {
        amount,
        fullName,
        email,
        phone,
        purpose,
        kind,
        membershipType,
        membershipSubType,
        panNumber,
        address,
        dob,
        city,
        state,
        pinCode,
        occupation,
        membershipCategory,
        patronCategory,
        preferredStartDate,
        preferredContributionDate,
        message,
        consent,
        idempotencyKey,
      } = req.body || {};

      const validAmount = Number(amount);
      if (Number.isNaN(validAmount) || validAmount <= 0) {
        return res.status(400).json({ message: "Please provide a valid amount greater than zero." });
      }
      if (validAmount > 1000000) {
        return res.status(400).json({ message: "Contribution exceeds maximum online transaction limit of ₹10,00,000." });
      }
      if (!fullName || !String(fullName).trim()) {
        return res.status(400).json({ message: "Full Name is required." });
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
        return res.status(400).json({ message: "A valid email address is required." });
      }

      const cleanSubType = String(membershipSubType || (kind === "Membership" ? membershipType || "society-membership" : "one-time"));
      if (cleanSubType === "society-membership") {
        if (!phone || String(phone).replace(/\D/g, "").length < 10) {
          return res.status(400).json({ message: "Valid 10-digit mobile number is required for Society Membership." });
        }
        if (!address || !String(address).trim() || !city || !String(city).trim() || !state || !String(state).trim()) {
          return res.status(400).json({ message: "Residential Address, City, and State are required for Society Membership." });
        }
        if (!pinCode || !/^\d{6}$/.test(String(pinCode).trim())) {
          return res.status(400).json({ message: "A valid 6-digit PIN Code is required for Society Membership." });
        }
      } else if (cleanSubType === "monthly-support") {
        if (!phone || String(phone).replace(/\D/g, "").length < 10) {
          return res.status(400).json({ message: "Valid 10-digit mobile number is required for Monthly Membership Support." });
        }
        if (!address || !String(address).trim()) {
          return res.status(400).json({ message: "Residential Address is required for Monthly Membership Support." });
        }
      } else if (cleanSubType === "annual-patron") {
        if (!phone || String(phone).replace(/\D/g, "").length < 10) {
          return res.status(400).json({ message: "Valid 10-digit mobile number is required for Annual Society Patron." });
        }
        if (!address || !String(address).trim()) {
          return res.status(400).json({ message: "Residential Address is required for Annual Society Patron." });
        }
      }

      const cleanEmail = String(email).trim().toLowerCase();
      const cleanIdempotency = String(idempotencyKey || req.get("Idempotency-Key") || "").trim().slice(0, 120);
      const isPlaceholder = (v) => !v || /(?:your_|placeholder|example|replace|changeme|<[^>]+>)/i.test(String(v));
      const rzpKeyId = String(process.env.RAZORPAY_KEY_ID || cfg.razorpayKeyId || "").trim();
      const rzpKeySecret = String(process.env.RAZORPAY_KEY_SECRET || cfg.razorpayKeySecret || "").trim();
      const hasRazorpayKeys = !isPlaceholder(rzpKeyId) && !isPlaceholder(rzpKeySecret);

      if (cleanIdempotency) {
        const existing = await Pledge.findOne({
          idempotencyKey: cleanIdempotency,
          email: cleanEmail,
          amount: parseFloat(validAmount.toFixed(2)),
          verified: false,
        }).lean();
        if (existing) {
          return res.status(200).json({
            success: true,
            reused: true,
            reference: existing.reference,
            amount: Number(existing.amount).toFixed(2),
            purpose: existing.purpose,
            kind: existing.kind,
            membershipSubType: existing.membershipSubType || cleanSubType,
            paymentStatus: existing.paymentStatus || "Pending",
            razorpayConfigured: Boolean(hasRazorpayKeys && existing.razorpayOrderId),
            gateway: {
              provider: hasRazorpayKeys ? "razorpay" : "razorpay_pending",
              configured: Boolean(hasRazorpayKeys && existing.razorpayOrderId),
              keyId: hasRazorpayKeys ? rzpKeyId : null,
              orderId: hasRazorpayKeys ? existing.razorpayOrderId || null : null,
              amountPaise: Math.round(Number(existing.amount) * 100),
              currency: "INR",
            },
            message: hasRazorpayKeys
              ? "Razorpay order ready. Complete payment via Razorpay Checkout."
              : "Razorpay payment integration is currently being configured. Your contribution details have been saved, but payment has not been completed.",
          });
        }
      }

      const year = new Date().getFullYear();
      const reference = `AGNI-DON-${year}-${randomUUID().slice(0, 6).toUpperCase()}`;
      const amountPaise = Math.round(validAmount * 100);
      let razorpayOrderId = "";

      if (hasRazorpayKeys) {
        const authToken = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString("base64");
        const orderResp = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: `Basic ${authToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: "INR",
            receipt: reference,
            notes: {
              kind: kind === "Membership" ? "Membership" : "Donate",
              membershipSubType: cleanSubType,
              purpose: String(purpose || "Donation"),
            },
          }),
        });
        const orderPayload = await orderResp.json().catch(() => ({}));
        if (!orderResp.ok || !orderPayload?.id) {
          return res.status(502).json({
            message: orderPayload?.error?.description || "Unable to create Razorpay order.",
          });
        }
        razorpayOrderId = orderPayload.id;
      }

      const validMType = ["general", "monthly", "yearly", "patron"].includes(membershipType)
        ? membershipType
        : cleanSubType === "monthly-support"
          ? "monthly"
          : cleanSubType === "annual-patron"
            ? "yearly"
            : "general";

      const pledge = await Pledge.create({
        reference,
        kind: kind === "Membership" ? "Membership" : "Donate",
        membershipType: kind === "Membership" ? validMType : undefined,
        membershipSubType: cleanSubType,
        amount: parseFloat(validAmount.toFixed(2)),
        fullName: String(fullName).trim(),
        email: cleanEmail,
        phone: phone ? String(phone).trim() : "",
        dob: dob ? String(dob).trim() : undefined,
        purpose: purpose || (kind === "Membership" ? "Society Membership" : "Donation for Rural Welfare"),
        panNumber: panNumber ? String(panNumber).trim().toUpperCase() : undefined,
        address: address ? String(address).trim() : undefined,
        city: city ? String(city).trim() : undefined,
        state: state ? String(state).trim() : undefined,
        pinCode: pinCode ? String(pinCode).trim() : undefined,
        occupation: occupation ? String(occupation).trim() : undefined,
        membershipCategory: membershipCategory ? String(membershipCategory).trim() : undefined,
        patronCategory: patronCategory ? String(patronCategory).trim() : undefined,
        preferredStartDate: preferredStartDate ? String(preferredStartDate).trim() : undefined,
        preferredContributionDate: preferredContributionDate ? String(preferredContributionDate).trim() : undefined,
        idempotencyKey: cleanIdempotency || undefined,
        razorpayOrderId: razorpayOrderId || undefined,
        message: message ? String(message).trim() : undefined,
        consent: consent !== false,
        verified: false,
        paymentStatus: "Pending",
        demo: false,
      });

      return res.status(200).json({
        success: true,
        reference: pledge.reference,
        amount: validAmount.toFixed(2),
        purpose: pledge.purpose,
        kind: pledge.kind,
        membershipSubType: cleanSubType,
        paymentStatus: "Pending",
        razorpayConfigured: hasRazorpayKeys,
        gateway: {
          provider: hasRazorpayKeys ? "razorpay" : "razorpay_pending",
          configured: hasRazorpayKeys,
          keyId: hasRazorpayKeys ? rzpKeyId : null,
          orderId: razorpayOrderId || null,
          amountPaise,
          currency: "INR",
        },
        message: hasRazorpayKeys
          ? "Razorpay order created. Complete payment via Razorpay Checkout."
          : "Razorpay payment integration is currently being configured. Your contribution details have been saved, but payment has not been completed.",
      });
    })
  );

  // Strict Razorpay Signature Verification for Donations & Memberships
  app.post(
    "/api/donations/verify",
    submissionLimit,
    wrap(async (req, res) => {
      const isPlaceholder = (v) => !v || /(?:your_|placeholder|example|replace|changeme|<[^>]+>)/i.test(String(v));
      const rzpKeyId = String(process.env.RAZORPAY_KEY_ID || cfg.razorpayKeyId || "").trim();
      const rzpKeySecret = String(process.env.RAZORPAY_KEY_SECRET || cfg.razorpayKeySecret || "").trim();
      const hasRazorpayKeys = !isPlaceholder(rzpKeyId) && !isPlaceholder(rzpKeySecret);

      if (!hasRazorpayKeys) {
        return res.status(503).json({
          success: false,
          paymentStatus: "Pending",
          razorpayConfigured: false,
          message: "Razorpay payment integration is currently being configured. Real payment verification is required before completing payment.",
        });
      }

      const {
        reference,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature: razorpaySignature,
      } = req.body || {};

      if (!reference || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return res.status(400).json({
          message: "Reference, Razorpay order ID, payment ID, and cryptographic signature are required for payment verification.",
        });
      }

      const pledge = await Pledge.findOne({ reference: String(reference).trim() });
      if (!pledge) {
        return res.status(404).json({ message: "Contribution record not found." });
      }
      if (pledge.razorpayOrderId && pledge.razorpayOrderId !== razorpayOrderId) {
        return res.status(400).json({ message: "Razorpay order ID mismatch." });
      }

      const expectedSig = createHmac("sha256", rzpKeySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");
      const providedBuf = Buffer.from(String(razorpaySignature).toLowerCase(), "hex");
      const expectedBuf = Buffer.from(expectedSig.toLowerCase(), "hex");
      if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
        return res.status(400).json({ message: "Invalid Razorpay payment signature." });
      }

      if (pledge.verified && pledge.receiptNumber) {
        return res.status(200).json({
          success: true,
          alreadyVerified: true,
          receiptNumber: pledge.receiptNumber,
          receiptDownloadUrl: `/api/receipts/${encodeURIComponent(pledge.receiptNumber)}/download`,
        });
      }

      const cleanPayId = String(razorpayPaymentId).trim();
      const validAmount = Number(pledge.amount);

      const receiptResult = await createAndSendPaymentReceipt({
        paymentType: "donation",
        paymentId: pledge.reference,
        transactionId: cleanPayId,
        payerName: pledge.fullName,
        payerEmail: pledge.email,
        payerPhone: pledge.phone || "",
        amount: validAmount,
        paymentPurpose: pledge.purpose || "Donation for Rural Welfare",
        paymentMethod: "Razorpay Verified Checkout",
        paymentStatus: "Payment Successful",
        paidAt: new Date(),
        verifiedAt: new Date(),
        verifiedBy: "Razorpay HMAC Signature",
        cfg,
      });

      await Pledge.updateOne(
        { _id: pledge._id },
        {
          $set: {
            verified: true,
            transactionId: cleanPayId,
            razorpayPaymentId: cleanPayId,
            razorpaySignature: String(razorpaySignature),
            receiptNumber: receiptResult.receiptNumber,
            paidAt: new Date(),
            paymentStatus: "Paid",
          },
        }
      );

      return res.status(200).json({
        success: true,
        message: "Payment verified via Razorpay signature!",
        receiptNumber: receiptResult.receiptNumber,
        emailStatus: receiptResult.emailStatus,
        receiptDownloadUrl: `/api/receipts/${encodeURIComponent(receiptResult.receiptNumber)}/download`,
        receipt: receiptResult.receipt,
      });
    })
  );

  // AGNI Employee Welfare Contribution Public Endpoints
  app.post("/api/welfare-contributions/initiate", submissionLimit, wrap((req, res) => initiateWelfareContribution(req, res, cfg)));
  app.post("/api/welfare-contributions/verify", submissionLimit, wrap((req, res) => verifyWelfareContribution(req, res, cfg)));
  app.post("/api/welfare-contributions/webhook", wrap((req, res) => handleWelfareRazorpayWebhook(req, res, cfg)));
  app.get("/api/welfare-contributions/:reference", wrap(getWelfareContributionStatus));

  // UAN Assistance Guidance Public Endpoints
  app.post("/api/uan-assistance", submissionLimit, wrap((req, res) => submitUanAssistance(req, res, cfg)));
  app.get("/api/uan-assistance/:requestId", wrap(getUanAssistanceStatus));
  app.use("/api/admin", auth, adminOnly);
  const collections = {
    cadets: Cadet,
    internships: Internship,
    pledges: Pledge,
    contacts: ContactMessage,
  };
  function getApplicationCategory(source, item) {
    if (source === "cadets") return "CADET";
    if (source === "internships") {
      const typeStr = item.type || item.registrationType || "";
      if (/alumni/i.test(typeStr)) return "ALUMNI";
      return "INTERN";
    }
    const typeStr = item.type || item.registrationType || item.category || "";
    if (/cadet/i.test(typeStr)) return "CADET";
    if (/volunteer/i.test(typeStr)) return "VOLUNTEER";
    if (/alumni/i.test(typeStr)) return "ALUMNI";
    if (/intern/i.test(typeStr)) return "INTERN";
    return "MEMBER";
  }

  async function checkUniqueRegistrationNumber(regNum, currentRecordId, applicantEmail = null) {
    if (!regNum) return true;
    const num = String(regNum).trim();
    const idStr = String(currentRecordId);
    const cleanEmail = (applicantEmail || "").trim().toLowerCase();

    const isMatchOther = (doc) => {
      if (!doc) return false;
      if (String(doc._id) === idStr) return false;
      const docEmail = (doc.email || doc.data?.email || doc.data?.memberEmail || "").trim().toLowerCase();
      if (cleanEmail && docEmail && docEmail === cleanEmail) return false;
      return true;
    };

    const [u, c, i, r] = await Promise.all([
      User.findOne({ $or: [{ memberId: num }, { registrationNumber: num }] }).select("_id email").lean(),
      Cadet.findOne({ $or: [{ registrationId: num }, { registrationNumber: num }] }).select("_id email").lean(),
      Internship.findOne({ $or: [{ registrationId: num }, { registrationNumber: num }] }).select("_id email").lean(),
      RegistrationApplication.findOne({ $or: [{ registrationId: num }, { registrationNumber: num }] }).select("_id data").lean(),
    ]);

    if (isMatchOther(u) || isMatchOther(c) || isMatchOther(i) || isMatchOther(r)) {
      return false;
    }
    return true;
  }

  async function resolveApplication(source, id) {
    let targetId = id;
    let targetSource = source;
    if (!targetId && mongoose.isValidObjectId(source)) {
      targetId = source;
      targetSource = null;
    }
    if (!mongoose.isValidObjectId(targetId)) {
      throw Object.assign(new Error("Invalid record ID."), { status: 400 });
    }

    if (targetSource) {
      const Model = {
        accounts: User,
        cadets: Cadet,
        internships: Internship,
        submissions: RegistrationApplication,
      }[targetSource];

      if (Model) {
        const doc = await Model.findById(targetId);
        if (doc) {
          if (targetSource === "cadets" && (doc.recordKind === "formRegistration" || (!doc.user && doc.data))) {
            const actualDoc = await RegistrationApplication.findById(targetId);
            if (actualDoc) return { item: actualDoc, Model: RegistrationApplication, source: "submissions", id: targetId };
          }
          return { item: doc, Model, source: targetSource, id: targetId };
        }
      }
    }

    const [subDoc, accDoc, cadDoc, intDoc] = await Promise.all([
      RegistrationApplication.findById(targetId),
      User.findById(targetId),
      Cadet.findOne({ _id: targetId, $or: [{ recordKind: "cadetEnrollment" }, { user: { $exists: true } }] }),
      Internship.findById(targetId),
    ]);

    if (subDoc) return { item: subDoc, Model: RegistrationApplication, source: "submissions", id: targetId };
    if (accDoc) return { item: accDoc, Model: User, source: "accounts", id: targetId };
    if (cadDoc) return { item: cadDoc, Model: Cadet, source: "cadets", id: targetId };
    if (intDoc) return { item: intDoc, Model: Internship, source: "internships", id: targetId };

    throw Object.assign(new Error("Applicant not found."), { status: 404 });
  }

  async function handleAcceptApplication(source, id, body = {}, cfg = {}, user = null) {
    const { item, Model, source: actualSource, id: actualId } = await resolveApplication(source, id);

    const category = getApplicationCategory(actualSource, item);
    const applicantEmail = item.email || item.data?.email || item.data?.memberEmail || "";

    // 1. Validate required fields
    const inputRegNo = (body.registrationNumber || "").trim();
    if (!inputRegNo) {
      throw Object.assign(new Error("Official Registration Number is required."), { status: 400 });
    }

    // 2. Date validation: Valid Until >= Valid From
    const validFrom = (body.validFrom || item.validFrom || "").trim();
    const validUntil = (body.validUntil || item.validUntil || "").trim();
    if (validFrom && validUntil) {
      const fromDate = new Date(validFrom);
      const untilDate = new Date(validUntil);
      if (!Number.isNaN(fromDate.valueOf()) && !Number.isNaN(untilDate.valueOf()) && untilDate < fromDate) {
        throw Object.assign(new Error("Valid Until date must be on or after Valid From date."), { status: 400 });
      }
    }

    // 3. Uniqueness check
    const isUnique = await checkUniqueRegistrationNumber(inputRegNo, actualId, applicantEmail);
    if (!isUnique) {
      throw Object.assign(new Error(`Registration Number "${inputRegNo}" is already in use by another record.`), { status: 400 });
    }

    const regId = inputRegNo;
    const approvedAt = new Date();
    const approvedBy = user?.username || user?.fullName || "admin";

    // 4. Update the record
    item.status = "accepted";
    item.approvedAt = approvedAt;
    item.approvedBy = approvedBy;
    item.reviewedBy = approvedBy;
    item.rejectedAt = null;
    item.rejectionReason = null;
    item.declinedAt = null;
    item.declinedBy = null;
    item.registrationNumber = regId;
    if (validFrom) item.validFrom = validFrom;
    if (validUntil) item.validUntil = validUntil;

    if (actualSource === "accounts") {
      item.memberId = regId;
    }
    if (actualSource === "submissions" && item.data) {
      item.data.registrationNumber = regId;
      if (validFrom) item.data.validFrom = validFrom;
      if (validUntil) item.data.validUntil = validUntil;
    }

    // Safe save
    try {
      await item.save({ validateModifiedOnly: true });
    } catch {
      await Model.findByIdAndUpdate(
        actualId,
        {
          $set: {
            status: "accepted",
            approvedAt,
            approvedBy,
            reviewedBy: approvedBy,
            rejectedAt: null,
            rejectionReason: null,
            declinedAt: null,
            declinedBy: null,
            registrationNumber: regId,
            ...(validFrom ? { validFrom } : {}),
            ...(validUntil ? { validUntil } : {}),
            ...(actualSource === "accounts" ? { memberId: regId } : {}),
            ...(actualSource === "submissions" ? { "data.registrationNumber": regId } : {}),
          },
        },
        { new: true, runValidators: false }
      );
    }

    // Safely sync linked user account if exists
    if (actualSource === "submissions" && applicantEmail) {
      try {
        const account = await User.findOne({ role: "member", email: applicantEmail.trim().toLowerCase() });
        if (account) {
          account.status = "accepted";
          account.approvedAt = approvedAt;
          account.approvedBy = approvedBy;
          account.registrationNumber = regId;
          if (validFrom) account.validFrom = validFrom;
          if (validUntil) account.validUntil = validUntil;
          account.reviewedBy = approvedBy;
          await account.save({ validateModifiedOnly: true });
        }
      } catch (syncErr) {
        console.warn("Linked user account sync notice:", syncErr?.message);
      }
    }

    return {
      success: true,
      status: "accepted",
      registrationId: regId,
      registrationNumber: regId,
      approvedAt: item.approvedAt,
      approvedBy: item.approvedBy,
      validFrom: item.validFrom,
      validUntil: item.validUntil,
      reviewedBy: item.reviewedBy,
      idCardFileId: item.idCardFileId,
      idCardGenerated: Boolean(item.idCardFileId || item.idCardGenerated),
      idCardGeneratedAt: item.idCardGeneratedAt,
      emailStatus: item.emailStatus,
      approvalEmailStatus: item.approvalEmailStatus,
      acceptanceEmailSent: Boolean(item.acceptanceEmailSent),
    };
  }

  async function handleGenerateIdCard(source, id, cfg, customRegId = null) {
    const { item, Model, source: actualSource, id: actualId } = await resolveApplication(source, id);

    const isAccepted = item.status === "accepted" || item.status === "approved";
    if (!isAccepted) {
      throw Object.assign(new Error(`Cannot generate ID card for ${item.status || "unapproved"} application. Application must be approved first.`), { status: 400 });
    }

    const category = getApplicationCategory(actualSource, item);
    const assignedRegId = (typeof customRegId === "string" && customRegId.trim())
      ? customRegId.trim()
      : (item.registrationNumber || (actualSource === "accounts" ? item.memberId : item.registrationId) || await getNextRegistrationId(category));
    const regId = assignedRegId;

    // Resolve photo buffer
    let photoBuffer = null;
    let photoRef = null;
    if (actualSource === "accounts" && item.photo) {
      photoRef = item.photo;
    } else if (actualSource === "cadets" && item.photo) {
      photoRef = item.photo;
    } else if (actualSource === "submissions" && item.attachments?.length) {
      photoRef = item.attachments.find((f) => f.mimetype?.startsWith("image/") || /photo/i.test(f.name || ""));
    }
    if (photoRef?.fileId) {
      try { photoBuffer = await getFileBuffer(photoRef); } catch {}
    }

    const siteCopy = await readSiteCopy().catch(() => ({ brand: { name: "Agni Rural Welfare Society", motto: "Service to humanity is service to God" } }));
    const fullName = item.fullName || item.data?.fullName || item.data?.memberName || item.data?.cadetName || "Valued Member";

    // Generate ID Card PDF buffer
    const cardRecord = {
      ...(item.toObject ? item.toObject() : item),
      registrationId: regId,
      registrationNumber: regId,
      memberId: regId,
      category,
      type: category,
      photoBuffer,
      fullName,
      address: resolveFullAddress(item),
      guardian: item.guardian || item.fatherName || item.data?.guardian || item.data?.fatherName || "",
      bloodGroup: item.bloodGroup || item.data?.bloodGroup || "",
      dob: item.dob || item.data?.dob || item.data?.dateOfBirth || "",
      enrollmentDate: item.enrollmentDate || item.data?.enrollmentDate || new Date(),
      approvedAt: item.approvedAt || new Date(),
      validFrom: item.validFrom || item.data?.validFrom || null,
      validUntil: item.validUntil || item.data?.validUntil || null,
      troopNo: item.troopNo || item.data?.troopNo || null,
    };

    const pdfBuffer = await generateIdCardPdf(cardRecord, cfg, siteCopy);

    // Save ID card in GridFS
    const savedCard = await saveBufferAsFile(pdfBuffer, `agni-id-card-${regId}.pdf`, "application/pdf");

    item.registrationNumber = regId;
    if (actualSource === "accounts") item.memberId = regId;
    else item.registrationId = regId;
    item.idCardFileId = savedCard.fileId;
    item.idCardFileReference = savedCard.fileId;
    item.idCardGenerated = true;
    item.idCardGeneratedAt = new Date();
    try {
      await item.save({ validateModifiedOnly: true });
    } catch {
      await Model.findByIdAndUpdate(actualId, {
        $set: {
          registrationNumber: regId,
          ...(actualSource === "accounts" ? { memberId: regId } : { registrationId: regId }),
          idCardFileId: savedCard.fileId,
          idCardFileReference: savedCard.fileId,
          idCardGenerated: true,
          idCardGeneratedAt: item.idCardGeneratedAt,
        }
      });
    }

    // Sync linked user account if exists
    const applicantEmail = item.email || item.data?.email || item.data?.memberEmail;
    if (applicantEmail) {
      try {
        const account = await User.findOne({ email: applicantEmail.trim().toLowerCase() });
        if (account) {
          account.registrationNumber = regId;
          account.memberId = regId;
          account.idCardFileId = savedCard.fileId;
          account.idCardFileReference = savedCard.fileId;
          account.idCardGenerated = true;
          account.idCardGeneratedAt = item.idCardGeneratedAt;
          if (!account.photo && photoRef?.fileId) {
            account.photo = { fileId: photoRef.fileId, filename: photoRef.filename, mimetype: photoRef.mimetype, size: photoRef.size, bucket: photoRef.bucket };
          }
          await account.save({ validateModifiedOnly: true });
        }
      } catch (syncErr) {
        console.warn("Linked account ID card sync notice:", syncErr?.message);
      }
    }

    return {
      success: true,
      registrationNumber: regId,
      idCardFileId: savedCard.fileId,
      idCardGenerated: true,
      idCardGeneratedAt: item.idCardGeneratedAt,
    };
  }

  async function handleSendApprovalEmail(source, id, cfg) {
    const { item, source: actualSource, id: actualId } = await resolveApplication(source, id);

    const isAccepted = item.status === "accepted" || item.status === "approved";
    if (!isAccepted) {
      throw Object.assign(new Error("Application must be approved before sending an acceptance email."), { status: 400 });
    }

    const applicantEmail = item.email || item.data?.email || item.data?.memberEmail;
    if (!applicantEmail) throw Object.assign(new Error("No email address found for this applicant."), { status: 400 });

    const category = getApplicationCategory(actualSource, item);
    const regId = item.registrationNumber || (actualSource === "accounts" ? item.memberId : item.registrationId) || "AGNI-MEM-2026-0001";
    const fullName = item.fullName || item.data?.fullName || item.data?.memberName || item.data?.cadetName || "Valued Member";

    // Attach ID Card ONLY IF already generated (do not auto-generate)
    let pdfBuffer = null;
    if (item.idCardFileId) {
      try {
        pdfBuffer = await getFileBuffer({ fileId: item.idCardFileId, bucket: "privateFiles" });
      } catch (e) {
        console.error("Failed to read existing ID card PDF from GridFS:", e);
      }
    }

    const downloadUrl = `${cfg?.origin || "http://127.0.0.1:5173"}/verify/${encodeURIComponent(regId)}`;

    const emailResult = await sendAcceptanceEmail({
      to: applicantEmail,
      name: fullName,
      type: category,
      registrationNumber: regId,
      applicationId: regId,
      validFrom: item.validFrom,
      validUntil: item.validUntil,
      downloadUrl,
      pdfBuffer,
    });

    let statusStr = "failed";
    if (emailResult.success) statusStr = "sent";
    else if (emailResult.notConfigured) statusStr = "not_configured";

    item.approvalEmailStatus = statusStr;
    item.approvalEmailSentAt = new Date();
    item.acceptanceEmailSent = emailResult.success;
    item.acceptanceEmailSentAt = item.approvalEmailSentAt;
    item.emailStatus = statusStr;
    item.emailSentAt = item.approvalEmailSentAt;
    item.emailError = emailResult.error || null;
    item.emailHistory = item.emailHistory || [];
    item.emailHistory.push({
      recipient: applicantEmail,
      subject: "Your Registration Has Been Approved – AGNI Rural Welfare Society",
      type: "acceptance",
      hasAttachment: Boolean(pdfBuffer),
      sentAt: item.approvalEmailSentAt,
      status: statusStr,
      error: emailResult.error || null,
    });
    try {
      await item.save({ validateModifiedOnly: true });
    } catch {}

    return {
      success: emailResult.success,
      notConfigured: emailResult.notConfigured,
      approvalEmailStatus: statusStr,
      acceptanceEmailSent: Boolean(item.acceptanceEmailSent),
      emailStatus: statusStr,
      emailError: item.emailError,
      emailSentAt: item.approvalEmailSentAt,
      hasAttachment: Boolean(pdfBuffer),
    };
  }

  async function handleDeclineApplication(source, id, reason, cfg = {}, user = null) {
    const { item, Model, source: actualSource, id: actualId } = await resolveApplication(source, id);

    const cleanReason = (reason || "").trim();
    item.status = "rejected";
    item.declinedAt = new Date();
    item.declinedBy = user?.username || user?.fullName || "admin";
    item.rejectedAt = item.declinedAt;
    item.rejectionReason = cleanReason;
    item.reviewedBy = item.declinedBy;
    item.approvedAt = null;
    item.approvedBy = null;
    try {
      await item.save({ validateModifiedOnly: true });
    } catch {
      await Model.findByIdAndUpdate(actualId, {
        $set: {
          status: "rejected",
          declinedAt: item.declinedAt,
          declinedBy: item.declinedBy,
          rejectedAt: item.declinedAt,
          rejectionReason: cleanReason,
          reviewedBy: item.declinedBy,
          approvedAt: null,
          approvedBy: null,
        }
      });
    }

    const applicantEmail = item.email || item.data?.email || item.data?.memberEmail;
    if (actualSource === "submissions" && applicantEmail) {
      try {
        const account = await User.findOne({ role: "member", email: applicantEmail.trim().toLowerCase() });
        if (account) {
          account.status = "rejected";
          account.declinedAt = item.declinedAt;
          account.declinedBy = item.declinedBy;
          account.rejectedAt = item.declinedAt;
          account.rejectionReason = cleanReason;
          account.reviewedBy = item.declinedBy;
          account.approvedAt = null;
          account.approvedBy = null;
          await account.save({ validateModifiedOnly: true });
        }
      } catch (syncErr) {
        console.warn("Linked account decline notice:", syncErr?.message);
      }
    }

    return {
      success: true,
      status: "rejected",
      declinedAt: item.declinedAt,
      declinedBy: item.declinedBy,
      rejectedAt: item.rejectedAt,
      rejectionReason: item.rejectionReason,
      reviewedBy: item.reviewedBy,
    };
  }

  async function handleSendRejectionEmail(source, id) {
    const { item } = await resolveApplication(source, id);

    if (item.status !== "rejected") {
      throw Object.assign(new Error("Application must be declined before sending a rejection email."), { status: 400 });
    }

    const applicantEmail = item.email || item.data?.email || item.data?.memberEmail;
    if (!applicantEmail) throw Object.assign(new Error("No email address found for this applicant."), { status: 400 });

    const category = getApplicationCategory(source, item);
    const regId = item.registrationNumber || (source === "accounts" ? item.memberId : item.registrationId) || "—";
    const fullName = item.fullName || item.data?.fullName || item.data?.memberName || item.data?.cadetName || "Applicant";

    const emailResult = await sendRejectionEmail({
      to: applicantEmail,
      name: fullName,
      type: category,
      applicationId: regId,
      reason: item.rejectionReason,
    });

    let statusStr = "failed";
    if (emailResult.success) statusStr = "sent";
    else if (emailResult.notConfigured) statusStr = "not_configured";

    item.rejectionEmailStatus = statusStr;
    item.rejectionEmailSentAt = new Date();
    item.rejectionEmailSent = emailResult.success;
    item.emailStatus = statusStr;
    item.emailSentAt = item.rejectionEmailSentAt;
    item.emailError = emailResult.error || null;
    item.emailHistory = item.emailHistory || [];
    item.emailHistory.push({
      recipient: applicantEmail,
      subject: "Registration Application Update – AGNI Rural Welfare Society",
      type: "rejection",
      hasAttachment: false,
      sentAt: item.rejectionEmailSentAt,
      status: statusStr,
      error: emailResult.error || null,
    });
    try {
      await item.save({ validateModifiedOnly: true });
    } catch {}

    return {
      success: emailResult.success,
      notConfigured: emailResult.notConfigured,
      rejectionEmailStatus: statusStr,
      rejectionEmailSent: Boolean(item.rejectionEmailSent),
      emailStatus: statusStr,
      emailError: item.emailError,
      emailSentAt: item.rejectionEmailSentAt,
    };
  }

  async function handleRetryEmail(source, id, cfg) {
    const { item, source: actualSource, id: actualId } = await resolveApplication(source, id);
    if (!item) throw Object.assign(new Error("Applicant not found."), { status: 404 });

    const applicantEmail = item.email || item.data?.email || item.data?.memberEmail;
    if (!applicantEmail) throw Object.assign(new Error("No email address associated with this application."), { status: 400 });

    const fullName = item.fullName || item.data?.fullName || item.data?.memberName || item.data?.cadetName || "Valued Member";
    const category = getApplicationCategory(source, item);
    const regId = source === "accounts" ? item.memberId : item.registrationId;

    if (item.status === "accepted" || item.status === "approved") {
      let pdfBuffer = null;
      if (item.idCardFileId) {
        try { pdfBuffer = await getFileBuffer({ fileId: item.idCardFileId, bucket: "privateFiles" }); } catch {}
      }
      if (!pdfBuffer) {
        const siteCopy = await readSiteCopy().catch(() => ({ brand: { name: "Agni Rural Welfare Society", motto: "Service to humanity is service to God" } }));
        let photoBuffer = null;
        let photoRef = item.photo || item.attachments?.find((f) => f.mimetype?.startsWith("image/"));
        if (photoRef?.fileId) {
          try { photoBuffer = await getFileBuffer(photoRef); } catch {}
        }
        pdfBuffer = await generateIdCardPdf({
          ...(item.toObject ? item.toObject() : item),
          registrationId: regId,
          memberId: regId,
          category,
          fullName,
          photoBuffer,
        }, cfg, siteCopy);
      }

      const emailResult = await sendAcceptanceEmail({
        to: applicantEmail,
        name: fullName,
        type: category,
        registrationNumber: item.registrationNumber || regId,
        applicationId: regId,
        validFrom: item.validFrom,
        validUntil: item.validUntil,
        pdfBuffer,
      });

      if (emailResult.success) {
        item.emailStatus = "sent";
        item.approvalEmailStatus = "sent";
        item.acceptanceEmailSent = true;
        item.emailSentAt = new Date();
        item.approvalEmailSentAt = item.emailSentAt;
        item.acceptanceEmailSentAt = item.emailSentAt;
        item.emailError = null;
      } else if (emailResult.notConfigured) {
        item.emailStatus = "not_configured";
        item.approvalEmailStatus = "not_configured";
        item.emailError = emailResult.error;
      } else {
        item.emailStatus = "failed";
        item.approvalEmailStatus = "failed";
        item.emailError = emailResult.error;
      }
      item.emailHistory = item.emailHistory || [];
      item.emailHistory.push({
        recipient: applicantEmail,
        subject: "Your Registration Has Been Approved – AGNI Rural Welfare Society",
        type: "acceptance-retry",
        hasAttachment: Boolean(pdfBuffer),
        sentAt: new Date(),
        status: item.emailStatus,
        error: item.emailError,
      });
      try {
        await item.save({ validateModifiedOnly: true });
      } catch {
        await Model.findByIdAndUpdate(actualId, {
          $set: {
            emailStatus: item.emailStatus,
            approvalEmailStatus: item.approvalEmailStatus,
            acceptanceEmailSent: item.acceptanceEmailSent,
            emailSentAt: item.emailSentAt,
            emailError: item.emailError,
          },
          $push: { emailHistory: item.emailHistory[item.emailHistory.length - 1] },
        });
      }
      return {
        success: emailResult.success,
        notConfigured: emailResult.notConfigured,
        emailStatus: item.emailStatus,
        approvalEmailStatus: item.approvalEmailStatus,
        emailError: item.emailError,
        emailSentAt: item.emailSentAt,
      };
    } else if (item.status === "rejected") {
      const emailResult = await sendRejectionEmail({
        to: applicantEmail,
        name: fullName,
        type: category,
        applicationId: regId,
        reason: item.rejectionReason,
      });
      if (emailResult.success) {
        item.emailStatus = "sent";
        item.rejectionEmailStatus = "sent";
        item.rejectionEmailSent = true;
        item.emailSentAt = new Date();
        item.rejectionEmailSentAt = item.emailSentAt;
        item.emailError = null;
      } else if (emailResult.notConfigured) {
        item.emailStatus = "not_configured";
        item.rejectionEmailStatus = "not_configured";
        item.emailError = emailResult.error;
      } else {
        item.emailStatus = "failed";
        item.rejectionEmailStatus = "failed";
        item.emailError = emailResult.error;
      }
      item.emailHistory = item.emailHistory || [];
      item.emailHistory.push({
        recipient: applicantEmail,
        subject: "Registration Application Update – AGNI Rural Welfare Society",
        type: "rejection-retry",
        hasAttachment: false,
        sentAt: new Date(),
        status: item.emailStatus,
        error: item.emailError,
      });
      try {
        await item.save({ validateModifiedOnly: true });
      } catch {
        await Model.findByIdAndUpdate(actualId, {
          $set: {
            emailStatus: item.emailStatus,
            rejectionEmailStatus: item.rejectionEmailStatus,
            rejectionEmailSent: item.rejectionEmailSent,
            emailSentAt: item.emailSentAt,
            emailError: item.emailError,
          },
          $push: { emailHistory: item.emailHistory[item.emailHistory.length - 1] },
        });
      }
      return {
        success: emailResult.success,
        notConfigured: emailResult.notConfigured,
        emailStatus: item.emailStatus,
        rejectionEmailStatus: item.rejectionEmailStatus,
        emailError: item.emailError,
        emailSentAt: item.emailSentAt,
      };
    } else {
      throw Object.assign(new Error("Cannot send email for a pending application."), { status: 400 });
    }
  }

  async function handleDownloadIdCard(source, id, res, cfg) {
    const { item, source: actualSource, id: actualId } = await resolveApplication(source, id);
    if (!item) return res.status(404).json({ message: "Applicant not found." });

    if (!["approved", "accepted"].includes(item.status)) {
      return res.status(400).json({ message: "ID card is only available for accepted applications." });
    }

    const category = getApplicationCategory(actualSource, item);
    const regId = item.registrationNumber || (actualSource === "accounts" ? item.memberId : item.registrationId) || "AGNI-MEM-2026-0001";
    const siteCopy = await readSiteCopy().catch(() => ({ brand: { name: "Agni Rural Welfare Society", motto: "Bravery, Unity & Discipline" } }));
    let photoBuffer = null;
    let photoRef = item.photo || item.attachments?.find((f) => f.mimetype?.startsWith("image/"));
    if (photoRef?.fileId) {
      try { photoBuffer = await getFileBuffer(photoRef); } catch {}
    }
    await sendIdCard(res, {
      ...(item.toObject ? item.toObject() : item),
      registrationId: regId,
      registrationNumber: item.registrationNumber || regId,
      memberId: regId,
      category,
      type: category,
      photoBuffer,
      fullName: item.fullName || item.data?.fullName || item.data?.memberName || item.data?.cadetName || "Member",
    }, cfg, siteCopy);
  }

  app.get(
    "/api/admin/stats",
    wrap(async (_req, res) => {
      const [users, cadets, internships, submissions, pledges] = await Promise.all([
        User.find({ role: "member", username: { $not: /^demo\.member\d+$/i } }).select("registrationType status").lean(),
        Cadet.find({ $or: [{ recordKind: "cadetEnrollment" }, { user: { $exists: true } }] }).select("status").lean(),
        Internship.find().select("status").lean(),
        RegistrationApplication.find({ $or: [{ recordKind: "formRegistration" }, { data: { $exists: true } }] }).select("type status").lean(),
        Pledge.countDocuments(),
      ]);

      const normalizeStatus = (s) => (s === "approved" || s === "accepted") ? "accepted" : (s === "rejected" ? "rejected" : "pending");

      const allApps = [
        ...users.map((u) => ({ category: getApplicationCategory("accounts", u), status: normalizeStatus(u.status) })),
        ...cadets.map((c) => ({ category: getApplicationCategory("cadets", c), status: normalizeStatus(c.status) })),
        ...internships.map((i) => ({ category: getApplicationCategory("internships", i), status: normalizeStatus(i.status) })),
        ...submissions.map((s) => ({ category: getApplicationCategory("submissions", s), status: normalizeStatus(s.status) })),
      ];

      const totalApplications = allApps.length;
      const pending = allApps.filter((a) => a.status === "pending").length;
      const accepted = allApps.filter((a) => a.status === "accepted").length;
      const rejected = allApps.filter((a) => a.status === "rejected").length;

      const members = allApps.filter((a) => /member/i.test(a.category)).length;
      const cadetsCount = allApps.filter((a) => /cadet/i.test(a.category)).length;
      const volunteers = allApps.filter((a) => /volunteer/i.test(a.category)).length;
      const alumni = allApps.filter((a) => /alumni/i.test(a.category)).length;
      const interns = allApps.filter((a) => /intern/i.test(a.category)).length;

      calendarSettingsCache = { data: null, expiresAt: 0 };
      res.json({
        totalApplications,
        applicants: totalApplications,
        pending,
        accepted,
        rejected,
        members,
        cadets: cadetsCount,
        volunteers,
        alumni,
        interns,
        internships: interns + alumni,
        pledges,
      });
    }),
  );

  app.get("/api/admin/applications", wrap(async (_req, res) => {
    const [users, cadets, internships, applications] = await Promise.all([
      User.find({ role: "member", username: { $not: /^demo\.member\d+$/i } }).select("fullName username email memberId registrationType registrationDetails guardian address bloodGroup dob enrollmentDate status approvedAt approvedBy declinedAt declinedBy rejectedAt rejectionReason reviewedBy registrationNumber validFrom validUntil idCardFileId idCardFileReference idCardGenerated idCardGeneratedAt acceptanceEmailSent acceptanceEmailSentAt rejectionEmailSent rejectionEmailSentAt emailStatus emailError emailSentAt approvalEmailStatus approvalEmailSentAt rejectionEmailStatus rejectionEmailSentAt troopNo photo cv membershipProof memberSignature supportingDocument workSample createdAt").lean(),
      Cadet.find({ $or: [{ recordKind: "cadetEnrollment" }, { user: { $exists: true } }] }).lean(),
      Internship.find().lean(),
      RegistrationApplication.find({ $or: [{ recordKind: "formRegistration" }, { data: { $exists: true } }] }).lean(),
    ]);

    const sensitive = /(?:password|token|secret|hash)/i;
    const internal = /^(?:_id|__v|user|photo|cv|membershipProof|memberSignature|supportingDocument|workSample|qualificationProof|guardianSignature|cadetSignature)$/i;

    const safeDetails = (input) => Object.fromEntries(Object.entries(maskSensitiveFields(input || {}))
      .filter(([key, value]) => !sensitive.test(key) && !internal.test(key) && value !== undefined && value !== null)
      .map(([key, value]) => [key, Array.isArray(value) ? value.map((entry) => String(entry)).join(", ") : typeof value === "object" ? JSON.stringify(value) : String(value)]));

    const fileSummary = (input) => {
      const obj = input?.toObject ? input.toObject() : input || {};
      return Object.entries(obj)
        .filter(([key, value]) => /(?:photo|cv|proof|signature|document|sample|file)/i.test(key) && value?.fileId)
        .map(([key, value]) => ({
          name: key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (l) => l.toUpperCase()),
          filename: value.filename,
          mimetype: value.mimetype,
          size: value.size,
          fileId: value.fileId
        }));
    };

    const normalizeStatus = (s) => (s === "approved" || s === "accepted") ? "accepted" : (s === "rejected" ? "rejected" : "pending");

    const accountRows = users.map((item) => ({
      _id: `accounts:${item._id}`,
      recordId: String(item._id),
      source: "accounts",
      category: getApplicationCategory("accounts", item),
      type: item.registrationType || "Member",
      fullName: item.fullName,
      email: item.email,
      phone: item.registrationDetails?.phone || item.registrationDetails?.mobile || "",
      address: resolveFullAddress(item),
      registrationId: item.memberId,
      registrationNumber: item.registrationNumber || item.memberId || null,
      validFrom: item.validFrom || null,
      validUntil: item.validUntil || null,
      approvedBy: item.approvedBy || item.reviewedBy || null,
      declinedBy: item.declinedBy || item.reviewedBy || null,
      reviewedBy: item.reviewedBy || item.approvedBy || item.declinedBy || null,
      status: normalizeStatus(item.status),
      createdAt: item.createdAt,
      approvedAt: item.approvedAt,
      declinedAt: item.declinedAt || item.rejectedAt || null,
      rejectedAt: item.rejectedAt,
      rejectionReason: item.rejectionReason,
      idCardFileId: item.idCardFileId,
      idCardFileReference: item.idCardFileReference || item.idCardFileId || null,
      idCardGenerated: Boolean(item.idCardGenerated || item.idCardFileId),
      idCardGeneratedAt: item.idCardGeneratedAt || null,
      acceptanceEmailSent: Boolean(item.acceptanceEmailSent),
      acceptanceEmailSentAt: item.acceptanceEmailSentAt || null,
      rejectionEmailSent: Boolean(item.rejectionEmailSent),
      rejectionEmailSentAt: item.rejectionEmailSentAt || null,
      emailStatus: item.emailStatus || (normalizeStatus(item.status) === "accepted" ? (isSmtpConfigured() ? "sent" : "not_configured") : null),
      emailError: item.emailError,
      emailSentAt: item.emailSentAt,
      approvalEmailStatus: item.approvalEmailStatus || null,
      approvalEmailSentAt: item.approvalEmailSentAt || null,
      rejectionEmailStatus: item.rejectionEmailStatus || null,
      rejectionEmailSentAt: item.rejectionEmailSentAt || null,
      photoFileId: item.photo?.fileId,
      details: safeDetails({ username: item.username, guardian: item.guardian, address: item.address, bloodGroup: item.bloodGroup, dob: item.dob, enrollmentDate: item.enrollmentDate, ...item.registrationDetails }),
      files: fileSummary(item),
    }));

    const cadetRows = cadets.map((item) => ({
      _id: `cadets:${item._id}`,
      recordId: String(item._id),
      source: "cadets",
      category: getApplicationCategory("cadets", item),
      type: "Cadet",
      fullName: item.fullName,
      email: item.email,
      phone: item.phone || item.guardianPhone || "",
      address: resolveFullAddress(item),
      registrationId: item.registrationId,
      registrationNumber: item.registrationNumber || item.registrationId || null,
      validFrom: item.validFrom || null,
      validUntil: item.validUntil || null,
      approvedBy: item.approvedBy || item.reviewedBy || null,
      declinedBy: item.declinedBy || item.reviewedBy || null,
      reviewedBy: item.reviewedBy || item.approvedBy || item.declinedBy || null,
      status: normalizeStatus(item.status),
      createdAt: item.createdAt,
      approvedAt: item.approvedAt,
      declinedAt: item.declinedAt || item.rejectedAt || null,
      rejectedAt: item.rejectedAt,
      rejectionReason: item.rejectionReason,
      idCardFileId: item.idCardFileId,
      idCardFileReference: item.idCardFileReference || item.idCardFileId || null,
      idCardGenerated: Boolean(item.idCardGenerated || item.idCardFileId),
      idCardGeneratedAt: item.idCardGeneratedAt || null,
      acceptanceEmailSent: Boolean(item.acceptanceEmailSent),
      acceptanceEmailSentAt: item.acceptanceEmailSentAt || null,
      rejectionEmailSent: Boolean(item.rejectionEmailSent),
      rejectionEmailSentAt: item.rejectionEmailSentAt || null,
      emailStatus: item.emailStatus || (normalizeStatus(item.status) === "accepted" ? (isSmtpConfigured() ? "sent" : "not_configured") : null),
      emailError: item.emailError,
      emailSentAt: item.emailSentAt,
      approvalEmailStatus: item.approvalEmailStatus || null,
      approvalEmailSentAt: item.approvalEmailSentAt || null,
      rejectionEmailStatus: item.rejectionEmailStatus || null,
      rejectionEmailSentAt: item.rejectionEmailSentAt || null,
      photoFileId: item.photo?.fileId,
      details: safeDetails(item),
      files: fileSummary(item),
    }));

    const internshipRows = internships.map((item) => ({
      _id: `internships:${item._id}`,
      recordId: String(item._id),
      source: "internships",
      category: getApplicationCategory("internships", item),
      type: "Intern & Alumni Member",
      fullName: item.fullName,
      email: item.email,
      phone: item.phone || "",
      address: resolveFullAddress(item),
      registrationId: item.registrationId,
      registrationNumber: item.registrationNumber || item.registrationId || null,
      validFrom: item.validFrom || null,
      validUntil: item.validUntil || null,
      approvedBy: item.approvedBy || item.reviewedBy || null,
      declinedBy: item.declinedBy || item.reviewedBy || null,
      reviewedBy: item.reviewedBy || item.approvedBy || item.declinedBy || null,
      status: normalizeStatus(item.status),
      createdAt: item.createdAt,
      approvedAt: item.approvedAt,
      declinedAt: item.declinedAt || item.rejectedAt || null,
      rejectedAt: item.rejectedAt,
      rejectionReason: item.rejectionReason,
      idCardFileId: item.idCardFileId,
      idCardFileReference: item.idCardFileReference || item.idCardFileId || null,
      idCardGenerated: Boolean(item.idCardGenerated || item.idCardFileId),
      idCardGeneratedAt: item.idCardGeneratedAt || null,
      acceptanceEmailSent: Boolean(item.acceptanceEmailSent),
      acceptanceEmailSentAt: item.acceptanceEmailSentAt || null,
      rejectionEmailSent: Boolean(item.rejectionEmailSent),
      rejectionEmailSentAt: item.rejectionEmailSentAt || null,
      emailStatus: item.emailStatus || (normalizeStatus(item.status) === "accepted" ? (isSmtpConfigured() ? "sent" : "not_configured") : null),
      emailError: item.emailError,
      emailSentAt: item.emailSentAt,
      approvalEmailStatus: item.approvalEmailStatus || null,
      approvalEmailSentAt: item.approvalEmailSentAt || null,
      rejectionEmailStatus: item.rejectionEmailStatus || null,
      rejectionEmailSentAt: item.rejectionEmailSentAt || null,
      photoFileId: null,
      details: safeDetails(item),
      files: fileSummary(item),
    }));

    const genericRows = applications.map((item) => {
      const category = getApplicationCategory("submissions", item);
      const photoAtt = (item.attachments || []).find((f) => f.mimetype?.startsWith("image/") || /photo/i.test(f.name || ""));
      return {
        _id: `submissions:${item._id}`,
        recordId: String(item._id),
        source: "submissions",
        category,
        type: item.type || category,
        fullName: item.data?.fullName || item.data?.memberName || item.data?.cadetName || "Applicant",
        email: item.data?.email || item.data?.memberEmail || "",
        phone: item.data?.phone || item.data?.mobile || item.data?.contactNumber || item.data?.guardianPhone || "",
        address: resolveFullAddress(item),
        registrationId: item.registrationId,
        registrationNumber: item.registrationNumber || item.registrationId || null,
        validFrom: item.validFrom || null,
        validUntil: item.validUntil || null,
        approvedBy: item.approvedBy || item.reviewedBy || null,
        declinedBy: item.declinedBy || item.reviewedBy || null,
        reviewedBy: item.reviewedBy || item.approvedBy || item.declinedBy || null,
        status: normalizeStatus(item.status),
        createdAt: item.createdAt,
        approvedAt: item.approvedAt,
        declinedAt: item.declinedAt || item.rejectedAt || null,
        rejectedAt: item.rejectedAt,
        rejectionReason: item.rejectionReason,
        idCardFileId: item.idCardFileId,
        idCardFileReference: item.idCardFileReference || item.idCardFileId || null,
        idCardGenerated: Boolean(item.idCardGenerated || item.idCardFileId),
        idCardGeneratedAt: item.idCardGeneratedAt || null,
        acceptanceEmailSent: Boolean(item.acceptanceEmailSent),
        acceptanceEmailSentAt: item.acceptanceEmailSentAt || null,
        rejectionEmailSent: Boolean(item.rejectionEmailSent),
        rejectionEmailSentAt: item.rejectionEmailSentAt || null,
        emailStatus: item.emailStatus || (normalizeStatus(item.status) === "accepted" ? (isSmtpConfigured() ? "sent" : "not_configured") : null),
        emailError: item.emailError,
        emailSentAt: item.emailSentAt,
        approvalEmailStatus: item.approvalEmailStatus || null,
        approvalEmailSentAt: item.approvalEmailSentAt || null,
        rejectionEmailStatus: item.rejectionEmailStatus || null,
        rejectionEmailSentAt: item.rejectionEmailSentAt || null,
        photoFileId: photoAtt?.fileId,
        details: safeDetails(item.data),
        files: (item.attachments || []).map(({ name, filename, mimetype, size, fileId }) => ({ name: name || filename, filename, mimetype, size, fileId })),
      };
    });

    res.json([...accountRows, ...cadetRows, ...internshipRows, ...genericRows]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
  }));

  app.post(["/api/admin/applications/:source/:id/accept", "/api/admin/applications/:id/accept"], wrap(async (req, res) => {
    const result = await handleAcceptApplication(req.params.source, req.params.id, req.body, cfg, req.user);
    res.json(result);
  }));

  app.post(["/api/admin/applications/:source/:id/generate-id-card", "/api/admin/applications/:id/generate-id-card"], wrap(async (req, res) => {
    const customRegId = req.body?.registrationNumber || req.body?.regId || req.body?.registrationId;
    const result = await handleGenerateIdCard(req.params.source, req.params.id, cfg, customRegId);
    res.json(result);
  }));

  app.post(["/api/admin/applications/:source/:id/send-approval-email", "/api/admin/applications/:id/send-approval-email"], wrap(async (req, res) => {
    const result = await handleSendApprovalEmail(req.params.source, req.params.id, cfg);
    res.json(result);
  }));

  app.post(["/api/admin/applications/:source/:id/decline", "/api/admin/applications/:id/decline"], wrap(async (req, res) => {
    const result = await handleDeclineApplication(req.params.source, req.params.id, req.body.reason || req.body.rejectionReason, cfg, req.user);
    res.json(result);
  }));

  app.post(["/api/admin/applications/:source/:id/send-rejection-email", "/api/admin/applications/:id/send-rejection-email"], wrap(async (req, res) => {
    const result = await handleSendRejectionEmail(req.params.source, req.params.id);
    res.json(result);
  }));

  app.post(["/api/admin/applications/:source/:id/retry-email", "/api/admin/applications/:id/retry-email"], wrap(async (req, res) => {
    const result = await handleRetryEmail(req.params.source, req.params.id, cfg);
    res.json(result);
  }));

  app.get(["/api/admin/applications/:source/:id/id-card", "/api/admin/applications/:id/id-card"], wrap(async (req, res) => {
    await handleDownloadIdCard(req.params.source, req.params.id, res, cfg);
  }));

  app.patch(["/api/admin/applications/:source/:id", "/api/admin/applications/:id"], wrap(async (req, res) => {
    const { source, id } = req.params;
    const status = req.body.status;
    if (status === "approved" || status === "accepted") {
      const result = await handleAcceptApplication(source, id, req.body, cfg, req.user);
      return res.json(result);
    }
    if (status === "rejected") {
      const result = await handleDeclineApplication(source, id, req.body.rejectionReason || req.body.reason, cfg, req.user);
      return res.json(result);
    }
    return res.status(400).json({ message: "Choose accepted or rejected." });
  }));

  // Admin EPFO Management Routes
  app.get("/api/admin/epfo/applications", wrap(adminGetEpfoApplications));
  app.patch("/api/admin/epfo/applications/:id", wrap(adminUpdateApplicationStatus));
  app.get("/api/admin/epfo/contributions", wrap(adminGetPfContributions));
  app.post("/api/admin/epfo/contributions", wrap(adminAddPfContribution));
  app.get("/api/admin/epfo/stats", wrap(adminGetEpfoStats));
  app.get("/api/admin/epfo/export", wrap(adminExportEpfoCsv));

  // Admin Payment Receipt Management Routes
  app.get("/api/admin/receipts", wrap(adminGetReceipts));
  app.post("/api/admin/receipts/:receiptNumber/resend", wrap((req, res) => adminResendReceipt(req, res, cfg)));
  app.get("/api/admin/receipts/:receiptNumber/download", wrap((req, res) => handleDownloadReceiptPdf(req, res, cfg)));

  // Dedicated Donation Management Admin Endpoints
  app.get("/api/admin/donations/overview", wrap(adminGetDonationOverview));
  app.get("/api/admin/donations", wrap(adminGetDonationsList));
  app.get("/api/admin/donations/:id", wrap(adminGetDonationDetails));

  // AGNI Employee Welfare Contribution & UAN Assistance Admin Endpoints
  app.get("/api/admin/welfare-contributions/analytics", wrap(adminGetWelfareAnalytics));
  app.get("/api/admin/welfare-contributions/export", wrap(adminExportWelfareContributionsCsv));
  app.get("/api/admin/welfare-contributions", wrap(adminGetWelfareContributions));
  app.get("/api/admin/uan-assistance", wrap(adminGetUanAssistanceRequests));
  app.patch("/api/admin/uan-assistance/:id", wrap(adminUpdateUanAssistanceRequest));
  app.get(
    "/api/admin/:collection/export",
    wrap(async (req, res) => {
      const Model = collections[req.params.collection];
      if (!Model) return res.status(404).json({ message: "Not found" });
      const keys =
        req.params.collection === "pledges"
          ? [
              "reference",
              "kind",
              "membershipType",
              "fullName",
              "email",
              "amount",
              "createdAt",
            ]
          : ["registrationId", "fullName", "email", "status", "createdAt"];
      const filter = req.params.collection === "cadets" ? { recordKind: "cadetEnrollment" } : {};
      const records = await Model.find(filter)
        .sort({ createdAt: -1 })
        .limit(10000)
        .lean();
      const safe = (v) =>
        typeof v === "string" && /^[\s]*[=+@-]/.test(v) ? `'${v}` : v;
      res
        .attachment(`${req.params.collection}.csv`)
        .type("text/csv")
        .send(
          stringify(
            records.map((r) =>
              Object.fromEntries(keys.map((k) => [k, safe(r[k])])),
            ),
            { header: true, columns: keys },
          ),
        );
    }),
  );
  app.get(
    "/api/admin/:collection",
    wrap(async (req, res) => {
      const Model = collections[req.params.collection];
      if (!Model) return res.status(404).json({ message: "Not found" });
      const filter = req.params.collection === "cadets" ? { recordKind: "cadetEnrollment" } : {};
      res.json(await Model.find(filter).sort({ createdAt: -1 }).limit(200));
    }),
  );
  app.patch(
    "/api/admin/:collection/:id",
    wrap(async (req, res) => {
      const Model = { cadets: Cadet, internships: Internship }[
        req.params.collection
      ];
      if (!Model) return res.status(404).json({ message: "Not found" });
      if (
        !["approved", "rejected"].includes(req.body.status) ||
        Object.keys(req.body).length !== 1
      )
        return res
          .status(400)
          .json({ message: "Choose approved or rejected." });
      if (!mongoose.isValidObjectId(req.params.id))
        return res.status(400).json({ message: "Invalid record ID." });
      const item = await Model.findOneAndUpdate(
        { _id: req.params.id, ...(req.params.collection === "cadets" ? { recordKind: "cadetEnrollment" } : {}) },
        { $set: { status: req.body.status } },
        { new: true, runValidators: true },
      );
      if (!item) return res.status(404).json({ message: "Record not found" });
      res.json(item);
    }),
  );
  app.get(
    "/api/admin/internships/:id/cv",
    wrap(async (req, res) => {
      if (!mongoose.isValidObjectId(req.params.id))
        return res.status(400).json({ message: "Invalid record ID." });
      const item = await Internship.findById(req.params.id);
      if (!item) return res.status(404).json({ message: "Record not found" });
      const info = await getFileInfo(item.cv?.fileId);
      if (!info || info.bucketName !== "privateFiles") return res.status(404).json({ message: "CV file not found." });
      res.set({ "Cache-Control": "private, no-store", "Content-Disposition": `attachment; filename="${String(item.cv.filename || "application-cv").replace(/[\r\n"\\]/g, "_")}"`, "Content-Type": item.cv.mimetype || "application/octet-stream", "Content-Length": String(info.file.length), "X-Content-Type-Options": "nosniff" });
      info.bucket.openDownloadStream(info.file._id).pipe(res);
    }),
  );
  app.post(
    "/api/admin/gallery",
    upload.single("image"),
    wrap(async (req, res) => {
      const alt = typeof req.body.alt === "string" ? req.body.alt.trim() : "";
      if (!alt || alt.length > 200 || !req.file)
        return res.status(400).json({
          message: "An image and descriptive alternative text are required.",
        });
      const file = await saveUpload(req.file, "gallery", { isPublic: true });
      try {
        const last = await Gallery.findOne().sort({ order: -1 });
        const item = await Gallery.create({
          src: `/api/files/${file.fileId}.jpg`,
          file,
          alt,
          order: (last?.order ?? 0) + 1,
        });
        res.status(201).json(item);
      } catch (e) {
        await removeUpload(file);
        throw e;
      }
    }),
  );
  app.post(
    "/api/admin/ai/insights",
    wrap(async (req, res) => {
      const { application, existingList } = req.body || {};
      if (!application) {
        return res.status(400).json({ message: "Application data is required." });
      }
      const insights = getApplicationAiInsights(application, existingList || []);
      res.json(insights);
    }),
  );
  app.post(
    "/api/admin/ai/draft-content",
    wrap(async (req, res) => {
      const draft = await draftContentForAdmin(req.body || {});
      res.json(draft);
    }),
  );

  app.get(
    "/api/admin/calendar/settings",
    wrap(async (_req, res) => {
      const settings = await getCalendarSettings();
      const overview = getCalendarOverview(new Date(), settings);
      calendarSettingsCache = { data: null, expiresAt: 0 };
      res.json({
        settings,
        overview,
        allFestivals: INDIAN_FESTIVALS,
        allSeasons: INDIAN_SEASONS
      });
    }),
  );

  app.post(
    "/api/admin/calendar/settings",
    wrap(async (req, res) => {
      const {
        enableFestiveBanner,
        enableSeasonalAccents,
        overrideFestivalId,
        customMessage
      } = req.body || {};

      const existing = await getCalendarSettings();
      const updated = {
        ...existing,
        enableFestiveBanner: typeof enableFestiveBanner === "boolean" ? enableFestiveBanner : existing.enableFestiveBanner,
        enableSeasonalAccents: typeof enableSeasonalAccents === "boolean" ? enableSeasonalAccents : existing.enableSeasonalAccents,
        overrideFestivalId: typeof overrideFestivalId === "string" ? overrideFestivalId : existing.overrideFestivalId,
        customMessage: typeof customMessage === "string" ? customMessage.trim() : (existing.customMessage || "")
      };

      await SiteContent.findOneAndUpdate(
        { key: "calendar_settings" },
        { $set: { content: updated, updatedAt: new Date() } },
        { upsert: true, new: true }
      );

      calendarSettingsCache = { data: null, expiresAt: 0 };
      const overview = getCalendarOverview(new Date(), updated);
      calendarSettingsCache = { data: null, expiresAt: 0 };
      res.json({ message: "Calendar & festive settings saved successfully.", settings: updated, overview });
    }),
  );

  app.post(
    "/api/admin/calendar/festival-date",
    wrap(async (req, res) => {
      const { festivalId, year, startDate, endDate } = req.body || {};
      if (!festivalId || !year || !startDate || !endDate) {
        return res.status(400).json({ message: "festivalId, year, startDate, and endDate are required." });
      }

      const existing = await getCalendarSettings();
      const customDates = { ...(existing.customDates || {}) };
      if (!customDates[festivalId]) customDates[festivalId] = {};
      customDates[festivalId][year] = { start: startDate, end: endDate };

      const updated = {
        ...existing,
        customDates
      };

      await SiteContent.findOneAndUpdate(
        { key: "calendar_settings" },
        { $set: { content: updated, updatedAt: new Date() } },
        { upsert: true, new: true }
      );

      calendarSettingsCache = { data: null, expiresAt: 0 };
      res.json({
        message: `Festival date for ${festivalId} (${year}) updated successfully.`,
        festivalId,
        year,
        dates: customDates[festivalId][year]
      });
    }),
  );
  app.use("/api", (_req, res) =>
    res.status(404).json({ message: "Endpoint not found." }),
  );
  app.use((err, _req, res, _next) => {
    if (res.headersSent) return res.end();
    if (err instanceof ZodError)
      return res.status(400).json({
        message: "Please check the form fields.",
        errors: err.flatten().fieldErrors,
      });
    if (err.code === 11000)
      return res.status(409).json({ message: "This record already exists." });
    if (err.code === "LIMIT_FILE_SIZE")
      return res
        .status(413)
        .json({ message: "Upload must be 2 MB or smaller." });
    if (err.name === "MulterError" || err instanceof SyntaxError)
      return res.status(400).json({ message: "Invalid request or upload." });
    if (err.name === "ValidationError")
      return res.status(400).json({ message: err.message || "Please check the submitted data." });
    if (!cfg.test) console.error(`API request failed: ${err.name || "Error"}`, err);
    res.status(err.status || 500).json({
      message: err.status
        ? err.message
        : "The request could not be completed. Please try again.",
    });
  });
  return app;
}
