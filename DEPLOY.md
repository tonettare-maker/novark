# Novark als Download-Portal – Einrichtung (Netlify)

Die Website ist jetzt eine **öffentliche** Seite, auf der Apps per **zugangsgeschütztem
Download** verteilt werden – ganz ohne Google Play:

1. Besucher tippt auf **„Für Android herunterladen”** → kurzes Formular (Vorname, Nachname, E‑Mail).
2. Du bekommst eine **Telegram‑Nachricht** (vom Bot **@NovarkBot**) mit den Daten + einem
   **„✅ Freigeben”**-Button.
3. Du tippst den Button → die E‑Mail ist **freigegeben**.
4. Die Person tippt erneut auf „Herunterladen” → die APK wird geladen.
5. Eine Freigabe gilt für **alle Apps**. Neue/unbekannte E‑Mails brauchen einmal eine Freigabe;
   iPhone & Computer nutzen die **Web‑App** (kein APK nötig).

Technik: statische Seite (`build.mjs → dist/`) + Netlify **Functions** (`request-access`,
`approve`, `check-access`, `download`) + Netlify **Blobs** (Liste der Freigaben) +
**Telegram‑Bot** (verschickt die Freigabe‑Nachricht). Kein E‑Mail‑Dienst, kein bezahlter
Netlify‑Plan nötig.

---

## 1. Was du brauchst
- Einen **Netlify‑Account** (kostenlos): https://app.netlify.com
- Die **APK** unter `apk/familykeep.apk` (siehe `apk/README.md` zum Bauen/Signieren).
- Einen **Telegram‑Bot** für die Freigabe‑Benachrichtigungen (siehe Punkt 4).

## 2. APK ablegen
Lege die signierte APK als `apk/familykeep.apk` ab (Dateiname = `id` aus `src/data/apps.json`).
> Diese Datei wird **nicht** öffentlich verlinkt – nur die `download`‑Function gibt sie nach
> Freigabe heraus (`netlify.toml` → `included_files = ["apk/**"]`).

## 3. Auf Netlify veröffentlichen
**Variante A – mit Git (empfohlen, baut bei jedem Push neu):**
1. Diesen Ordner `novark-website` in ein Git‑Repo legen und zu GitHub pushen.
2. In Netlify: **Add new site → Import an existing project → GitHub** → das Repo wählen.
3. Build settings erkennt Netlify aus `netlify.toml` automatisch
   (Build command `node build.mjs`, Publish directory `dist`, Functions `netlify/functions`).
4. **Deploy site**.

**Variante B – ohne Git (Netlify CLI):**
```
npm install
npm install -g netlify-cli
netlify login
netlify deploy --build --prod
```

## 4. Benachrichtigung per Telegram
Die Freigabe‑Anfragen kommen als Telegram‑Nachricht (kein bezahlter Plan nötig).
1. In Telegram **@BotFather** öffnen → `/newbot` → Name + Username vergeben → **Bot‑Token** kopieren.
2. Den neuen Bot öffnen und **Start** drücken (damit er dir schreiben darf).
3. Die eigene **Chat‑ID** ermitteln: `https://api.telegram.org/bot<TOKEN>/getUpdates` aufrufen und
   `result[0].message.chat.id` ablesen.
4. In Netlify zwei **Umgebungsvariablen** setzen (Site configuration → Environment variables):
   - `TELEGRAM_BOT_TOKEN` = der Bot‑Token
   - `TELEGRAM_CHAT_ID` = die Chat‑ID
5. Neu deployen.

Ab jetzt bekommst du bei jeder Anfrage eine Telegram‑Nachricht mit Name, E‑Mail, App und einem
**„✅ Freigeben"**-Button – antippen = freigeben.

> Aktueller Stand: Bot **@NovarkBot**, beide Variablen sind in Netlify gesetzt.

## 5. Blobs
Nichts zu tun: Netlify Blobs ist automatisch aktiv (speichert die Liste der freigegebenen
E‑Mails). `@netlify/blobs` steht in `package.json`.

## 6. Adresse / eigene Domain (optional, aber empfohlen)
- Ohne Domain läuft die Seite unter `https://<name>.netlify.app`.
- Der Bestätigungs‑Link nutzt automatisch `process.env.URL` (von Netlify gesetzt) – funktioniert
  also direkt.
- Für korrekte Canonical-/OG‑Links beim Bauen eine Umgebungsvariable setzen:
  **Site configuration → Environment variables → `SITE_URL` = `https://deine-domain`**.
- Eigene Domain: **Domain management → Add a domain** und den Anweisungen folgen.

## 7. Eine App aktualisieren
1. Neue **APK** mit höherem `versionCode` bauen und als `apk/<id>.apk` ablegen.
2. In `src/data/apps.json` die `version` (und ggf. `size`) anpassen.
3. Deployen (Push bzu GitHub oder `netlify deploy --build --prod`).
   Bestehende Nutzer laden die neue APK neu herunter – ihre Daten bleiben erhalten.

## 8. Eine neue App hinzufügen
Wie in `README.md` beschrieben (Eintrag in `apps.json`, Grafiken, Datenschutz), zusätzlich:
- `status: "direct"` und ein `download`‑Feld setzen, z. B.
  `"download": { "apk": "<id>.apk", "version": "1.0.0", "size": "4 MB" }`
- die APK als `apk/<id>.apk` ablegen.

---

### Sicherheit / Grenzen (bewusst „leicht“, passend für Familie & Bekannte)
- Der Bestätigungs‑Link enthält ein zufälliges Einmal‑Token (serverseitig gespeichert) und ist
  nicht fälschbar.
- Der Download prüft die E‑Mail gegen die Freigabe‑Liste. Wer eine bereits freigegebene E‑Mail
  kennt, könnte theoretisch herunterladen – für einen privaten Kreis ist das in Ordnung.
- Spam‑Schutz: das Formular hat ein Honeypot‑Feld (`bot-field`); Netlify filtert zusätzlich.
- Später optional: automatische „Du bist freigegeben“-Mail an die Person (braucht einen kleinen
  E‑Mail‑Dienst wie Resend) oder echte Konten/Logins.
