# Android Setup (Installable App)

This project is now configured as a PWA so it can run like an app on Android.

## 1) App icon file

The project currently includes a default icon at:

- `icons/app-icon.svg`

If you want to use your attached image instead, replace references with your file (for example `icons/app-icon.png`) in `index.html`, `manifest.webmanifest`, and `service-worker.js`.

## 2) Serve the app

Run your local server (already used in this workspace) and open the app URL from your Android device browser.

## 3) Install on Android

In Chrome on Android:

1. Open the app URL.
2. Tap the browser menu.
3. Choose **Add to Home screen** or **Install app**.

The app will launch in standalone mode using `manifest.webmanifest` and `service-worker.js`.

## Notes

- For installation outside localhost, serve over HTTPS.
- If you change the icon, refresh and reinstall the app icon if Android keeps an old cached one.
