// Gemeinsame Helfer für die Novark-Download-Functions.
import crypto from 'node:crypto';

// Stabiler, sprechender Schlüssel pro E-Mail (kein Klartext als Objektname).
export function emailKey(email) {
  return crypto.createHash('sha256').update(String(email).trim().toLowerCase()).digest('hex');
}

export function normEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}

// Basis-URL der Seite (Netlify setzt URL automatisch; lokal Fallback).
export function siteUrl() {
  return (process.env.URL || process.env.SITE_URL || '').replace(/\/$/, '');
}
