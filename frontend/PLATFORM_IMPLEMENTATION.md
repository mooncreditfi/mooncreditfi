## Platform data foundations and deployment

The existing profile and platform-record SQL migrations add owner-scoped business profiles, draft/submitted funding proposals, private document metadata and a private Supabase Storage bucket, entrepreneur-submitted reports, persistent notifications/preferences, a confirmed transaction event ledger, and backend-only audit storage. Apply those base migrations before the timestamped public-profile and fiat-record migrations.

The application exposes one `AuthProvider` at the route root. It restores the persisted Supabase session, listens to auth state changes, and supplies a shared `useAuth()` hook. Account access uses passwordless email links through the existing Supabase Auth project; configure the email provider, site URL, email template, and `/auth` redirect URL in Supabase. SIWS remains a separate wallet sign-in method; connecting a wallet alone does not authenticate a user. Wallet adapters do not auto-connect. Enable the Solana Web3 provider and set allowed redirect URLs in Supabase when wallet sign-in is used.

The `20261211000100_public_business_profiles.sql` migration permits anonymous reads of public business profiles and approved proposal summaries only. Business owners opt in to profile visibility from their workspace. The public profile pages use restricted database views; private businesses and unapproved proposals remain owner-only. The deployed program's opaque business ID is not treated as a database business UUID.

The `20261211000200_fiat_payment_records.sql` migration defines user-scoped records for future Mobile Money and bank PSP transactions. Client roles can only read their own rows; record creation and status changes are reserved for trusted server-side provider verification and webhook handlers. No fiat payment method is operational until a PSP integration is configured and enabled. Solana contributions remain separately tracked through the existing on-chain program and indexed transaction ledger.

### Important integration boundaries

- The migration creates storage and database security policies, but a server/indexer worker is still required to write reviewed proposal states, notifications, audit events, and indexed transaction rows using a server-only service role. Never place the service-role key in `VITE_*` variables.
- Fiat payment records are only a schema foundation. Do not write successful payment statuses from a browser response; a server must validate authenticated provider webhooks before updating records.
- `indexed_transactions` is an event ledger schema, not an indexer by itself. A worker must scan the configured MoonCreditFi program, confirm transaction success at the chosen commitment, decode the deployed IDL, and upsert on `(signature, event_index)` before the UI can report complete transaction history.
- The current deployed program stores an opaque 32-byte business identifier. Linking it to a private business record requires a documented, deterministic encoding and review workflow; this migration does not claim that connection is already live.
- Document files are private and capped at 10 MiB for PDF/JPEG/PNG. Administrator access and malware scanning require a trusted server-side reviewer/scanning service; there is deliberately no public bucket or owner-editable verification status.
- Business reports are entrepreneur-submitted statements. They are not verified financial statements or chain-verified settlement results.

Apply via the Supabase CLI from `frontend/` after checking the project target:

```sh
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Run the frontend checks from `frontend/`:

```sh
npm test
npm run lint
npm run build
```
