# Frontend Route Inventory (`client/src/App.jsx`)

| Path | Component | Lazy Loading | Layout | Auth | Allowed Roles | URL Params | Query Params | Initial API Calls | Navigation Sources | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | `Home` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar, Wordmark, 404 Home | Verified |
| `/about` | `About` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar, Footer | Verified |
| `/gallery` | `GalleryPage` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `GET /api/gallery`, `POST /api/auth/refresh` | Navbar ("Activities"), Footer | Verified |
| `/jobs` | `ComingSoon` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar ("Jobs & Internships") | Verified |
| `/documentation` | `Documentation` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar More | Verified |
| `/membership` | `Membership` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar, Footer | Verified |
| `/volunteer` | `Volunteer` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar More | Verified |
| `/supporters` | `Supporters` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar More | Verified |
| `/donate` | `Donate` | Lazy | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar CTA, Mobile CTA | Verified |
| `/contact` | `Contact` | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Navbar, Footer | Verified |
| `/login` | `AuthPage` | Lazy | Site Header + Footer | Public | All | — | `next` | `GET /api/site-content`, `POST /api/auth/refresh` | Header Login Menu, `Protected` | Verified |
| `/register` | `AuthPage(Register)` | Lazy | Site Header + Footer | Public | All | — | `next` | `GET /api/site-content`, `POST /api/auth/refresh` | Header Login Menu, Mobile Nav | Verified |
| `/admin/login` | `AuthPage(Admin)` | Lazy | Site Header + Footer | Public | All | — | `next` | `GET /api/site-content`, `POST /api/auth/refresh` | Header Login Menu, `Protected(admin)` | Verified |
| `/internship` | `InternshipForm` | Lazy | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Jobs / Cards | Verified |
| `/enroll` | `Enrollment` | Lazy | Site Header + Footer + `Protected` | Protected | `member`, `admin` | — | — | `GET /api/auth/me`, `GET /api/site-content` | Post-login/register, Member | Verified |
| `/member` | `Member` | Lazy | Site Header + Footer + `Protected` | Protected | `member`, `admin` | — | — | `GET /api/auth/me`, `GET /api/cadets/mine`, `GET /api/members/photo` | Header Account Menu, Post-login | Verified |
| `/admin` | `Admin` | Lazy | Site Header + Footer + `Protected(admin)` | Protected | `admin` | — | — | `GET /api/admin/stats`, `GET /api/admin/applications` | Header Account Menu, Admin Login | Verified |
| `/verify/:id` | `Verify` | Lazy | Site Header + Footer | Public | All | `id` | — | `GET /api/verify/:id` | ID Card QR Code | Verified |
| `*` | 404 View | Eager | Site Header + Footer | Public | All | — | — | `GET /api/site-content`, `POST /api/auth/refresh` | Fallback | Verified |

## Comparison Against Prompt's Expected Route Set
- Present in this app: `/`, `/login`, `*` (Catch-all 404).
- Not applicable to this NGO domain (absent by design): `/dashboard` (replaced by `/member` and `/admin`), `/participants*`, `/assessments*`, `/interventions`, `/model-performance`, `/fairness`, `/model-card`, `/audit-logs`.
- Extra domain routes: `/about`, `/gallery`, `/jobs`, `/documentation`, `/membership`, `/volunteer`, `/supporters`, `/donate`, `/contact`, `/register`, `/admin/login`, `/internship`, `/enroll`, `/member`, `/admin`, `/verify/:id`.
- Shadowed/duplicate routes: None (`*` is the final route; static `/admin/login` precedes/does not collide with `/admin`).
