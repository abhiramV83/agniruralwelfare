# AGNI Rural Welfare Society — Complete Website Audit Report (Audit-Only)

**Audit Date:** 2026-12-01  
**Workspace:** `C:\AGNI RURAL SOCIETY`  
**Audit Scope:** Full-stack code inspection (React + Vite frontend, Node.js + Express backend, Mongoose/MongoDB models, SMTP/PDF/security configs) + Headless Chrome browser audit across all 22 routes (including authenticated `/admin` with all 12 tabs, `/member`, `/enroll`, and `/epfo`) and 4 viewports (`1440×900`, `1280×800`, `768×1024`, `375×812`) in Light and Dark modes.  
**Constraint Followed:** Zero application source files were modified, refactored, or repaired during this audit.

---

## 1. Project Architecture & Development Commands

| Layer | Technology & Entry Point | Dev Port / Endpoint |
| :--- | :--- | :--- |
| **Frontend (`client/`)** | React 18, Vite 6, React Router v7, React Hook Form + Zod, Framer Motion, Lucide Icons (`client/src/App.jsx`) | `http://localhost:5173` (proxies `/api` & `/uploads` to `127.0.0.1:5001`) |
| **Backend (`server/`)** | Node.js ESM, Express 4.22, Mongoose 8.24, Helmet, CORS, `express-rate-limit`, `multer`, `pdfkit`, `nodemailer`, `sharp` (`server/src/index.js`, `server/src/app.js`) | `http://localhost:5001/api` |
| **Database** | MongoDB Atlas (`agni_rural_welfare`) with local `mongodb-memory-server` dev fallback & GridFS (`publicFiles`, `privateFiles`) | Configured via `MONGODB_URI` in `server/.env` |
| **Supervisor & Scripts** | Root `package.json`: `npm run dev` / `node tools/dev.cjs`, `npm run build`, `npm test`, `npm run check:predeploy`, `npm run seed` | Runs client + server concurrently |

### Environment Variables Audit (`server/.env`)
All core secrets are present and populated without exposing values:
- **Configured:** `PORT`, `NODE_ENV`, `CLIENT_ORIGIN` (multi-origin string, length 175), `MONGODB_URI`, `MONGODB_DATABASE`, `JWT_ACCESS_SECRET`, `FIELD_ENCRYPTION_KEY`, `SEED_ADMIN_PASSWORD`, `SEED_MEMBER_PASSWORD`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.
- **Missing / Fallback:** `AGNI_UPI_ID` is **not set**, causing donation/welfare QR generation to fall back to hardcoded `"agniruralsociety@sbi"`.
- **SMTP Status:** Verified live on startup (`[EMAIL] SMTP connection verified successfully.`).

---

## 2. Complete Route & Page Inventory

### Frontend Routes (`client/src/App.jsx`)
| Category | Route | Component / Module | Live Browser Status (Pre-Repair) |
| :--- | :--- | :--- | :--- |
| **Public** | `/` | `Home` (`pages.jsx`) | Renders; `0` console errors; `36` images OK |
| **Public** | `/about` | `About` (`pages.jsx`) | **CRASHES** (`ReferenceError: Page is not defined`) |
| **Public** | `/gallery` | `GalleryPage` (`pages.jsx`) | **CRASHES** (`ReferenceError: Page is not defined`) |
| **Public** | `/membership` | `Membership` (`pages.jsx`) | **CRASHES** (`ReferenceError: Page is not defined`) |
| **Public** | `/documentation` | `Documentation` (`pages.jsx`) | **CRASHES** (`ReferenceError: Page is not defined`) |
| **Public** | `/supporters` | `Supporters` (`pages.jsx`) | **CRASHES** (`ReferenceError: Page is not defined`) |
| **Public** | `/contact` | `Contact` (`pages.jsx`) | **CRASHES** (`ReferenceError: Page is not defined`) |
| **Nav Broken Link** | `/feedback` | `*` Fallback (`Not Found`) | **404 `"Record not found"`** (linked in Navbar "More" menu) |
| **Public** | `/volunteer` | `Volunteer` (`pages.jsx`) | Renders; `0` console errors; `5` images OK |
| **Public** | `/jobs` | `JobsPage` (`pages/JobsPage.jsx`) | Renders; `0` console errors |
| **Public** | `/employee-registration` | `EmployeeRegistrationForm` (`features/registration/`) | Renders; **file upload broken** on submit (`Multer` mismatch) |
| **Public** | `/donate` | `Donate` (`workflows.jsx`) | Renders; custom amount clear bug & unverified payment verify |
| **Public** | `/epfo-donate` | `EmployeeWelfarePage` (`features/welfare/`) | Renders; disclaimer present; same custom amount & verify bugs |
| **Public** | `/internship` | `InternshipForm` (`workflows.jsx`) | Renders; `0` console errors |
| **Public** | `/login` | `AuthPage` (`workflows.jsx`) | Renders; Login + Remember Me + Forgot Password link |
| **Public** | `/register` | `AuthPage` (`initialTab="Register"`) | Renders `RegistrationPortal` iframe (`5` empty preview `<img>` elements) |
| **Public** | `/admin/login` | `AuthPage` (`initialTab="Admin"`) | Renders; subject to shared `authLimit` 429 lockout |
| **Public** | `/forgot-password` | `ForgotPasswordPage` (`features/auth/`) | Renders cleanly |
| **Public** | `/reset-password` | `ResetPasswordPage` (`features/auth/`) | Code inspected (not tested with live token in browser) |
| **Public** | `/verify/:id` | `Verify` (`workflows.jsx`) | Renders; exposes PII (`address`, `dob`, `guardian`) & 401 private photo URL |
| **Protected (Auth)** | `/enroll` | `Enrollment` (`workflows.jsx`) | **Verified Live:** Redirects unauthenticated to `/login`; authenticated renders `Cadet enrollment`, 0 broken images, 0 console errors |
| **Protected (Auth)** | `/member` | `Member` (`workflows.jsx`) | **Verified Live:** Renders `Your ARWS Identity Card`; logs `404 /api/members/photo` when user lacks photo; accepted member ID-card PDF download blocked by `AUD-019` |
| **Protected (Admin)** | `/admin` | `Admin` (`workflows.jsx`) | **Verified Live (All 12 Tabs):** `All Applications` tab text truncated (`tabBarOverflow: true`); `Cadets` & `Volunteers` tabs fail (`401`) on private thumbnails (`AUD-012`); direct document download fails (`AUD-020`) |
| **Protected (Admin)** | `/epfo`, `/epfo/*` | `EpfoModule` (`EpfoModule.jsx`) | **Verified Live (Authenticated Admin):** Renders cleanly, 0 broken images, 0 console errors |

