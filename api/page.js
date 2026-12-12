// GET / — renders the public website from the content edited in the admin panel.
import { getContent } from '../lib/store.js';
import { withDefaults } from '../lib/defaults.js';
import { renderPage } from '../lib/page.js';
import { pageCsp } from '../lib/csp.js';

export async function GET(request) {
  let stored = null;
  try { stored = await getContent(); } catch (err) { console.error('content load failed, using defaults', err); }
  const html = renderPage(withDefaults(stored), { origin: new URL(request.url).origin });
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': pageCsp(html),
      // CDN keeps the page for 30 s and serves a stale copy while refreshing: fast, yet admin edits appear within ~30 s.
      'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=86400',
    },
  });
}
