// Server-side renderer for the public one-page website.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rupiah = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const paras = (text) => esc(text).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
// JSON safe to embed in <script>
const jsonScript = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

const isUnsplash = (src) => /^https:\/\/images\.unsplash\.com\//.test(src);
/** Image URL at a given width (Unsplash supports resizing; uploads are used as-is). */
function img(src, w, q = 70) {
  if (!isUnsplash(src)) return src;
  return `${src.split('?')[0]}?auto=format&fit=crop&w=${w}&q=${q}`;
}
function srcset(src, widths, q) {
  if (!isUnsplash(src)) return '';
  return ` srcset="${widths.map((w) => `${esc(img(src, w, q))} ${w}w`).join(', ')}"`;
}

const WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.1-1.2l-.5-.3Z"/></svg>';
const BRAND_MARK = '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M11 27V13h7.5a5 5 0 0 1 0 10H11m11 4 7-14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const ICONS = {
  pool: '<path d="M2 18c2 0 2-1.5 4-1.5S8 18 10 18s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 15V5a2 2 0 0 1 4 0m4 10V5a2 2 0 0 0-4 0M8 9h8"/>',
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1"/>',
  tv: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  ac: '<path d="M12 2v20M4.9 6.5l14.2 11M4.9 17.5l14.2-11M9 3.5 12 6l3-2.5M9 20.5 12 18l3 2.5"/>',
  kitchen: '<path d="M4 3h16v6H4zM4 9v12h16V9M8 13h2M8 6h2"/>',
  parking: '<path d="M5 17h14l-1.5-6.5A2 2 0 0 0 15.6 9H8.4a2 2 0 0 0-1.9 1.5zM3 17h18v3H3zM7 20v1.5M17 20v1.5"/>',
  security: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/>',
  heater: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  bed: '<path d="M2 18V6M2 14h20v4M22 14v-3a3 3 0 0 0-3-3h-8v6M6 11a1.5 1.5 0 1 0 0-.01"/>',
  coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3"/>',
  washer: '<rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M8 6h.01M11 6h.01"/>',
  gym: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  garden: '<path d="M12 22V12M12 12C12 7 8 4 3 4c0 5 4 8 9 8ZM12 12c0-4 3-7 8-7 0 4-3 7-8 7Z"/>',
  bbq: '<path d="M4 10h16a8 8 0 0 1-16 0ZM8 18l-2 4M16 18l2 4M9 2c-1 1.5 1 2.5 0 4M13 2c-1 1.5 1 2.5 0 4"/>',
};

