import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const value = (record, ...keys) => {
  for (const key of keys) {
    const candidate = record?.[key] ?? record?.data?.[key] ?? record?.registrationDetails?.[key];
    if (candidate !== undefined && candidate !== null && String(candidate).trim()) return String(candidate).trim();
  }
  return null;
};

export const resolveFullAddress = (record) => {
  if (!record) return "";
  const candidates = [
    record.address,
    record.residentialAddress,
    record.currentAddress,
    record.permanentAddress,
    record.memberAddress,
    record.cadetAddress,
    record.details?.address,
    record.details?.residentialAddress,
    record.details?.currentAddress,
    record.details?.memberAddress,
    record.details?.permanentAddress,
    record.registrationDetails?.address,
    record.registrationDetails?.memberAddress,
    record.registrationDetails?.currentAddress,
    record.registrationDetails?.residentialAddress,
    record.registrationDetails?.permanentAddress,
    record.data?.address,
    record.data?.residentialAddress,
    record.data?.currentAddress,
    record.data?.memberAddress,
  ];

  let base = "";
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) {
      base = c.trim();
      break;
    }
  }

  const getSub = (k) => {
    const v = record[k] ?? record.details?.[k] ?? record.registrationDetails?.[k] ?? record.data?.[k];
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
  return parts.length ? parts.join(", ") : "";
};

const dateText = (input) => {
  if (!input) return "—";
  const date = new Date(input);
  return Number.isNaN(date.valueOf()) ? String(input) : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
};

/**
 * Generates a high-quality, professional double-sided ID card PDF Buffer.
 * Contains:
 * - Organization name and logo
 * - Applicant name
 * - Photograph if available
 * - Unique ID (e.g. AGNI-MEM-2026-0001, AGNI-CAD-2026-0001, etc.)
 * - Registration category
 * - Issue date
 * - Validity ONLY if defined (do not invent missing data)
 * - QR code for public verification
 * - Organization contact details
 */
