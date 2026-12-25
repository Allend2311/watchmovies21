# Installing Cinéma

Cinéma can be installed on Windows, Android phones/tablets, Android TV / Google TV, or used as an installable web app. All official builds are attached to the [latest GitHub release](https://github.com/Allend2311/watchmovies21/releases/latest) and linked from https://watchmovies21.vercel.app/.

## Before you start

You need a [TMDB API key](https://www.themoviedb.org/settings/api) (v3 API key or v4 read access token) to load films, series, and anime. On first launch, open **Connect TMDB** in the app and paste your key. It is stored locally in your browser/app.

## Windows 10 / 11 (64-bit)

1. Download **`Cinema-Setup-1.0.0.exe`** from the site root or the [latest release](https://github.com/Allend2311/watchmovies21/releases/latest/download/Cinema-Setup-1.0.0.exe).
2. Double-click the installer. You can choose the installation directory, desktop shortcut, and Start menu shortcut.
3. Launch **Cinéma** from the Start menu or desktop.

### Portable version

Download **`Cinema-Portable-1.0.0.exe`** and run it directly — no installation, no shortcuts, no admin rights required.

## Android phone or tablet

1. On your phone, download **`app-debug.apk`**: https://github.com/Allend2311/watchmovies21/releases/latest/download/app-debug.apk
2. Open the downloaded file. Android may ask to allow installs from your browser or file manager — choose **Allow**.
3. Install and launch **Cinéma** from your app drawer.

## Android TV / TCL Google TV

Cinéma's APK declares both standard launcher and Android TV launcher intents, so it appears on the Android TV home screen.

**Option A — sideload with ADB (recommended):**

```bash
adb connect <TV_IP_ADDRESS>:5555
adb install app-debug.apk
```

**Option B — file manager on the TV:**

1. Download `app-debug.apk` on the TV (browser) or copy it to a USB drive.
2. Open it with a TV file manager (e.g. X-plore) and install.
3. Enable **Developer options → USB debugging** if using ADB.

> Roku TV, Samsung Tizen, and LG webOS do not run Android APKs. Those TVs need a separately published native app from their app stores.

## Web app / PWA (any device)

1. Open https://watchmovies21.vercel.app/?app in Chrome, Edge, Safari, or your TV browser.
2. Install it as an app:
   - **Chrome / Edge (desktop):** click the install icon in the address bar, or menu → **Cast, save, and share → Install page as app**.
   - **Android Chrome:** menu → **Install app** / **Add to Home screen**.
   - **iPhone / iPad Safari:** Share → **Add to Home Screen**.
   - **Android TV browser:** use the browser menu if it offers **Install** or **Add to Home screen**.
3. After installing, the app opens in its own window with a home screen icon.

The site must be served over HTTPS (Vercel/Netlify provide this automatically) for PWA installation.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Android blocks the APK | Enable **Install unknown apps** for your browser/file manager in Android Settings |
| "App not installed" on Android TV | Make sure USB debugging/developer options are enabled, or sideload via ADB |
| Catalogue shows "Connect TMDB" | Add a valid TMDB API key or v4 read token in the app |
| Windows SmartScreen warning | Verify the publisher/source is your own GitHub release, then choose **More info → Run anyway** |
| Stale web app after an update | Hard-refresh (Ctrl+Shift+R) or reinstall the PWA to clear the service worker cache |
