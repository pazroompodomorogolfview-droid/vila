// Content-Security-Policy: even if some text ever slipped through unescaped, the browser would
// refuse to run a script that is not ours. Pages are rendered per request (and cached ~30 s by the
// CDN), so the one inline script is allowed by its hash, computed from the HTML that is sent.
import { createHash } from 'node:crypto';

const BASE = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  // Photos and videos may be any https link the admin pastes (Unsplash, Vercel Blob, YouTube thumbnails…).
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  'frame-src https://www.google.com https://www.youtube-nocookie.com',
];

/** CSP for a public page: our scripts, plus the inline scripts found in `html` (by hash). */
export function pageCsp(html) {
  const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  return [...BASE, `script-src 'self' ${hashes.join(' ')}`.trim(), "connect-src 'self'", "frame-ancestors 'self'"].join('; ');
}

/** CSP for the admin panel (static file, no inline scripts). The video uploader is loaded from
 *  esm.sh and sends the file to Vercel Blob straight from the browser. */
export const ADMIN_CSP = [
  ...BASE,
  "script-src 'self' https://esm.sh",
  "connect-src 'self' https://esm.sh https://vercel.com https://*.blob.vercel-storage.com",
  "frame-ancestors 'none'",
].join('; ');
