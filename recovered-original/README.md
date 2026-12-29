# Original Unboxed Branding Portal — Recovery Snapshot

This folder preserves source recovered from the earlier Vercel production deployment, before the React/Express GitHub rebuild.

- Original Vercel project: `unboxed-branding-portal`
- Original production deployment: `dpl_qK8sFgtamemkUrHC2sHfyS5DRWxc`
- Original URL: https://unboxed-branding-portal.vercel.app/
- Supabase project: `deyqtendkdcfsfxpacux` (`unboxed-branding-portal`)
- Source files: `app.js`, `app2.js`, `app3.js`, `app4.js`, `styles.css`, `extra.css`
- Supabase Edge Function: `supabase/functions/admin-users/index.ts`

The original login page explicitly described Approved and Rejected PowerPoint downloads. The source scripts contain the original project, shop/site, QC, client review, vendor, photos/evidence, rates/billing, activity, and PPT workflows.

The original HTML entry file remains on the Vercel deployment as `src/index.html`; it is not replaced here by an approximation. This snapshot is a recovery baseline only and is not wired into production. The existing React/Express application and production deployment are unchanged by this branch.

The Supabase publishable key present in the original client source is a public browser key, not a service-role secret. Keep RLS enabled. Never copy service-role keys into client code.
