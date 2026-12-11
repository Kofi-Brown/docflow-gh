# DocFlow GH

A Ghana-first business document workspace for small businesses, freelancers and growing teams.

## Connected application

The public homepage at `frontend/index.html` connects to Supabase authentication and the private workspace:

- `auth.html`: sign up, sign in, email confirmation and password recovery.
- `dashboard.html`: workspace overview, document and customer metrics, recent activity and quick actions.
- `documents.html`: create invoices, quotations and receipts; automatic document numbering; multiple line items; customer assignment; issue/due dates; edit; status updates; delete; secure PDF generation.
- `customers.html`: add, search, edit and delete customer records.
- `settings.html`: update business name, email, phone, address and currency.
- Shared navigation, responsive mobile sidebar, page styling and Supabase session guard are in `workspace.js` and `styles.css`.

## Backend and security

- Supabase project: isolated Docflow GH project in `eu-west-1`.
- Supabase Auth handles account registration, sign-in and password reset.
- Postgres tables: `profiles`, `businesses`, `customers`, `documents`, `document_items`, `payments`.
- Row Level Security policies restrict records to their owner.
- Private Storage bucket: `docflow-documents`.
- Authenticated Edge Function: `generate-document-pdf`. It validates the user, reads records through RLS, creates a PDF, stores it in private Storage and returns a 15-minute signed URL.
- Frontend uses only the Supabase publishable key. Never put service-role or secret keys in browser code.

## Run locally

Serve the `frontend/` directory with a static server:

```bash
cd frontend
python -m http.server 4173
```

Then open `http://localhost:4173`.

## Production configuration checklist

1. In Supabase Authentication → URL Configuration, set Site URL to `https://docflow-gh.vercel.app`.
2. Add `https://docflow-gh.vercel.app/**` to the Redirect URLs; retain `http://localhost:4173/**` for local testing if needed.
3. Test signup and email confirmation with a real account.
4. Test password reset end to end.
5. Test creating an invoice, quotation and receipt, then generate and download each PDF.
6. Verify the site can be opened without Vercel SSO for intended public visitors.

## Roadmap / not yet active

- AI document drafting and document templates beyond invoice, quotation and receipt.
- Paystack checkout, payment verification, webhooks and subscription enforcement.
- Email sending and customer sharing.
- Tax settings and Ghana statutory tax calculations.
- Multi-user teams, advanced analytics, audit logs, notifications and backups.
- Production monitoring, privacy policy, terms and final security review.

The product remains in beta until real-account, PDF, access-control and production configuration tests pass. Subscription plans and Paystack checkout are not currently available for purchase.
