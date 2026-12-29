# Unboxed Thinking — Branding Operations Workspace

A role-based branding operations portal built with React, Vite, Node.js/Express and the existing Supabase project.

## Stack
- React 19 + Vite 7 frontend
- Node.js 22 + Express 5 API (Vercel serverless through api/index.js, local server through server.js)
- Supabase Auth, Postgres, RLS and private Storage bucket photos
- Lucide icons, Manrope + DM Mono typography, CSS motion and responsive site detail drawer

## Local setup
1. Copy .env.example to .env.local.
2. Add the Supabase project URL and publishable/anon key.
3. Run npm install, then npm run dev.
4. Run npm run build before pushing.

## Vercel environment
Required for the client:
- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY

Required for server-side member provisioning:
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY (server-only, encrypted; never use a VITE_ prefix)

The service-role key is intentionally not committed and must never be exposed to the browser. The master-only invitation endpoint returns HTTP 503 until this key is configured.

## Role model
- Master Admin: project creation, billing configuration, client/vendor directory, team invitation and access toggles.
- Coordinator: operational oversight, workflow progression and project/site execution.
- Executive: assigned-project operations and workflow progression.
- Accounts: billing read access and reconciliation context.
- Designer: creative upload at the design stage.
- Client: review and approve/reject recce, creative and final installation.
- Vendor: assigned field work, recce/NOC, dimensions and installation evidence.

## Site workflow
1. Recce & NOC
2. Recce verification
3. Client recce approval
4. Size verification
5. Creative design and review
6. Client creative approval
7. Square-foot confirmation
8. Printing & installation
9. Installation QC
10. Final client approval

The app uses the existing database RPCs advance, save_noc and vendor_add_site for controlled transitions. Do not replace them with direct stage updates. Work items and evidence are stored in site_items, site_photos and the private photos Storage bucket. Existing RLS and trigger guards remain authoritative.

## API
- GET /api/health
- GET /api/session-check
- POST /api/admin/invite — master-only; requires the server service-role key
- PATCH /api/admin/profile — master-only; requires the server service-role key

## Data safety
The existing Supabase project, auth users, profiles, RLS policies, tables, storage and records are preserved. No destructive schema reset or seed data is part of this app.
