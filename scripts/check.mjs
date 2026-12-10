// `npm run check` — syntax-check all JS, render the page with default content,
// and verify the content rules of the sewavillapuncak_paz redesign.
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const files = ['serve.mjs', ...['api', 'lib', 'assets/js', 'admin', 'scripts'].flatMap((d) =>
  readdirSync(d).filter((f) => /\.m?js$/.test(f)).map((f) => join(d, f)))];
for (const f of files) execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });

const { renderPage, renderVillaPage, videoKind } = await import('../lib/page.js');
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
// Villa detail pages
for (const v of content.villas) if (!html.includes(`href="/villa/${v.id}"`)) fail(`Home has no link to /villa/${v.id}`);
const vTest = { ...content.villas[0], gallery: [{ src: 'https://example.com/a.jpg', alt: 'Kolam' }], videos: [{ url: 'https://youtu.be/dQw4w9WgXcQ', title: 'Tur' }, { url: 'https://x.public.blob.vercel-storage.com/videos/a.mp4', title: '' }, { url: 'https://www.instagram.com/reel/abc/', title: '' }], details: 'Paragraf satu.\n\nParagraf dua.' };
const vp = renderVillaPage(content, vTest, { origin: 'https://example.com' });
for (const need of ['<h1>Villa Nadira</h1>', 'data-yt="dQw4w9WgXcQ"', '<video controls', 'Tonton di Instagram', 'BreadcrumbList', 'rel="canonical" href="https://example.com/villa/nadira"', 'id="lightbox"', 'id="villa-photos"', 'Lihat semua foto (2)', 'name="villa" value="nadira"']) if (!vp.includes(need)) fail(`Villa page missing ${need}`);
for (const m of vp.matchAll(/<(input|select|textarea)\b[^>]*\bid="([^"]+)"/g)) if (!vp.includes(`for="${m[2]}"`)) fail(`Villa page input #${m[2]} has no <label>`);
if (/\d+\s*(menit|mnt)\b/i.test(vp)) fail('Villa page: minutes not allowed');
const vEmpty = renderVillaPage(content, content.villas[1], { origin: 'https://example.com' });
if (!vEmpty.includes('id="avail"') || vEmpty.includes('gal-empty') || vEmpty.includes('id="vp-video"')) fail('Villa without media should show the calendar next to the photo and no video section');
if (!vp.includes('id="avail"') || (vp.match(/id="avail"/g) || []).length !== 1) fail('Villa page must have exactly one calendar');
const { bookedRanges, findClash } = await import('../lib/availability.js');
const B = (id, villaId, status, checkin, checkout) => ({ id, villaId, status, checkin, checkout, name: id });
const bs = [B('a', 'x', 'dikonfirmasi', '2030-01-05', '2030-01-07'), B('b', 'x', 'lunas', '2030-01-07', '2030-01-09'), B('c', 'x', 'baru', '2030-01-20', '2030-01-22'), B('d', 'x', 'batal', '2030-01-25', '2030-01-26'), B('e', 'y', 'dikonfirmasi', '2030-01-10', '2030-01-12'), B('f', 'x', 'selesai', '2029-12-01', '2029-12-03')];
if (JSON.stringify(bookedRanges(bs, 'x', '2030-01-01')) !== '[["2030-01-05","2030-01-09"]]') fail(`bookedRanges wrong: ${JSON.stringify(bookedRanges(bs, 'x', '2030-01-01'))}`);
if (findClash(bs, { villaId: 'x', checkin: '2030-01-09', checkout: '2030-01-10' })) fail('Checkout day must stay free for the next check-in');
if (findClash(bs, { villaId: 'x', checkin: '2030-01-03', checkout: '2030-01-05' })) fail('Arriving on a check-in day as checkout must be allowed');
if (!findClash(bs, { villaId: 'x', checkin: '2030-01-08', checkout: '2030-01-10' })) fail('Overlap must clash');
if (findClash(bs, { villaId: 'x', checkin: '2030-01-20', checkout: '2030-01-22' })) fail('A new request (baru) must not block dates');
if (videoKind('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3').id !== 'dQw4w9WgXcQ' || videoKind('https://youtube.com/shorts/dQw4w9WgXcQ').type !== 'youtube') fail('YouTube detection');
console.log(`OK — ${files.length} files, page ${Math.round(html.length / 1024)} KB, ${count(/class="villa-card/g)} villa, villa page ${Math.round(vp.length / 1024)} KB`);
