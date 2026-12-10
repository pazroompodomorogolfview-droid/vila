/* =========================================================
   Villa detail page: photo lightbox + click-to-play YouTube.
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  let photos = [];
  try { photos = JSON.parse($('#villa-photos')?.textContent || '[]'); } catch { /* none */ }

  /* ---------- Lightbox ---------- */
  const lb = $('#lightbox');
  if (lb && photos.length) {
    const lbImg = $('img', lb);
    const lbCap = $('figcaption', lb);
    const single = photos.length < 2;
    $('.lb-prev', lb).hidden = single;
    $('.lb-next', lb).hidden = single;
    let index = 0;
    let lastFocus = null;

    const show = (i) => {
      index = (i + photos.length) % photos.length;
      const p = photos[index];
      lbImg.src = p.src;
      lbImg.alt = p.alt;
      lbCap.textContent = `${index + 1} / ${photos.length}${p.illus ? ' · Foto ilustrasi' : ''}`;
      // preload the next photo for a smooth swipe
      if (!single) { const n = new Image(); n.src = photos[(index + 1) % photos.length].src; }
    };
    const open = (i) => {
      lastFocus = document.activeElement;
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      show(i);
      $('.lb-close', lb).focus();
    };
    const close = () => {
      lb.hidden = true;
      lbImg.removeAttribute('src');
      document.body.style.overflow = '';
      lastFocus?.focus();
    };

    $$('[data-index]').forEach((b) => b.addEventListener('click', () => open(Number(b.dataset.index) || 0)));
    $('.lb-close', lb).addEventListener('click', close);
    $('.lb-prev', lb).addEventListener('click', () => show(index - 1));
    $('.lb-next', lb).addEventListener('click', () => show(index + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(index - 1);
      else if (e.key === 'ArrowRight') show(index + 1);
      else if (e.key === 'Tab') { // keep focus inside the dialog
        const f = $$('button:not([hidden])', lb);
        const at = f.indexOf(document.activeElement);
        if (e.shiftKey && at <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && at === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    let x0 = null;
    lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (x0 === null || single) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* ---------- Availability calendar (live; booked nights struck through) ---------- */
  const box = $('#avail');
  const form = $('#book-form');
  if (box && form && window.PZ_AVAIL) {
    const avail = window.PZ_AVAIL;
    const ci = form.elements.checkin;
    const co = form.elements.checkout;
    const monthsEl = $('#avail-months');
    const statusEl = $('#avail-status');
    const hintEl = $('#avail-hint');
    const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const longDate = (s) => parse(s).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'long' });
    const now = new Date();
    const todayIso = iso(now);
    const firstMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() + 12, 1);
    let view = firstMonth;
    let perView = 1;
    let picking = 'in'; // next click sets check-in ('in') or check-out ('out')

    const booked = (s) => avail.isBookedNight(s);
    /** First booked night in [a, b), or null. */
    const firstBookedBetween = (a, b) => { for (let d = parse(a); iso(d) < b; d = addDays(d, 1)) if (booked(iso(d))) return iso(d); return null; };
    const canCheckout = (s) => picking === 'out' && ci.value && s > ci.value && !firstBookedBetween(ci.value, s);
    const setField = (input, value) => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const hint = (text, kind = '') => { hintEl.className = `avail-hint${kind ? ' is-' + kind : ''}`; hintEl.replaceChildren(...[text].flat()); };

    function monthGrid(m) {
      const y = m.getFullYear(), mo = m.getMonth();
      const first = new Date(y, mo, 1);
      const lead = (first.getDay() + 6) % 7; // Monday first
      const days = new Date(y, mo + 1, 0).getDate();
      const cells = [];
      for (let i = 0; i < lead; i++) cells.push('<span class="d is-blank" aria-hidden="true"></span>');
      let free = 0;
      for (let d = 1; d <= days; d++) {
        const s = `${y}-${pad(mo + 1)}-${pad(d)}`;
        const cls = ['d'];
        if (s === todayIso) cls.push('is-today');
        const inSel = ci.value && co.value && s >= ci.value && s < co.value;
        if (s === ci.value) cls.push('is-start');
        if (co.value && s === co.value) cls.push('is-end');
        if (inSel) cls.push('is-range');
        const label = longDate(s);
        if (s < todayIso) {
          cells.push(`<span class="${cls.join(' ')} is-past" aria-hidden="true">${d}</span>`);
        } else if (booked(s) && !canCheckout(s)) {
          cells.push(`<span class="${cls.join(' ')} is-booked" role="img" aria-label="${label}, sudah dipesan" title="Sudah dipesan"><s>${d}</s></span>`);
        } else {
          if (!booked(s)) free++;
          const state = booked(s) ? 'sudah dipesan, bisa untuk check-out' : s === ci.value ? 'check-in pilihan Anda' : s === co.value ? 'check-out pilihan Anda' : 'kosong';
          cells.push(`<button type="button" class="${cls.join(' ')}${booked(s) ? ' is-booked is-out-ok' : ' is-free'}" data-date="${s}" aria-label="${label}, ${state}" aria-pressed="${s === ci.value || s === co.value}">${booked(s) ? `<s>${d}</s>` : d}</button>`);
        }
      }
      return `<div class="avail-month">
        <h3>${MONTHS[mo]} ${y}<small>${avail.loaded && !avail.error ? `${free} hari kosong` : ''}</small></h3>
        <div class="avail-grid" role="group" aria-label="${MONTHS[mo]} ${y}">
          ${DAYS.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join('')}
          ${cells.join('')}
        </div>
      </div>`;
    }

    function render() {
      const focused = document.activeElement?.dataset?.date;
      const months = [];
      for (let i = 0; i < perView; i++) months.push(new Date(view.getFullYear(), view.getMonth() + i, 1));
      monthsEl.innerHTML = months.map(monthGrid).join('');
      box.classList.toggle('is-loading', !avail.loaded);
      $('.avail-prev', box).disabled = view <= firstMonth;
      $('.avail-next', box).disabled = new Date(view.getFullYear(), view.getMonth() + perView, 1) > lastMonth;
      if (focused) $(`[data-date="${focused}"]`, monthsEl)?.focus();
      // live status
      box.classList.toggle('is-error', avail.error);
      if (!avail.loaded) statusEl.textContent = 'Memuat jadwal…';
      else if (avail.error) statusEl.textContent = 'Jadwal belum bisa dimuat. Tanyakan ke admin via WhatsApp.';
      else statusEl.textContent = `Langsung dari sistem · diperbarui ${avail.at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
    }

    monthsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-date]');
      if (!btn) return;
      const s = btn.dataset.date;
      if (picking === 'out' && canCheckout(s)) {
        setField(co, s);
        picking = 'in';
        const n = Math.round((parse(s) - parse(ci.value)) / 864e5);
        const go = document.createElement('button');
        go.type = 'button'; go.className = 'btn btn-primary btn-sm'; go.textContent = 'Lanjut isi formulir';
        go.addEventListener('click', () => {
          const target = form.elements.guests;
          target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
          setTimeout(() => target.focus({ preventScroll: true }), 400);
        });
        hint([`${longDate(ci.value)} → ${longDate(s)} · ${n} malam. `, go], 'ok');
      } else if (!booked(s)) {
        setField(co, '');
        setField(ci, s);
        picking = 'out';
        hint(`Check-in ${longDate(s)}. Sekarang klik tanggal check-out (sementara 1 malam).`);
      } else return;
      render();
    });

    $('.avail-prev', box).addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
    $('.avail-next', box).addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });

    // Dates typed in the form → show them on the calendar.
    [ci, co].forEach((input) => input.addEventListener('change', (e) => {
      if (!e.isTrusted) return;
      picking = ci.value && !co.value ? 'out' : 'in';
      if (input.value) { const d = parse(input.value); const m = new Date(d.getFullYear(), d.getMonth(), 1); if (m < view || m >= new Date(view.getFullYear(), view.getMonth() + perView, 1)) view = m < firstMonth ? firstMonth : m; }
      render();
    }));

    document.addEventListener('pz:avail', () => {
      render();
      if (ci.value && co.value && avail.clash(parse(ci.value), parse(co.value)) >= 0) {
        hint('Tanggal pilihan Anda baru saja dipesan orang lain. Silakan pilih tanggal lain.', 'warn');
        picking = 'in';
      }
    });

    // Two months side by side when there is room.
    const fit = () => { const n = box.clientWidth >= 620 ? 2 : 1; if (n !== perView) { perView = n; render(); } };
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(box); else fit();
    render();
  }

  /* ---------- YouTube: load the player only when clicked ---------- */
  $$('.yt[data-yt]').forEach((btn) => btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.yt)}?autoplay=1&rel=0&playsinline=1`;
    f.title = btn.dataset.title || 'Video villa';
    f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.className = 'yt-frame';
    btn.replaceWith(f);
    f.focus();
  }));
})();