*(Note: Backend exposes 88 route registrations including array aliases across `/api/auth/*`, `/api/admin/*`, `/api/epfo/*`, `/api/donations/*`, `/api/welfare-contributions/*`, `/api/receipts/*`, `/api/verify/*`, `/api/files/:id`, `/api/gallery`, `/api/contact`, `/api/cadets`, `/api/internships`, `/api/registration-applications`, `/api/pledges`, `/api/uan-assistance`, `/api/calendar/*`, and `/api/ai/assistant`.)*

---

## 3. Detailed Issue Register

### `AUD-001` — Six Public Pages Crash Immediately with `ReferenceError: Page is not defined`
- **Page / Route:** `/about`, `/gallery`, `/membership`, `/documentation`, `/supporters`, `/contact` (plus exported `ComingSoon`)
- **Component / Feature:** `About`, `GalleryPage`, `Membership`, `Documentation`, `Supporters`, `Contact` in `client/src/pages.jsx`
- **Severity:** **Critical** (Confirmed in live headless Chrome across all 6 routes)
- **Description:** Visiting any of these 6 core public pages immediately triggers the React `<Boundary>` error screen (`"Something went wrong. Please try again."`).
- **Steps to Reproduce:**
  1. Open `http://localhost:5173/about` (or `/gallery`, `/membership`, `/documentation`, `/supporters`, `/contact`).
  2. Observe page content and browser console.
- **Expected Behavior:** The respective page renders its heading, prose, charts, gallery slides, partner cards, or contact form.
- **Actual Behavior:** Screen shows `"Something went wrong. Please try again."` and console throws `ReferenceError: Page is not defined`.
- **Likely Root Cause:** In `client/src/pages.jsx` lines 36–43, `Page` was omitted from `import { copy as c, Reveal, Action, Modal, TextBlocks, ImageTranscript } from "./components";`. Line 240 only has `export { Page } from "./components";`, which re-exports `Page` without binding `Page` in the module's local scope.
- **Relevant Source Files:** `client/src/pages.jsx` (lines 36–43, 240).
- **Recommended Repair:** Add `Page` to the named import block from `"./components"` at the top of `client/src/pages.jsx`.
- **How to Test:** Navigate in Chrome to `/about`, `/gallery`, `/membership`, `/documentation`, `/supporters`, `/contact` and assert zero console errors and expected `<h1>` headings.

---

### `AUD-002` — Employee Registration Document Upload Mismatch & Masked KYC Field Stripping
- **Page / Route:** `/employee-registration` (`POST /api/registration-applications`)
- **Component / Feature:** `EmployeeRegistrationForm` + Backend Registration Parser
- **Severity:** **Critical** (Confirmed via code inspection)
- **Description:** Uploading any file in the 5-step Employee & Field Staff Registration form fails at Multer on submission, and masked KYC/bank identifiers (`aadhaarMasked`, `panMasked`, `bankAccountMasked`, `ifscCode`) are silently dropped by the server parser.
- **Steps to Reproduce:**
  1. Fill Steps 1–3 of `/employee-registration`, attach a photo or document in Step 4, check declarations in Step 5, and submit.
- **Expected Behavior:** Documents are persisted to GridFS `privateFiles` and non-sensitive masked metadata is stored in `RegistrationApplication`.
- **Actual Behavior:** `fetch("/api/registration-applications")` throws `400 Bad Request` (`MulterError: Unexpected field` -> `"Invalid request or upload."`) because the frontend sends field name `"files"` while Multer expects `"attachments"`. Any masked KYC strings are stripped by regex.
- **Likely Root Cause:**
  1. `client/src/features/registration/EmployeeRegistrationForm.jsx` line 221 calls `body.append("files", file, ...)`, whereas `server/src/app.js` line 922 configures `upload.array("attachments", 6)`.
  2. `server/src/modules/registration/registration.service.js` line 25 runs `.filter(([key]) => !/(?:aadhaar|aadhar|pan|income|bankaccount|ifsc)/i.test(key))`, which inadvertently matches and drops masked fields (`aadhaarMasked`, `panMasked`, `bankAccountMasked`) and `ifscCode` constructed by `EmployeeRegistrationForm.jsx` lines 182–209.
- **Relevant Source Files:** `client/src/features/registration/EmployeeRegistrationForm.jsx` (lines 182–225), `server/src/app.js` (line 922), `server/src/modules/registration/registration.service.js` (line 25).
- **Recommended Repair:** Change `body.append("attachments", file, ...)` in `EmployeeRegistrationForm.jsx` (or update server middleware via `upload.fields`/`upload.any` with validation) and clarify/align whether masked display fields (`aadhaarMasked`, `panMasked`, `bankAccountMasked`, `ifscCode`) or explicit privacy removal are desired.
- **How to Test:** Submit a test Employee Registration with a PDF/JPEG attachment via integration test & UI and confirm HTTP 201 + attachment record in MongoDB.

---

