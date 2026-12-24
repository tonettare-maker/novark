// Schritt 1: Jemand möchte eine App herunterladen und schickt Vor-/Nachname + E-Mail.
// - Ist die E-Mail schon freigegeben -> { status: "approved" } (direkt herunterladen).
// - Sonst wird eine offene Anfrage mit zufälligem Token in Blobs gespeichert und dem
//   Inhaber per Telegram eine Nachricht mit „Freigeben"-Button geschickt.
import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';
import { emailKey, normEmail, isEmail, json, siteUrl } from './_lib.mjs';

// Schickt dem Inhaber eine Telegram-Nachricht mit einem Button, der den
// Bestätigungs-Link öffnet. Benötigt die Umgebungsvariablen TELEGRAM_BOT_TOKEN
// und TELEGRAM_CHAT_ID (in Netlify gesetzt).
async function notifyTelegram({ vorname, nachname, email, app, approveUrl }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;

  const text =
    '🔔 Neue Download-Anfrage – Novark\n\n' +
    'Name: ' + vorname + ' ' + nachname + '\n' +
    'E-Mail: ' + email + '\n' +
    'App: ' + (app || '–') + '\n\n' +
    'Tippe auf „Freigeben", um den Zugang zu erlauben.';

  try {
    const r = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
        reply_markup: { inline_keyboard: [[{ text: '✅ Freigeben', url: approveUrl }]] },
      }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }

  const email = normEmail(body.email);
  const vorname = String(body.vorname || '').trim().slice(0, 80);
  const nachname = String(body.nachname || '').trim().slice(0, 80);
  const app = String(body.app || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 40);

  if (!isEmail(email)) return json({ error: 'email' }, 400);
  if (!vorname || !nachname) return json({ error: 'name' }, 400);

  const approved = getStore('approved');
  if (await approved.get(emailKey(email))) return json({ status: 'approved' });

  // Offene Anfrage mit Einmal-Token anlegen (nicht fälschbar: Token ist zufällig
  // und serverseitig gespeichert).
  const pending = getStore('pending');
  const token = crypto.randomBytes(24).toString('hex');
  await pending.set(
    token,
    JSON.stringify({ email, vorname, nachname, app, ts: Date.now() }),
    { metadata: { email } }
  );

  const approveUrl = `${siteUrl()}/.netlify/functions/approve?token=${token}`;
  const notified = await notifyTelegram({ vorname, nachname, email, app, approveUrl });

  return json({ status: 'pending', notified });
};