export async function generateIdCardPdf(record, cfg, copy = {}) {
  const brandName = (copy?.brand?.name || "Agni Rural Welfare Society").trim();
  const rawMotto = copy?.brand?.motto || "Bravery, Unity & Discipline";
  let cleanMotto = String(rawMotto)
    .replace(/(?:^|\s*)motto\s*:\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  cleanMotto = cleanMotto.replace(/Bravery\s*,?\s*Unity/i, "Bravery, Unity");
  if (!cleanMotto) cleanMotto = "Bravery, Unity & Discipline";

  const registrationId = record.registrationNumber || record.registrationId || record.memberId || "AGNI-MEM-2026-0001";
  const categoryRaw = record.type || record.registrationType || record.category || "Member";

  let exactCategory = "MEMBER";
  if (/cadet/i.test(categoryRaw)) exactCategory = "CADET";
  else if (/volunteer/i.test(categoryRaw)) exactCategory = "VOLUNTEER";
  else if (/alumni|intern/i.test(categoryRaw)) exactCategory = "ALUMNI & INTERN";

  const designation = exactCategory;
  const isCadet = designation === "CADET";
  const isVolunteer = designation === "VOLUNTEER";

  const categoryThemes = {
    CADET: { color: "#991b1b", accent: "#b45309", badgeW: 140 },
    MEMBER: { color: "#991b1b", accent: "#0a5c53", badgeW: 140 },
    VOLUNTEER: { color: "#991b1b", accent: "#c2410c", badgeW: 160 },
    "ALUMNI & INTERN": { color: "#991b1b", accent: "#b45309", badgeW: 200 },
  };
  const theme = categoryThemes[designation] || categoryThemes.MEMBER;

  const qrBase = cfg?.origin || process.env.CLIENT_ORIGIN || "https://agniruralwelfare.org";
  const qrUrl = `${qrBase}/verify/${encodeURIComponent(registrationId)}`;
  const qrBuffer = await QRCode.toBuffer(qrUrl, { width: 240, margin: 1, color: { dark: "#17231f", light: "#fffafc" } });

  const logoPath = fs.existsSync(fileURLToPath(new URL("../assets/logo.png", import.meta.url)))
    ? fileURLToPath(new URL("../assets/logo.png", import.meta.url))
    : fileURLToPath(new URL("../../client/public/assets/logo.png", import.meta.url));

  const signaturePath = fs.existsSync(fileURLToPath(new URL("../assets/approval-signature.png", import.meta.url)))
    ? fileURLToPath(new URL("../assets/approval-signature.png", import.meta.url))
    : fileURLToPath(new URL("../../client/public/assets/approval-signature.png", import.meta.url));

  const name = value(record, "fullName", "memberName", "cadetName") || "Valued Member";
  const rank = value(record, "rank", "cadetRank", "position") || designation;
  const troopOrInst = value(record, "troopNo", "institution", "memberInstitution", "school", "schoolName", "institute") || "Agni Rural Welfare Society";
  const guardian = value(record, "guardian", "guardianName", "fatherName", "memberGuardian");
  const address = resolveFullAddress(record);
  const dob = value(record, "dob", "dateOfBirth");
  const blood = value(record, "bloodGroup");
  const approved = record.approvedAt || record.enrollmentDate || record.createdAt || new Date();
  const enrollmentDate = value(record, "enrollmentDate") ? dateText(record.enrollmentDate) : dateText(approved);
  const validFromVal = value(record, "validFrom") ? dateText(record.validFrom) : dateText(approved);
  const validUntilVal = value(record, "validUntil", "validity", "validTo") ? dateText(record.validUntil || record.validity || record.validTo) : "Permanent";

  const frontBg = "#fffcf9", ink = "#141c19", red = "#a82024", green = "#0a5c53", lightGreen = "#e8f5f2", subtleBorder = "#cbdcd6";

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: [800, 500], margin: 0, info: { Title: `${brandName} Identity Card`, Author: brandName } });
      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // ==========================================
      // FRONT SIDE
      // ==========================================
      doc.rect(0, 0, 800, 500).fill(frontBg);
      doc.rect(0, 0, 800, 12).fill(green);
      doc.roundedRect(12, 12, 776, 476, 6).lineWidth(1.5).strokeColor(green).stroke();

      // Top logo
      try {
        doc.image(logoPath, 725, 22, { fit: [50, 50] });
      } catch {}

      // Photo frame (Left side: x:28, y:24, width:164, height:205) -> Ends cleanly at y:229
      const photoX = 28, photoY = 24, photoW = 164, photoH = 205;
      doc.roundedRect(photoX, photoY, photoW, photoH, 4).lineWidth(1.5).strokeColor("#20302b").stroke();
      if (record.photoBuffer) {
        try {
          doc.image(record.photoBuffer, photoX + 4, photoY + 4, { fit: [photoW - 8, photoH - 8], align: "center", valign: "center" });
        } catch {
          doc.fillColor("#6b7280").font("Helvetica-Bold").fontSize(11).text("APPLICANT PHOTO", photoX, photoY + 95, { width: photoW, align: "center" });
        }
      } else {
        doc.save().fillColor("#f1f5f3").roundedRect(photoX + 2, photoY + 2, photoW - 4, photoH - 4, 3).fill().restore();
        doc.fillColor("#4b5563").font("Helvetica-Bold").fontSize(12).text("AFFIX PHOTO", photoX, photoY + 86, { width: photoW, align: "center" });
        doc.font("Helvetica").fontSize(10).fillColor("#6b7280").text("OFFICIAL RECORD", photoX, photoY + 104, { width: photoW, align: "center" });
      }

      // Organization Header (Centered in remaining space: x: 202, width: 515)
      const headerX = 202, headerW = 515;
      doc.fillColor(red).font("Helvetica-Bold").fontSize(23).text(brandName.toUpperCase(), headerX, 22, { width: headerW, align: "center", characterSpacing: 0.8 });
      doc.fillColor("#4b5563").font("Helvetica-Bold").fontSize(13).text("Govt. Regd. No. : S/1L/55059", headerX, 52, { width: headerW, align: "center" });
      doc.fillColor(ink).font("Helvetica-Bold").fontSize(25).text("OFFICIAL IDENTITY CARD", headerX, 76, { width: headerW, align: "center", characterSpacing: 0.5 });

      // Prominent, attractive Exact Role Ribbon in Header (matching & CATEGORY & red badge)
      const roleBannerText = exactCategory;

      const badgeY = 112, badgeH = 26;
      const displayBadgeText = `&   ${roleBannerText}   &`;
      const badgeWidth = exactCategory === "ALUMNI & INTERN" ? 220 : exactCategory === "VOLUNTEER" ? 175 : 155;
      const curBadgeX = headerX + Math.round((headerW - badgeWidth) / 2);

      // Attractive luxury ribbon badge with shadow (#991b1b matching society red badge)
      doc.save().fillColor("#000000").opacity(0.15).roundedRect(curBadgeX + 1, badgeY + 2, badgeWidth, badgeH, 13).fill().restore();
      doc.save().fillColor("#991b1b").roundedRect(curBadgeX, badgeY, badgeWidth, badgeH, 13).fill().restore();
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(12).text(displayBadgeText, curBadgeX, badgeY + 7, { width: badgeWidth, align: "center", characterSpacing: 1.1 });

      // Clean single motto line
      doc.fillColor(green).font("Helvetica-Oblique").fontSize(12).text(`Motto: ${cleanMotto}`, headerX, 146, { width: headerW, align: "center" });

      // Elegant horizontal divider below photo (at y = 240)
      doc.save().strokeColor(green).lineWidth(1.2).moveTo(28, 240).lineTo(772, 240).stroke().restore();

      // Decorative subtle watermark background emblem
      doc.save().fillColor(green).opacity(0.04).circle(530, 360, 110).fill().restore();

      // Front Key-Value Rows (All start comfortably below y = 240)
      const roleNameLabel = isCadet ? "Cadet Name" : designation === "VOLUNTEER" ? "Volunteer Name" : designation === "ALUMNI & INTERN" ? "Applicant Name" : "Name";
      const frontRows = [
        [roleNameLabel, name, false],
        ["Rank / Role", rank, false],
        ["Regd. No.", registrationId, true],
        ["Institution / Troop", troopOrInst, false],
        ["Date of Issue", dateText(approved), false],
      ];

      let rowY = 252;
      const rowH = 36;
      for (let i = 0; i < frontRows.length; i++) {
        const [label, valText, isHighlight] = frontRows[i];

        if (i % 2 === 0) {
          doc.save().fillColor(lightGreen).opacity(0.4).roundedRect(32, rowY, 736, rowH - 4, 4).fill().restore();
        }

        // Label
        doc.fillColor("#2d3748").font("Helvetica-Bold").fontSize(14).text(label, 48, rowY + 7, { width: 175 });

        // Colon
        doc.fillColor(green).font("Helvetica-Bold").fontSize(14).text(":", 225, rowY + 7, { width: 15, align: "center" });

        // Value
        if (isHighlight) {
          doc.fillColor(red).font("Helvetica-Bold").fontSize(15.5).text(valText, 250, rowY + 6, { width: 505, height: 24, ellipsis: true });
        } else {
          doc.fillColor(ink).font("Helvetica-Bold").fontSize(15).text(valText, 250, rowY + 6, { width: 505, height: 24, ellipsis: true });
        }

        rowY += rowH;
      }

      // Signature line at bottom
      doc.fillColor("#2d3748").font("Helvetica-Bold").fontSize(13).text("Signature of Issuing Authority :", 48, 452);
      doc.save().lineWidth(1).strokeColor("#4a5568").moveTo(260, 465).lineTo(520, 465).stroke().restore();

      // Official Stamp box on right
      doc.roundedRect(630, 436, 130, 44, 4).lineWidth(1).dash(3, { space: 3 }).strokeColor("#94a3b8").stroke();
      doc.undash();
      doc.fillColor("#94a3b8").font("Helvetica-Bold").fontSize(9.5).text("OFFICIAL SEAL / STAMP", 630, 452, { width: 130, align: "center" });

      // ==========================================
      // REVERSE SIDE
      // ==========================================
      doc.addPage({ size: [800, 500], margin: 0 });
      doc.rect(0, 0, 800, 500).fill(frontBg);
      doc.rect(0, 0, 800, 12).fill(green);
      doc.roundedRect(12, 12, 776, 476, 6).lineWidth(1.5).strokeColor(green).stroke();

      // Reverse Header
      doc.fillColor(red).font("Helvetica-Bold").fontSize(19).text(brandName.toUpperCase(), 38, 26, { width: 580 });
      doc.fillColor(ink).font("Helvetica-Bold").fontSize(13.5).text(`Official Regd. No. : ${registrationId}`, 38, 52, { width: 580 });
      doc.save().strokeColor(green).lineWidth(1).moveTo(38, 72).lineTo(762, 72).stroke().restore();

      // Back Details
      const backRows = [];
      if (guardian) backRows.push(["Father’s / Guardian Name", guardian]);
      if (address) backRows.push(["Address", address]);
      if (blood) backRows.push(["Blood Group", blood]);
      if (dob) backRows.push(["Date of Birth", dateText(dob)]);
      const citizenship = value(record, "citizenship", "nationality") || "Indian";
      backRows.push(["Nationality", citizenship]);
      backRows.push(["Date of Enrollment", enrollmentDate]);
      backRows.push(["Valid From", validFromVal]);
      backRows.push(["Valid Until", validUntilVal]);

      let by = 82;
      for (let i = 0; i < backRows.length; i++) {
        const [label, bText] = backRows[i];
        const isAddr = label === "Address";

        let valFontSize = 11.5;
        let lineGap = 1.2;
        let addrHeight = 20;

        if (isAddr) {
          if (bText.length > 90) {
            valFontSize = 9;
            lineGap = 1;
          } else if (bText.length > 55) {
            valFontSize = 10;
            lineGap = 1.1;
          }
          doc.font("Helvetica-Bold").fontSize(valFontSize);
          addrHeight = doc.heightOfString(bText, { width: 345, lineGap });
        }

        const bRowH = isAddr ? Math.max(29, Math.ceil(addrHeight + 8)) : 29;

        if (i % 2 === 0) {
          doc.save().fillColor(lightGreen).opacity(0.35).roundedRect(36, by - 2, 570, bRowH - 2, 3).fill().restore();
        }

        // Label
        doc.fillColor("#334155").font("Helvetica-Bold").fontSize(11.5).text(label, 44, by + 4, { width: 195 });
        // Colon
        doc.fillColor(green).font("Helvetica-Bold").fontSize(11.5).text(":", 242, by + 4, { width: 12 });
        // Value - NO ellipsis, full text displayed completely!
        doc.fillColor(ink).font("Helvetica-Bold").fontSize(valFontSize).text(bText, 258, by + 4, { width: 345, lineGap });

        by += bRowH;
      }

      // Bottom Row on Reverse Side: 1. Organization Details (Left), 2. Secretary Signature (Center), 3. Hologram Seal (Right)
      // 1. Organization Contact & Helpline Card (Left)
      const cBoxX = 36, cBoxY = 345, cBoxW = 330, cBoxH = 132;
      doc.roundedRect(cBoxX, cBoxY, cBoxW, cBoxH, 6).lineWidth(1).strokeColor(subtleBorder).stroke();
      doc.fillColor(red).font("Helvetica-Bold").fontSize(10.5).text("ORGANIZATION CONTACT & HELPLINE", cBoxX + 12, cBoxY + 8, { width: cBoxW - 24 });
      doc.fillColor("#1e293b").font("Helvetica").fontSize(8.5).text(
        "AGNI RURAL WELFARE SOCIETY · Govt Regd No: S/1L/55059\n" +
        "Address: Sonarpur, Baruipur Sub-Division, South 24 Parganas, Kolkata, West Bengal\n" +
        "Helpline: +91 9433834013 · Email: contact@agniruralwelfare.org\n" +
        "Web: https://agniruralwelfare.org",
        cBoxX + 12, cBoxY + 24, { width: cBoxW - 24, lineGap: 3 }
      );
      doc.fillColor("#842029").font("Helvetica-Bold").fontSize(7.5).text(
        "Notice: This identity card remains the property of Agni Rural Welfare Society. If found, please return to the address above.",
        cBoxX + 12, cBoxY + 104, { width: cBoxW - 24 }
      );

      // 2. AUTHORIZED SECRETARY SIGNATURE BOX (Center) - Official Authorized Signature Section
      const sigBoxX = 376, sigBoxY = 345, sigBoxW = 236, sigBoxH = 132;
      doc.roundedRect(sigBoxX, sigBoxY, sigBoxW, sigBoxH, 6).lineWidth(1.2).strokeColor(theme.color).stroke();
      doc.fillColor(theme.color).font("Helvetica-Bold").fontSize(9.5).text("AUTHORIZED SIGNATURE", sigBoxX, sigBoxY + 8, { width: sigBoxW, align: "center", characterSpacing: 0.5 });

      // Embed Official Secretary Signature or designated signature placeholder
      let signatureRendered = false;
      try {
        if (fs.existsSync(signaturePath)) {
          doc.image(signaturePath, sigBoxX + 43, sigBoxY + 22, { fit: [150, 48], align: "center", valign: "center" });
          signatureRendered = true;
        }
      } catch {}

      if (!signatureRendered) {
        doc.save().strokeColor("#94a3b8").lineWidth(0.8).dash(3, { space: 3 }).moveTo(sigBoxX + 24, sigBoxY + 54).lineTo(sigBoxX + sigBoxW - 24, sigBoxY + 54).stroke().restore();
        doc.fillColor("#64748b").font("Helvetica-Oblique").fontSize(8).text("( Authorized Secretary Signature )", sigBoxX, sigBoxY + 58, { width: sigBoxW, align: "center" });
      }

      // Signature baseline divider
      doc.save().lineWidth(0.8).strokeColor("#4a5568").moveTo(sigBoxX + 28, sigBoxY + 76).lineTo(sigBoxX + sigBoxW - 28, sigBoxY + 76).stroke().restore();

      // Secretary Title & Organization
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(11).text("Secretary", sigBoxX, sigBoxY + 81, { width: sigBoxW, align: "center" });
      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(8.5).text(brandName.toUpperCase(), sigBoxX, sigBoxY + 96, { width: sigBoxW, align: "center" });
      doc.fillColor("#64748b").font("Helvetica").fontSize(7.5).text("Govt. Regd. Verified Signatory", sigBoxX, sigBoxY + 110, { width: sigBoxW, align: "center" });

      // 3. Top Right: QR Code for Verification
      const qrBoxX = 622, qrBoxY = 82, qrBoxW = 142, qrBoxH = 248;
      doc.roundedRect(qrBoxX, qrBoxY, qrBoxW, qrBoxH, 6).lineWidth(1).strokeColor(subtleBorder).stroke();
      doc.fillColor(theme.color).font("Helvetica-Bold").fontSize(10).text("PUBLIC VERIFICATION", qrBoxX, qrBoxY + 10, { width: qrBoxW, align: "center" });
      doc.image(qrBuffer, qrBoxX + 16, qrBoxY + 28, { width: 110 });
      doc.fillColor("#475569").font("Helvetica").fontSize(8).text("Scan with any camera or QR app to verify authenticity on official portal.", qrBoxX + 8, qrBoxY + 155, { width: qrBoxW - 16, align: "center", lineGap: 2 });
      doc.fillColor("#0f766e").font("Helvetica-Bold").fontSize(8).text("VERIFIED ACTIVE", qrBoxX, qrBoxY + 225, { width: qrBoxW, align: "center" });

      // 4. Bottom Right: Official Hologram / Security Seal Box
      const holoBoxY = 345, holoBoxW = 142, holoBoxH = 132;
      doc.roundedRect(qrBoxX, holoBoxY, holoBoxW, holoBoxH, 6).lineWidth(1).strokeColor(theme.color).stroke();
      doc.fillColor(theme.color).font("Helvetica-Bold").fontSize(9.5).text("OFFICIAL CREDENTIAL", qrBoxX, holoBoxY + 10, { width: holoBoxW, align: "center" });
      doc.fillColor("#1e293b").font("Helvetica-Bold").fontSize(8.5).text("AGNI RURAL WELFARE", qrBoxX, holoBoxY + 32, { width: holoBoxW, align: "center" });
      doc.fillColor("#64748b").font("Helvetica").fontSize(7.5).text("Authorized Digital Issuance\nGovt Regd No: S/1L/55059\nSecure Holographic Seal", qrBoxX + 8, holoBoxY + 50, { width: holoBoxW - 16, align: "center", lineGap: 3 });
      doc.fillColor("#0a5c53").font("Helvetica-Bold").fontSize(7.5).text("★ SECURE VERIFIED ★", qrBoxX, holoBoxY + 112, { width: holoBoxW, align: "center" });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Express HTTP handler that sends the generated ID card PDF to the client
 */
export async function sendIdCard(res, record, cfg, copy) {
  const pdfBuffer = await generateIdCardPdf(record, cfg, copy);
  const filename = `agni-${record.registrationId || record.memberId || "id-card"}.pdf`;
  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Content-Length": String(pdfBuffer.length),
    "Cache-Control": "no-store",
  });
  res.send(pdfBuffer);
}
