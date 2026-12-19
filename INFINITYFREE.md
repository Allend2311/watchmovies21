# Deploying to InfinityFree

InfinityFree is **static/PHP shared hosting**. It can host the built frontend in this repo, but it cannot run the Node/Prisma account API (`server/`, `netlify/functions/`, `/api/*`), PostgreSQL, or outbound mail flows required for sign-in/sign-up.

## What works on InfinityFree

- The static React/Vite frontend (`dist/`)
- Client-side browsing features that do not depend on `/api`
- TMDB catalogue access if a TMDB key is configured in the app/build

## What does not work without a separate backend

- Account registration, login, email verification, sessions, and profile/avatar API calls
- Prisma database features
- Netlify Functions / the `/api` redirect

If you need those features, host the frontend + API on a platform that supports a Node backend/database (or keep the backend elsewhere and point the frontend at it).

## 1. Build the static site

From the project root:

```bash
pnpm install
pnpm run build:static
```

`build:static` runs `vite build` only. Use this instead of `pnpm run build` if you do not need Prisma generation for a static upload.

To embed a TMDB key at build time, set one of these before building:

- `VITE_TMDB_READ_TOKEN` (recommended)
- `VITE_TMDB_API_KEY`

Example (PowerShell):

```powershell
$env:VITE_TMDB_READ_TOKEN="your_tmdb_read_access_token"
pnpm run build:static
```

## 2. Upload to InfinityFree

1. Create/log in to your InfinityFree account and open the **File Manager** (or use FTP).
2. Open the site document root, usually `htdocs/`.
3. Upload the **contents of `dist/`** into `htdocs/` (not the `dist` folder itself unless you want a subpath).
   - `index.html`
   - `.htaccess`
   - `assets/`
   - `icons/`
   - `manifest.webmanifest`
   - `sw.js`
   - `robots.txt`

## 3. SPA routing

`public/.htaccess` is copied into `dist/` during build and rewrites unknown paths to `index.html`, which prevents 404s on refresh/deep links. InfinityFree runs Apache with `mod_rewrite` on typical accounts.

## 4. Subfolder installs

The Vite base is set to `./` for static hosting compatibility, so the build can be served from a domain root or a subfolder. Upload to the exact folder you want to serve from.

## 5. Common issues

- **Blank page / missing assets:** make sure you uploaded the contents of `dist/` and that `assets/` is present.
- **404 on refresh:** ensure `.htaccess` was uploaded (dotfiles can be hidden in some file managers).
- **Catalog not loading:** provide a valid TMDB read token/API key in the app or via `VITE_TMDB_*` at build time.
- **Sign in / account features unavailable:** expected on InfinityFree because there is no `/api` backend. Browse as a guest or deploy the backend to a compatible host.
- **PWA/service worker issues:** serve over HTTPS and clear old cached service workers after redeploys if you see stale files.
