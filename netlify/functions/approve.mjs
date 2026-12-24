// Schritt 2: Der Inhaber klickt im E-Mail den Bestätigungs-Link.
// Das Token wird geprüft, die E-Mail dauerhaft freigegeben und die offene Anfrage gelöscht.
// Danach kann die Person die App (alle Apps) herunterladen.
import { getStore } from '@netlify/blobs';
import { emailKey, html } from './_lib.mjs';

function page(title, msg, accent = '#1c7d64') {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · Novark</title>
<style>
  :root{color-scheme:light dark}
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0f0d1f;color:#f5f5fa;
    display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}
  .card{max-width:480px;background:#1a1730;border:1px solid #2b2650;border-radius:20px;padding:32px;text-align:center}
  .dot{width:56px;height:56px;border-radius:50%;background:${accent};margin:0 auto 16px;display:grid;place-items:center;
    color:#fff;font-size:28px;font-weight:700}
  h1{font-size:22px;margin:0 0 8px}p{color:#c7c3e0;line-height:1.5;margin:6px 0}
</style></head><body><div class="card"><div class="dot">✓</div><h1>${title}</h1>${msg}</div></body></html>`;
}

export default async (req) => {
  const token = new URL(req.url).searchParams.get('token');
  const pending = getStore('pending');
  const raw = token ? await pending.get(token) : null;

  if (!raw) {
    return html(page('Link ungültig oder schon benutzt',
      '<p>Dieser Bestätigungs-Link ist nicht mehr gültig. Vielleicht wurde er bereits verwendet.</p>',
      '#b4332f'), 400);
  }

  const data = JSON.parse(raw);
  const approved = getStore('approved');
  await approved.set(emailKey(data.email), JSON.stringify({
    email: data.email, vorname: data.vorname, nachname: data.nachname, approvedAt: Date.now(),
  }));
  await pending.delete(token);

  const who = `${data.vorname} ${data.nachname}`.trim();
  return html(page('Freigegeben',
    `<p><b>${who}</b> (${data.email}) kann jetzt alle Novark-Apps herunterladen.</p>
     <p>Du kannst dieser Person Bescheid geben – sie muss nur zurück auf die Seite gehen und auf „Herunterladen“ tippen.</p>`));
};