### `AUD-003` — Payment Verification Endpoints Issue Official Receipts Without Real Payment Verification & Trust Client Amounts
- **Page / Route:** `/donate`, `/epfo-donate`, `/epfo` (`POST /api/donations/verify`, `POST /api/welfare-contributions/verify`)
- **Component / Feature:** Donation & Welfare UPI Payment Verification + Receipt Generation
- **Severity:** **Critical** (Confirmed via code inspection)
- **Description:** Any unauthenticated user or script can generate an official, numbered payment receipt PDF (`AGNI-RCP-YYYY-XXXX`) marked `"Payment Successful"` / `"Verified"` for any arbitrary INR amount without making any payment.
- **Steps to Reproduce:**
  1. On `/donate` or `/epfo-donate`, fill details for ₹500 and proceed to QR Step 2.
  2. Leave the Transaction ID field blank (or enter `"test"`) and click Verify Payment, OR send a `POST /api/welfare-contributions/verify` with `{ reference, transactionId: "FAKE", amount: 500000 }`.
- **Expected Behavior:** Either real payment gateway signature verification (e.g., Razorpay webhook/order HMAC check) or manual UPI submissions should stay `"Pending Admin Verification"` until an administrator confirms bank credit before issuing an `"Officially Verified"` receipt. Amounts must be read exclusively from the stored server record, never `req.body.amount`.
- **Actual Behavior:**
  1. Frontend (`workflows.jsx:662`, `EpfoDonationSection.jsx:132`, `EmployeeWelfarePage.jsx:183`) auto-fabricates `TXN-UPI-...` if Transaction ID is empty.
  2. Backend (`server/src/app.js:1076-1102`) trusts `req.body.amount`, doesn't verify `reference` existence on `/api/donations/verify`, marks `verified: true` / `verifiedBy: "Automated Gateway"`, and immediately issues + emails a receipt PDF.
  3. Backend (`welfare.controller.js:145`) prefers `Number(amount)` from request body over stored `contribution.amount`.
- **Relevant Source Files:** `server/src/app.js` (lines 1068–1113), `server/src/modules/welfare/welfare.controller.js` (lines 129–174), `client/src/workflows.jsx` (line 662), `client/src/features/epfo/EpfoDonationSection.jsx` (line 132), `client/src/features/welfare/EmployeeWelfarePage.jsx` (line 183).
- **Recommended Repair:** Enforce mandatory UTR/Transaction ID input, verify amounts strictly against the initiated DB record (`pledge.amount` / `contribution.amount`), reject mismatching amounts, and either mark manual UPI claims as `"Pending Admin Verification"` until verified in `/admin` or integrate signed Razorpay payment verification.
- **How to Test:** Attempt `POST /api/welfare-contributions/verify` with mismatched amount or empty transactionId and verify rejection (`400`); verify verified status requires gateway signature or admin approval.

---

### `AUD-004` — Unconditional `/api/auth/refresh` on Every Page Load Exhausts Shared `authLimit` and Triggers 401/429 Lockouts
- **Page / Route:** Global (`App.jsx` mount) + `/login`, `/admin/login`, `/register`, `/reset-password`
- **Component / Feature:** Session Bootstrap (`refreshSession`) & `authLimit` Rate Limiter
- **Severity:** **High** (Confirmed in live headless Chrome — caused `429 Too Many Requests` blocking `/api/auth/admin-login` during audit!)
- **Description:** Every full page load executes `POST /api/auth/refresh` even when the visitor has never logged in. This logs a `401 Unauthorized` network error on every public page load and consumes the shared `authLimit` (`30` requests / 15 min) used by login, admin login, registration, and password reset.
- **Steps to Reproduce:**
  1. Open ~30 public pages or hard-refresh the browser unauthenticated.
  2. Attempt to sign in at `/login` or `/admin/login`.
- **Expected Behavior:** Unauthenticated browsing should not send failing auth refresh requests or lock legitimate users out of `/login` and `/admin/login`.
- **Actual Behavior:** After 30 page loads from the same IP (or shared proxy/NAT), `/api/auth/admin-login`, `/api/auth/login`, `/api/auth/register`, and `/api/auth/reset-password` return `429 Too Many Requests`. Furthermore, `trust proxy` is not set in Express (`server/src/app.js`), so behind a cloud reverse proxy (e.g., Render), all visitors share one rate-limit bucket.
- **Likely Root Cause:** `client/src/App.jsx` line 283 unconditionally invokes `refreshSession()`, while `server/src/app.js` line 358 attaches the same `authLimit` middleware instance (`limit: 30`) to `/api/auth/refresh` and login/register routes.
- **Relevant Source Files:** `client/src/App.jsx` (line 283), `client/src/api.js` (lines 14–37), `server/src/app.js` (lines 199–204, 319–377).
- **Recommended Repair:** Set a lightweight non-sensitive hint flag/cookie (or `GET /api/auth/session` / client `sessionStorage` flag set on login and cleared on logout) before calling `/api/auth/refresh`, give `/api/auth/refresh` its own higher/keyed limiter (or skip `authLimit` when valid cookie exists / separate from login brute-force counter), and configure `app.set("trust proxy", 1)` when behind a proxy.
- **How to Test:** Navigate across 40+ public pages in a fresh browser, confirm `0` `401`/`429` requests on `/api/auth/refresh`, and verify `/admin/login` succeeds cleanly.

---

### `AUD-005` — Navbar "More" Menu Contains Broken 404 `/feedback` Link & Duplicate `/supporters` Link
- **Page / Route:** Global Header Navbar (all pages) & `/feedback`
- **Component / Feature:** Primary Navigation / `.more-menu` in `client/src/App.jsx`
- **Severity:** **High** (Confirmed in live headless Chrome)
- **Description:** Opening the Navbar "More" menu shows a `"Feedback"` link pointing to `/feedback`, which lands on the 404 `"Record not found"` page. Additionally, `"Supporters"` appears twice in `.more-menu`.
- **Steps to Reproduce:**
  1. Click `More` in the top navigation bar and click `Feedback`.
  2. Inspect all items inside `.more-menu`.
