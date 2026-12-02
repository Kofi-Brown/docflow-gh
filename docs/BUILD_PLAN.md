# DocFlow GH — Build Plan

## Product direction
DocFlow GH is a Ghana-first document automation SaaS for small businesses, freelancers and growing teams. The first release should make invoices, quotations and receipts reliably before expanding into contracts, reports and advanced AI workflows.

## Confirmed repository baseline
- Static HTML landing page and dashboard in `frontend/`.
- Express API in `backend/src/`.
- JWT-based demo authentication endpoints.
- JSON-file persistence in `backend/data.json`.
- PDFKit document rendering.
- AI endpoint currently returns a placeholder response; it does not call an AI provider.

## Production architecture target
- Frontend: responsive web app served from a deployment platform.
- Identity and data: Supabase Auth + Postgres with Row Level Security.
- Document files: Supabase Storage with private user-owned paths.
- PDF generation: server-side endpoint / Edge Function, with ownership checks.
- AI: server-side provider integration; provider key never reaches the browser.
- Payments: Paystack initialize + server-side verification + signed webhook processing.
- Hosting: Vercel or another platform that supports the selected API runtime.

## Milestones
1. **Foundation and security** — restore missing styles, remove hard-coded localhost API URLs, validate environment configuration, remove demo-only claims, and document local setup.
2. **Supabase foundation** — create reviewed schema and RLS policies for profiles/businesses, customers, documents, document items, plans and payment records.
3. **Authentication** — signup, login, logout, password reset and protected routes using Supabase Auth.
4. **Real documents** — create/edit/list/archive invoices, quotations and receipts; persist user-owned records.
5. **PDF workflow** — generate, store and download branded PDFs securely.
6. **AI assistant** — convert user prompts into validated document drafts; require review before saving or issuing.
7. **Paystack billing** — server-side transaction initialization, verification, webhook signature validation and idempotent subscription/credit updates.
8. **Production readiness** — tests, monitoring, privacy/terms, backups, rate limits and deployment verification.

## Launch principle
Do not enable real payments or advertise production-grade AI until server-side verification, data isolation, error handling and end-to-end tests pass.
