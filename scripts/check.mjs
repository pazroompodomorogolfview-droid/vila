// `npm run check` — syntax-check all JS, render the page with default content,
// and verify the content rules of the sewavillapuncak_paz redesign.
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const files = ['serve.mjs', ...['api', 'lib', 'assets/js', 'admin', 'scripts'].flatMap((d) =>
  readdirSync(d).filter((f) => /\.m?js$/.test(f)).map((f) => join(d, f)))];
for (const f of files) execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });

const { renderPage } = await import('../lib/page.js');
const { withDefaults, DEFAULT_CONTENT } = await import('../lib/defaults.js');
const { sanitizeContent } = await import('../lib/validate.js');
const content = withDefaults(null);
const clean = sanitizeContent(content); // defaults must pass validation unchanged
if (JSON.stringify(clean) !== JSON.stringify(DEFAULT_CONTENT)) throw new Error('Defaults change when sanitized — check validate.js');
if (withDefaults({ settings: { siteName: 'Lama' } }).settings.siteName !== DEFAULT_CONTENT.settings.siteName) throw new Error('Old-version content must be ignored');

const html = renderPage(content, { origin: 'https://example.com' });
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);

const fail = (msg) => { throw new Error(msg); };
const count = (re) => (html.match(re) || []).length;
if (!html.includes('wa.me/6285129427471')) fail('WhatsApp number missing');
for (const bad of [/Cibubur/i, /Jagorawi/i, /\bLRT\b/, /4\.9/, /key ?card/i, /infinity pool/i, /Studio Golf/i, /Suite 2 Kamar/i, /Family Villa/i, /Rp\s?\d/]) {
  if (bad.test(html)) fail(`Forbidden text found: ${bad}`);
}
if (count(/Podomoro Golf View/g) !== 1) fail('"Podomoro Golf View" must appear exactly once (sister-business sentence)');
const about = html.slice(html.indexOf('id="tentang"'), html.indexOf('id="villa"'));
if (!about.includes('Podomoro Golf View')) fail('Sister-business sentence must be in #tentang');
if (count(/golf view/gi) !== 1) fail('"golf view" may only appear in the sister-business sentence');
if (/\d+\s*(menit|mnt)\b/i.test(html)) fail('Travel times in minutes are not allowed');
if (count(/class="villa-card/g) !== 10) fail(`Expected 10 villa cards, got ${count(/class="villa-card/g)}`);
for (const id of ['top', 'tentang', 'villa', 'fasilitas', 'lokasi', 'cara', 'pesan', 'faq']) if (!html.includes(`id="${id}"`)) fail(`Missing section #${id}`);
for (const tag of ['og:title', 'og:description', 'twitter:title', 'twitter:description', 'og:locale" content="id_ID']) if (!html.includes(tag)) fail(`Missing meta ${tag}`);
if (!html.includes('<title>sewavillapuncak_paz · Sewa Villa di Puncak Bogor</title>')) fail('Wrong <title>');
if (!/<a class="skip-link"/.test(html)) fail('Missing skip link');
for (const m of html.matchAll(/<(input|select|textarea)\b[^>]*\bid="([^"]+)"/g)) if (!html.includes(`for="${m[2]}"`)) fail(`Input #${m[2]} has no <label>`);
console.log(`OK — ${files.length} files, page ${Math.round(html.length / 1024)} KB, ${count(/class="villa-card/g)} villa`);
