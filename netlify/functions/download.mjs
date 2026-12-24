// Liefert die APK aus – aber nur, wenn die E-Mail freigegeben ist.
// Die APK-Dateien liegen in /apk (außerhalb von dist/) und sind so nicht öffentlich
// verlinkt; nur diese Function gibt sie nach Prüfung heraus.
import { getStore } from '@netlify/blobs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { emailKey, normEmail, isEmail } from './_lib.mjs';

export default async (req) => {
  const url = new URL(req.url);
  const email = normEmail(url.searchParams.get('email'));
  const app = String(url.searchParams.get('app') || '').replace(/[^a-z0-9_-]/gi, '');

  if (!isEmail(email) || !app) return new Response('Bad request', { status: 400 });

  const approved = getStore('approved');
  if (!(await approved.get(emailKey(email)))) {
    return new Response('Not approved', { status: 403 });
  }

  const fname = `${app}.apk`;
  const file = path.join(process.cwd(), 'apk', fname);

  let buf;
  try {
    buf = await readFile(file);
  } catch {
    return new Response('App not available yet', { status: 404 });
  }

  return new Response(buf, {
    status: 200,
    headers: {
      'content-type': 'application/vnd.android.package-archive',
      'content-disposition': `attachment; filename="${fname}"`,
      'cache-control': 'no-store',
    },
  });
};
