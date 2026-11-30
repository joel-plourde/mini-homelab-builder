# Architecture

Static GitHub Pages frontend (index.html); Supabase Edge Function minihomelab-api handles persistence. Current deployment reuses the MiniPCBuilder project with separate mhl_ tables, RLS enabled and no direct anon/authenticated table grants. The Edge Function uses the service role internally, never in client code.

- mhl_builds: UUID share ID, hashed edit capability, name, JSON payload, updated timestamp, integer revision incremented by a database trigger.
- mhl_admin: singleton hash of private admin capability.
- mhl_theme_revisions: append-only colors snapshots, latest revision is active.
- mhl_price_observations: unique part / retailer / observation date, CAD cents.

API: POST JSON action theme, prices, load, save, delete, admin, editAccess, history, themeSave. Creating a build requires the owner capability. Updating or deleting requires the matching edit capability; editAccess validates it before displaying save controls. History/themeSave require the owner capability. Read-only share IDs are unlisted, not authentication. No public writes are permitted. Revisions are a monotonic counter, not snapshots of previous builds.

For self-hosting: create a Supabase project, reproduce the above schema with RLS and revoked client grants, deploy the Edge Function, generate a random admin capability and store only its SHA-256 hash, update the public URL/key in index.html, then serve over HTTPS. The first pass has no 3D orbit, live collection, public discovery, or exact port wiring simulation.

## Reference configuration

The version-1 build format supports optional `isp` (`bell` or `videotron`) and phase `2.5` without changing the payload version. Existing saves without `isp` default to Bell. The optional storage milestone adds NAS and UPS together. The foundation excludes both. The final HA preset includes both and three G9 control-plane nodes. The comparison uses illustrative provider plans and does not change local hardware automatically.

## Admin notes

The owner link opens **Admin settings → Notes**. Each note is a separate row in `mhl_admin_notes`. New notes appear under Open. Mark done and Reopen move individual records between the two lists. The queue is shared across builds.

For self-hosting, apply [the notes table schema](../supabase/schema/admin_notes.sql) and deploy [the API](../supabase/functions/minihomelab-api/index.ts). The owner capability is validated on every notes request. Owner actions are `notesList`, `noteAdd`, and `noteStatus`. Each addition uses a client-generated request ID so a retry can recover a successful save. An authorized review can read pending work with `select id, body, created_at from public.mhl_admin_notes where not done order by id`.
