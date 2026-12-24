# APK-Dateien

Hier liegen die signierten Android-Apps, die über die Website verteilt werden.
Pro App eine Datei: `<app-id>.apk` – z. B. `familykeep.apk`, `notenbuch.apk` (muss zur `id` in
`src/data/apps.json` passen).

- Diese Dateien werden **nicht** öffentlich verlinkt. Sie werden nur über die
  Netlify-Function `download` ausgeliefert, und zwar erst nach Freigabe der E-Mail.
- Signiere die APK mit demselben Upload-Keystore wie bisher:
  im App-Projekt `android/` → `gradlew.bat assembleRelease`, dann
  `android/app/build/outputs/apk/release/app-release.apk` hierher als `familykeep.apk` kopieren.
- Für ein Update einfach die APK mit höherem `versionCode` neu hier ablegen und in
  `apps.json` die `version` anpassen.
