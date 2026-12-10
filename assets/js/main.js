/* =========================================================
   villapuncak_paz — main script (vanilla JS, no dependencies)
   ========================================================= */

/* Settings come from the server (admin panel) via window.PZ_CONFIG. */
const CONFIG = Object.assign({ whatsapp: '6285129427471', brand: 'villapuncak_paz', villas: [] }, window.PZ_CONFIG);

(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Dates (local time, YYYY-MM-DD) in Indonesian format ---------- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fromISO = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  };
  const addDays = (d, n) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };
  const fmtDay = (d) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  /** "12–14 Des 2026", "30 Des 2026 – 2 Jan 2027" */
  const fmtRange = (a, b) => {
    if (a.getFullYear() !== b.getFullYear()) return `${a.getDate()} ${MONTHS[a.getMonth()]} ${a.getFullYear()} – ${b.getDate()} ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
    if (a.getMonth() !== b.getMonth()) return `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
    return `${a.getDate()}–${b.getDate()} ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
  };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

  /* ---------- Mobile nav ---------- */
  const toggle = $('.nav-toggle');
  const setNav = (open) => {
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  };
  toggle.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
  $$('#nav a').forEach((a) => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { setNav(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) setNav(false); });

  /* ---------- Active nav link + appear on scroll ---------- */
  if ('IntersectionObserver' in window) {
    const links = new Map($$('.nav ul a').map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => { a.classList.remove('active'); a.removeAttribute('aria-current'); });
        const a = links.get(en.target.id);
        if (a) { a.classList.add('active'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

    const rev = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.classList.add('in');
        rev.unobserve(el);
        // Drop the helper classes once visible, so hover effects work normally.
        const done = () => el.classList.remove('reveal', 'in');
        if (reducedMotion) done(); else el.addEventListener('transitionend', done, { once: true });
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.01 });
    // Cards in a row rise one after another.
    $$('.fac-grid, .villa-grid, .steps, .policy-grid').forEach((g) => [...g.children].forEach((ch, i) => ch.style.setProperty('--d', `${(i % 4) * 90}ms`)));
    $$('.reveal').forEach((el) => rev.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.remove('reveal'));
  }

  /* ---------- Villa filter ---------- */
  const cards = $$('.villa-card');
  const status = $('#filter-status');
  const empty = $('#filter-empty');
  const chips = $$('.filters .chip');
  const matches = (card, f) => {
    if (f === 'all') return true;
    if (f === 'pool') return card.dataset.pool === '1';
    return Number(card.dataset.cap) >= Number(f);
  };
  chips.forEach((chip) => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    let n = 0;
    cards.forEach((card) => {
      const show = matches(card, f);
      card.hidden = !show;
      if (show) { n++; card.classList.remove('reveal', 'in'); }
    });
    status.textContent = f === 'all' ? `Menampilkan ${n} villa` : `Menampilkan ${n} dari ${cards.length} villa · ${chip.textContent}`;
    empty.hidden = n > 0;
  }));

  /* ---------- Hero: moving background video ---------- */
  // Loaded only after the page is ready (keeps the first paint fast), skipped for
  // reduced motion and data-saver / very slow connections — the photo stays then.
  /* ---------- Background videos (hero, about, facilities, CTA) ---------- */
  // Muted loops. The hero starts after page load; the rest load once they come near the screen.
  // Small screens get the light 360p file when there is one. Off-screen videos pause.
  const conn = navigator.connection || {};
  const videoOk = !reducedMotion && !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || '');
  const bgVideos = $$('.bg-video');
  if (bgVideos.length && videoOk) {
    const small = window.matchMedia('(max-width: 700px)').matches;
    const seen = new WeakMap();
    const load = (v) => {
      if (v.src) return;
      v.src = (small || v.classList.contains('about-video')) && v.dataset.srcSm ? v.dataset.srcSm : v.dataset.src;
      v.preload = 'auto';
      if (seen.get(v)) v.play().catch(() => { /* autoplay blocked: the photo stays */ });
    };
    bgVideos.forEach((v) => v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true }));
    const hero = bgVideos.find((v) => v.classList.contains('hero-video'));
    if (hero) {
      seen.set(hero, true);
      const go = () => setTimeout(() => load(hero), 300);
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => entries.forEach((en) => {
        const v = en.target.querySelector('.bg-video');
        const near = en.isIntersecting;
        seen.set(v, near);
        if (near && v !== hero) load(v);
        if (!v.src) return;
        if (near) v.play().catch(() => {}); else v.pause();
      }), { rootMargin: '200px 0px' });
      // Start watching after the page (and the hero) has loaded, so the hero always comes first.
      const watch = () => setTimeout(() => bgVideos.forEach((v) => io.observe(v.parentElement)), 600);
      if (document.readyState === 'complete') watch(); else window.addEventListener('load', watch, { once: true });
    } else bgVideos.forEach((v) => { seen.set(v, true); load(v); });
  }

  /* ---------- 3D scroll motion ---------- */
  // --hp: 0 to 1 while the hero scrolls away. --sp: -1 (below centre) to 1 (above) for [data-depth]
  // elements on screen. CSS turns these into perspective tilt, depth and parallax.
  const heroBox = $('[data-hero-depth]');
  const depthEls = $$('[data-depth]');
  if (!reducedMotion && (heroBox || depthEls.length)) {
    const onScreen = new Set();
    let queued = false;
    const clamp = (n) => Math.max(-1, Math.min(1, n));
    const update = () => {
      queued = false;
      const vh = window.innerHeight;
      if (heroBox) {
        const r = heroBox.getBoundingClientRect();
        if (r.bottom > -50) heroBox.style.setProperty('--hp', Math.max(0, Math.min(1, -r.top / r.height)).toFixed(4));
      }
      onScreen.forEach((el) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--sp', clamp((vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2)).toFixed(4));
      });
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => (en.isIntersecting ? onScreen.add(en.target) : onScreen.delete(en.target)));
        queue();
      }, { rootMargin: '80px 0px' });
      depthEls.forEach((el) => io.observe(el));
    }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    document.documentElement.classList.add('has-depth');
    queue();
  }

  /* ---------- Booking form ---------- */
  const form = $('#book-form');
  if (!form) return;
  const el = form.elements;
  const nightsBox = $('#nights');
  const villaById = (id) => CONFIG.villas.find((v) => v.id === id);
  const touched = new Set();

  // "Survey dulu" (free, dates stay open) or "Langsung DP" (QRIS + transfer proof, dates held).
  const panels = { survey: $('#panel-survey'), dp: $('#panel-dp') };
  const dpSum = $('#dp-sum');
  const dpSubmit = $('#dp-submit');
  const dpLabel = dpSubmit ? dpSubmit.innerHTML : '';
  const dpHint = $('#dp-hint');
  const proofInput = $('#f-proof');
  const proofBox = proofInput && proofInput.closest('.proof-drop');
  const proofErr = $('#e-proof');
  const modeErr = $('#e-mode');
  const doneBox = $('#book-done');
  const proof = { url: '', busy: false, preview: '' };
  const mode = () => (el.mode ? el.mode.value : '');
  const rupiah = (n) => `Rp${Math.round(n).toLocaleString('id-ID')}`;

  const minIn = toISO(today());
  el.checkin.min = minIn;
  el.checkout.min = toISO(addDays(today(), 1));

  const setError = (input, msg) => {
    const box = $(`#e-${input.name}`);
    if (box) box.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  };

  /* ---------- Live availability (confirmed bookings, dates only) ---------- */
  const avail = {
    villa: '', ranges: [], loaded: false, error: false, at: null,
    /** Index of the first booked night inside [ci, co), or -1. */
    clash(ci, co) { const a = toISO(ci), b = toISO(co); return this.ranges.findIndex(([x, y]) => x < b && a < y); },
    isBookedNight(iso) { return this.ranges.some(([x, y]) => x <= iso && iso < y); },
  };
  window.PZ_AVAIL = avail;
  let availTimer;
  async function loadAvail(id) {
    clearTimeout(availTimer);
    if (!id) { Object.assign(avail, { villa: '', ranges: [], loaded: false, error: false }); document.dispatchEvent(new Event('pz:avail')); return; }
    try {
      const res = await fetch(`/api/availability?villa=${encodeURIComponent(id)}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      if (el.villa.value !== id) return; // the visitor picked another villa meanwhile
      Object.assign(avail, { villa: id, ranges: data.booked || [], loaded: true, error: false, at: new Date() });
    } catch {
      if (el.villa.value !== id) return;
      Object.assign(avail, { villa: id, loaded: true, error: true });
    }
    document.dispatchEvent(new Event('pz:avail'));
    validate();
    availTimer = setTimeout(() => { if (document.visibilityState === 'visible') loadAvail(id); }, 30000);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && el.villa.value) loadAvail(el.villa.value); });

  /** Validates the form. Shows messages only for touched fields unless `all` is true. */
  function validate(all = false) {
    const errors = {};
    const ci = fromISO(el.checkin.value);
    const co = fromISO(el.checkout.value);
    const t = today();

    if (!ci) errors.checkin = 'Pilih tanggal check-in.';
    else if (ci < t) errors.checkin = 'Tanggal check-in tidak boleh sebelum hari ini.';
    if (!co) errors.checkout = 'Pilih tanggal check-out.';
    else if (co < t) errors.checkout = 'Tanggal check-out tidak boleh sebelum hari ini.';
    else if (ci && co <= ci) errors.checkout = 'Check-out harus setelah tanggal check-in.';
    if (ci && !errors.checkin && avail.villa === el.villa.value && avail.isBookedNight(toISO(ci))) {
      errors.checkin = 'Tanggal ini sudah dipesan. Pilih tanggal yang belum dicoret.';
    } else if (ci && co && !errors.checkin && !errors.checkout && avail.villa === el.villa.value && avail.clash(ci, co) >= 0) {
      errors.checkout = 'Sebagian malam di rentang ini sudah dipesan. Pilih tanggal yang belum dicoret.';
    }

    const guests = Number(el.guests.value);
    if (!el.guests.value) errors.guests = 'Isi jumlah tamu.';
    else if (!Number.isInteger(guests) || guests < 1) errors.guests = 'Jumlah tamu minimal 1 orang.';
    else if (guests > 500) errors.guests = 'Jumlah tamu maksimal 500 orang. Untuk acara lebih besar, tulis di catatan.';

    if (el.name.value.trim().length < 2) errors.name = 'Isi nama Anda.';

    ['checkin', 'checkout', 'guests', 'name'].forEach((k) => setError(el[k], all || touched.has(k) ? errors[k] : ''));

    // Nights summary
    const nights = ci && co && co > ci ? Math.round((co - ci) / 864e5) : 0;
    if (nights && !errors.checkin && !errors.checkout) {
      nightsBox.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = `${nights} malam`;
      nightsBox.append(`${fmtRange(ci, co)} · `, strong);
    } else {
      nightsBox.textContent = 'Pilih tanggal check-in dan check-out.';
    }

    // Soft capacity hint (does not block sending; admin can suggest another villa)
    let hint = $('#h-guests');
    const villa = villaById(el.villa.value);
    const over = villa && villa.capacity && guests > villa.capacity;
    if (over && !hint) {
      hint = document.createElement('p');
      hint.id = 'h-guests';
      hint.className = 'field-hint';
      el.guests.closest('.field').append(hint);
    }
    if (hint) hint.textContent = over ? `${villa.name} maksimal ${villa.capacity} tamu. Admin bisa merekomendasikan villa lain.` : '';

    const result = { errors, ci, co, nights, guests, villa };
    syncPay(result);
    return result;
  }

  /** Shows the chosen panel; for DP: the amount to pay and whether "Konfirmasi booking" can be pressed. */
  function syncPay(r) {
    if (!panels.dp) return;
    const m = mode();
    panels.survey.hidden = m !== 'survey';
    panels.dp.hidden = m !== 'dp';
    if (m) modeErr.textContent = '';
    if (m !== 'dp') return;
    const pct = CONFIG.dpPercent || 50;
    dpSum.className = 'dp-sum';
    dpSum.textContent = '';
    if (!r.villa) {
      dpSum.classList.add('is-ask');
      dpSum.textContent = 'Pilih villa dulu di atas untuk membayar DP.';
    } else if (!r.nights || r.errors.checkin || r.errors.checkout) {
      dpSum.textContent = 'Pilih tanggal check-in dan check-out yang masih kosong untuk melihat nominal DP.';
    } else if (r.villa.price) {
      const total = r.villa.price * r.nights;
      const dp = Math.round((total * pct) / 100);
      const amt = document.createElement('strong');
      amt.className = 'dp-amt';
      amt.textContent = `DP ${pct}%: ${rupiah(dp)}`;
      dpSum.append(amt, `${r.nights} malam × ${rupiah(r.villa.price)} = ${rupiah(total)}. Sisa ${rupiah(total - dp)} dilunasi sebelum check-in.`);
    } else {
      dpSum.classList.add('is-ask');
      const a = document.createElement('a');
      a.href = waLink(`Halo admin ${CONFIG.brand}, saya mau DP ${r.villa.name} untuk ${fmtRange(r.ci, r.co)} (${r.nights} malam${r.guests ? `, ${r.guests} tamu` : ''}). Berapa nominal DP-nya?`);
      a.target = '_blank'; a.rel = 'noopener';
      a.textContent = 'Tanyakan nominal DP via WhatsApp';
      dpSum.append(`Harga ${r.villa.name} untuk tanggal ini dikonfirmasi admin. `, a, ' sebelum membayar.');
    }
    dpSubmit.disabled = !(r.villa && proof.url && !proof.busy);
    dpHint.textContent = !r.villa ? 'Pilih villa dulu.'
      : proof.busy ? 'Menunggu bukti transfer selesai diunggah…'
        : proof.url ? 'Bukti transfer siap. Tekan Konfirmasi booking untuk mengunci tanggal.'
          : 'Tombol aktif setelah bukti transfer terunggah.';
  }

  /* ---------- Transfer proof: shrink in the browser, upload right away ---------- */
  async function shrink(file) {
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      if (bmp.close) bmp.close();
      return await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.85));
    } catch {
      return /^image\/(jpeg|png|webp)$/.test(file.type) ? file : null; // browser cannot draw it (e.g. HEIC)
    }
  }
  function showProof(file, label) {
    const empty = proofBox.querySelector('.proof-empty');
    const done = proofBox.querySelector('.proof-done');
    if (proof.preview) { URL.revokeObjectURL(proof.preview); proof.preview = ''; }
    empty.hidden = Boolean(file); done.hidden = !file;
    if (!file) return;
    proof.preview = URL.createObjectURL(file);
    done.querySelector('img').src = proof.preview;
    done.querySelector('.proof-name').textContent = label;
  }
  async function takeProof(file) {
    if (!file || !proofBox) return;
    proofErr.textContent = '';
    if (!/^image\//.test(file.type) && !/\.(heic|heif)$/i.test(file.name)) {
      proofErr.textContent = 'Pilih foto atau screenshot bukti transfer (bukan PDF atau dokumen).';
      return;
    }
    Object.assign(proof, { url: '', busy: true });
    proofBox.classList.add('is-busy');
    showProof(file, 'Mengunggah bukti transfer…');
    validate();
    try {
      const blob = await shrink(file);
      if (!blob) throw new Error('Format foto ini tidak bisa dibaca. Kirim screenshot bukti transfer (JPG/PNG).');
      if (blob.size > 4 * 1024 * 1024) throw new Error('Foto terlalu besar. Pakai screenshot bukti transfer saja.');
      const res = await fetch('/api/payment-proof', { method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg' }, body: blob });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || 'Gagal mengunggah. Periksa koneksi lalu coba lagi.');
      proof.url = data.url;
      showProof(file, `${file.name || 'Bukti transfer'} · terunggah ✓`);
    } catch (err) {
      proof.url = '';
      proofErr.textContent = err.message;
      showProof(null);
      proofInput.value = '';
    }
    proof.busy = false;
    proofBox.classList.remove('is-busy');
    validate();
  }
  if (proofInput) {
    proofInput.addEventListener('change', () => takeProof(proofInput.files[0]));
    ['dragenter', 'dragover'].forEach((t) => proofBox.addEventListener(t, (e) => { e.preventDefault(); proofBox.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((t) => proofBox.addEventListener(t, () => proofBox.classList.remove('is-over')));
    proofBox.addEventListener('drop', (e) => { e.preventDefault(); takeProof(e.dataTransfer.files[0]); });
  }
  if (el.surveyDate) el.surveyDate.min = toISO(today());
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'mode') return;
    validate();
    if (mode() === 'dp' && el.villa.value) loadAvail(el.villa.value); // fresh check before paying
  });

  // When check-in is picked first, suggest the next day as check-out.
  el.checkin.addEventListener('change', () => {
    const ci = fromISO(el.checkin.value);
    if (ci) {
      el.checkout.min = toISO(addDays(ci, 1));
      if (!el.checkout.value) el.checkout.value = toISO(addDays(ci, 1));
    }
  });
  ['checkin', 'checkout', 'guests', 'name'].forEach((k) => {
    el[k].addEventListener('input', () => { touched.add(k); validate(); });
    el[k].addEventListener('change', () => { touched.add(k); if (k === 'checkin' && el.checkout.value) touched.add('checkout'); validate(); });
    el[k].addEventListener('blur', () => { if (el[k].value) { touched.add(k); validate(); } });
  });
  el.villa.addEventListener('change', () => { validate(); loadAvail(el.villa.value); });

  // "Tanya & pesan" on a villa card → select that villa and go to the form.
  $$('[data-villa]').forEach((btn) => btn.addEventListener('click', () => {
    el.villa.value = btn.dataset.villa;
    validate();
    loadAvail(el.villa.value);
    $('#pesan').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    setTimeout(() => el.villa.focus({ preventScroll: true }), reducedMotion ? 0 : 600);
  }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = validate(true);
    const firstBad = ['checkin', 'checkout', 'guests', 'name'].find((k) => r.errors[k]);
    if (firstBad) { el[firstBad].focus(); return; }
    const m = mode();
    if (!m) {
      modeErr.textContent = 'Pilih dulu: survey villa atau langsung DP.';
      form.querySelector('input[name="mode"]').focus();
      return;
    }

    const villaName = r.villa ? r.villa.name : 'Belum tahu, minta rekomendasi admin';
    const notes = el.notes.value.trim();
    const name = el.name.value.trim();
    const base = {
      villa: r.villa ? r.villa.id : '', checkin: toISO(r.ci), checkout: toISO(r.co),
      guests: r.guests, name, notes, website: el.website ? el.website.value : '',
    };
    const stay = [
      `Villa: ${villaName}`,
      `Check-in: ${fmtDay(r.ci)}`,
      `Check-out: ${fmtDay(r.co)} (${r.nights} malam)`,
      `Jumlah tamu: ${r.guests}`,
      `Nama: ${name}`,
    ];

    if (m === 'survey') {
      const sd = fromISO(el.surveyDate.value);
      const text = [
        `Halo admin ${CONFIG.brand}, saya mau survey villa dulu sebelum DP.`,
        ...stay,
        `Rencana survey: ${sd ? fmtDay(sd) : 'menyesuaikan jadwal admin'}`,
        `Catatan: ${notes || '-'}`,
        'Mohon info jadwal survey dan harganya.',
      ].join('\n');
      // Open WhatsApp first (inside the click, or popup blockers interfere), then record the request.
      const win = window.open(waLink(text), '_blank');
      if (win) win.opener = null; else window.location.href = waLink(text);
      fetch('/api/bookings', {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...base, type: 'survey', surveyDate: el.surveyDate.value }),
      }).catch(() => { /* the request still reached the admin on WhatsApp */ });
      return;
    }

    // Langsung DP
    if (!r.villa) { el.villa.focus(); syncPay(r); return; }
    if (proof.busy) return;
    if (!proof.url) { proofErr.textContent = 'Unggah bukti transfer DP dulu.'; proofInput.focus(); return; }
    if (avail.villa === r.villa.id && avail.clash(r.ci, r.co) >= 0) { validate(true); el.checkin.focus(); return; }
    dpSubmit.disabled = true;
    dpSubmit.textContent = 'Mengirim…';
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...base, type: 'dp', proofUrl: proof.url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Booking gagal dikirim. Periksa koneksi lalu coba lagi.');
      showDone(r, data, stay, notes);
      loadAvail(r.villa.id);
    } catch (err) {
      proofErr.textContent = err.message;
      dpSubmit.innerHTML = dpLabel;
      dpSubmit.disabled = false;
    }
  });

  /** After a DP booking: the code, what happens next, and the WhatsApp confirmation to the admin. */
  function showDone(r, data, stay, notes) {
    const proofLink = /^https?:/.test(proof.url) ? proof.url : location.origin + proof.url;
    const text = [
      `Halo admin ${CONFIG.brand}, saya sudah bayar DP lewat QRIS dan booking di website.`,
      `Kode booking: ${data.code}`,
      ...stay,
      data.dpAmount ? `DP: ${rupiah(data.dpAmount)}` : 'DP: sudah ditransfer via QRIS',
      `Bukti transfer: ${proofLink}`,
      `Catatan: ${notes || '-'}`,
      'Mohon dicek dan dikonfirmasi. Terima kasih.',
    ].join('\n');
    doneBox.innerHTML = '';
    const h3 = document.createElement('h3');
    h3.textContent = 'Booking terkirim, tanggal sudah dikunci';
    const p1 = document.createElement('p');
    const code = document.createElement('span');
    code.className = 'code';
    code.textContent = data.code;
    p1.append('Kode booking: ', code);
    const p2 = document.createElement('p');
    p2.textContent = `${r.villa.name} · ${fmtRange(r.ci, r.co)} (${r.nights} malam). Admin memeriksa bukti DP Anda, lalu mengonfirmasi lewat WhatsApp.`;
    const a = document.createElement('a');
    a.className = 'btn btn-wa btn-block';
    a.href = waLink(text); a.target = '_blank'; a.rel = 'noopener';
    const waIcon = form.querySelector('.btn-wa svg');
    if (waIcon) a.append(waIcon.cloneNode(true));
    a.append('Kirim konfirmasi ke WhatsApp admin');
    const p3 = document.createElement('p');
    p3.className = 'small';
    p3.textContent = 'Simpan kode booking ini. Bukti transfer sudah terkirim ke admin bersama booking Anda.';
    doneBox.append(h3, p1, p2, a, p3);
    form.hidden = true;
    doneBox.hidden = false;
    doneBox.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    doneBox.focus({ preventScroll: true });
  }

  validate();
  loadAvail(el.villa.value);
})();
