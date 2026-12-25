# Building & Publishing Releases

This documents the release process used for **Cinéma v1.0.0**, including the downloadable files linked from the install page.

## 1. Bump the version

Update `"version"` in `package.json` (currently `1.0.0`). Both electron-builder artifact names use this version automatically:

- `Cinema-Setup-<version>.exe`
- `Cinema-Portable-<version>.exe`

If the version changes, also update the download URLs in:

- `src/components/LandingPage.tsx`
- `public/download.html`

## 2. Build the artifacts

From the project root (Windows):

```powershell
npm install

# Windows installer + portable EXE -> release/
npm run desktop:build

# Android APK -> android/app/build/outputs/apk/debug/app-debug.apk
npm run android:apk
```

Outputs for v1.0.0:

| File | Path | Size |
| --- | --- | --- |
| `Cinema-Setup-1.0.0.exe` | `release/` | ~142 MB |
| `Cinema-Portable-1.0.0.exe` | `release/` | ~114 MB |
| `app-debug.apk` | `android/app/build/outputs/apk/debug/` | ~4.7 MB |

Android requires JDK 21 and Android SDK (`ANDROID_HOME`). See [../NATIVE_APPS.md](../NATIVE_APPS.md).

### Cloud builds

`.github/workflows/build-native.yml` builds both apps in GitHub Actions on **Run workflow** or when a `v*` tag is pushed. It uploads `cinema-android-apk` and `cinema-windows-app` as workflow artifacts; download those and attach them to a GitHub Release (step 3).

## 3. Publish a GitHub Release

The install page buttons resolve to `releases/latest/download/<filename>`, which requires those files to be attached to a **published** (non-draft, non-prerelease) GitHub Release.

**Using the GitHub UI:**
1. Open https://github.com/Allend2311/watchmovies21/releases/new
2. Tag: `v1.0.0`, title: `Cinéma v1.0.0`, add release notes.
3. Attach the three files listed above under **Attach binaries**.
4. Click **Publish release**.

**Using GitHub CLI** (if installed and authenticated):

```powershell
gh release create v1.0.0 `
  release/Cinema-Setup-1.0.0.exe `
  release/Cinema-Portable-1.0.0.exe `
  android/app/build/outputs/apk/debug/app-debug.apk `
  --title "Cinéma v1.0.0" --latest
```

For v1.0.0 the release is live at https://github.com/Allend2311/watchmovies21/releases/tag/v1.0.0.

## 4. Verify download links

```text
https://github.com/Allend2311/watchmovies21/releases/latest/download/Cinema-Setup-1.0.0.exe
https://github.com/Allend2311/watchmovies21/releases/latest/download/Cinema-Portable-1.0.0.exe
https://github.com/Allend2311/watchmovies21/releases/latest/download/app-debug.apk
```

Each URL should return `200` and begin downloading the matching file.

## 5. Deploy the web app

The Vercel project `watchmovies21` is linked to the `main` branch: every push auto-deploys to https://watchmovies21.vercel.app/.

```bash
git add .
git commit -m "Describe your change"
git push origin main
```

Check that https://watchmovies21.vercel.app/ serves the landing page and that **Open app** loads `/?app`. For Netlify/other hosting, see [../DEPLOY.md](../DEPLOY.md) and [../INFINITYFREE.md](../INFINITYFREE.md).

## 6. Release checklist

- [ ] Version bumped in `package.json` and download URLs updated
- [ ] `npm run build:static` passes
- [ ] Windows installer + portable EXE built and tested locally
- [ ] Android APK built and sideload-tested on phone or TV
- [ ] GitHub Release published with all 3 assets attached
- [ ] `releases/latest/download/...` links return `200`
- [ ] `main` pushed and Vercel deployment shows the new landing page
