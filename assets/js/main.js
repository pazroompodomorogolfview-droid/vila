/* =========================================================
   Villa Pazroom Podomoro Golf View — main script
   Vanilla JS, no dependencies.
   ========================================================= */

/* Settings come from the server (admin panel → Pengaturan) via window.PZ_CONFIG. */
const CONFIG = Object.assign({ whatsapp: '6285129427471', weekendNights: [5, 6] }, window.PZ_CONFIG);

(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const rupiah = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
  const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Date helpers (local time, YYYY-MM-DD) ---------- */
  const toISO = (d) => {
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  };
  const fromISO = (s) => {
    if (!s) return null;
    const [y, m, d] = s.split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d) : null;
  };
  const addDays = (d, n) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };
  const fmtDate = (d) => d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  /* ---------- Year & contact links ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();


  /* ---------- Header: scrolled state ---------- */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile nav ---------- */
  const toggle = $('.nav-toggle');
  const setNav = (open) => {
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  };
  toggle.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
  $$('#nav a').forEach((a) => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setNav(false); });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setNav(false); });

  /* ---------- Active nav link + reveal on scroll ---------- */
  if ('IntersectionObserver' in window) {
    const links = new Map($$('.nav ul a').map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.remove('active'));
        links.get(en.target.id)?.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

    const rev = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); rev.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.reveal').forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
      rev.observe(el);
    });
  } else {
    $$('.reveal').forEach((el) => el.classList.add('in'));
  }

  /* ---------- Gallery filter ---------- */
  const galItems = $$('.gal-grid li');
  $$('.gal-filters .chip').forEach((chip, _, chips) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
      const f = chip.dataset.filter;
      galItems.forEach((li) => { li.hidden = f !== 'all' && li.dataset.cat !== f; });
    });
  });

  /* ---------- Lightbox ---------- */
  const lb = $('#lightbox');
  const lbImg = $('img', lb);
  const lbCap = $('figcaption', lb);
  let lbIndex = 0;
  let lastFocus = null;
  const visibleItems = () => galItems.filter((li) => !li.hidden);

  const showLb = (i) => {
    const items = visibleItems();
    if (!items.length) return;
    lbIndex = (i + items.length) % items.length;
    const a = $('a', items[lbIndex]);
    const img = $('img', a);
    lbImg.src = a.href;
    lbImg.alt = img.alt;
    lbCap.textContent = `${img.alt} — ${lbIndex + 1} / ${items.length}`;
  };
  const openLb = (i) => {
    lastFocus = document.activeElement;
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    showLb(i);
    $('.lb-close', lb).focus();
  };
  const closeLb = () => {
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.body.style.overflow = '';
    lastFocus?.focus();
  };

  $('.gal-grid')?.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    openLb(visibleItems().indexOf(a.parentElement));
  });
  $('.lb-close', lb).addEventListener('click', closeLb);
  $('.lb-prev', lb).addEventListener('click', () => showLb(lbIndex - 1));
  $('.lb-next', lb).addEventListener('click', () => showLb(lbIndex + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
    else if (e.key === 'ArrowRight') showLb(lbIndex + 1);
    else if (e.key === 'Tab') {
      // keep focus inside the dialog
      const f = $$('button', lb);
      const idx = f.indexOf(document.activeElement);
      if (e.shiftKey && idx <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && idx === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  // swipe on touch devices
  let touchX = null;
  lb.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) showLb(lbIndex + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  /* ---------- Booking ---------- */
  const rooms = $$('.room-card').map((c) => ({
    id: c.dataset.room,
    name: c.dataset.name,
    weekday: Number(c.dataset.weekday),
    weekend: Number(c.dataset.weekend),
    max: Number(c.dataset.max),
  }));
  const roomById = (id) => rooms.find((r) => r.id === id);

  const form = $('#book-form');
  const quick = $('#quick-book');
  const summary = $('#summary');
  const errorBox = $('#form-error');
  const roomSelect = form.elements.room;

  roomSelect.innerHTML = rooms
    .map((r) => `<option value="${r.id}">${r.name} — mulai ${rupiah(r.weekday)}/malam</option>`)
    .join('');
  roomSelect.value = rooms[1]?.id || rooms[0]?.id;

  // Sensible date limits & defaults
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const minIn = toISO(today);
  [form, quick].forEach((f) => {
    f.elements.checkin.min = minIn;
    f.elements.checkout.min = toISO(addDays(today, 1));
  });

  const syncCheckout = (f) => {
    const ci = fromISO(f.elements.checkin.value);
    if (!ci) return;
    const minOut = addDays(ci, 1);
    f.elements.checkout.min = toISO(minOut);
    const co = fromISO(f.elements.checkout.value);
    if (!co || co <= ci) f.elements.checkout.value = toISO(minOut);
  };

  const calc = () => {
    const room = roomById(roomSelect.value);
    const ci = fromISO(form.elements.checkin.value);
    const co = fromISO(form.elements.checkout.value);
    if (!room || !ci || !co || co <= ci) return null;
    let weekdayN = 0, weekendN = 0;
    for (let d = new Date(ci); d < co; d = addDays(d, 1)) {
      CONFIG.weekendNights.includes(d.getDay()) ? weekendN++ : weekdayN++;
    }
    return { room, ci, co, weekdayN, weekendN, nights: weekdayN + weekendN, total: weekdayN * room.weekday + weekendN * room.weekend };
  };

  const renderSummary = () => {
    const r = calc();
    if (!r) {
      summary.innerHTML = '<p class="summary-empty">Pilih tanggal untuk melihat estimasi biaya.</p>';
      return;
    }
    const rows = [
      ['Kamar', r.room.name],
      ['Tanggal', `${fmtDate(r.ci)} → ${fmtDate(r.co)}`],
    ];
    if (r.weekdayN) rows.push([`${r.weekdayN} malam weekday × ${rupiah(r.room.weekday)}`, rupiah(r.weekdayN * r.room.weekday)]);
    if (r.weekendN) rows.push([`${r.weekendN} malam weekend × ${rupiah(r.room.weekend)}`, rupiah(r.weekendN * r.room.weekend)]);
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    summary.innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}
      <dt class="total">Estimasi total (${r.nights} malam)</dt><dd class="total">${rupiah(r.total)}</dd></dl>`;
  };

  form.elements.checkin.addEventListener('change', () => { syncCheckout(form); renderSummary(); });
  form.elements.checkout.addEventListener('change', renderSummary);
  roomSelect.addEventListener('change', renderSummary);
  quick.elements.checkin.addEventListener('change', () => syncCheckout(quick));

  const goToBooking = () => {
    $('#booking').scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    setTimeout(() => form.elements.name.focus({ preventScroll: true }), prefersReducedMotion ? 0 : 700);
  };

  // "Pesan" buttons on room cards
  $$('[data-book]').forEach((btn) => btn.addEventListener('click', () => {
    roomSelect.value = btn.dataset.book;
    renderSummary();
    goToBooking();
  }));

  // Quick booking bar in hero → prefill main form
  quick.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = quick.elements;
    form.elements.checkin.value = q.checkin.value;
    form.elements.checkout.value = q.checkout.value;
    form.elements.guests.value = q.guests.value;
    syncCheckout(form);
    const g = Number(q.guests.value);
    const fit = rooms.find((r) => r.max >= g);
    if (fit && roomById(roomSelect.value).max < g) roomSelect.value = fit.id;
    renderSummary();
    goToBooking();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const el = form.elements;
    $$('.invalid', form).forEach((x) => x.classList.remove('invalid'));
    const errors = [];
    const flag = (input, msg) => { input.classList.add('invalid'); errors.push(msg); };

    if (el.name.value.trim().length < 2) flag(el.name, 'Nama wajib diisi.');
    if (!/^[0-9+\s-]{9,16}$/.test(el.phone.value.trim())) flag(el.phone, 'Nomor WhatsApp tidak valid.');
    const r = calc();
    if (!r) {
      flag(el.checkin, 'Pilih tanggal check-in dan check-out yang valid.');
      el.checkout.classList.add('invalid');
    } else if (r.ci < today) {
      flag(el.checkin, 'Tanggal check-in tidak boleh di masa lalu.');
    }
    const guests = Number(el.guests.value);
    if (!guests || guests < 1) flag(el.guests, 'Jumlah tamu minimal 1.');
    else if (r && guests > r.room.max) flag(el.guests, `${r.room.name} maksimal ${r.room.max} tamu — pilih tipe kamar yang lebih besar.`);

    if (errors.length) {
      errorBox.textContent = errors.join(' ');
      $('.invalid', form)?.focus();
      return;
    }
    errorBox.textContent = '';

    const lines = [
      'Halo Pazroom Podomoro Golf View, saya ingin melakukan reservasi:',
      '',
      `Nama: ${el.name.value.trim()}`,
      `No. WA: ${el.phone.value.trim()}`,
      `Kamar: ${r.room.name}`,
      `Check-in: ${fmtDate(r.ci)}`,
      `Check-out: ${fmtDate(r.co)} (${r.nights} malam)`,
      `Jumlah tamu: ${guests}`,
      `Estimasi biaya: ${rupiah(r.total)}`,
    ];
    if (el.notes.value.trim()) lines.push(`Catatan: ${el.notes.value.trim()}`);
    lines.push('', 'Mohon konfirmasi ketersediaannya. Terima kasih!');

    // Open WhatsApp first (must stay inside the click gesture or popups get blocked),
    // then record the request for the admin dashboard in the background.
    window.open(waLink(lines.join('\n')), '_blank', 'noopener');
    fetch('/api/bookings', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: el.name.value.trim(), phone: el.phone.value.trim(), room: r.room.id,
        checkin: toISO(r.ci), checkout: toISO(r.co), guests, notes: el.notes.value.trim(),
        website: el.website ? el.website.value : '',
      }),
    }).catch(() => { /* booking still goes through WhatsApp */ });
  });

  renderSummary();
})();
