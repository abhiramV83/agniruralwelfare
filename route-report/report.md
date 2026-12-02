# Route Integrity & MERN API Audit Report

Generated: 2026-12-02T15:40:37.115Z
Total checks executed: **44** | Passed: **44** | Failed: **0**

## A. Route & API Inventories
- Frontend routes: `route-report/routes.md`
- Backend Express routes: `route-report/backend-routes.md`

## B. Role-Access Matrix

| Route | Member | Admin | Unauthenticated |
| --- | --- | --- | --- |
| `/` & public pages | Allowed | Allowed | Allowed |
| `/login`, `/register`, `/admin/login` | Allowed | Allowed | Allowed |
| `/verify/:id` | Allowed | Allowed | Allowed |
| `/enroll`, `/member` | Allowed | Allowed | Redirect -> `/login?next=...` |
| `/admin` | 403 Access Denied | Allowed | Redirect -> `/admin/login?next=%2Fadmin` |

## C. Check Results

| Route | Role | Check | Expected | Actual | Result |
| --- | --- | --- | --- | --- | --- |
| `/` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/about` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/gallery` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/jobs` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/documentation` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/membership` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/volunteer` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/supporters` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/donate` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/contact` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/login` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/register` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/admin/login` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/internship` | unauthenticated | dev-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/about` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/gallery` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/jobs` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/documentation` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/membership` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/volunteer` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/supporters` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/donate` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/contact` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/login` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/register` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/admin/login` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/internship` | unauthenticated | preview-deep-link | 1 h1, title, 0 errors | h1=1, err=0 | PASS |
| `/enroll` | unauthenticated | return-to-redirect | /login?next=%2Fenroll | http://127.0.0.1:4184/login?next=%2Fenroll | PASS |
| `/login?next=//evil.com` | unauthenticated | open-redirect-guard | stays on local origin | http://127.0.0.1:4184 | PASS |
| `//about/` | unauthenticated | path-normalization | /about | /about | PASS |
| `/xyz` | unauthenticated | error-or-404-state | renders heading cleanly | Record not found | PASS |
| `/verify/nonexistent` | unauthenticated | error-or-404-state | renders heading cleanly | Member verification | PASS |
| `/verify/abc` | unauthenticated | error-or-404-state | renders heading cleanly | Member verification | PASS |
| `/verify/-1` | unauthenticated | error-or-404-state | renders heading cleanly | Member verification | PASS |
| `/verify/%3Cscript%3E` | unauthenticated | error-or-404-state | renders heading cleanly | Member verification | PASS |
| `/admin` | admin | admin-access | /admin rendered | /admin | PASS |
| `/admin` | logged-out | back-after-logout | not /admin | /admin/login | PASS |
| `/api/auth/register` | member | create-test-member | 201 | 201 | PASS |
| `/admin` | member | unauthorized-375-light | Access Denied | Access Denied | PASS |
| `/admin` | member | unauthorized-1440-light | Access Denied | Access Denied | PASS |
| `/admin` | member | unauthorized-375-dark | Access Denied | Access Denied | PASS |
| `/admin` | member | unauthorized-1440-dark | Access Denied | Access Denied | PASS |
| `/verify/ARWS-CAD-2026-0001` | backend-down | no-mock-fallback | no fake record rendered | error/empty state | PASS |