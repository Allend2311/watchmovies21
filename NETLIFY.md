# Deploying to Netlify

This project is configured for a Netlify static build and a serverless account
API. `netlify.toml` sets the build command, publish directory, function bundle,
and `/api/*` rewrite.

## Deploy

1. Push the project to a Git provider and import the repository in Netlify.
2. Set the secret environment variables below in **Site configuration >
   Environment variables**. Make them available to both builds and functions.
   `PUBLIC_APP_URL` is already set to the deployed site URL in `netlify.toml`;
   override it in Netlify only if the primary domain changes.
3. Trigger a deploy. Netlify uses Node.js 22, runs `npm run build`, publishes
   `dist`, and packages `netlify/functions/api.ts`.
4. In Supabase **Authentication > URL Configuration**, set the Site URL to
   `https://watchmovies21.netlify.app` and add it to the redirect URL allow
   list.

## Environment variables

Required server-side variables:

- `DATABASE_URL` — PostgreSQL connection string for the Prisma database.
- `AUTH_SECRET` — unique random secret of at least 32 characters. Generate one
  locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY` — optional, server-only;
  used for Supabase Storage uploads.
- `PUBLIC_APP_URL` — defaults to `https://watchmovies21.netlify.app` in
  production; used to build verification links.
- Mail (required for signup): `MAIL_FROM` plus **one** provider —
  `SMTP_HOST`/`SMTP_PORT`/`SMTP_SECURE`/`SMTP_USER`/`SMTP_PASS`,
  `RESEND_API_KEY`, or `BREVO_API_KEY`. `MAIL_TRANSPORT` may be set to
  `smtp`, `resend`, `brevo` or `console` to override the auto-detection.

Optional build-time TMDB variables:

- `VITE_TMDB_READ_TOKEN` or `VITE_TMDB_API_KEY`.
- `VITE_` values are included in the browser bundle; they are not suitable for
  secrets that must remain private.

See `.env.example` for the variable names. Do not commit `.env` or paste secret
values into source files.

## Before the first deploy

- Ensure the Prisma tables from `prisma/schema.prisma` already exist in the
  PostgreSQL database. Apply schema changes from a trusted local environment;
  the Netlify build intentionally does not run database migrations.
- Signup verification emails are sent by the app itself (`server/mailer.ts`),
  not by Supabase. Configure one provider as described above. In Supabase, keep
  Authentication > Providers > Email > "Confirm email" **enabled** (it is what
  rejects unconfirmed sign-ins) and remove any custom SMTP there; the app
  creates users with `email_confirm: false`, which never triggers Supabase's
  mailer. `GET /api/health` reports `mail.configured: true` once credentials
  load.
- Create the `avatars` bucket if profile images are enabled.
- After changing environment variables, trigger a new deploy so build-time
  `VITE_` values are included in the frontend.
