# Initial Security and Deployment Audit

Audit date: 2026-12-02  
Scope: current `main` branch source inspection. No production credentials or live database were accessed.

## Findings

### Critical before public deployment
- **JWT fallback secret:** `backend/src/auth.js` uses `dev-only-change-me` when `JWT_SECRET` is absent. Production startup must fail closed without a strong secret, or authentication should be replaced with Supabase Auth.
- **Ephemeral JSON persistence:** `backend/src/db.js` stores users and documents in a local JSON file. This is not suitable for serverless deployment, concurrent writes, backups or multi-instance production.
- **No account protections:** registration currently has no password length policy, email verification, rate limiting or abuse controls.
- **Placeholder AI:** `/api/ai/draft` echoes the prompt and returns a hard-coded empty draft. It is not AI generation.
- **No frontend auth flow:** the dashboard currently uses sample account/customer/document data and does not attach bearer tokens to API calls.
- **Hard-coded API origin:** `frontend/app.js` calls `http://localhost:4000`, which breaks on a deployed domain.
- **Missing stylesheet:** both `frontend/index.html` and `frontend/dashboard.html` reference `styles.css`, but the file is not present in the tracked frontend directory.
- **CORS is unrestricted:** `cors()` currently allows requests from any origin.

### Important correctness issues
- Document totals are accepted from the browser rather than calculated and validated by the API.
- Document items and customer fields are not sufficiently validated.
- Document numbers are generated from a local counter and can collide across deployments.
- PDF output does not yet include business branding, currency/tax configuration or robust formatting for long item descriptions.
- The AI route requires authentication but the current frontend request does not provide a bearer token.

## Safe implementation order
1. Restore the original stylesheet or replace it with a complete responsive stylesheet.
2. Introduce a same-origin configurable API base and central API helper.
3. Replace local JSON/JWT authentication with Supabase Auth and Postgres; do not expose service-role keys.
4. Add RLS ownership policies and verify cross-user isolation.
5. Validate document inputs and calculate totals server-side.
6. Store generated PDFs privately and enforce ownership on downloads.
7. Integrate AI and Paystack only through server-side secrets and verified server routes.

## Deployment warning
The current repository should be treated as a development prototype. Do not use it for real customer data or accept real payments until the findings above are addressed and tested.
