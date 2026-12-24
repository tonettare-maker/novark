// Prüft, ob eine E-Mail bereits freigegeben ist. Die Seite nutzt das, um beim Klick auf
// "Herunterladen" direkt den Download zu starten (statt das Formular zu zeigen).
import { getStore } from '@netlify/blobs';
import { emailKey, normEmail, isEmail, json } from './_lib.mjs';

export default async (req) => {
  const email = normEmail(new URL(req.url).searchParams.get('email'));
  if (!isEmail(email)) return json({ approved: false });
  const approved = getStore('approved');
  const ok = await approved.get(emailKey(email));
  return json({ approved: !!ok });
};
