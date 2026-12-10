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
