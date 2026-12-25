# Cinéma

A quiet, cinema-grade way to discover films, series, and anime — on Windows, Android, Android TV, and in the browser.

Cinéma is a React + Vite + Tailwind CSS application with native Electron (Windows) and Capacitor (Android) builds, an installable PWA, and an optional Prisma/Supabase-backed account API.

## Live links

| What | URL |
| --- | --- |
| Download / install landing page (site root) | https://watchmovies21.vercel.app/ |
| Open the web app | https://watchmovies21.vercel.app/?app |
| Standalone download page | https://watchmovies21.vercel.app/download.html |
| Latest release (v1.0.0) | https://github.com/Allend2311/watchmovies21/releases/latest |
| Source repository | https://github.com/Allend2311/watchmovies21 |

## Features

- **One library for films, series, and anime** — browse by genre, popularity, rating, or newest, with search and a dedicated anime spotlight.
- **Rich details & playback** — TMDB artwork, metadata, seasons/episodes, and a built-in HLS player.
- **Every screen** — responsive phone/tablet layout, desktop shell, and a 10-foot TV-friendly interface.
- **Installable anywhere** — native Windows installer/portable EXE, Android APK (phones + Android TV / Google TV), or browser PWA.
- **Optional accounts** — email sign-up, verification, and profiles backed by Prisma + Supabase Auth + Storage.
- **Clean, dark palette** — "Cinéma Nocturne" near-black canvas, warm bone type, and an ember accent (`src/lib/theme.ts`).

## Install the app

Download the build for your device from the site root or the [latest GitHub release](https://github.com/Allend2311/watchmovies21/releases/latest):

| Platform | File | Notes |
| --- | --- | --- |
| Windows 10/11 (64-bit) | `Cinema-Setup-1.0.0.exe` | Standard NSIS installer with Start menu & desktop shortcuts |
| Windows portable | `Cinema-Portable-1.0.0.exe` | No installation required |
| Android / Android TV | `app-debug.apk` | Sideload on phones, tablets, or Google TV / TCL TV |
| Web / PWA | Open https://watchmovies21.vercel.app/?app | Use your browser's "Install app" option |

You'll also need a [TMDB API key](https://www.themoviedb.org/settings/api) to load the catalogue — paste it into the in-app connect screen, or set `VITE_TMDB_READ_TOKEN` / `VITE_TMDB_API_KEY` at build time.

See [docs/INSTALL.md](docs/INSTALL.md) for detailed step-by-step instructions.

## Quick start (development)

Requires **Node.js 22+** and pnpm (or npm).

```bash
git clone https://github.com/Allend2311/watchmovies21.git
cd watchmovies21
npm install
cp .env.example .env   # fill in the values you need
npm run dev
```

The Vite dev server runs on `$PORT` (default `8443`) and also mounts the `/api` account API in dev mode.

Build the static frontend:

```bash
npm run build:static   # vite build -> dist/
```

Build with Prisma client generation (needed for the account API on Netlify):

```bash
npm run build
```

## Site routes

The app uses query-based view switching so it works on any static host without server rewrites:

| Route | View |
| --- | --- |
| `/` | **Download / install landing page** (ChalzDock-style install screen) |
| `/?app` | **Cinéma catalogue** (the application itself) |
| `/download.html` | Standalone static copy of the install page |
| `/#verify=...` | Email verification flow (opens the app directly) |

Native Android and Electron builds always open the app directly.

## Build native apps

```powershell
# Windows installer + portable EXE in release/
npm run desktop:build

# Android APK in android/app/build/outputs/apk/debug/app-debug.apk
npm run android:apk
```

See [docs/RELEASES.md](docs/RELEASES.md) for publishing a GitHub release and [NATIVE_APPS.md](NATIVE_APPS.md) for Android SDK / GitHub Actions details.

## Deployment

- **Vercel (primary):** `vercel.json` builds with `npm run build:static` and serves `dist/`. The `watchmovies21` project is connected to `main`, so every push auto-deploys to https://watchmovies21.vercel.app/.
- **Netlify:** see [DEPLOY.md](DEPLOY.md) for the static frontend + `/api` Function + Postgres/mail setup.
- **InfinityFree / static-only hosting:** see [INFINITYFREE.md](INFINITYFREE.md).
- **Static web server:** see [NETLIFY.md](NETLIFY.md).

## Project structure

```text
src/
  App.tsx                     # View switcher (landing vs catalogue) + catalogue UI
  components/
    LandingPage.tsx           # Root download/install landing page
    InstallApp.tsx            # In-app PWA install button & home-screen guide
    Hero.tsx, MediaCard.tsx, DetailModal.tsx, Player.tsx, ...
  lib/                        # TMDB API, hooks, auth, platform detection, theme tokens
server/                       # Account API (dev server + shared with Netlify Function)
netlify/functions/            # Netlify Function wrapper around server/api.ts
prisma/                       # Prisma schema & password helper
electron/                     # Electron main process for Windows desktop
android/                      # Capacitor Android/TV project
public/
  download.html               # Standalone static install page
  manifest.webmanifest, sw.js # PWA manifest & service worker
  icons/                      # App icons
.github/workflows/            # Cloud native builds
docs/                         # Project documentation
```

## Documentation

- [docs/INSTALL.md](docs/INSTALL.md) — End-user installation guide
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — Development setup, scripts, architecture
- [docs/RELEASES.md](docs/RELEASES.md) — Building and publishing releases
- [CHANGELOG.md](CHANGELOG.md) — Version history
- [DEPLOY.md](DEPLOY.md), [NETLIFY.md](NETLIFY.md), [INFINITYFREE.md](INFINITYFREE.md), [NATIVE_APPS.md](NATIVE_APPS.md) — Deployment & native build notes

## Tech stack

React 19 · Vite 8 · TypeScript 5.7 · Tailwind CSS v4 · HLS.js · Electron 45 · Capacitor 9 · Prisma 6 · Supabase Auth/Storage · Nodemailer

Catalogue data and artwork are provided by [TMDB](https://www.themoviedb.org/). This product is not endorsed or certified by TMDB.