- **Expected Behavior:** Clicking `Feedback` opens the Contact & Feedback page directly on the Feedback tab (`/contact?tab=feedback`), and `Supporters` appears once.
- **Actual Behavior:** Navigating to `/feedback` displays `<h1>Record not found</h1>`; `moreItems` contains `/jobs`, `/contact`, `/supporters`, `/feedback`, `/documentation`, and `/supporters` (twice). Also `Contact.jsx` does not read URL query parameters (`?tab=feedback`).
- **Likely Root Cause:** `client/src/App.jsx` lines 426–446 hardcode `Supporters` and `Feedback` alongside `moreLinks.map(...)` where `moreLinks` already contains `Supporters`, and `<Routes>` defines no `/feedback` route.
- **Relevant Source Files:** `client/src/App.jsx` (lines 252–255, 409–447, 743–800), `client/src/pages.jsx` (`Contact`, line 1178).
- **Recommended Repair:** Add `<Route path="/feedback" element={<Navigate to="/contact?tab=feedback" replace />} />` (or pass `initialTab="feedback"`), update `Contact` to read `?tab=feedback`, and remove the duplicate `/supporters` entry in `App.jsx`.
- **How to Test:** Open `More` dropdown at 1440px and 1280px, verify single `Supporters` entry, click `Feedback`, and confirm it opens the Share Feedback form tab.

---

### `AUD-006` — `GalleryPage` Duplicates DB Images and Generates Broken 404 URLs (`/api/gallery/image/:id`)
- **Page / Route:** `/gallery`
- **Component / Feature:** `GalleryPage` (`client/src/pages.jsx`)
- **Severity:** **High** (Confirmed via code inspection — masked in live browser until `AUD-001` `Page` error is fixed)
- **Description:** Once `Page` is imported, `GalleryPage` fetches `GET /api/gallery` (which returns the 47 seeded items with schema `{ src, alt, order }`) and maps them with `src: item.url || '/api/gallery/image/' + item._id`. Neither `item.url` nor `/api/gallery/image/:id` exists in the backend.
- **Steps to Reproduce:** Fix `Page` import in `pages.jsx` and open `/gallery`.
- **Expected Behavior:** The 47 original gallery items (plus any newly uploaded Admin gallery photos using `item.src`) render cleanly without duplicates or 404 image errors.
- **Actual Behavior:** 47 duplicate entries are appended to `galleryList` (inflating count from 50 to 97), each pointing to a `404` URL (`/api/gallery/image/<objectId>`). Also Admin-uploaded photos have `src: "/api/files/<id>.jpg"` and `alt` (no `title`), so `title` becomes `undefined`.
- **Likely Root Cause:** Schema mismatch between `GalleryPage` (`client/src/pages.jsx` lines 503–517) and `Gallery` Mongoose schema / `POST /api/admin/gallery` (`server/src/models.js:336-347`, `server/src/app.js:2253-2258`).
- **Relevant Source Files:** `client/src/pages.jsx` (lines 476–520), `server/src/models.js` (lines 336–348), `server/src/app.js` (lines 975–980, 2242–2264).
- **Recommended Repair:** Deduplicate `dbItems` against `rawGalleryList`/`rawActivitiesList` by `src`/filename, use `item.src` instead of `/api/gallery/image/${item._id}`, and map `item.alt` to `title`/`description`.
- **How to Test:** Load `/gallery` after fix, inspect image counts, upload a test photo in Admin, verify `0` broken `<img>` tags (`naturalWidth > 0`) and `0` 404 network responses.

---

### `AUD-007` — Error `<Boundary>` Does Not Reset on Navigation, Locking Whole App After Any Route Crash
- **Page / Route:** Global (`App.jsx`)
- **Component / Feature:** `Boundary` class component
- **Severity:** **High** (Confirmed via code inspection)
- **Description:** After any route throws an unhandled error caught by `Boundary`, clicking `<Link>` items in the navbar updates the URL in React Router, but `Boundary` continues rendering `"Something went wrong. Please try again."` on every subsequent page until a full browser refresh.
- **Likely Root Cause:** `client/src/App.jsx` line 732 renders `<Boundary>` without `key={location.pathname}` or reset logic.
- **Relevant Source Files:** `client/src/App.jsx` (lines 168–185, 732).
- **Recommended Repair:** Pass `key={location.pathname}` (or reset `failed: false` when `props.pathname` changes).
- **How to Test:** Trigger an error on one route, click a working navbar link like `Volunteer`, and confirm recovery without reload.

---

### `AUD-008` — Employee Welfare CSV Export in Admin Dashboard Always Fails with `401 Unauthorized`
- **Page / Route:** `/admin` -> `"Employee Welfare Desk"` tab
- **Component / Feature:** `AdminWelfareManagement.handleExportContributions`
- **Severity:** **High** (Confirmed via code inspection)
- **Description:** Clicking Export CSV inside the Employee Welfare Admin tab opens `/api/admin/welfare-contributions/export?status=...&token=` with an empty `token` parameter.
- **Likely Root Cause:** `client/src/features/welfare/AdminWelfareManagement.jsx` line 155 looks up `localStorage.getItem("agni_token") || localStorage.getItem("token")`, whereas `client/src/api.js` keeps JWT `accessToken` strictly in memory.
- **Relevant Source Files:** `client/src/features/welfare/AdminWelfareManagement.jsx` (lines 154–158), `client/src/api.js` (lines 1, 89–97).
- **Recommended Repair:** Replace `window.open(...)` with `await download(\`/admin/welfare-contributions/export?status=${contribStatus}\`, "welfare-contributions.csv")` from `client/src/api.js`.
- **How to Test:** Sign in as Admin, open Employee Welfare Desk, click Export CSV, and verify authenticated CSV download (`200 OK`).

