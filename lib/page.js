// Server-side renderer for the public one-page website (villapuncak_paz).
import { VILLA_FEATURES, HERO_VIDEO, HERO_VIDEO_POSTER, builtInVideo as stockClip } from './defaults.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paras = (text) => esc(text).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
// JSON safe to embed in <script>
const jsonScript = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
/** "14:00" → "14.00" (Indonesian time notation). */
const jam = (t) => esc(String(t || '').replace(':', '.'));

export const isUnsplash = (src) => /^https:\/\/images\.unsplash\.com\//.test(src || '');
/** Image URL at a given width (Unsplash supports resizing; uploads are used as-is). */
function img(src, w, q = 70, h) {
  if (!isUnsplash(src)) return src;
  return `${src.split('?')[0]}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=${q}`;
}
function srcset(src, widths, q) {
  if (!isUnsplash(src)) return '';
  return ` srcset="${widths.map((w) => `${esc(img(src, w, q))} ${w}w`).join(', ')}"`;
}
/** Unsplash photos are stand-ins until real villa photos are uploaded. */
// Sample photos are no longer labelled on the page (their alt text still describes them).
const illus = () => '';

const svgIcon = (d, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
const WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.1-1.2l-.5-.3Z"/></svg>';
const BRAND_MARK = '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect width="40" height="40" rx="10" fill="#0B281E"/><path d="M6 30 15 16l5 7 4-5 10 12Z" fill="#B89352"/><path d="M15 16l3 4.5-3 1-3-1Z" fill="#FFF8F2"/><circle cx="29" cy="11" r="3" fill="#FFF8F2"/></svg>';
const PIN = '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/>';
const CHECK = '<path d="m5 12.5 4.5 4.5L19 7.5"/>';

export const ICONS = {
  pool: '<path d="M2 18c2 0 2-1.5 4-1.5S8 18 10 18s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 15V5a2 2 0 0 1 4 0m4 10V5a2 2 0 0 0-4 0M8 9h8"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>',
  bbq: '<path d="M4 10h16a8 8 0 0 1-16 0ZM8 18l-2 4M16 18l2 4M9 2c-1 1.5 1 2.5 0 4M13 2c-1 1.5 1 2.5 0 4"/>',
  heater: '<path d="M12 3c2.5 3 5 5.6 5 9a5 5 0 0 1-10 0c0-1.8.8-3.3 2-4.6.3 1.6 1.2 2.6 2.4 2.6C11 7.5 11.2 5.2 12 3Z"/>',
  kitchen: '<path d="M4 3h16v6H4zM4 9v12h16V9M8 13h2M8 6h2"/>',
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1"/>',
  tv: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  parking: '<path d="M5 17h14l-1.5-6.5A2 2 0 0 0 15.6 9H8.4a2 2 0 0 0-1.9 1.5zM3 17h18v3H3zM7 20v1.5M17 20v1.5"/>',
  mountain: '<path d="m2 20 7-12 4 6 3-4 6 10Z"/><path d="m7.2 11 1.8 1.5 1.8-1.5"/>',
  hall: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  garden: '<path d="M12 22V12M12 12C12 7 8 4 3 4c0 5 4 8 9 8ZM12 12c0-4 3-7 8-7 0 4-3 7-8 7Z"/>',
  coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3"/>',
  bed: '<path d="M2 18V6M2 14h20v4M22 14v-3a3 3 0 0 0-3-3h-8v6M6 11a1.5 1.5 0 1 0 0-.01"/>',
  security: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/>',
};

const NAV = [['tentang', 'Tentang'], ['villa', 'Villa'], ['fasilitas', 'Fasilitas'], ['lokasi', 'Lokasi'], ['cara', 'Cara pesan'], ['faq', 'FAQ']];
const ICON_INFO = '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>';
const ICON_CAMERA = '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/>';
const ICON_PLAY = '<path d="M8 5.5v13l11-6.5Z"/>';
const ICON_GRID = '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>';
const ICON_ARROW = '<path d="M5 12h14M13 6l6 6-6 6"/>';
const ICON_BACK = '<path d="M19 12H5M11 18l-6-6 6-6"/>';
const FEATURE_ICON = { pool: 'pool', karaoke: 'mic', bbq: 'bbq', heater: 'heater', hall: 'hall', view: 'mountain', kitchen: 'kitchen', wifi: 'wifi', parking: 'parking' };

/** "3 kamar · 3 kamar mandi · maks 20 tamu", or null when nothing is known yet. */
function villaFacts(v) {
  const parts = [];
  if (v.bedrooms) parts.push(`${v.bedrooms} kamar`);
  if (v.bathrooms) parts.push(`${v.bathrooms} kamar mandi`);
  if (v.capacity) parts.push(`maks ${v.capacity} tamu`);
  return parts.length ? parts : null;
}
const villaUrl = (v) => `/villa/${encodeURIComponent(v.id)}`;
/** All photos of a villa: main photo first, then the gallery (no duplicates). */
const villaPhotos = (v) => {
  const seen = new Set();
  return [{ src: v.image, alt: v.imageAlt || '' }, ...(v.gallery || [])].filter((p) => p.src && !seen.has(p.src) && seen.add(p.src));
};
const photoAlt = (v, p, i) => p.alt || (isUnsplash(p.src) ? `Foto ilustrasi suasana villa pegunungan untuk ${v.name}` : `Foto ${v.name} ${i + 1}`);

/** Recognises a video link: YouTube (embedded), a video file (played on the page), or another site (link). */
export function videoKind(url) {
  const yt = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(url || '');
  if (yt) return { type: 'youtube', id: yt[1] };
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url || '') || /\.blob\.vercel-storage\.com\/videos\//.test(url || '')) return { type: 'file' };
  const host = (() => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const name = /instagram/.test(host) ? 'Instagram' : /tiktok/.test(host) ? 'TikTok' : /facebook|fb\.watch/.test(host) ? 'Facebook' : /drive\.google/.test(host) ? 'Google Drive' : host || 'tautan';
  return { type: 'link', name };
}

function villaCard(v, { compact = false } = {}) {
  const facts = villaFacts(v);
  const feats = Object.keys(VILLA_FEATURES).filter((k) => v.features.includes(k));
  const photos = villaPhotos(v).length;
  const videos = (v.videos || []).length;
  const href = villaUrl(v);
  return `<li class="villa-card reveal" data-cap="${v.capacity || 0}" data-pool="${v.features.includes('pool') ? 1 : 0}">
    <a class="villa-media" href="${href}" tabindex="-1" aria-hidden="true">
      ${v.image ? `<img src="${esc(img(v.image, 720, 70, 450))}"${isUnsplash(v.image) ? ` srcset="${[480, 720, 960].map((w) => `${esc(img(v.image, w, 70, Math.round(w * 0.625)))} ${w}w`).join(', ')}"` : ''} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" alt="" loading="lazy" decoding="async" width="720" height="450">` : ''}
      ${illus(v.image)}
      ${photos > 1 || videos ? `<span class="media-count">${photos > 1 ? `${svgIcon(ICON_CAMERA)}${photos}` : ''}${videos ? `${svgIcon(ICON_PLAY)}${videos}` : ''}</span>` : ''}
    </a>
    <div class="villa-body">
      <h3><a class="villa-link" href="${href}">${esc(v.name)}</a></h3>
      ${v.area ? `<p class="villa-area">${svgIcon(PIN)}<span>${esc(v.area)}</span></p>` : ''}
      ${facts ? `<p class="villa-facts">${facts.map((f) => `<span>${esc(f)}</span>`).join('')}</p>` : '<p class="villa-facts is-pending">Detail kamar &amp; kapasitas via admin</p>'}
      ${v.description && !compact ? `<p class="villa-desc">${esc(v.description)}</p>` : ''}
      ${feats.length ? `<ul class="badges" aria-label="Fasilitas ${esc(v.name)}">${feats.map((k) => `<li>${esc(VILLA_FEATURES[k])}</li>`).join('')}</ul>` : ''}
      <div class="villa-foot">
        <p class="villa-price">Harga &amp; tanggal kosong via WhatsApp</p>
        <div class="villa-actions">
          <a class="btn btn-outline" href="${href}" aria-label="Lihat detail ${esc(v.name)}">Lihat detail ${svgIcon(ICON_ARROW)}</a>
          ${compact ? '' : `<button type="button" class="btn btn-primary" data-villa="${esc(v.id)}" aria-label="Tanya dan pesan ${esc(v.name)}">Tanya &amp; pesan</button>`}
        </div>
      </div>
    </div>
  </li>`;
}

/* ---------- shared layout ---------- */
const meta = (name, content) => `<meta name="${name}" content="${esc(content)}">`;
const prop = (p, content) => `<meta property="${p}" content="${esc(content)}">`;
const waHelpers = (s) => ({
  wa: (text) => `https://wa.me/${s.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`,
  waDisplay: s.whatsapp.replace(/^62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3'),
});

function head(c, { title, description, canonical, ogImage, ogType = 'website', preload = '', scripts = [], jsonLd = [], clientConfig }) {
  const s = c.settings;
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  ${meta('description', description)}
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#0B281E">
  <link rel="canonical" href="${esc(canonical)}">
  ${prop('og:type', ogType)}
  ${prop('og:locale', 'id_ID')}
  ${prop('og:site_name', s.siteName)}
  ${prop('og:title', title)}
  ${prop('og:description', description)}
  ${prop('og:url', canonical)}
  ${prop('og:image', ogImage)}
  ${meta('twitter:card', 'summary_large_image')}
  ${meta('twitter:title', title)}
  ${meta('twitter:description', description)}
  ${meta('twitter:image', ogImage)}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preconnect" href="https://images.unsplash.com" crossorigin>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  ${preload}
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Bodoni:wght@600&family=Poppins:wght@400;500;600&family=Source+Code+Pro:wght@500&display=swap">
  <link rel="stylesheet" href="/assets/css/style.css?v=10">
  <script>document.documentElement.classList.add('js');window.PZ_CONFIG=${jsonScript(clientConfig)}</script>
  ${['/assets/js/main.js?v=10', ...scripts].map((src) => `<script src="${src}" defer></script>`).join('\n  ')}
  ${jsonLd.filter(Boolean).map((ld) => `<script type="application/ld+json">${jsonScript(ld)}</script>`).join('\n  ')}
</head>`;
}

/** prefix '' on the home page, '/' elsewhere (links then point to the home page sections). */
function header(c, prefix) {
  const s = c.settings;
  return `<a class="skip-link" href="#main">Lewati ke konten utama</a>

  <header class="site-header">
    <div class="container header-inner">
      <a href="${prefix ? '/' : '#top'}" class="brand" aria-label="${esc(s.siteName)}, ${prefix ? 'beranda' : 'kembali ke atas'}">
        ${BRAND_MARK}
        <span class="brand-text"><strong>${esc(s.siteName)}</strong><small>Sewa villa Puncak · Bogor</small></span>
      </a>
      <button class="nav-toggle" type="button" aria-controls="nav" aria-expanded="false" aria-label="Buka menu"><span></span><span></span><span></span></button>
      <nav class="nav" id="nav" aria-label="Navigasi utama">
        <ul>${NAV.map(([id, label]) => `<li><a href="${prefix}#${id}">${label}</a></li>`).join('')}</ul>
        <a href="#pesan" class="btn btn-gold nav-cta">Pesan Sekarang</a>
      </nav>
    </div>
  </header>`;
}

/**
 * Muted looping background video. main.js loads it only when near the screen (the light 360p
 * file on small screens), pauses it off-screen, and skips it for reduced motion / data saver.
 */
function bgVideo(src, cls = '') {
  if (!src) return '';
  const stock = stockClip(src);
  return `<video class="bg-video ${cls}" muted loop playsinline disablepictureinpicture preload="none" aria-hidden="true" tabindex="-1" data-src="${esc(src)}"${stock ? ` data-src-sm="${stock.sm}" poster="${stock.poster}"` : ''}></video>`;
}

/** Still image behind a video banner: shown before the clip plays and with reduced motion. */
function posterStyle(src) {
  const stock = stockClip(src);
  return stock ? ` style="background-image:url('${stock.poster}')"` : '';
}

/**
 * Section heading on a moving video banner (white text over a green veil). Without a video it
 * stays the plain centred heading.
 */
function videoHead(src, inner) {
  if (!src) return `<header class="section-head reveal">${inner}</header>`;
  return `<header class="section-head vhead reveal parallax" data-depth${posterStyle(src)}>
          ${bgVideo(src, 'vhead-video')}
          <div class="vhead-text">${inner}</div>
        </header>`;
}

/** Dark call-to-action band with a moving background (used on the home and villa pages). */
function ctaBand(c, { title, text, primary, secondary }) {
  const stock = stockClip(c.cta.video);
  return `<section class="cta-band${c.cta.video ? ' cta-band--video parallax' : ''}" data-depth aria-labelledby="cta-title" style="--cta-img: url('${esc(stock ? stock.poster : img(c.cta.image, 1600, 60))}')">
      ${bgVideo(c.cta.video, 'cta-video')}
      <div class="container cta-inner reveal">
        <h2 id="cta-title">${esc(title)}</h2>
        ${text ? `<p>${esc(text)}</p>` : ''}
        <div class="hero-actions center">
          <a href="${primary[0]}" class="btn btn-gold btn-lg">${primary[1]}</a>
          <a href="${secondary[0]}" class="btn btn-light btn-lg">${secondary[1]}</a>
        </div>
      </div>
    </section>`;
}

function footer(c, prefix, waText) {
  const s = c.settings;
  const { wa, waDisplay } = waHelpers(s);
  return `<footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <a href="${prefix ? '/' : '#top'}" class="brand brand-light">${BRAND_MARK}<span class="brand-text"><strong>${esc(s.siteName)}</strong><small>Sewa villa Puncak · Bogor</small></span></a>
        <p>Sewa villa rombongan &amp; keluarga di Cisarua, Tugu Selatan, dan Megamendung.</p>
      </div>
      <nav aria-label="Menu footer">
        <h2>Menu</h2>
        <ul>${NAV.map(([id, label]) => `<li><a href="${prefix}#${id}">${label}</a></li>`).join('')}<li><a href="#pesan">Pesan villa</a></li></ul>
      </nav>
      <div>
        <h2>Kontak</h2>
        <ul>
          <li><a href="${esc(wa())}" target="_blank" rel="noopener">WhatsApp ${esc(waDisplay)}</a></li>
          ${s.email ? `<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : ''}
          ${s.instagram ? `<li><a href="${esc(s.instagram)}" target="_blank" rel="noopener">Instagram</a></li>` : ''}
          <li>Check-in ${jam(s.checkin)} · Check-out ${jam(s.checkout)}</li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <p>&copy; <span id="year">${new Date().getFullYear()}</span> ${esc(s.siteName)}</p>
      <a href="#main">Kembali ke atas ↑</a>
    </div>
  </footer>

  <a class="wa-float" href="${esc(wa(waText))}" target="_blank" rel="noopener" aria-label="Pesan via WhatsApp">${WA_ICON}<span>Pesan via WhatsApp</span></a>`;
}

/** The booking form. With `villa`, the villa is fixed (villa page); otherwise a dropdown. */
const ICON_EYE = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
const ICON_LOCK = '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
const ICON_WARN = '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01"/>';
const ICON_UPLOAD = '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>';
const ICON_DOWNLOAD = '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>';

/** Booking form: dates + guests, then "Survey dulu" (free, dates stay open) or "Langsung DP" (QRIS + proof). */
function bookingForm(c, { villa = null } = {}) {
  const s = c.settings;
  const { waDisplay } = waHelpers(s);
  const dp = s.dpPercent || 50;
  return `<form class="book-form${villa ? ' is-compact' : ' reveal'}" id="book-form" novalidate>
          ${villa
    ? `<input type="hidden" name="villa" value="${esc(villa.id)}"><p class="book-villa"><span>Villa</span><strong>${esc(villa.name)}</strong></p>`
    : `<div class="field">
            <label for="f-villa">Villa</label>
            <select id="f-villa" name="villa">
              <option value="">Belum tahu, minta rekomendasi admin</option>
              ${c.villas.map((v) => `<option value="${esc(v.id)}">${esc(v.name)}${v.capacity ? ` (maks ${v.capacity} tamu)` : ''}</option>`).join('')}
            </select>
          </div>`}
          <div class="field-row">
            <div class="field">
              <label for="f-checkin">Check-in</label>
              <input id="f-checkin" type="date" name="checkin" required aria-describedby="e-checkin">
              <p class="field-error" id="e-checkin"></p>
            </div>
            <div class="field">
              <label for="f-checkout">Check-out</label>
              <input id="f-checkout" type="date" name="checkout" required aria-describedby="e-checkout">
              <p class="field-error" id="e-checkout"></p>
            </div>
          </div>
          <p class="nights" id="nights" aria-live="polite">Pilih tanggal check-in dan check-out.</p>
          <div class="field-row">
            <div class="field">
              <label for="f-guests">Jumlah tamu</label>
              <input id="f-guests" type="number" name="guests" min="1" max="500" inputmode="numeric" required aria-describedby="e-guests">
              <p class="field-error" id="e-guests"></p>
            </div>
            <div class="field">
              <label for="f-name">Nama</label>
              <input id="f-name" name="name" autocomplete="name" required maxlength="80" aria-describedby="e-name">
              <p class="field-error" id="e-name"></p>
            </div>
          </div>
          <div class="field">
            <label for="f-notes">Catatan <span class="opt">(opsional)</span></label>
            <textarea id="f-notes" name="notes" rows="${villa ? 2 : 3}" maxlength="400" placeholder="Contoh: acara kantor, perlu karaoke, bawa 5 mobil"></textarea>
          </div>
          <input class="hp-field" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">

          <fieldset class="pay-choice" aria-describedby="e-mode">
            <legend>Mau lanjut bagaimana?</legend>
            <label class="choice">
              <input type="radio" name="mode" value="survey">
              <span class="choice-box">${svgIcon(ICON_EYE)}<b>Survey dulu</b><small>Lihat villa langsung, belum bayar</small></span>
            </label>
            <label class="choice">
              <input type="radio" name="mode" value="dp">
              <span class="choice-box">${svgIcon(ICON_LOCK)}<b>Langsung DP</b><small>Bayar DP ${dp}% via QRIS, tanggal dikunci</small></span>
            </label>
          </fieldset>
          <p class="field-error" id="e-mode"></p>

          <div class="pay-panel" id="panel-survey" hidden>
            <p class="warn-box" role="note">${svgIcon(ICON_WARN)}<span><b>Tanggal belum dikunci.</b> Survey tidak wajib bayar, tetapi jika ada tamu lain yang DP lebih dulu, tanggal yang Anda pilih bisa terisi. Bayar DP untuk mengamankan tanggal.</span></p>
            <div class="field">
              <label for="f-survey">Rencana tanggal survey <span class="opt">(opsional)</span></label>
              <input id="f-survey" type="date" name="surveyDate">
            </div>
            <button type="submit" class="btn btn-wa btn-block">${WA_ICON}Atur jadwal survey via WhatsApp</button>
            <p class="small center">Membuka WhatsApp ke ${esc(waDisplay)}.</p>
          </div>

          <div class="pay-panel" id="panel-dp" hidden>
            <div class="dp-sum" id="dp-sum" aria-live="polite"></div>
            <ol class="dp-steps">
              <li>
                <b>Scan QRIS &amp; bayar DP</b>
                <figure class="qris">
                  <img src="${esc(s.qris)}" alt="QRIS untuk pembayaran DP ${esc(s.siteName)}" loading="lazy" decoding="async" width="1136" height="1600">
                  <figcaption><a href="${esc(s.qris)}" download="QRIS-DP-${esc(s.siteName)}.jpg" class="btn btn-outline btn-sm">${svgIcon(ICON_DOWNLOAD)}Simpan gambar QRIS</a></figcaption>
                </figure>
                <small>Buka aplikasi bank atau e-wallet, pilih Scan/QRIS, lalu bayar sesuai nominal DP.</small>
              </li>
              <li>
                <b>Unggah bukti transfer</b>
                <label class="proof-drop" for="f-proof">
                  <input id="f-proof" type="file" name="proof" accept="image/*" aria-describedby="e-proof">
                  <span class="proof-empty">${svgIcon(ICON_UPLOAD)}<span>Pilih foto / screenshot bukti transfer</span></span>
                  <span class="proof-done" hidden><img alt="Bukti transfer yang diunggah"><span class="proof-name"></span><span class="proof-change">Ganti</span></span>
                </label>
                <p class="field-error" id="e-proof"></p>
              </li>
              <li>
                <b>Konfirmasi booking</b>
                <button type="submit" class="btn btn-gold btn-block" id="dp-submit" disabled>${svgIcon(ICON_LOCK)}Konfirmasi booking</button>
                <small id="dp-hint">Tombol aktif setelah bukti transfer terunggah.</small>
              </li>
            </ol>
          </div>
        </form>
        <div class="book-done" id="book-done" hidden tabindex="-1" role="status"></div>`;
}

const policyBoxes = (c) => {
  const s = c.settings;
  return `<div class="policy-grid">
          <section class="policy reveal" aria-labelledby="pay-title">
            <h3 id="pay-title">Pembayaran</h3>
            <ul>${c.policy.payment.map((p) => `<li>${esc(p.text)}</li>`).join('')}<li>Check-in mulai pukul ${jam(s.checkin)}, check-out paling lambat pukul ${jam(s.checkout)}.</li></ul>
          </section>
          <section class="policy reveal" aria-labelledby="cancel-title">
            <h3 id="cancel-title">Pembatalan</h3>
            <ul>${c.policy.cancel.map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul>
          </section>
        </div>`;
};

const absolute = (src, base) => (isUnsplash(src) ? img(src, 1200, 80, 630) : (src.startsWith('/') ? base + src : src));
const clientConfigOf = (c) => ({
  whatsapp: c.settings.whatsapp,
  brand: c.settings.siteName,
  dpPercent: c.settings.dpPercent || 50,
  villas: c.villas.map((v) => ({ id: v.id, name: v.name, capacity: v.capacity, price: v.price || null })),
});

/* =================== home page =================== */
export function renderPage(c, { origin = '' } = {}) {
  const s = c.settings;
  const base = (s.siteUrl || origin).replace(/\/$/, '');
  const canonical = `${base}/`;
  const { wa, waDisplay } = waHelpers(s);
  // With the built-in clip, the first frame is shown until the video plays (seamless fade).
  const builtInVideo = c.hero.video === HERO_VIDEO;
  const heroImg = builtInVideo ? HERO_VIDEO_POSTER : c.hero.image;
  const ogImage = absolute(c.hero.image, base);
  const mapsQ = encodeURIComponent(s.mapsQuery);

  const lodging = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: s.siteName,
    description: s.seoDescription,
    url: canonical,
    image: ogImage,
    telephone: '+' + s.whatsapp,
    ...(s.email && { email: s.email }),
    checkinTime: s.checkin,
    checkoutTime: s.checkout,
    address: { '@type': 'PostalAddress', addressLocality: s.address, addressRegion: 'Jawa Barat', addressCountry: 'ID' },
    areaServed: ['Cisarua', 'Tugu Selatan', 'Megamendung', 'Puncak, Bogor'],
    amenityFeature: c.facilities.map((f) => ({ '@type': 'LocationFeatureSpecification', name: f.title, value: true })),
    ...(s.instagram && { sameAs: [s.instagram] }),
  };
  const faqLd = c.faq.length && {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const steps = [
    ['Pilih villa &amp; tanggal', 'Isi formulir di bawah. Belum tahu villanya? Admin bisa merekomendasikan.'],
    ['Survey atau DP', 'Survey dulu tanpa bayar, atau langsung DP agar tanggal dikunci untuk Anda.'],
    [`Bayar DP ${s.dpPercent || 50}% via QRIS`, 'Scan QRIS, bayar, lalu unggah bukti transfer dan konfirmasi booking.'],
    ['Check-in', `Lunasi sebelum check-in, lalu datang mulai pukul ${jam(s.checkin)}.`],
  ];

  return `${head(c, {
    title: s.seoTitle, description: s.seoDescription, canonical, ogImage,
    preload: `<link rel="preload" as="image" fetchpriority="high" href="${esc(img(heroImg, 1600, 70))}"${isUnsplash(heroImg) ? ` imagesrcset="${[800, 1600, 2400].map((w) => `${esc(img(heroImg, w, 70))} ${w}w`).join(', ')}" imagesizes="100vw"` : ''}>`,
    jsonLd: [lodging, faqLd], clientConfig: clientConfigOf(c),
  })}
<body>
  ${header(c, '')}

  <main id="main">
    <section class="hero${builtInVideo ? ' hero--bright' : ''}" data-hero-depth id="top" aria-labelledby="hero-title">
      <img class="hero-img" src="${esc(img(heroImg, 1600, 70))}"${srcset(heroImg, [800, 1600, 2400], 70)} sizes="100vw" alt="${esc(builtInVideo ? 'Villa dengan kolam renang, taman hijau, dan langit biru' : c.hero.imageAlt)}" fetchpriority="high" decoding="async" width="1600" height="${builtInVideo ? 900 : 1067}">
      ${bgVideo(c.hero.video, 'hero-video')}
      ${builtInVideo ? '' : illus(heroImg)}
      <div class="container hero-content">
        ${c.hero.eyebrow ? `<p class="hero-eyebrow">${c.hero.eyebrow.split(/\s*·\s*/).filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
        <h1 id="hero-title" aria-label="${esc(c.hero.title)}">${c.hero.title.split(/\s+/).filter(Boolean).map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${esc(w)}</span>`).join(' ')}</h1>
        ${c.hero.lead ? `<p class="hero-lead">${esc(c.hero.lead)}</p>` : ''}
        <div class="hero-actions">
          <a href="#villa" class="btn btn-gold btn-lg">Lihat daftar villa</a>
          <a href="#pesan" class="btn btn-light btn-lg">Cek tanggal kosong</a>
        </div>
        <ul class="hero-points" aria-label="Keunggulan">
          <li>${svgIcon(CHECK)}Bisa survey dulu</li>
          <li>${svgIcon(CHECK)}DP ${s.dpPercent || 50}% via QRIS</li>
          <li>${svgIcon(CHECK)}Tanggal langsung dikunci</li>
        </ul>
      </div>
      <a class="scroll-cue" href="#tentang" aria-label="Gulir ke bagian berikutnya"><span></span></a>
    </section>

    <section class="section about" id="tentang" aria-labelledby="about-title">
      <div class="container about-grid">
        <div class="about-media reveal tilt-3d${c.about.video ? ' has-video' : ''}" data-depth>
          <img src="${esc(img(c.about.image, 900, 70, 700))}"${isUnsplash(c.about.image) ? ` srcset="${[600, 900].map((w) => `${esc(img(c.about.image, w, 70, Math.round(w * 0.78)))} ${w}w`).join(', ')}"` : ''} sizes="(min-width: 900px) 600px, 100vw" alt="${esc(c.about.imageAlt)}" loading="lazy" decoding="async" width="900" height="700">
          ${bgVideo(c.about.video, 'about-video')}
          ${stockClip(c.about.video) ? '' : illus(c.about.image)}
        </div>
        <div class="about-text reveal">
          <p class="eyebrow">Tentang kami</p>
          <h2 id="about-title">${esc(c.about.title)}</h2>
          ${paras(c.about.text)}
          ${c.about.points.length ? `<ul class="checklist">${c.about.points.map((p) => `<li>${svgIcon(CHECK)}<span>${esc(p.text)}</span></li>`).join('')}</ul>` : ''}
          ${c.about.sister ? `<p class="sister">${esc(c.about.sister)}</p>` : ''}
        </div>
      </div>
    </section>

    <section class="section villas" id="villa" aria-labelledby="villa-title">
      <div class="container">
        ${videoHead(c.sectionVideos.villas, `
          <p class="eyebrow">Daftar villa</p>
          <h2 id="villa-title">Pilih villa untuk rombongan Anda</h2>
          ${c.villasNote ? `<p>${esc(c.villasNote)}</p>` : ''}`)}
        <div class="filters" role="group" aria-label="Saring villa">
          <button type="button" class="chip" data-filter="all" aria-pressed="true">Semua</button>
          <button type="button" class="chip" data-filter="20" aria-pressed="false">20+ orang</button>
          <button type="button" class="chip" data-filter="30" aria-pressed="false">30+ orang</button>
          <button type="button" class="chip" data-filter="pool" aria-pressed="false">Ada kolam renang</button>
        </div>
        <p class="filter-status" id="filter-status" aria-live="polite">Menampilkan ${c.villas.length} villa · klik villa untuk melihat foto, video, dan detailnya</p>
        <ul class="villa-grid" id="villa-grid">
          ${c.villas.map((v) => villaCard(v)).join('\n')}
        </ul>
        <p class="filter-empty" id="filter-empty" hidden>Belum ada villa dengan data yang cocok. Kapasitas beberapa villa belum dicantumkan, jadi <a href="#pesan">tanyakan ke admin</a>.</p>
      </div>
    </section>

    ${c.facilities.length ? `<section class="section facilities" id="fasilitas" aria-labelledby="fac-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow">Fasilitas umum</p>
          <h2 id="fac-title">Fasilitas yang bisa Anda temukan</h2>
        </header>
        ${c.facilitiesVideo ? `<div class="fac-media reveal parallax" data-depth${stockClip(c.facilitiesVideo) ? ` style="background-image:url('${stockClip(c.facilitiesVideo).poster}')"` : ''}>
          ${bgVideo(c.facilitiesVideo, 'fac-video')}
        </div>` : ''}
        <ul class="fac-grid">
          ${c.facilities.map((f) => `<li class="fac-card reveal"><span class="fac-icon">${svgIcon(ICONS[f.icon] || ICONS.mountain)}</span><h3>${esc(f.title)}</h3>${f.text ? `<p>${esc(f.text)}</p>` : ''}</li>`).join('')}
        </ul>
        ${c.facilitiesNote ? `<p class="note-box reveal">${svgIcon(ICON_INFO)}<span>${esc(c.facilitiesNote)}</span></p>` : ''}
      </div>
    </section>` : ''}

    <section class="section location" id="lokasi" aria-labelledby="loc-title">
      ${c.sectionVideos.location ? `<div class="container">${videoHead(c.sectionVideos.location, `
          <p class="eyebrow">Area &amp; wisata</p>
          <h2 id="loc-title">Dekat dengan wisata favorit di Puncak</h2>
          <p>Pilihan villa kami ada di kawasan Cisarua, Tugu Selatan, dan Megamendung, dekat dengan tempat wisata favorit keluarga.</p>`)}</div>` : ''}
      <div class="container loc-grid">
        <div class="loc-text reveal">
          ${c.sectionVideos.location ? '' : `<p class="eyebrow">Area &amp; wisata</p>
          <h2 id="loc-title">Dekat dengan wisata favorit di Puncak</h2>
          <p>Pilihan villa kami ada di kawasan Cisarua, Tugu Selatan, dan Megamendung, dekat dengan tempat wisata favorit keluarga.</p>`}
          ${c.attractions.length ? `<ul class="spots">${c.attractions.map((a) => `<li><strong>${esc(a.name)}</strong>${a.text ? `<span>${esc(a.text)}</span>` : ''}</li>`).join('')}</ul>` : ''}
          ${c.travelNote ? `<p class="note-box">${svgIcon('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01"/>')}<span>${esc(c.travelNote)}</span></p>` : ''}
          <a class="btn btn-outline" href="https://www.google.com/maps/search/?api=1&amp;query=${mapsQ}" target="_blank" rel="noopener">Buka di Google Maps</a>
        </div>
        <div class="map-wrap reveal">
          <iframe title="Peta ${esc(s.mapsQuery)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${mapsQ}&amp;output=embed"></iframe>
        </div>
      </div>
    </section>

    <section class="section how" id="cara" aria-labelledby="how-title">
      <div class="container">
        ${videoHead(c.sectionVideos.how, `
          <p class="eyebrow">Cara pesan</p>
          <h2 id="how-title">Empat langkah sampai check-in</h2>`)}
        <ol class="steps">
          ${steps.map(([t, d], i) => `<li class="step reveal"><span class="step-n">0${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}
        </ol>
        ${policyBoxes(c)}
      </div>
    </section>

    <section class="section booking" id="pesan" aria-labelledby="book-title">
      <div class="container book-grid">
        <div class="book-intro reveal">
          <p class="eyebrow">Pesan villa</p>
          <h2 id="book-title">Survey dulu atau langsung DP</h2>
          <p>Pilih villa dan tanggal, lalu tentukan: survey villa dulu tanpa bayar, atau langsung DP lewat QRIS agar tanggal dikunci untuk Anda.</p>
          <ul class="checklist">
            <li>${svgIcon(CHECK)}<span>Survey dulu: gratis, tetapi tanggal belum dikunci</span></li>
            <li>${svgIcon(CHECK)}<span>DP ${s.dpPercent || 50}% via QRIS: unggah bukti, tanggal langsung dikunci</span></li>
            <li>${svgIcon(CHECK)}<span>Check-in ${jam(s.checkin)} · Check-out ${jam(s.checkout)}</span></li>
          </ul>
          <p class="small">WhatsApp admin: <a href="${esc(wa())}" target="_blank" rel="noopener">${esc(waDisplay)}</a></p>
          ${c.sectionVideos.booking ? `<div class="vwin tilt-3d" data-depth${posterStyle(c.sectionVideos.booking)}>
            ${bgVideo(c.sectionVideos.booking, 'vwin-video')}
          </div>` : ''}
        </div>
        ${bookingForm(c)}
      </div>
    </section>

    ${c.faq.length ? `<section class="section faq" id="faq" aria-labelledby="faq-title">
      <div class="container narrow">
        ${videoHead(c.sectionVideos.faq, `
          <p class="eyebrow">FAQ</p>
          <h2 id="faq-title">Pertanyaan yang sering diajukan</h2>`)}
        <div class="faq-list">
          ${c.faq.map((f) => `<details class="reveal"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n')}
        </div>
      </div>
    </section>` : ''}

    ${ctaBand(c, { title: c.cta.title, text: c.cta.text, primary: ['#pesan', 'Pesan Sekarang'], secondary: ['#villa', 'Lihat daftar villa'] })}
  </main>

  ${footer(c, '', `Halo admin ${s.siteName}, saya mau tanya villa di Puncak.`)}
</body>
</html>`;
}

/* =================== villa detail page =================== */
function videoBlock(v, x, i) {
  const k = videoKind(x.url);
  const title = x.title || `Video ${v.name}${v.videos.length > 1 ? ` ${i + 1}` : ''}`;
  if (k.type === 'youtube') {
    return `<figure class="video-card">
        <button type="button" class="yt" data-yt="${esc(k.id)}" data-title="${esc(title)}" aria-label="Putar video: ${esc(title)}" style="background-image:url('https://i.ytimg.com/vi/${esc(k.id)}/hqdefault.jpg')">
          <span class="play">${svgIcon(ICON_PLAY)}</span>
        </button>
        <figcaption>${esc(title)}</figcaption>
      </figure>`;
  }
  if (k.type === 'file') {
    return `<figure class="video-card">
        <video controls preload="metadata" playsinline src="${esc(x.url)}#t=0.1" aria-label="${esc(title)}"></video>
        <figcaption>${esc(title)}</figcaption>
      </figure>`;
  }
  return `<figure class="video-card is-link">
      <a href="${esc(x.url)}" target="_blank" rel="noopener" class="video-link">
        <span class="play">${svgIcon(ICON_PLAY)}</span>
        <span><strong>${esc(title)}</strong><small>Tonton di ${esc(k.name)} ↗</small></span>
      </a>
    </figure>`;
}

/** Live availability calendar (filled in by villa.js from /api/availability). */
function availabilityCalendar(villa) {
  return `<div class="avail" id="avail" data-villa="${esc(villa.id)}" role="region" aria-labelledby="avail-title">
          <div class="avail-head">
            <h2 id="avail-title">Kalender ketersediaan</h2>
            <p class="avail-live"><span class="dot" aria-hidden="true"></span><span id="avail-status">Memuat jadwal…</span></p>
          </div>
          <div class="avail-nav">
            <button type="button" class="avail-prev" aria-label="Bulan sebelumnya">&#8249;</button>
            <button type="button" class="avail-next" aria-label="Bulan berikutnya">&#8250;</button>
          </div>
          <div class="avail-months" id="avail-months"></div>
          <ul class="avail-legend">
            <li><span class="lg lg-free"></span>Kosong</li>
            <li><span class="lg lg-booked"><s>12</s></span>Sudah dipesan</li>
            <li><span class="lg lg-sel"></span>Pilihan Anda</li>
          </ul>
          <p class="avail-hint" id="avail-hint" aria-live="polite">Klik tanggal check-in, lalu tanggal check-out.</p>
          <noscript><p class="avail-hint">Aktifkan JavaScript untuk melihat kalender, atau tanyakan tanggal kosong ke admin via WhatsApp.</p></noscript>
        </div>`;
}

export function renderVillaPage(c, villa, { origin = '' } = {}) {
  // Banner clip: the villa's own uploaded video (mp4/webm), else the default villa-page clip.
  const ownClip = villa.videos.map((v) => v.url).find((u) => videoKind(u).type === 'file' && !/\.mov(\?|#|$)/i.test(u));
  const headVideo = ownClip || c.sectionVideos.villaPage;
  const s = c.settings;
  const base = (s.siteUrl || origin).replace(/\/$/, '');
  const canonical = `${base}${villaUrl(villa)}`;
  const { wa } = waHelpers(s);
  const photos = villaPhotos(villa);
  const facts = villaFacts(villa);
  const feats = Object.keys(VILLA_FEATURES).filter((k) => villa.features.includes(k));
  const others = c.villas.filter((v) => v.id !== villa.id).slice(0, 3);
  const first = photos[0];
  const title = `${villa.name} · Sewa Villa ${villa.area ? villa.area.split(',').pop().trim() : 'Puncak'} | ${s.siteName}`;
  const description = [
    `${villa.name}${villa.area ? ` di ${villa.area}` : ''}.`,
    facts ? `${facts.join(', ')}.` : '',
    feats.length ? `Fasilitas: ${feats.map((k) => VILLA_FEATURES[k].toLowerCase()).join(', ')}.` : '',
    'Lihat foto & video, lalu cek harga dan tanggal kosong via WhatsApp. DP 50%.',
  ].filter(Boolean).join(' ').slice(0, 300);
  const ogImage = first ? absolute(first.src, base) : absolute(c.hero.image, base);
  const mapsHref = villa.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${villa.name} ${villa.area || s.mapsQuery}`)}`;
  const mapsQ = encodeURIComponent(villa.area && /\d|jl\.?|jalan/i.test(villa.area) ? villa.area : s.mapsQuery);

  const lodgingLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: villa.name,
    description,
    url: canonical,
    image: photos.map((p) => absolute(p.src, base)),
    telephone: '+' + s.whatsapp,
    address: { '@type': 'PostalAddress', streetAddress: villa.area || undefined, addressLocality: 'Bogor', addressRegion: 'Jawa Barat', addressCountry: 'ID' },
    ...(villa.bedrooms && { numberOfRooms: villa.bedrooms }),
    checkinTime: s.checkin,
    checkoutTime: s.checkout,
    ...(feats.length && { amenityFeature: feats.map((k) => ({ '@type': 'LocationFeatureSpecification', name: VILLA_FEATURES[k], value: true })) }),
  };
  const crumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: 'Daftar villa', item: `${base}/#villa` },
      { '@type': 'ListItem', position: 3, name: villa.name, item: canonical },
    ],
  };

  const shown = photos.slice(0, 5);
  const calendar = availabilityCalendar(villa);
  const galleryItem = (p, i) => `<button type="button" class="gal-item${i === 0 ? ' is-main' : ''}" data-index="${i}" aria-label="Buka foto ${i + 1} dari ${photos.length}">
          <img src="${esc(img(p.src, i === 0 ? 1200 : 600, 72, i === 0 ? 800 : 450))}"${isUnsplash(p.src) ? ` srcset="${(i === 0 ? [800, 1200, 1600] : [400, 600]).map((w) => `${esc(img(p.src, w, 72, Math.round(w * (i === 0 ? 0.667 : 0.75))))} ${w}w`).join(', ')}" sizes="${i === 0 ? '(min-width: 900px) 760px, 100vw' : '(min-width: 900px) 260px, 50vw'}"` : ''} alt="${esc(photoAlt(villa, p, i))}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" width="${i === 0 ? 1200 : 600}" height="${i === 0 ? 800 : 450}">
          ${illus(p.src)}
          ${i === shown.length - 1 && photos.length > shown.length ? `<span class="gal-more">+${photos.length - shown.length} foto</span>` : ''}
        </button>`;

  return `${head(c, {
    title, description, canonical, ogImage, ogType: 'article',
    preload: first ? `<link rel="preload" as="image" fetchpriority="high" href="${esc(img(first.src, 1200, 72, 800))}"${isUnsplash(first.src) ? ` imagesrcset="${[800, 1200, 1600].map((w) => `${esc(img(first.src, w, 72, Math.round(w * 0.667)))} ${w}w`).join(', ')}" imagesizes="(min-width: 900px) 760px, 100vw"` : ''}>` : '',
    scripts: ['/assets/js/villa.js?v=3'], jsonLd: [lodgingLd, crumbLd], clientConfig: clientConfigOf(c),
  })}
<body class="page-villa">
  ${header(c, '/')}

  <main id="main">
    <div class="container villa-page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Beranda</a></li>
          <li><a href="/#villa">Daftar villa</a></li>
          <li aria-current="page">${esc(villa.name)}</li>
        </ol>
      </nav>

      <header class="vp-head${headVideo ? ' vp-head--video parallax' : ''}"${headVideo ? ` data-depth${posterStyle(headVideo)}` : ''}>
        ${bgVideo(headVideo, 'vhead-video')}
        <div>
          <h1>${esc(villa.name)}</h1>
          ${villa.area ? `<p class="villa-area">${svgIcon(PIN)}<span>${esc(villa.area)}</span></p>` : ''}
          ${facts ? `<p class="villa-facts">${facts.map((f) => `<span>${esc(f)}</span>`).join('')}</p>` : '<p class="villa-facts is-pending">Detail kamar &amp; kapasitas via admin</p>'}
        </div>
        <div class="vp-head-actions">
          <a href="/#villa" class="btn ${headVideo ? 'btn-light' : 'btn-outline'}">${svgIcon(ICON_BACK)} Semua villa</a>
          <a href="#pesan" class="btn ${headVideo ? 'btn-gold' : 'btn-primary'}">Tanya &amp; pesan</a>
        </div>
      </header>

      <section class="gallery gal-n${shown.length}${shown.length === 1 ? ' is-single' : ''}" aria-label="Foto ${esc(villa.name)}">
        ${shown.map(galleryItem).join('')}
        ${shown.length === 1 ? calendar : ''}
        ${photos.length > 1 ? `<button type="button" class="btn btn-light gal-all" data-index="0">${svgIcon(ICON_GRID)} Lihat semua foto (${photos.length})</button>` : ''}
      </section>

      <div class="vp-layout">
        <div class="vp-main">
          ${shown.length > 1 ? `<section class="vp-section">${calendar}</section>` : ''}
          ${villa.description || villa.details ? `<section class="vp-section" aria-labelledby="vp-about">
            <h2 id="vp-about">Tentang villa ini</h2>
            ${villa.description ? `<p class="vp-lead">${esc(villa.description)}</p>` : ''}
            ${villa.details ? paras(villa.details) : ''}
          </section>` : ''}

          <section class="vp-section" aria-labelledby="vp-rooms">
            <h2 id="vp-rooms">Kamar &amp; kapasitas</h2>
            <dl class="vp-facts">
              <div><dt>Kamar tidur</dt><dd>${villa.bedrooms ? `${villa.bedrooms} kamar` : 'Tanya admin'}</dd></div>
              <div><dt>Kamar mandi</dt><dd>${villa.bathrooms ? `${villa.bathrooms} kamar mandi` : 'Tanya admin'}</dd></div>
              <div><dt>Maksimal tamu</dt><dd>${villa.capacity ? `${villa.capacity} orang` : 'Tanya admin'}</dd></div>
              <div><dt>Check-in / out</dt><dd>${jam(s.checkin)} / ${jam(s.checkout)}</dd></div>
            </dl>
          </section>

          <section class="vp-section" aria-labelledby="vp-fac">
            <h2 id="vp-fac">Fasilitas villa</h2>
            ${feats.length ? `<ul class="vp-features">${feats.map((k) => `<li><span class="fac-icon">${svgIcon(ICONS[FEATURE_ICON[k]] || ICONS.mountain)}</span>${esc(VILLA_FEATURES[k])}</li>`).join('')}</ul>` : '<p class="muted">Daftar fasilitas villa ini sedang dilengkapi. Tanyakan ke admin lewat WhatsApp.</p>'}
            <p class="note-box">${svgIcon(ICON_INFO)}<span>${esc(c.facilitiesNote || 'Fasilitas dikonfirmasi admin sebelum DP.')}</span></p>
          </section>

          ${villa.videos.length ? `<section class="vp-section" aria-labelledby="vp-video">
            <h2 id="vp-video">Video</h2>
            <div class="video-grid">${villa.videos.map((x, i) => videoBlock(villa, x, i)).join('')}</div>
          </section>` : ''}

          <section class="vp-section" aria-labelledby="vp-loc">
            <h2 id="vp-loc">Lokasi</h2>
            <p>${villa.area ? `${esc(villa.area)}. ` : ''}${c.travelNote ? esc(c.travelNote) : ''}</p>
            <div class="map-wrap vp-map"><iframe title="Peta ${esc(villa.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${mapsQ}&amp;output=embed"></iframe></div>
            <a class="btn btn-outline" href="${esc(mapsHref)}" target="_blank" rel="noopener">${svgIcon(PIN)} Buka di Google Maps</a>
          </section>

          <section class="vp-section" aria-labelledby="vp-policy">
            <h2 id="vp-policy">Pembayaran &amp; pembatalan</h2>
            ${policyBoxes(c)}
          </section>
        </div>

        <aside class="vp-aside" id="pesan" aria-labelledby="book-title">
          <div class="vp-book">
            <h2 id="book-title">Pesan villa ini</h2>
            <p class="vp-book-sub">Survey dulu tanpa bayar, atau langsung DP ${c.settings.dpPercent || 50}% via QRIS agar tanggal dikunci untuk Anda.</p>
            ${bookingForm(c, { villa })}
          </div>
        </aside>
      </div>
    </div>

    ${others.length ? `<section class="section villas" aria-labelledby="other-title">
      <div class="container">
        <header class="section-head">
          <p class="eyebrow">Pilihan lain</p>
          <h2 id="other-title">Villa lainnya di Puncak</h2>
        </header>
        <ul class="villa-grid">${others.map((v) => villaCard(v, { compact: true })).join('\n')}</ul>
        <p class="center vp-all"><a class="btn btn-outline" href="/#villa">Lihat semua villa</a></p>
      </div>
    </section>` : ''}

    ${ctaBand(c, { title: `Siap menginap di ${villa.name}?`, text: c.cta.text, primary: ['#pesan', 'Cek tanggal &amp; pesan'], secondary: ['/#villa', 'Lihat villa lain'] })}
  </main>

  ${footer(c, '/', `Halo admin ${s.siteName}, saya mau tanya ${villa.name}.`)}

  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Foto ${esc(villa.name)}" hidden>
    <button type="button" class="lb-close" aria-label="Tutup">&times;</button>
    <button type="button" class="lb-prev" aria-label="Foto sebelumnya">&#8249;</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button type="button" class="lb-next" aria-label="Foto berikutnya">&#8250;</button>
  </div>
  <script type="application/json" id="villa-photos">${jsonScript(photos.map((p, i) => ({ src: img(p.src, 1800, 80), alt: photoAlt(villa, p, i), illus: isUnsplash(p.src) })))}</script>
</body>
</html>`;
}
