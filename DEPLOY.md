# Deploying to Netlify

The app is two pieces:

- **Frontend** — `vite build` → `dist/` (static files).
- **Account API** — `netlify/functions/api.ts`, served at `/api/*` through the
  redirect in `netlify.toml`. It wraps the same `server/api.ts` the dev server
  uses, so there is one implementation.

## 1. Connect the repo

Netlify → **Add new site → Import an existing project** → pick this repo.
`netlify.toml` already sets the build command, publish directory and functions
directory, so leave the defaults in the UI.

The site includes a web app manifest, install icons, and a service worker for
browser-based installation. Keep the deployed site on HTTPS (Netlify provides
HTTPS) and visit it in a supported mobile or TV browser to install it. Samsung
and LG TV app stores require a separately developed and published native TV app;
a website/PWA cannot be installed into those stores directly.

## 2. Environment variables

Site configuration → **Environment variables** → add:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | your Prisma Postgres pooled URL |
| `AUTH_SECRET` | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `SUPABASE_URL` | `https://<project>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | service-role / secret key (server-side only) |
| `PUBLIC_APP_URL` | `https://watchmovies21.netlify.app` |

Do **not** set `NODE_ENV` — Netlify manages it, and setting it to `production`
during install would skip devDependencies (including the Prisma CLI).

## 3. Sending email

The app sends its own account email; Supabase Auth is only the identity store
(users and password checks). Delivery is handled by `server/mailer.ts`, which
supports any SMTP relay plus the Resend and Brevo HTTP APIs.

Pick **one** provider and set the matching variables in Netlify:

| Provider | Variables |
| --- | --- |
| SMTP relay (Gmail, Mailjet, Brevo, Postmark, Zoho, …) | `MAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` |
| Resend | `MAIL_FROM`, `RESEND_API_KEY` |
| Brevo | `MAIL_FROM`, `BREVO_API_KEY` |

`MAIL_FROM` must be an address the provider has verified, written as
`Cinéma <no-reply@yourdomain.com>`. `MAIL_TRANSPORT` is optional — the app
infers it from whichever credentials exist (resend → brevo → smtp) and falls
back to `console`, which only prints emails to the server log.

Outbound port 25 is blocked on Netlify. Use 587 (STARTTLS) or 465
(`SMTP_SECURE=true`).

In Supabase, keep **Authentication → Providers → Email → "Confirm email"
enabled** and remove any custom SMTP there. The flag is what makes Supabase
reject unconfirmed sign-ins; the app creates users through the admin API with
`email_confirm: false` (which never triggers Supabase's mailer) and flips it to
`true` when the link is opened.

Verify the configuration before testing signup:

```text
GET  https://<your-site>/.netlify/functions/api/health   → mail.configured: true
```

Locally, `POST /api/mail/test` with `{"to":"you@example.com"}` sends one real
message through the configured transport.

## 4. Database schema

`prisma db push` is not run during deploys. Apply schema changes from your
machine against the same database before deploying:

```bash
npm run db:push
```

## 5. Why this works without a native Prisma engine

`prisma/schema.prisma` uses `engineType = "client"` and `server/db.ts` passes a
`@prisma/adapter-pg` driver adapter. There is no `libquery_engine-*.so.node` to
package, so the Lambda bundle stays small and platform-independent. The
trade-off is that Prisma's query compiler ships as WebAssembly inside the
bundle. `netlify.toml` keeps `@prisma/client` external and includes the
generated `node_modules/.prisma/client` files so the function can load the
generated client at runtime.

## Local production smoke test

```bash
npm run build
npx esbuild netlify/functions/api.ts --bundle --platform=node --target=node22 \
  --format=cjs --outfile=api.cjs
```

Then invoke the exported `handler` with a Netlify-style event object. The
handler is the only Netlify-specific code, so this catches adapter bugs before
a deploy.

## Troubleshooting: Prisma client missing in the Function

If `/.netlify/functions/api/health` or `/api/health` returns a 502 containing
`Cannot find module '.prisma/client/default'`, the deployed Function artifact
does not contain Prisma's generated client. This is a deployment/package error;
changing SMTP or database credentials will not fix it.

Confirm the deployed source includes the `[functions]` settings in
`netlify.toml`, and that Netlify builds from the project root using
`npm run build`. The build command must run `prisma generate` before Netlify
packages the Function. Then trigger a new deploy from that updated source. If
the new deploy still reports the same error, use **Clear cache and deploy site**
in Netlify and inspect that deploy's Function bundling logs.

Verify the Function before testing account flows:

```text
https://<your-site>/.netlify/functions/api/health
```

It should return HTTP 200 with a JSON health response. If it returns 502, the
Function is still not loading; signup cannot work until
the deployment issue is resolved.