---

### `AUD-009` — Public Credential Verification (`/api/verify/:id`) Leaks Home Address/DOB and Returns Broken Private Photo URL
- **Page / Route:** `/verify/:id` & `GET /api/verify/:id`
- **Component / Feature:** Public QR ID Card Verification
- **Severity:** **High** (Confirmed via code inspection)
- **Description:**
  1. Privacy leak: Unauthenticated callers querying `/api/verify/:id` receive sensitive PII including `address`, `dob`, and `guardian` inside `cardRecord` and the top-level JSON.
  2. Broken ID photo: `photoUrl` points to `/api/files/${record.photoFileId}`. Because applicant photos are stored in the `privateFiles` GridFS bucket, `/api/files/:id` rejects unauthenticated public QR scans with `401 Unauthorized`.
- **Relevant Source Files:** `server/src/app.js` (lines 298–317, 710–765).
- **Recommended Repair:** Restrict `/api/verify/:id` public response strictly to non-sensitive verification fields (Name, Registration Number, Category, Status, Validity dates — no home address or DOB), and decide whether approved member ID photos are explicitly consented/scoped for public QR verification or served via a signed verification photo endpoint.
- **How to Test:** Fetch `/api/verify/<valid-id>` unauthenticated; assert `address`/`dob` are omitted and ID card photo loads (`200 OK` or intentional placeholder).

---

### `AUD-010` — Employee Registrations Misclassified as `MEMBER` and Omitted from Admin Filters/Tabs
- **Page / Route:** `/admin` ("All Applications" / "Members" tabs)
- **Component / Feature:** Application Categorization & Badge Styling
- **Severity:** **High** (Confirmed via code inspection)
- **Description:**
  1. `getApplicationCategory` in `server/src/app.js` lines 1132–1144 maps `Employee` applications to `"MEMBER"`.
  2. Admin dashboard has no `"Employees"` tab or `"Employee"` category dropdown option (`workflows.jsx:2981-2994, 3112-3118`).
  3. Category badge CSS classes in `workflows.jsx` lines 3371 & 3485 compare `item.category === "Cadets"` / `"Volunteers"` / `"Intern & Alumni"` against uppercase API values (`"CADET"`, `"VOLUNTEER"`, `"INTERN"`, `"ALUMNI"`), so every row falls back to `.cat-members`.
- **Relevant Source Files:** `server/src/app.js` (lines 1132–1145), `client/src/workflows.jsx` (lines 2981–2994, 3112–3118, 3371, 3485).
- **Recommended Repair:** Add `if (/employee/i.test(typeStr)) return "EMPLOYEE";` in `getApplicationCategory`, add an `"Employees"` tab/filter option in `Admin`, and normalize category badge matching with `.toUpperCase()`/`includes()`.
- **How to Test:** Submit an Employee registration and inspect `/admin` table badges, filter dropdown, and tab counts.

---

### `AUD-011` — Clearing or Zeroing Custom Amount Input Leaves Stale Amount & Active Pay CTA
- **Page / Route:** `/donate`, `/epfo-donate`, `/epfo` (Donation tab)
- **Component / Feature:** `Donate`, `EmployeeWelfarePage`, `EpfoDonationSection` custom amount handlers
- **Severity:** **Medium** (Confirmed in live headless Chrome on `/donate`)
- **Description:** Clearing the `"Or Enter Custom Contribution Amount"` `<input type="number">` or entering `0` leaves the input blank while keeping `amount = 1000` in React state and displaying `"PROCEED TO PAY ₹1,000"` on the submit button.
- **Likely Root Cause:** `handleCustomAmountChange` only calls `setAmount(num)` inside `if (!Number.isNaN(num) && num > 0)`, ignoring empty/zero/invalid edits (`workflows.jsx:582-590`, `EmployeeWelfarePage.jsx:82-90`, `EpfoDonationSection.jsx:51-59`).
- **Recommended Repair:** Update `setAmount(raw === "" || Number.isNaN(num) ? 0 : num)` so button labels and form validation accurately reflect the cleared/zero value.
- **How to Test:** Clear the custom amount field on `/donate` and `/epfo-donate`; verify button displays `₹0` or disables until a positive amount is entered.

---

### `AUD-012` — Admin Table Applicant Thumbnails Fail (`401`) for Private Photos, Tab Text Truncated, & Gallery Lacks Delete Action
- **Page / Route:** `/admin` -> All 12 Tabs, Applications Table & Gallery Tab
- **Component / Feature:** `Admin` (`client/src/workflows.jsx` lines 3294–3301, 3381–3386, 3590–3594)
- **Severity:** **Medium** (Confirmed **LIVE** in Chrome on `Cadets` and `Volunteers` tabs)
- **Description:**
  1. `<img src="/api/files/${item.photoFileId}" />` in the Admin applications table and Details Modal cannot send the in-memory Bearer token (`api.js`), causing live `401 Unauthorized` failed requests and broken thumbnails on the `Cadets` and `Volunteers` tabs whenever `photoFileId` is in `privateFiles`.
  2. Live browser check at `1440×900` also detected `tabBarOverflow: true` and `truncated: true` on the `"All Applications"` tab button.
  3. The Admin Gallery tab renders uploaded photos with no Delete/Remove button or backend `DELETE /api/admin/gallery/:id` endpoint.
- **Relevant Source Files:** `client/src/workflows.jsx` (lines 3294–3301, 3381–3386, 3590–3594), `client/src/styles.css`.
- **Recommended Repair:** Fetch private thumbnails via `api(\`/files/${id}\`, { blob: true })` (like `FileViewer`), adjust `.admin-toolbar .tab-bar button` padding/min-width so `"All Applications"` never truncates, and add a `DELETE /api/admin/gallery/:id` workflow.

