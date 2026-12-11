# DocFlow GH

Ghana-first business document automation for small businesses, freelancers and growing teams.

> **Current status: connected development MVP.** Supabase Auth and secure database-backed business, customer and document workflows are connected. A protected Supabase Edge Function generates PDFs and stores them in private Storage. The complete password-reset form is implemented; authenticated end-to-end testing, production auth redirects, AI and Paystack remain outstanding.

## Current application

- Responsive landing page and workspace in `frontend/`.
- Supabase Auth signup, email confirmation, sign-in, sign-out, password-reset email and password update flow.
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
- Site URL: `https://docflow-gh.vercel.app`.
- Redirect URLs: include `https://docflow-gh.vercel.app/**`.
- Keep local development URLs such as `http://localhost:4173/**` if you use them.
- The password reset email returns users to `auth.html`, where they can set a new password.

## Database and security

The database schema was applied to the isolated Supabase project `pytfzthdmoadxlpcnqoy` in `eu-west-1`. Every public application table has RLS enabled. Business, customer, document and payment ownership is enforced in both policies and relational constraints.

Private files must use paths beginning with the authenticated user's UUID, for example `<user-id>/documents/<file-name>`. Do not expose secret keys in frontend code or commit `.env` files.

## Still to build before production

1. Confirm production Auth Site URL and Redirect URL allowlist in Supabase.
2. End-to-end test signup, email confirmation, sign-in, password recovery and sign-out with real accounts.
3. Test the deployed PDF Edge Function and private Storage downloads with authenticated accounts.
4. Add edit/delete workflows, customer management improvements and automatic document numbering.
5. Add server-side AI document drafting with validation and user review.
6. Add Paystack initialize, server-side verification, signed webhooks and subscription/usage enforcement.
7. Add rate limits, error monitoring, backups, privacy/terms pages and full production testing.

The app is not yet ready for real payments or sensitive customer production workloads.
