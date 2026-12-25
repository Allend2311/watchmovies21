# Changelog

## v1.0.0 — 2026-12-25

### Added

- **Download / install landing page at the site root** (`src/components/LandingPage.tsx`) inspired by ChalzDock's install page: dark/ember design, four platform cards (Windows installer & portable, Android APK, Web/PWA, Source), and an **Open app** entry to the catalogue at `/?app`.
- **Standalone static install page** at `public/download.html`, also linked from the app footer.
- **GitHub Release v1.0.0** with the Windows installer (`Cinema-Setup-1.0.0.exe`), Windows portable (`Cinema-Portable-1.0.0.exe`), and Android APK (`app-debug.apk`) attached, wired to the page's `releases/latest/download/...` buttons.
- **Vercel deployment** of the landing page at https://watchmovies21.vercel.app/ via GitHub auto-deploy.
- **Project documentation**: `README.md`, `docs/INSTALL.md`, `docs/DEVELOPMENT.md`, `docs/RELEASES.md`, and this changelog.

### Changed

- `src/App.tsx` now switches between the landing page (`/`) and the existing catalogue (`/?app`), preserving native-app behavior and `#verify=` email verification links.

### Notes

- Catalogue data and artwork come from TMDB; users connect an API key in-app or via `VITE_TMDB_*` environment variables.
- Existing deployment guides (`DEPLOY.md`, `NETLIFY.md`, `INFINITYFREE.md`, `NATIVE_APPS.md`) remain valid.