---

### `AUD-013` — Security & File Upload Hardening Gaps (`?token=` JWT, `Origin: null`, Arbitrary Uploads, Stale Size Msg)
- **Page / Route:** Backend API Middleware (`server/src/auth.js`, `server/src/app.js`, `server/src/uploads.js`)
- **Component / Feature:** Auth middleware, CORS, Multer/GridFS uploads
- **Severity:** **Medium** (Confirmed via code inspection)
- **Description:**
  1. `server/src/auth.js` line 26 accepts Bearer JWTs in `req.query.token` (`?token=...`), exposing credentials in browser history, referrers, and logs.
  2. `server/src/app.js` line 128 (`isOriginAllowed`) returns `true` for `requestOrigin === "null"` paired with `credentials: true`.
  3. `server/src/uploads.js` lines 61 & 165 accepts arbitrary file extensions/MIME types on form uploads and serves them with `Content-Disposition: inline` (an uploaded `.svg` or `.html` served inline executes in the site origin when opened).
  4. `server/src/app.js` line 2380 reports `"Upload must be 2 MB or smaller."` on `LIMIT_FILE_SIZE`, conflicting with `MAX_FILE_SIZE = 5 * 1024 * 1024` (5 MB) in `server/src/uploads.js` line 8.
- **Recommended Repair:** Remove query-string JWT support (use `fetch` + `Authorization` header with Blob URLs everywhere), reject `Origin: "null"` in production CORS, restrict allowed extensions/MIME types (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `.doc/.docx`) and set `Content-Disposition: attachment` for non-raster downloads, and align the `5 MB` error message.

---

### `AUD-014` — Inconsistent Organization Contact Email, Domain, UPI ID Fallback & 80G Tax Claims
- **Page / Route:** `/epfo-donate`, `/verify/:id`, Receipt PDFs, ID Card PDFs, AI Assistant, Emails
- **Component / Feature:** Branding & Statutory Metadata
- **Severity:** **Medium** (Confirmed via code inspection)
- **Description:** Official contact records in `client/src/content/site.json` state `arws008@gmail.com` and `https://agniruralwelfaresociety.org.in/`. However:
  - `EmployeeWelfarePage.jsx` line 336 displays `agniruralwelfare@gmail.com`.
  - `workflows.jsx` line 1757, `receipt.service.js` lines 503/546/612, and `id-card.js` line 334 display `contact@agniruralwelfare.org` and `https://agniruralwelfare.org`.
  - `AGNI_UPI_ID` is unset in `server/.env`, falling back to `agniruralsociety@sbi` (must be confirmed against actual society bank UPI).
  - `EpfoDonationSection.jsx:161` and `server/src/ai-service.js` advertise **80G tax deduction**, while `EmployeeWelfarePage.jsx:332` explicitly avoids asserting 80G eligibility.
- **Recommended Repair:** Centralize contact email (`arws008@gmail.com`) and URL, verify `AGNI_UPI_ID` and official 80G status with the organization owner, and keep all pages/PDFs/AI responses strictly consistent.

---

### `AUD-015` — Admin Donation CSV Export Exports Only Current Page & Lacks CSV Formula-Injection Escaping
- **Page / Route:** `/admin` -> `"Donation Management"` tab
- **Component / Feature:** `AdminDonationManagement.handleExportCsv` (`client/src/features/donations/AdminDonationManagement.jsx` lines 137–180)
- **Severity:** **Medium** (Confirmed via code inspection)
- **Description:** Exporting CSV in Donation Management builds the CSV in browser memory solely from the currently displayed 15-row page rather than all filtered DB rows, and does not neutralize leading `=`, `+`, `-`, `@` characters in user-supplied fields (`fullName`, `address`, `message`), creating Excel/Sheets formula-injection risk.
- **Recommended Repair:** Add a backend `/api/admin/donations/export` endpoint using `csv-stringify` with formula sanitization (consistent with `/api/admin/epfo/export` and `/api/admin/:collection/export`) and call `download(...)`.

---

### `AUD-016` — Mobile Header Wordmark Wrapping (`86px`) & Broken Empty Preview `<img>` Elements Inside `/register` Iframe
- **Page / Route:** Global Mobile (`375×812`) & `/register` (`RegistrationPortal`)
- **Component / Feature:** `.site-header` mobile sizing + `registration-document.js`
- **Severity:** **Medium** (Confirmed in live headless Chrome)
- **Description:**
  1. At `375px` mobile width, `.wordmark-text` wraps onto 2+ lines inflating header height from `61px` to `86px` next to Theme toggle, Login, Donate, and Hamburger buttons.
  2. Inside `/register`'s `<iframe srcDoc>`, 5 `<img>` preview placeholders exist with empty `src=""`, flagged by the browser DOM as broken images (`complete && naturalWidth === 0`) before a user selects a file.
- **Relevant Source Files:** `client/src/styles.css` (mobile `.site-header` / `.wordmark` styles), `client/src/features/registration/registration-document.js`.
- **Recommended Repair:** Constrain `.wordmark-tagline` / `.wordmark-title` font-size or hide tagline under `420px` so mobile navbar stays single-row (`~60px`), and omit or render `<img>` preview elements in `registration-document.js` only after a valid preview URL is loaded.

---

