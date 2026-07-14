# Durwankur 2.0 — Deployment Guide

## What changed in this pass

### Enhancements
1. **Inquiry dashboard card** — Added a dedicated "Contact Inquiries" KPI card to
   the admin dashboard (`admin-dashboard.component.ts`, `kpis()`), clickable and
   wired to navigate straight to the Inquiries tab. Previously inquiries were
   only shown as a sub-line inside the "Open Repairs" card, which navigated to
   Repairs, not Inquiries.
2. **Inline reply modal** — Already existed and was fully wired up (validation,
   loading spinner, success/error snackbar). No functional gap found; removed
   one unused/dead duplicate method (`replyInquiry()`) for cleanliness.
3. **Inquiry count not decrementing** — Root cause was two separate bugs:
   - Backend: `ContactService.reply()` resolves the inquiry but was missing
     `@CacheEvict("admin-metrics")`, unlike `resolve()`. The cached dashboard
     metrics stayed stale after a reply until the 10-minute cache TTL expired.
   - Frontend: `sendInquiryReply()` updated the local inquiry list but never
     updated the local `metrics` signal, unlike `resolveInquiry()`. Fixed both.

### The `lower(bytea) does not exist` saga (batch/student search)
This took several rounds to fully resolve, so the full story is worth
recording here in case it resurfaces:
- Root cause: several `String` columns across the schema (at least
  `enrollments.enrollment_number`, and likely one or more of
  `users.full_name`/`email`/`phone`) ended up physically stored as `bytea`
  in the live Postgres database instead of `varchar`. This happens because
  Hibernate's `ddl-auto: update` never alters an existing column's type —
  only adds new ones — so once a column is created wrong, nothing
  automatically fixes it, ever, no matter what the entity says.
- The project already had **three Flyway migration files** sitting in
  `db/migration/` from earlier work, including one specifically targeting
  this exact bug (`V002_fix_enrollment_number_type.sql`) — but they had
  never actually run, for two compounding reasons:
  1. **Flyway wasn't in `pom.xml` or `application.yml` at all** until this
     round of fixes added it. The migration files existed but nothing was
     ever invoking Flyway.
  2. **Two of the three files had a naming typo** — Flyway requires a
     double underscore (`__`) between the version number and description
     (`V002__description.sql`); these had only a single underscore
     (`V002_description.sql`), which Flyway's file-matching pattern doesn't
     recognize. Even with Flyway wired in, these specific files would have
     been silently skipped.
- Fixed by: renaming the two mis-named files, adding Flyway to the build,
  and adding `V004__fix_all_bytea_text_column_drift.sql` — a generic,
  automatic migration that scans the *entire* schema for any column that's
  still `bytea` (excluding `invoices.pdf_data`, the one column that's
  legitimately binary) and converts it. This means the fix no longer
  depends on correctly guessing which specific column is broken.
- **Final migration order**: `V001` (cart/course_batches columns) →
  `V002` (enrollment_number, now correctly named) → `V003` (OTP purpose
  constraint) → `V004` (catches everything else). All are idempotent/safe
  to re-run.

### Deployment-readiness fixes
- **Removed leaked credentials from source**: `application.yml` and
  `application-local.yml` had a real Gmail address + app password and
  Razorpay test keys hardcoded as fallback defaults. These are now required
  environment variables with no default, so the app fails fast if
  misconfigured instead of silently using stale/leaked credentials.
  **Action for you**: rotate that Gmail App Password immediately (Google
  Account → Security → App Passwords) — treat it as compromised since it was
  in a shipped codebase.
- **Fixed a genuine production build failure**: `ng build --configuration
  production` was failing (exit code 1) because `angular.json`'s
  `anyComponentStyle` budget (8kB max) was far smaller than several
  components' actual inline styles (up to ~46kB, e.g. `home.component.ts`).
  Raised budgets to realistic values with headroom. Verified the build now
  completes successfully and produces the expected
  `dist/durwankur-training-frontend/browser` output.
- **Added the missing Nginx reverse-proxy config** (`Frontend/nginx.conf`).
  The frontend's prod `environment.prod.ts` uses a relative `apiUrl: '/api'`
  (correct, avoids mixed-content issues), but there was no Nginx config
  actually proxying `/api/*` and `/files/*` to the backend, and no SPA
  fallback route — so a fresh deploy would have 404'd on both API calls and
  any deep-linked/refreshed Angular route. Also added gzip, cache headers,
  and a container healthcheck.
- **Added `docker-compose.yml`** wiring Postgres, backend, and frontend
  together, with required secrets enforced via `${VAR:?...}` syntax (compose
  refuses to start if you forget to set them).
