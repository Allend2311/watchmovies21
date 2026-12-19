# Native apps (Android + Windows)

This project can be packaged as real native apps (not only a PWA).

## Android phone + Android TV / TCL Google TV

Requirements:

- Node.js 22+
- JDK 21
- Android Studio with Android SDK installed (`ANDROID_HOME` / `ANDROID_SDK_ROOT`)

Build/sync the web assets into the native Android project:

```bash
npm install
npm run native:sync
```

Open the Android project in Android Studio:

```bash
npm run android:open
```

Build a debug APK with Gradle once the Android SDK is configured:

```bash
npm run android:apk
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

For a TCL/Google TV device, enable Developer options and USB debugging, then sideload the APK with ADB or Android Studio. The app declares both the standard launcher and Android TV launcher intents, so it can appear on phones and Android TV home screens. Roku TV, Samsung Tizen, and LG webOS do not run Android APKs.

## Windows desktop

Development (builds the web app, then opens Electron):

```bash
npm run desktop:dev
```

Production build (NSIS installer + portable EXE in `release/`):

```bash
npm run desktop:build
```

## GitHub Actions (automatic builds)

`.github/workflows/build-native.yml` can build both apps in the cloud:

1. Open the repository on GitHub → **Actions** → **Build native apps**.
2. Click **Run workflow**.
3. Download the artifacts: `cinema-android-apk` and `cinema-windows-app`.

It also runs automatically when you push a `v*` tag.

## Notes

- The in-app **Install** button is hidden when running inside a native Android or Electron app.
- The service worker is disabled inside native apps.
- The app uses the TMDB API; users still need to connect a TMDB key in the app unless one is provided via environment configuration.
