# DocFlow GH

Ghana-first business document automation for small businesses, freelancers and growing teams.

> **Current status: connected development MVP.** Supabase Auth and secure database-backed business, customer and document workflows are connected. A protected Supabase Edge Function now generates PDFs and stores them in private Storage. PDF end-to-end testing, AI provider integration, Paystack and production deployment remain outstanding.

## Current application

- Landing page and responsive workspace in `frontend/`.
- Supabase Auth signup, email confirmation, sign-in, sign-out and password-reset email.
- Supabase Postgres tables for profiles, businesses, customers, documents, document items and payments.
- Row Level Security policies restrict records to their owner.
- Private Supabase Storage bucket: `docflow-documents`, with user-folder access policies.
- Create a business profile, add customers, and save invoices, quotations and receipts.
- Generate invoice, quotation and receipt PDFs through the authenticated `generate-document-pdf` Supabase Edge Function.
- The function validates the signed-in user, reads document data under RLS, stores PDFs in the private `docflow-documents` bucket and saves the file path on the document record.
- PDF downloads use 15-minute signed URLs; files are stored under the owner's UUID folder.
- Frontend uses the Supabase publishable key only. Never place secret/service-role keys in browser code.
- Legacy Express/JWT/JSON backend remains as a prototype and is not used by the connected frontend.

## Frontend configuration

The browser client is configured in `frontend/supabase-client.js` with the Docflow GH project URL and publishable key. Publishable keys are designed for public clients; RLS is the data-access boundary.

To run the static frontend locally, serve the `frontend/` directory with any local static server, then open `auth.html` or `index.html`. For example:

```bash
cd frontend
python -m http.server 4173
```

Configure the Supabase Auth URL settings before testing email flows:
- Site URL: your local development URL while developing (for example `http://localhost:4173`).
- Redirect URLs: include the local auth page and the production auth page URL after deployment.
- Configure your production domain before enabling real users.

## Database and security

The database schema was applied to the isolated Supabase project `pytfzthdmoadxlpcnqoy` in `eu-west-1`. Every public application table has RLS enabled. Business, customer, document and payment ownership is enforced in both policies and relational constraints.

Private files must use paths beginning with the authenticated user's UUID, for example `<user-id>/documents/<file-name>`. Do not expose secret keys in frontend code or commit `.env` files.

## Still to build before production

1. End-to-end auth testing, password recovery completion and production redirect configuration.
2. Edit/delete workflows, customer management screens and document numbering UX.
3. End-to-end test the deployed PDF Edge Function and private Storage downloads with authenticated accounts.
4. Server-side AI document drafting with validation and user review.
5. Paystack initialize, server-side verification, signed webhooks and subscription/usage enforcement.
6. Rate limits, error monitoring, backups, privacy/terms pages and full production testing.

The app is not yet ready for real payments or sensitive customer production workloads.