- **Added `Caddyfile.example`** for automatic HTTPS (Let's Encrypt) — the
  simplest path to real SSL for a single VPS. Nginx+certbot or a cloud
  load balancer work equally well; see "SSL/HTTPS" below.
- CORS config was already environment-driven and reasonable
  (`SecurityConfig.corsConfigurationSource()` reads `CORS_ALLOWED_ORIGINS`);
  no code change needed there, just make sure it's set correctly in `.env`.
- Confirmed there is **no WebSocket/real-time functionality** anywhere in the
  codebase, so that checklist item is not applicable to this app.

### What I could NOT do in this sandbox (be aware of these gaps)
- **Could not build the backend JAR.** This sandbox's network is restricted to
  a small allowlist (npm/PyPI/GitHub/crates.io) and does not include Maven
  Central, so `mvn package` cannot resolve dependencies here. The code
  compiles logically (verified by inspection and brace/import balance), but
  you'll need to run the actual build yourself — command below.
- **Could not test SSL, CORS, or WebSockets against a live server** — there is
  no live deployment target from this sandbox. The checklist at the bottom is
  what to verify once deployed.
- **Flyway is now wired in** (see the "lower(bytea)" saga above for the full
  story of how it wasn't, and how the existing-but-broken migration files
  were fixed). Schema changes going forward should be added as new
  `V005__...`, `V006__...` files in `Backend/src/main/resources/db/migration`
  — do not rely on `ddl-auto` for anything beyond local dev. Double-check
  the double-underscore naming (`V<number>__description.sql`) every time;
  it's an easy typo to make and Flyway will silently skip a mis-named file
  with no error, which is exactly what happened here.

---

## Building for production

### Frontend
```bash
cd Frontend
npm ci
npm run build -- --configuration production
# Output: Frontend/dist/durwankur-training-frontend/browser
```

### Backend
```bash
cd Backend
mvn clean package -DskipTests
# Output: Backend/target/durwankur-training-backend-1.0.0.jar
```

### Docker images (builds both, uses the Dockerfiles as-is)
```bash
docker compose build
```

---

## Deploying with Docker Compose (recommended, generic — works on any VPS/VM)

1. Copy `.env.example` to `.env` and fill in every value (compose will refuse
   to start with placeholders left as required-but-empty).
2. `docker compose up -d --build`
3. Verify: `curl http://localhost/api/actuator/health` (or your HTTP_PORT)
   should return `{"status":"UP"}`.
4. Put a TLS terminator in front (see next section) — the compose stack as
   written serves plain HTTP only.

## SSL/HTTPS

Pick one:
- **Caddy (simplest)** — see `Caddyfile.example`. Automatic Let's Encrypt
  certs, auto-renewal, zero manual cert management. Point Caddy at the
  `frontend` container on port 80 and remove `frontend`'s direct port mapping
  in `docker-compose.yml` so Caddy is the only public entrypoint.
- **Nginx + certbot** on the host, reverse-proxying to the `frontend`
  container.
- **Cloud load balancer** (ALB, Cloud Load Balancing, Cloudflare, etc.)
  terminating TLS and forwarding to your VM/container on port 80.

Whichever you choose, the backend already sends `Strict-Transport-Security`
with `preload` — meaning once this domain is live over HTTPS, browsers will
refuse to load it over plain HTTP at all. Don't enable that in a config that
goes live before HTTPS is actually working end-to-end, or you'll lock
yourself out of HTTP fallback while you finish the SSL setup.

## CORS

`CORS_ALLOWED_ORIGINS` (env var) must exactly match the public origin the
frontend is served from, including scheme — `https://yourdomain.com`, not
`http://` or a trailing slash. If you serve the frontend from a different
subdomain than the API expects, add both, comma-separated.

## Environment configuration reference

All required variables are enforced at startup — see `.env.example`. The
important ones that block startup if missing: `DATABASE_PASSWORD`,
`JWT_SECRET`, `SMTP_HOST`/`SMTP_USERNAME`/`SMTP_PASSWORD`,
`APP_FRONTEND_URL`, `APP_ADMIN_EMAIL`.

## Post-deploy verification checklist

Run these against the real, deployed environment — none of this was
testable from the sandbox this work was done in:

- [ ] Site loads over `https://` with a valid certificate (no browser warning)
- [ ] Loading over `http://` redirects to `https://` (or is blocked by HSTS
      as expected once first loaded over HTTPS)
- [ ] No mixed-content warnings in browser devtools console
- [ ] `/api/*` calls succeed from the deployed frontend (check Network tab —
      confirms the Nginx reverse proxy is wired correctly)
- [ ] CORS: no console errors when the frontend calls the API from its real
      deployed origin
- [ ] Refreshing the page on a deep link (e.g. `/products`, `/admin`) doesn't
      404 (confirms SPA fallback route works)
- [ ] Contact form submit → appears in Admin → Inquiries
- [ ] Admin dashboard: new "Contact Inquiries" KPI card shows the right count
      and clicking it opens the Inquiries tab
- [ ] Reply to an inquiry → count decrements immediately on the dashboard
      without a manual refresh
- [ ] Resolve an inquiry (without replying) → count also decrements
      immediately
- [ ] Login as the seeded admin does **NOT** work in production (confirms
      `DataSeeder` correctly didn't run — it's `@Profile("!prod")`-gated)
- [ ] File uploads (product images, gallery) load correctly over HTTPS
- [ ] Responsive check on a real phone, not just devtools device emulation
- [ ] Application logs are being written/collected somewhere durable
      (`backend_logs` volume, or ship to a log aggregator)
