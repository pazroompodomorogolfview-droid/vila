// GET /robots.txt and /sitemap.xml (rewritten here by vercel.json) — use the live domain.
import { getContent } from '../lib/store.js';
import { withDefaults } from '../lib/defaults.js';

export async function GET(request) {
  const url = new URL(request.url);
  let content = withDefaults(null);
  try { content = withDefaults(await getContent()); } catch { /* defaults */ }
  const base = (content.settings.siteUrl || url.origin).replace(/\/$/, '');
  const headers = { 'Cache-Control': 'public, s-maxage=3600' };

  if (url.searchParams.get('f') === 'sitemap') {
    const today = new Date().toISOString().slice(0, 10);
    const entry = (loc, priority) => `  <url><loc>${loc}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${priority}</priority></url>`;
    const urls = [entry(`${base}/`, '1.0'), ...content.villas.map((v) => entry(`${base}/villa/${encodeURIComponent(v.id)}`, '0.8'))];
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`, { headers: { ...headers, 'Content-Type': 'application/xml; charset=utf-8' } });
  }
  return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`,
    { headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
}