### `AUD-017` — Missing Dynamic Page Titles for New Routes & Unmet Root DevDependencies
- **Page / Route:** `/jobs`, `/employee-registration`, `/epfo-donate`, `/forgot-password`, `/reset-password`, Root `package.json`
- **Component / Feature:** `App.jsx` title effect (`line 294`) + Root `npm list`
- **Severity:** **Low** (Confirmed in code & CLI)
- **Description:** `client/src/App.jsx` line 294 computes `document.title` from `c.nav` (`site.json`), which omits `/jobs` (uses `"Jobs"` or lacks `/employee-registration`, `/epfo-donate`, `/forgot-password`, `/reset-password`), leaving duplicate titles (`Agni Rural Welfare Society · Agni Rural Welfare Society`). Root `npm list` also reports unmet devDependencies (`ffmpeg-static`, `ffprobe-static`, `prettier`, `sharp`) because dependencies were installed inside `client/` and `server/` rather than root.
- **Recommended Repair:** Add a complete route-to-title map in `App.jsx` and clean up unused root `devDependencies` or run root install if maintainer scripts (`tools/crop-assets.cjs`, etc.) are needed.

---

### `AUD-018` — Native `window.alert()` / `window.prompt()` Used in Admin Modals & Unneeded `/api/members/photo` `404`
- **Page / Route:** `/admin`, `/member`
- **Component / Feature:** `AdminDonationManagement.jsx:130,139`, `AdminWelfareManagement.jsx:148`, `EpfoModule.jsx:2440`, `Member` (`workflows.jsx:1860`)
- **Severity:** **Low** (Confirmed in live browser & code inspection)
- **Description:** Several Admin actions rely on blocking browser `window.alert()`/`window.prompt()` dialogs instead of the themed `Modal`/`useConfirmationDialog` system used elsewhere in the app. Additionally, `/member` unconditionally requests `GET /api/members/photo`, returning a `404` console/network error whenever a user (such as `demo.admin` or applicants without an uploaded photo) visits `/member`. *(Note: FAQ accordion buttons on `/epfo-donate` were tested live in Chrome and verified functional, toggling `aria-expanded` from `false` to `true`.)*
- **Recommended Repair:** Replace `alert()` and `prompt()` calls with the existing accessible `Modal` and `showConfirmation` components, and include `hasPhoto: Boolean(u.photo)` in `publicUser(u)` so `/member` skips `/api/members/photo` when absent.

---

### `AUD-019` — Approved (`"accepted"`) Members & Cadets Blocked (`403 Forbidden`) from Downloading Own ID Cards
- **Page / Route:** `/member` -> `Download ID Card` (`GET /api/members/id-card`, `GET /api/cadets/:id/id-card`)
- **Component / Feature:** Member & Cadet Self-Service ID Card Download (`server/src/app.js`, `client/src/workflows.jsx`)
- **Severity:** **Critical** (Confirmed via code inspection)
- **Description:** When an administrator accepts an application in `/admin` (`handleAcceptApplication`), the backend sets `status = "accepted"` on the `User`, `Cadet`, `Internship`, or `RegistrationApplication` record. However:
  1. `GET /api/members/id-card` (`server/src/app.js` line 557) rejects any non-admin user whose `status !== "approved"` with `403 Forbidden` (`"Your identity card will be available after administrator approval."`).
  2. `GET /api/cadets/:id/id-card` (`server/src/app.js` line 874) similarly rejects any cadet record whose `item.status !== "approved"` with `403 Forbidden`.
  3. On `/member`, `workflows.jsx` line 1963 hides the Cadet ID Card download button unless `a.status === "approved"`.
- **Expected Behavior:** Both `"approved"` and `"accepted"` statuses should allow authenticated owners to download their official ID cards.
- **Relevant Source Files:** `server/src/app.js` (lines 557, 874, 1254, 1307), `client/src/workflows.jsx` (lines 1885, 1963).
- **Recommended Repair:** Update status checks in `app.js` lines 557 & 874 and `workflows.jsx` line 1963 to `["approved", "accepted"].includes(status)`.
- **How to Test:** Accept a pending member & cadet via `/admin`, sign in as that member, and click `Download ID Card` on `/member`; confirm `200 OK` PDF download.

---

### `AUD-020` — Admin Details Modal Document Download Links Fail with `401 Unauthorized`
- **Page / Route:** `/admin` -> View Details Modal -> Document Download icon
- **Component / Feature:** `Admin` Details Modal (`client/src/workflows.jsx` lines 3655–3662)
- **Severity:** **High** (Confirmed via code inspection)
- **Description:** Clicking the document preview chip uses `FileViewer` (which sends the Bearer JWT via `fetch`), but clicking the adjacent `<a href="/api/files/${file.fileId}" download>` download button triggers a raw browser navigation without an `Authorization` header, failing with `401 Unauthorized` (`{"message":"Please sign in."}`) for all private application attachments (`privateFiles`).
- **Relevant Source Files:** `client/src/workflows.jsx` (lines 3655–3662).
- **Recommended Repair:** Replace `<a href=...>` with a `<button onClick={() => download(\`/files/${file.fileId}\`, file.filename || "document")}>` using `download()` from `client/src/api.js`.
- **How to Test:** Open an application with uploaded documents in `/admin` and click the Download button; confirm authenticated PDF/image download succeeds (`200 OK`).

---

### `AUD-021` — AI Assistant Supplies Fabricated Phone Numbers (`+91 94331 23456`) and Email (`agniruralsociety@gmail.com`)
- **Page / Route:** Global (`AiNgoAssistant` widget & `POST /api/ai/assistant`)
- **Component / Feature:** `server/src/ai-service.js` & `client/src/services/ai-client-fallback.js`
- **Severity:** **High** (Confirmed via code inspection)
- **Description:** Both the server AI assistant prompt/knowledge base (`server/src/ai-service.js` lines 328–329, 516, 629, 703, 826) and the client offline fallback (`client/src/services/ai-client-fallback.js` lines 110–111, 195) output unverified/invented phone numbers (`+91 94331 23456`, `+91 98300 65432`) and email (`agniruralsociety@gmail.com`) instead of the verified organization contact details in `site.json` (`+91 9433834013`, `arws008@gmail.com`).
- **Recommended Repair:** Update both files to reference exact verified organization contact metadata (`+91 94338 34013`, `arws008@gmail.com`) from `site.json`.
- **How to Test:** Ask `AGNI Assistant` `"Where is AGNI located and how can I contact?"` and verify response shows `+91 94338 34013` and `arws008@gmail.com`.

