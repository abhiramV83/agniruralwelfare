# Express Backend Route Inventory (`server/src/app.js`)

| Method | Full Path | Router | Middleware / Auth | Allowed Roles | Validation |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/health` | `app` | Public | All | — |
| `GET` | `/api/site-content` | `app` | Public | All | — |
| `POST` | `/api/ai/assistant` | `app` | `submissionLimit` | All | `answerNgoInquiry` |
| `GET` | `/api/files/:id` | `app` | Public for `publicFiles`; `auth` for `privateFiles` | All / `member`, `admin` | ObjectId / file lookup |
| `POST` | `/api/auth/register` | `app` | `authLimit`, `upload.fields` | All | `registerAccount` (Zod + password policy) |
| `POST` | `/api/auth/login` | `app` | `authLimit` | All | `loginSchema` (Zod) |
| `POST` | `/api/auth/admin-login` | `app` | `authLimit` | `admin` | `loginSchema` (Zod) + `role === "admin"` |
| `POST` | `/api/auth/refresh` | `app` | `authLimit` | Cookie `agni_refresh` | `Session` tokenHash lookup |
| `POST` | `/api/auth/logout` | `app` | Public (cookie) | All | `Session.deleteOne` |
| `GET` | `/api/auth/me` | `app` | `auth` | `member`, `admin` | JWT Bearer |
| `GET` | `/api/members/photo` | `app` | `auth` | `member`, `admin` | GridFS `privateFiles` |
| `GET` | `/api/members/id-card` | `app` | `auth` | `member`, `admin` | Status approved check |
| `GET` | `/api/verify/:id` | `app` | Public | All | Public-safe fields only |
| `GET` | `/api/verify/:id/qr` | `app` | Public | All | QR PNG stream |
| `POST` | `/api/cadets` | `app` | `auth`, `submissionLimit`, `upload.fields` | `member`, `admin` | `cadetSchema` (Zod) |
| `GET` | `/api/cadets/:id/id-card` | `app` | `auth` | Owner or `admin` | Ownership check |
| `GET` | `/api/cadets/mine` | `app` | `auth` | `member`, `admin` | `user: req.user._id` |
| `POST` | `/api/internships` | `app` | `submissionLimit`, `upload.single("cv")` | All | `internshipSchema` (Zod) |
| `POST` | `/api/registration-applications` | `app` | `submissionLimit`, `upload.array("attachments", 6)` | All | `submitRegistrationApplication` |
| `POST` | `/api/pledges` | `app` | `submissionLimit` | All | `pledgeSchema` (Zod) |
| `POST` | `/api/contact` | `app` | `submissionLimit` | All | Field validation |
| `GET` | `/api/gallery` | `app` | Public | All | — |
| `GET` | `/api/admin/stats` | `app` | `auth`, `adminOnly` | `admin` | — |
| `GET` | `/api/admin/applications` | `app` | `auth`, `adminOnly` | `admin` | — |
| `POST` | `/api/admin/applications/:source/:id/accept` | `app` | `auth`, `adminOnly` | `admin` | Source + ID + date range |
| `POST` | `/api/admin/applications/:source/:id/generate-id-card` | `app` | `auth`, `adminOnly` | `admin` | Source + ID |
| `POST` | `/api/admin/applications/:source/:id/send-approval-email` | `app` | `auth`, `adminOnly` | `admin` | Source + ID |
| `POST` | `/api/admin/applications/:source/:id/decline` | `app` | `auth`, `adminOnly` | `admin` | Reason validation |
| `POST` | `/api/admin/applications/:source/:id/send-rejection-email` | `app` | `auth`, `adminOnly` | `admin` | Source + ID |
| `POST` | `/api/admin/applications/:source/:id/retry-email` | `app` | `auth`, `adminOnly` | `admin` | Source + ID |
| `GET` | `/api/admin/applications/:source/:id/id-card` | `app` | `auth`, `adminOnly` | `admin` | Source + ID |
| `PATCH` | `/api/admin/applications/:source/:id` | `app` | `auth`, `adminOnly` | `admin` | Status/details update |
| `GET` | `/api/admin/:collection/export` | `app` | `auth`, `adminOnly` | `admin` | Collection allowlist |
| `GET` | `/api/admin/:collection` | `app` | `auth`, `adminOnly` | `admin` | Collection allowlist |
| `PATCH` | `/api/admin/:collection/:id` | `app` | `auth`, `adminOnly` | `admin` | Collection allowlist + ObjectId |
| `GET` | `/api/admin/internships/:id/cv` | `app` | `auth`, `adminOnly` | `admin` | ObjectId |
| `POST` | `/api/admin/gallery` | `app` | `auth`, `adminOnly`, `upload.single("image")` | `admin` | `alt` + image decode |
| `POST` | `/api/admin/ai/insights` | `app` | `auth`, `adminOnly` | `admin` | Application payload |
| `POST` | `/api/admin/ai/draft-content` | `app` | `auth`, `adminOnly` | `admin` | Topic/type/tone |
