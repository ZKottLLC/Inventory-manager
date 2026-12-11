# Ortho Tray Tracker

React/Vite web app starter. Preview mode uses placeholder inventory and sample cases in browser memory. It is not a shared live ledger until the Supabase integration is configured and the database policies/schema are verified.

## Run locally

```bash
npm install
npm run dev
```

## Deploy

Import this repository into Vercel. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables after confirming the database schema and policies. Never put a Supabase service-role key in frontend environment variables.

## Important

The current UI is an interface prototype. Inventory and courier changes are local preview state and are not persisted or synchronized. Authentication form is a placeholder until Supabase auth/profile policies are verified. Sample case schedule and starting quantities are not authoritative.
