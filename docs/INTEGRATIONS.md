# Government / municipal integrations — architecture

> **CityFix is not officially connected to any government institution.**
> No report data is sent to any external system. This document describes how a
> real integration can be added **after** an authorized partnership exists.

## Current state

| Piece | Status |
|---|---|
| `departments`, `department_categories`, `department_members` | Live (migration 008) |
| Assignment history, response/resolution deadlines | Live (migration 008) |
| `integration_endpoints` table | Exists, **empty**. Admin-only. |
| `integration_outbox` table | Exists, **empty**. Admin-only. |
| Dispatcher (code that actually sends data) | **Not included on purpose** |
| Demo departments (`seed_departments.sql`) | **Fictional**: `is_demo = true`, labelled "Fictional" in the UI |

## Design: outbox pattern (migration 009)

```
issues (department_id / status changes)
   │  trigger queue_integration_events()
   ▼
integration_outbox  ── only rows for endpoints that are enabled AND partnership_verified
   │
   ▼  (future) server-side dispatcher — e.g. a Supabase Edge Function on a schedule
external API of the partner institution (HTTPS only)
```

### Safety rules enforced by the database

1. An endpoint **cannot be enabled** unless `partnership_verified = true`,
   `partnership_reference` (contract / agreement id), an `https://` URL and a
   `secret_name` are all present (CHECK constraint `integration_requires_partnership`).
2. Events are queued **only** for enabled + verified endpoints. With no such endpoint
   (the default), nothing is queued.
3. Only admins can read or change endpoints and the outbox (RLS). Citizens and
   department operators cannot see them.
4. **Secrets are never stored in tables.** `secret_name` is the *name* of a secret kept
   in Supabase Vault / Edge Function secrets. The browser never sees it.
5. The payload (`build_integration_payload`) contains report data only: code, title,
   description, category, priority, status, address, coordinates, photo URL,
   vote count and deadlines. **No reporter name, e-mail or user id.**

## Adding a real integration later (checklist)

1. Sign an agreement with the institution; get API docs, credentials and a data-processing basis.
2. Create a real department (`is_demo = false`) or update an existing one.
3. Store the API credential as a secret, e.g. `supabase secrets set BAKU_ROADS_API_KEY=...`.
4. Insert the endpoint (disabled first):
   ```sql
   insert into public.integration_endpoints
     (department_id, name, provider, endpoint_url, secret_name, partnership_verified, partnership_reference)
   values ('<department uuid>', 'Roads API', '<Institution name>', 'https://api.example.gov/v1/reports',
           'BAKU_ROADS_API_KEY', true, 'Agreement No. ... dated ...');
   ```
5. Write and deploy the dispatcher (Edge Function, runs with the service role **on the server only**):
   - select `pending` rows from `integration_outbox` (`for update skip locked`),
   - POST `payload` to `endpoint_url` with the secret, using an idempotency key = outbox `id`,
   - set `status = 'sent'`, `sent_at`, or increase `attempts` / set `last_error` (retry with backoff, give up after N).
6. Test against the partner's sandbox, then `update integration_endpoints set is_enabled = true where id = ...`.
7. Optional inbound updates (partner → CityFix): a separate Edge Function that verifies a
   signature/secret and calls `admin_update_issue_status` logic server-side.

Disable an integration at any time with `is_enabled = false`; pending events can be cancelled with
`update integration_outbox set status = 'cancelled' where status = 'pending'`.
