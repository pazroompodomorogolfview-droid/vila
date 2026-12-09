// GET /robots.txt and /sitemap.xml (rewritten here by vercel.json) — use the live domain.
import { getContent } from '../lib/store.js';
import { withDefaults } from '../lib/defaults.js';

export async function GET(request) {
  const url = new URL(request.url);
  let siteUrl = '';
  try { siteUrl = withDefaults(await getContent()).settings.siteUrl; } catch { /* defaults */ }
  const base = (siteUrl || url.origin).replace(/\/$/, '');
  const headers = { 'Cache-Control': 'public, s-maxage=3600' };

  if (url.searchParams.get('f') === 'sitemap') {
    const today = new Date().toISOString().slice(0, 10);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${base}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
</urlset>`, { headers: { ...headers, 'Content-Type': 'application/xml; charset=utf-8' } });
  }
  return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`,
    { headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
}
