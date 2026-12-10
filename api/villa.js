// GET /villa/:id (rewritten to /api/villa?id=:id) — detail page of one villa.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getContent } from '../lib/store.js';
import { withDefaults } from '../lib/defaults.js';
import { renderVillaPage } from '../lib/page.js';

export async function GET(request) {
  const url = new URL(request.url);
  const id = (url.searchParams.get('id') || '').toLowerCase();
  let stored = null;
  try { stored = await getContent(); } catch (err) { console.error('content load failed, using defaults', err); }
  const content = withDefaults(stored);
  const villa = content.villas.find((v) => v.id === id);
  if (!villa) {
    const html = await readFile(join(process.cwd(), '404.html'), 'utf8').catch(() => 'Villa tidak ditemukan');
    return new Response(html, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=30' } });
  }
  return new Response(renderVillaPage(content, villa, { origin: url.origin }), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=86400',
    },
  });
}