export function renderPage(c, { origin = '' } = {}) {
  const s = c.settings;
  const base = (s.siteUrl || origin).replace(/\/$/, '');
  const canonical = `${base}/`;
  const wa = (text) => `https://wa.me/${s.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;
  const waDisplay = s.whatsapp.replace(/^62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3');
  const heroImg = c.hero.image;
  const ogImage = isUnsplash(heroImg) ? `${heroImg.split('?')[0]}?auto=format&fit=crop&w=1200&h=630&q=80` : (heroImg.startsWith('/') ? base + heroImg : heroImg);
  const prices = c.rooms.flatMap((r) => [r.weekday, r.weekend]).filter(Boolean);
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
    ...(prices.length && { priceRange: `${rupiah(Math.min(...prices))} - ${rupiah(Math.max(...prices))}` }),
    checkinTime: s.checkin,
    checkoutTime: s.checkout,
    address: { '@type': 'PostalAddress', streetAddress: s.address, addressCountry: 'ID' },
    amenityFeature: c.facilities.map((f) => ({ '@type': 'LocationFeatureSpecification', name: f.title, value: true })),
    ...(s.instagram && { sameAs: [s.instagram] }),
  };
  const faqLd = c.faq.length && {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const clientConfig = { whatsapp: s.whatsapp, weekendNights: [5, 6] };
  const galleryCats = [...new Set(c.gallery.map((g) => g.category))];
  const catLabel = { kamar: 'Kamar', interior: 'Interior', fasilitas: 'Fasilitas', lingkungan: 'Lingkungan' };

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(s.seoTitle)}</title>
  <meta name="description" content="${esc(s.seoDescription)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#0f2a22">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="id_ID">
  <meta property="og:site_name" content="${esc(s.siteName)}">
  <meta property="og:title" content="${esc(s.seoTitle)}">
  <meta property="og:description" content="${esc(s.seoDescription)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preconnect" href="https://images.unsplash.com" crossorigin>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preload" as="image" fetchpriority="high" href="${esc(img(heroImg, 1600, 75))}"${isUnsplash(heroImg) ? ` imagesrcset="${[800, 1600, 2400].map((w) => `${esc(img(heroImg, w, 75))} ${w}w`).join(', ')}" imagesizes="100vw"` : ''}>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600&display=swap">
  <link rel="stylesheet" href="/assets/css/style.css">
  <script>document.documentElement.classList.add('js');window.PZ_CONFIG=${jsonScript(clientConfig)}</script>
  <script src="/assets/js/main.js" defer></script>
  <script type="application/ld+json">${jsonScript(lodging)}</script>
  ${faqLd ? `<script type="application/ld+json">${jsonScript(faqLd)}</script>` : ''}
</head>
<body>
  <a class="skip-link" href="#main">Lewati ke konten</a>

  <header class="site-header" id="top">
    <div class="container header-inner">
      <a href="#top" class="brand" aria-label="${esc(s.siteName)} — beranda">
        ${BRAND_MARK}
        <span class="brand-text"><strong>Pazroom</strong><small>Podomoro Golf View</small></span>
      </a>
      <nav class="nav" id="nav" aria-label="Navigasi utama">
        <ul>
          <li><a href="#tentang">Tentang</a></li>
          <li><a href="#kamar">Kamar &amp; Harga</a></li>
          <li><a href="#fasilitas">Fasilitas</a></li>
          <li><a href="#galeri">Galeri</a></li>
          <li><a href="#lokasi">Lokasi</a></li>
          ${c.faq.length ? '<li><a href="#faq">FAQ</a></li>' : ''}
        </ul>
        <a href="#booking" class="btn btn-gold nav-cta">Pesan Sekarang</a>
      </nav>
      <button class="nav-toggle" aria-controls="nav" aria-expanded="false" aria-label="Buka menu"><span></span><span></span><span></span></button>
    </div>
  </header>

  <main id="main">
    <section class="hero" aria-labelledby="hero-title">
      <img class="hero-img" src="${esc(img(heroImg, 1600, 75))}"${srcset(heroImg, [800, 1600, 2400], 75)} sizes="100vw" alt="${esc(c.hero.imageAlt)}" fetchpriority="high" decoding="async" width="1600" height="1067">
      <div class="hero-overlay"></div>
      <div class="container hero-content">
        ${c.hero.eyebrow ? `<p class="eyebrow">${esc(c.hero.eyebrow)}</p>` : ''}
        <h1 id="hero-title">${esc(c.hero.title)} ${c.hero.titleAccent ? `<em>${esc(c.hero.titleAccent)}</em>` : ''}</h1>
        ${c.hero.lead ? `<p class="hero-lead">${esc(c.hero.lead)}</p>` : ''}
        <div class="hero-actions">
          <a href="#booking" class="btn btn-gold btn-lg">Cek Ketersediaan</a>
          <a href="#kamar" class="btn btn-ghost btn-lg">Lihat Kamar</a>
        </div>
      </div>
      <form class="quick-book container" id="quick-book" aria-label="Cek ketersediaan cepat">
        <label><span>Check-in</span><input type="date" name="checkin" required></label>
        <label><span>Check-out</span><input type="date" name="checkout" required></label>
        <label><span>Tamu</span>
          <select name="guests">${[1, 2, 3, 4, 5, 6, 8, 10].map((n) => `<option value="${n}"${n === 2 ? ' selected' : ''}>${n} tamu</option>`).join('')}</select>
        </label>
        <button type="submit" class="btn btn-gold">Cari Kamar</button>
      </form>
    </section>

    ${c.stats.length ? `<section class="highlights" aria-label="Keunggulan">
      <div class="container highlight-grid">
        ${c.stats.map((x) => `<div class="highlight reveal"><strong>${esc(x.value)}<span>${esc(x.unit)}</span></strong><p>${esc(x.label)}</p></div>`).join('')}
      </div>
    </section>` : ''}

    <section class="section about" id="tentang" aria-labelledby="about-title">
      <div class="container about-grid">
        <div class="about-media reveal">
          <img src="${esc(img(c.about.image, 900))}"${srcset(c.about.image, [600, 900], 70)} sizes="(min-width: 900px) 45vw, 100vw" alt="${esc(c.about.title)}" loading="lazy" decoding="async" width="900" height="1100">
          ${c.about.badgeTitle ? `<div class="about-badge"><strong>${esc(c.about.badgeTitle)}</strong><span>${esc(c.about.badgeText)}</span></div>` : ''}
        </div>
        <div class="about-text reveal">
          <p class="eyebrow">Tentang kami</p>
          <h2 id="about-title">${esc(c.about.title)}</h2>
          ${paras(c.about.text)}
          ${c.about.points.length ? `<ul class="checklist">${c.about.points.map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul>` : ''}
          <a href="#kamar" class="btn btn-dark">Pilih Kamar Anda</a>
        </div>
      </div>
    </section>

    <section class="section rooms" id="kamar" aria-labelledby="rooms-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow">Tipe kamar &amp; harga</p>
          <h2 id="rooms-title">Pilih ruang yang pas untuk Anda</h2>
          <p>Harga per malam. Malam Jumat &amp; Sabtu berlaku tarif weekend.</p>
        </header>
        <div class="room-grid">
          ${c.rooms.map((r) => `<article class="room-card${r.featured ? ' featured' : ''} reveal" data-room="${esc(r.id)}" data-name="${esc(r.name)}" data-weekday="${r.weekday}" data-weekend="${r.weekend}" data-max="${r.maxGuests}">
            <div class="room-media">
              ${r.image ? `<img src="${esc(img(r.image, 800))}"${srcset(r.image, [500, 800], 70)} sizes="(min-width: 1000px) 33vw, (min-width: 640px) 50vw, 100vw" alt="${esc(r.name)}" loading="lazy" decoding="async" width="800" height="560">` : ''}
              ${r.tag ? `<span class="tag">${esc(r.tag)}</span>` : ''}
            </div>
            <div class="room-body">
              <h3>${esc(r.name)}</h3>
              <ul class="room-meta"><li>${r.maxGuests} tamu</li>${r.bed ? `<li>${esc(r.bed)}</li>` : ''}${r.size ? `<li>${esc(r.size)}</li>` : ''}</ul>
              <p>${esc(r.description)}</p>
              <div class="room-foot">
                <p class="price"><small>Mulai</small> ${rupiah(Math.min(r.weekday, r.weekend))}<span>/malam</span></p>
                <button class="btn ${r.featured ? 'btn-gold' : 'btn-dark'} btn-sm" data-book="${esc(r.id)}">Pesan</button>
              </div>
            </div>
          </article>`).join('\n')}
        </div>
        ${c.roomsNote ? `<p class="note">${esc(c.roomsNote)}</p>` : ''}
      </div>
    </section>

    ${c.facilities.length ? `<section class="section facilities" id="fasilitas" aria-labelledby="fac-title">
      <div class="container">
        <header class="section-head light reveal">
          <p class="eyebrow">Fasilitas</p>
          <h2 id="fac-title">Semua yang Anda butuhkan, sudah tersedia</h2>
        </header>
        <ul class="fac-grid">
          ${c.facilities.map((f) => `<li class="reveal"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[f.icon] || ICONS.bed}</svg><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join('')}
        </ul>
      </div>
    </section>` : ''}

    ${c.gallery.length ? `<section class="section gallery" id="galeri" aria-labelledby="gal-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow">Galeri</p>
          <h2 id="gal-title">Intip suasana Villa Pazroom</h2>
        </header>
        ${galleryCats.length > 1 ? `<div class="gal-filters" role="group" aria-label="Filter galeri">
          <button class="chip is-active" data-filter="all" aria-pressed="true">Semua</button>
          ${galleryCats.map((k) => `<button class="chip" data-filter="${esc(k)}" aria-pressed="false">${esc(catLabel[k] || k)}</button>`).join('')}
        </div>` : ''}
        <ul class="gal-grid">
          ${c.gallery.map((g) => `<li data-cat="${esc(g.category)}"${g.size !== 'normal' ? ` class="${g.size}"` : ''}><a href="${esc(img(g.src, 1800, 80))}"><img src="${esc(img(g.src, g.size === 'wide' ? 900 : 600, 65))}" alt="${esc(g.alt)}" loading="lazy" decoding="async" width="600" height="600"></a></li>`).join('\n')}
        </ul>
      </div>
    </section>` : ''}

    <section class="section location" id="lokasi" aria-labelledby="loc-title">
      <div class="container loc-grid">
        <div class="loc-text reveal">
          <p class="eyebrow">Lokasi</p>
          <h2 id="loc-title">Strategis, dekat ke mana saja</h2>
          <address>${esc(s.address)}</address>
          ${c.distances.length ? `<ul class="distances">${c.distances.map((x) => `<li><span>${esc(x.place)}</span><strong>${esc(x.time)}</strong></li>`).join('')}</ul>` : ''}
          <a class="btn btn-dark" href="https://www.google.com/maps/search/?api=1&amp;query=${mapsQ}" target="_blank" rel="noopener">Buka di Google Maps</a>
        </div>
        <div class="map-wrap reveal">
          <iframe title="Peta lokasi" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${mapsQ}&amp;output=embed"></iframe>
        </div>
      </div>
    </section>

    <section class="section booking" id="booking" aria-labelledby="book-title">
      <div class="container book-grid">
        <div class="book-intro reveal">
          <p class="eyebrow">Reservasi</p>
          <h2 id="book-title">Pesan langsung, harga terbaik</h2>
          <p>Isi formulir, lihat estimasi biaya secara instan, lalu kirim ke host lewat WhatsApp. Kami membalas dalam hitungan menit untuk konfirmasi ketersediaan.</p>
          <ol class="steps">
            <li><strong>Pilih tanggal &amp; kamar</strong><span>Estimasi harga tampil otomatis</span></li>
            <li><strong>Kirim via WhatsApp</strong><span>Pesan sudah terisi rapi</span></li>
            <li><strong>Konfirmasi &amp; DP</strong><span>Kode akses dikirim sebelum check-in</span></li>
          </ol>
          <p class="small">Check-in ${esc(s.checkin)} · Check-out ${esc(s.checkout)}</p>
        </div>
        <form class="book-form reveal" id="book-form" novalidate>
          <div class="field-row">
            <label class="field"><span>Nama lengkap</span><input name="name" autocomplete="name" required maxlength="80" placeholder="Nama Anda"></label>
            <label class="field"><span>No. WhatsApp</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" required maxlength="16" placeholder="08xxxxxxxxxx"></label>
          </div>
          <label class="field"><span>Tipe kamar</span><select name="room" required></select></label>
          <div class="field-row">
            <label class="field"><span>Check-in</span><input type="date" name="checkin" required></label>
            <label class="field"><span>Check-out</span><input type="date" name="checkout" required></label>
          </div>
          <div class="field-row">
            <label class="field"><span>Jumlah tamu</span><input type="number" name="guests" min="1" max="50" value="2" required></label>
            <label class="field"><span>Catatan (opsional)</span><input name="notes" maxlength="300" placeholder="Early check-in, dll."></label>
          </div>
          <input class="hp-field" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
          <div class="summary" aria-live="polite" id="summary"><p class="summary-empty">Pilih tanggal untuk melihat estimasi biaya.</p></div>
          <p class="form-error" id="form-error" role="alert"></p>
          <button type="submit" class="btn btn-wa btn-block btn-lg">${WA_ICON} Kirim Pemesanan via WhatsApp</button>
          <p class="small center">Belum ada pembayaran yang ditarik. Harga final dikonfirmasi oleh host.</p>
        </form>
      </div>
    </section>

    ${c.faq.length ? `<section class="section faq" id="faq" aria-labelledby="faq-title">
      <div class="container narrow">
        <header class="section-head reveal">
          <p class="eyebrow">FAQ</p>
          <h2 id="faq-title">Pertanyaan yang sering diajukan</h2>
        </header>
        <div class="faq-list">
          ${c.faq.map((f) => `<details class="reveal"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n')}
        </div>
      </div>
    </section>` : ''}

    <section class="cta-band" aria-label="Ajakan memesan" style="--cta-img: url('${esc(img(c.cta.image, 1600, 60))}')">
      <div class="container cta-inner reveal">
        <h2>${esc(c.cta.title)}</h2>
        <p>${esc(c.cta.text)}</p>
        <a href="#booking" class="btn btn-gold btn-lg">Pesan Sekarang</a>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <a href="#top" class="brand brand-light">${BRAND_MARK}<span class="brand-text"><strong>Pazroom</strong><small>Podomoro Golf View</small></span></a>
        <p>${esc(s.address)}</p>
      </div>
      <div>
        <h3>Jelajahi</h3>
        <ul><li><a href="#kamar">Kamar &amp; Harga</a></li><li><a href="#fasilitas">Fasilitas</a></li><li><a href="#galeri">Galeri</a></li><li><a href="#lokasi">Lokasi</a></li></ul>
      </div>
      <div>
        <h3>Kontak</h3>
        <ul>
          <li><a href="${esc(wa())}" target="_blank" rel="noopener">WhatsApp: ${esc(waDisplay)}</a></li>
          ${s.email ? `<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : ''}
          ${s.instagram ? `<li><a href="${esc(s.instagram)}" target="_blank" rel="noopener">Instagram</a></li>` : ''}
          <li>Check-in ${esc(s.checkin)} · Check-out ${esc(s.checkout)}</li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <p>&copy; ${new Date().getFullYear()} ${esc(s.siteName)}. Semua hak dilindungi.</p>
      <a href="#top">Kembali ke atas ↑</a>
    </div>
  </footer>

  <a class="wa-float" href="${esc(wa('Halo Pazroom, saya ingin bertanya tentang ketersediaan kamar.'))}" target="_blank" rel="noopener" aria-label="Chat WhatsApp">${WA_ICON}<span>Chat kami</span></a>

  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Foto galeri" hidden>
    <button class="lb-close" aria-label="Tutup">&times;</button>
    <button class="lb-prev" aria-label="Foto sebelumnya">&#8249;</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="lb-next" aria-label="Foto berikutnya">&#8250;</button>
  </div>
</body>
</html>`;
}
