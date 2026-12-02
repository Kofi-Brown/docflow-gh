# DocFlow GH

Ghana-first business document automation for small businesses, freelancers and growing teams.

> **Current status: development prototype — not production-ready.** Do not use it for real customer records or live payments yet.

## Current repository

- Responsive landing-page and dashboard HTML prototypes.
- Node.js / Express API.
- Demo JWT registration and login endpoints.
- Local JSON-file persistence for development only.
- PDF generation using PDFKit.
- AI draft endpoint is currently a placeholder; no AI provider is connected.
- Dashboard still contains sample business metrics and records.

## Run locally

Requirements: Node.js 20+.

```bash
cd backend
npm install
npm run dev
```

The API listens on port `4000` by default. The current frontend includes localhost API calls and needs frontend integration work before production deployment.

## Project documentation

- [Build plan](docs/BUILD_PLAN.md)
- [Initial security and deployment audit](docs/SECURITY_AUDIT.md)

## Production roadmap

1. Restore/replace the missing frontend stylesheet and fix API URL handling.
2. Supabase Auth, Postgres, Storage and Row Level Security.
3. Real customer and document management.
4. Secure PDF generation and private downloads.
5. Server-side AI document drafting with user review.
6. Paystack transaction verification and webhook processing.
7. Tests, monitoring, privacy/legal pages and production deployment.

## Security

Never commit `.env` files, service-role keys, Paystack secret keys or AI provider keys. Frontend code must only contain public configuration. The current JSON/JWT backend is for local prototyping and must be replaced before production.