---

### `AUD-022` — WCAG AA Contrast Failures in Light & Dark Modes + Theme Auto-Rotation Side Effects + Bundle Size
- **Page / Route:** `/employee-registration` (Dark), `/donate`, `/epfo-donate`, `/jobs`, `/login`, `/volunteer` (Light), Production Bundle
- **Component / Feature:** Theme CSS tokens, `EmployeeRegistrationForm.jsx`, `theme-manager.js`, `workflows` chunk
- **Severity:** **High** (Confirmed **LIVE** in headless Chrome contrast & Vite build checks)
- **Description:**
  1. **Dark Mode Contrast (`2.11:1` – `3.49:1`):** On `/employee-registration`, active step label `"Personal"` renders dark `#0a5c53` (`rgb(10, 92, 83)`) text on `#0e221c` (`rgb(14, 34, 28)`) yielding **`2.11:1`** contrast (nearly unreadable), and muted step/subtitle text renders `#64748b` at **`3.49:1`**.
  2. **Light Mode Contrast (`2.46:1` – `4.10:1`):** Across rotated themes in Light mode, solid badges/buttons fail WCAG AA `4.5:1`: e.g. `/jobs` badges/buttons white on `#059669` (`3.77:1`), `/epfo-donate` buttons white on `#ea580c` (`3.56:1`), `/donate` white on `#a855f7` (`3.96:1`) and header accent `#c084fc` on `#faf5ff` (`2.46:1`), `/login` CTA white on `#0284c7` (`4.10:1`).
  3. **Theme Auto-Rotation Without Selector (`theme-manager.js:272-315`):** Because `getCurrentTheme()` calls `rotateToNextTheme()` whenever `agni_selected_theme_id` is unset, full page navigations automatically cycle through all 15 hidden themes (`Dreamwave`, `Terracotta`, `Ocean Breeze`, etc.), causing inconsistent UI colors and contrast between visits even though the theme dropdown was hidden.
  4. **Performance Note:** Vite builds `workflows-BSnUjOza.js` as a single **768.08 kB** (`145.96 kB` gzip) bundle containing `Admin`, `Member`, `Enrollment`, `InternshipForm`, `Donate`, `AuthPage`, and `Verify`. Splitting `Admin` into its own lazy chunk would improve initial load for public donors/applicants.
- **Recommended Repair:** Replace hardcoded hex colors in `EmployeeRegistrationForm.jsx` with high-contrast CSS variables for Light/Dark modes, darken `--primary` button fills / lighten `--text` tokens across Light subthemes to achieve `>= 4.5:1`, default `getCurrentTheme()` to a stable accessible theme (e.g. `emerald-grove` / `midnight-forest`) when manual selector is absent, and split `Admin` out of `workflows.jsx`.

---

## 4. Verification Gaps (Could Not Be Fully Verified Live)

1. **Direct Browser Testing of `/reset-password?token=...` & Admin Mutation Actions:** Live password-reset token redemption, form submissions into Atlas, and live Admin Accept/Decline/Email trigger flows were intentionally avoided in Chrome so no fake production records, receipts, or external emails were dispatched. These flows are covered by the existing **76/76 passing backend tests** (`npm --prefix server test`) running against isolated `mongodb-memory-server`.
2. **Real Payment Gateway Settlement:** Live UPI/Razorpay money movement was not triggered per safety rules (`AUD-003` was established directly from server & client source inspection).

---

## 5. Recommended Repair Priority Order

1. **P0 — Restore Crashing Public Pages (`AUD-001`, `AUD-007`):** Import `Page` in `client/src/pages.jsx` and add `key={location.pathname}` on `<Boundary>` in `client/src/App.jsx`.
2. **P0 — Unblock Approved Member/Cadet ID Cards & Rate Limits (`AUD-019`, `AUD-004`):** Allow `"accepted"` alongside `"approved"` in `/api/members/id-card`, `/api/cadets/:id/id-card`, and `Member` UI; avoid blind unauthenticated `/api/auth/refresh` calls, separate refresh from login `authLimit`, and set `trust proxy`.
3. **P0 — Fix Navbar Links, Gallery Image Mapping & Employee Registration Uploads (`AUD-005`, `AUD-006`, `AUD-002`, `AUD-010`):** Wire `/feedback`, deduplicate `/supporters`, fix `GalleryPage` `/api/gallery` mapping (`src`/`alt` + deduplication), fix `"attachments"` upload field name + masked KYC retention, and add `"EMPLOYEE"` categorization/tab in Admin.
4. **P1 — Fix Admin File Downloads/Thumbnails, Welfare/Donation Exports, Verification PII & Payment Verification (`AUD-020`, `AUD-012`, `AUD-008`, `AUD-015`, `AUD-009`, `AUD-003`):** Use authenticated `download()`/`fetch` blobs for Admin files/thumbnails/CSV exports (with formula sanitization), restrict `/api/verify/:id` PII, and lock payment verification to DB amounts + proper verification status.
5. **P2 — Reconcile Verified Contact Info / AI Data, Contrast, Security & Responsive Polish (`AUD-021`, `AUD-022`, `AUD-011`, `AUD-013`, `AUD-014`, `AUD-016`, `AUD-017`, `AUD-018`):** Replace fabricated AI assistant phone/emails and conflicting domain/80G text, fix `/employee-registration` Dark mode (`2.11:1`) and Light mode button contrast + disable involuntary theme rotation, fix custom amount clear/zero edge case, harden CORS/`uploads.js`/`?token=` JWTs, tighten mobile 375px header, remove empty `/register` placeholder `<img>`s, split large `workflows` bundle, and replace `alert()`/`prompt()`.
