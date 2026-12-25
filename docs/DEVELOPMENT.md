# Development Guide

## Requirements

- **Node.js 22+** (see `.mise.toml`)
- **pnpm** or **npm**
- For Android builds: JDK 21 + Android Studio / Android SDK (`ANDROID_HOME`)
- For Windows builds: Windows 10/11 + electron-builder

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

The Vite dev server starts on `$PORT` (default `8443`). `vite.config.ts` also mounts the account API at `/api` during development via the `cinema-api` plugin, so sign-up/sign-in work locally without running a separate server.

Fill in `.env` as needed (see below). The app can also be used without accounts by entering a TMDB key in the UI.

## Environment variables

See `.env.example` for the full list. Key groups:

| Group | Variables | Purpose |
| --- | --- | --- |
| TMDB | `VITE_TMDB_READ_TOKEN` or `VITE_TMDB_API_KEY` | Embed TMDB credentials at build time (optional; can be entered in-app) |
| Database | `DATABASE_URL` | Prisma Postgres connection (or SQLite for offline dev) |
| Auth | `AUTH_SECRET`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_ANON_KEY` | Session signing + Supabase Auth identity store |
| Storage | `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY`, `SUPABASE_AVATARS_BUCKET` | Server-side avatar uploads |
| Mail | `MAIL_FROM` + one of `RESEND_API_KEY`, `BREVO_API_KEY`, or `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` | Verification & account emails |
| Site | `PUBLIC_APP_URL` | Origin used when building email verification links |

Generate `AUTH_SECRET` with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Never commit real secrets. The `.env` file is git-ignored.

## npm scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server + `/api` account API |
| `npm run build` | `prisma generate && vite build` (full build with API) |
| `npm run build:static` | `vite build` only (frontend static bundle in `dist/`) |
| `npm run preview` | Preview the production build |
| `npm run format` | Format with `oxfmt` |
| `npm run db:generate` / `db:push` / `db:studio` | Prisma client / schema / Studio |
| `npm run db:password` | Prisma password helper |
| `npm run desktop:start` | Launch Electron against an existing build |
| `npm run desktop:dev` | Build frontend, then open Electron |
| `npm run desktop:build` | Build Windows NSIS installer + portable EXE in `release/` |
| `npm run native:sync` | Build frontend + `cap sync android` |
| `npm run android:open` | Open the Android project in Android Studio |
| `npm run android:apk` | Sync + Gradle `assembleDebug` APK |
| `npm run native:build` | `native:sync` + `desktop:build` |

## Architecture

### Frontend (`src/`)

- `src/main.tsx` — mounts `<App />`, sets document title, registers `sw.js` (skipped inside native apps).
- `src/App.tsx` — view switcher plus the main catalogue UI (`Catalogue`), filters, rails, search, and modal state.
- `src/components/LandingPage.tsx` — the root download/install screen with Windows, Android, Web app, and Source cards.
- `src/components/InstallApp.tsx` — in-app PWA install button and home-screen instructions.
- `src/lib/tmdb.ts` / `src/lib/hooks.ts` — TMDB requests, genre grouping, catalogue pagination, anime spotlight, debounce.
- `src/lib/theme.ts` — shared "Cinéma Nocturne" design tokens (`C`).
- `src/lib/platform.ts` — Capacitor / Electron / native detection.
- `src/index.css` — Tailwind v4 import, theme variables, and global styles.

### Routing / views

No router library is used; views are switched by URL query so static hosting needs no deep-link rewrites:

```ts
shouldShowApp():
  isNativeApp() ||
  new URLSearchParams(location.search).has("app") ||
  location.hash.includes("verify=") ||
  location.hash.includes("access_token=")
```

- `/` → `LandingPage` (download/install screen)
- `/?app` → `Catalogue`
- `/#verify=...` → `Catalogue` (email verification screen)
- `/download.html` → standalone static copy of the install page in `public/`

Clicking **Open app** pushes `?app` onto history; browser Back returns to the landing page via `popstate`. The in-app **Install** button (`src/components/InstallApp.tsx`) and footer **Download the app** link call `openDownload`, which removes `?app` and switches straight to the landing page (Windows/Android/PWA downloads).

### Backend (`server/` & `prisma/`)

- `server/api.ts` handles `/api/*` (accounts, sessions, email, profiles).
- `prisma/schema.prisma` uses `engineType = "client"` with `@prisma/adapter-pg` — no native query engine binary to bundle.
- `netlify/functions/api.ts` wraps the same handler for Netlify Functions.

### Native shells

- `electron/main.cjs` — Windows desktop window (`package.json` `main`).
- `capacitor.config.json` + `android/` — Android phone/TV app (`appId`: `com.allend2311.watchmovies21`, web assets from `dist`).
- `public/manifest.webmanifest` + `public/sw.js` — PWA installability and offline shell.

## Styling

Tailwind CSS v4 via `@tailwindcss/vite`; no `tailwind.config` or PostCSS config required. Global CSS and theme tokens live in `src/index.css` and `src/lib/theme.ts`. Fonts: Inter Tight (display), Inter (body), Instrument Serif (editorial).

## Code style & conventions

- TypeScript `.tsx` components with named exports for shared components; `App.tsx` default-exports the root.
- Inline `style` objects using `C` tokens for colors/borders/shadows, with Tailwind utility classes for layout.
- `aria-label` on icon-only buttons; `prefers-reduced-motion` respected in CSS.

## Related docs

- [INSTALL.md](INSTALL.md) — end-user install steps
- [RELEASES.md](RELEASES.md) — building and publishing releases
- [../DEPLOY.md](../DEPLOY.md), [../NETLIFY.md](../NETLIFY.md), [../INFINITYFREE.md](../INFINITYFREE.md), [../NATIVE_APPS.md](../NATIVE_APPS.md)
