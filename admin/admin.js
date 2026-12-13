/* =========================================================
   villapuncak_paz — admin panel (vanilla JS, no dependencies)
   ========================================================= */
(() => {
  'use strict';

  /* =================== helpers =================== */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const parseISO = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const fmtDate = (iso, opt = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) => (iso ? parseISO(iso).toLocaleDateString('id-ID', opt) : '');
  const fmtDateTime = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const addDaysISO = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
  const waNumber = (p) => String(p || '').replace(/\D/g, '').replace(/^0/, '62');
  const waPretty = (n) => waNumber(n).replace(/^62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3');
  const cap = (s) => (s === 'dp-masuk' ? 'DP masuk' : s.charAt(0).toUpperCase() + s.slice(1));
  const rupiah = (n) => `Rp${Math.round(Number(n) || 0).toLocaleString('id-ID')}`;
  /** Needs the admin's attention: a survey request to answer or a DP proof to check. */
  const isOpen = (b) => b.status === 'baru' || b.status === 'dp-masuk';

  /** h('div.cls#id', {attrs / onEvent}, ...children) — tiny DOM builder */
  function h(tag, attrs, ...kids) {
    const [, name, rest = ''] = tag.match(/^([a-z0-9]+)(.*)$/i);
    const el = document.createElement(name);
    rest.replace(/([.#])([\w-]+)/g, (_, t, v) => (t === '.' ? el.classList.add(v) : (el.id = v)));
    if (attrs != null && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'value') el.value = v;
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false && kid !== '') el.append(kid instanceof Node ? kid : String(kid));
    return el;
  }
  const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
  const IC = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    bed: '<path d="M2 18V6M2 14h20v4M22 14v-3a3 3 0 0 0-3-3h-8v6M6 11a1.5 1.5 0 1 0 0-.01"/>',
    img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    up: '<path d="m18 15-6-6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    chev: '<path d="m9 18 6-6-6-6"/>', trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    wa: '<path d="M3 21l1.6-4.6A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 10c.5 2 2 3.5 4 4l1.2-1.2 2 .8v1.6c-4 .5-8.5-4-8-8h1.6l.8 2z"/>',
    ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  };
  const iconFac = (name) => svg(state.meta.iconSvg?.[name] || IC.info);

  let toastTimer;
  function toast(msg, error = false) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (error ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast'; }, error ? 5000 : 3000);
  }

  async function api(path, { method = 'GET', body, raw, type } = {}) {
    let res;
    try {
      res = await fetch(path, {
        method,
        credentials: 'same-origin',
        headers: { 'x-pz-admin': '1', ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(raw && { 'Content-Type': type }) },
        body: raw || (body !== undefined ? JSON.stringify(body) : undefined),
      });
    } catch { throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.'); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== '/api/auth') { showLogin(); throw new Error(data.error || 'Sesi berakhir, silakan login lagi.'); }
    if (!res.ok) throw new Error(data.error || `Gagal (${res.status})`);
    return data;
  }

  /* =================== state =================== */
  const state = {
    content: null, saved: '', meta: {}, bookings: [], statuses: [],
    tab: 'ringkasan', filter: { status: 'semua', q: '', sort: 'baru' }, kontenTab: 'hero',
  };
  const dirty = () => Boolean(state.content) && JSON.stringify(state.content) !== state.saved;

  function updateSaveState() {
    const el = $('#save-state');
    const storage = state.meta.storage;
    if (storage === 'none') { el.className = 'save-state warn'; el.textContent = 'Database belum terhubung'; }
    else if (dirty()) { el.className = 'save-state dirty'; el.textContent = 'Belum disimpan'; }
    else if (storage === 'local') { el.className = 'save-state local'; el.textContent = 'Tersimpan (mode uji)'; el.title = 'Berjalan di komputer lokal. Data disimpan di folder .data'; }
    else { el.className = 'save-state ok'; el.textContent = 'Semua tersimpan'; }
  }
  function markDirty() {
    $('#savebar').hidden = !dirty();
    updateSaveState();
  }

  async function saveContent() {
    try {
      const res = await api('/api/content', { method: 'PUT', body: state.content });
      state.content = res.content;
      state.saved = JSON.stringify(res.content);
      markDirty();
      toast('Tersimpan ✓ Website diperbarui dalam ±30 detik.');
      return true;
    } catch (err) { toast(err.message, true); return false; }
  }

  /* =================== navigation =================== */
  const NAV = [
    { group: 'Kelola' },
    { tab: 'ringkasan', label: 'Ringkasan', icon: IC.home, sub: 'Gambaran singkat reservasi dan hal yang perlu dikerjakan.' },
    { tab: 'reservasi', label: 'Reservasi', icon: IC.cal, sub: 'Permintaan menginap yang masuk dari form website.', badge: true },
    { group: 'Isi website' },
    { tab: 'villa', label: 'Daftar Villa', icon: IC.bed, sub: 'Nama, area, kamar, kapasitas, fasilitas, dan foto setiap villa.' },
    { tab: 'konten', label: 'Teks & Konten', icon: IC.text, sub: 'Tulisan, fasilitas, lokasi, dan tanya-jawab di website.' },
    { tab: 'pengaturan', label: 'Kontak & Pengaturan', icon: IC.gear, sub: 'Nomor WhatsApp, alamat, jam check-in, dan tampilan di Google.' },
    { group: 'Bantuan' },
    { tab: 'panduan', label: 'Panduan', icon: IC.help, sub: 'Cara memakai admin panel, langkah demi langkah.' },
  ];
  const TAB = Object.fromEntries(NAV.filter((n) => n.tab).map((n) => [n.tab, n]));

  function buildNav() {
    $('#side-nav').replaceChildren(...NAV.map((n) => (n.group
      ? h('div.nav-group', n.group)
      : h('a', { href: `#${n.tab}`, 'data-tab': n.tab }, svg(n.icon), n.label, n.badge && h('b.badge', { 'data-badge': '' })))));
    const short = { ringkasan: 'Ringkasan', reservasi: 'Reservasi', villa: 'Villa', konten: 'Konten' };
    $('#bottom-nav').replaceChildren(
      ...Object.entries(short).map(([t, label]) => h('a', { href: `#${t}`, 'data-tab': t }, svg(TAB[t].icon), label, TAB[t].badge && h('b.badge', { 'data-badge': '' }))),
      h('button', { type: 'button', onclick: () => document.body.classList.add('menu-open') }, svg(IC.menu), 'Lainnya'),
    );
  }

  function route() {
    let tab = location.hash.slice(1);
    if (tab === 'dashboard') tab = 'ringkasan';
    state.tab = TAB[tab] ? tab : 'ringkasan';
    $$('[data-tab]').forEach((a) => a.classList.toggle('active', a.dataset.tab === state.tab));
    $('#page-title').textContent = TAB[state.tab].label;
    $('#page-sub').textContent = TAB[state.tab].sub;
    document.title = `${TAB[state.tab].label} — Admin villapuncak_paz`;
    document.body.classList.remove('menu-open');
    render(true);
  }
  function render(toTop = false) {
    const y = window.scrollY;
    $('#view').replaceChildren(...[VIEWS[state.tab]()].flat().filter(Boolean));
    window.scrollTo(0, toTop ? 0 : y);
  }
  window.addEventListener('hashchange', route);
  $('#menu-btn').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  document.addEventListener('click', (e) => {
    if (document.body.classList.contains('menu-open') && !e.target.closest('.side') && !e.target.closest('#menu-btn') && !e.target.closest('.bottom-nav')) document.body.classList.remove('menu-open');
  });
  const go = (tab) => { if (location.hash === `#${tab}`) route(); else location.hash = tab; };

  /* =================== login =================== */
  function showLogin() {
    $('#app').hidden = true;
    $('#login').hidden = false;
    closeDrawer();
    setTimeout(() => $('#login-form').password.focus(), 0);
  }
  $('#pw-toggle').addEventListener('click', () => {
    const i = $('#login-form').password;
    const show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    $('#pw-toggle').textContent = show ? 'Sembunyi' : 'Lihat';
  });
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Memeriksa…';
    $('#login-error').textContent = '';
    try {
      await api('/api/auth', { method: 'POST', body: { password: e.target.password.value } });
      e.target.reset();
      await start();
    } catch (err) { $('#login-error').textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = 'Masuk'; }
  });
  const logout = (all) => async () => {
    if (all && !confirm('Keluar dari semua perangkat? Semua HP/laptop yang sedang login admin harus login ulang.')) return;
    if (dirty() && !confirm('Ada perubahan yang belum disimpan. Tetap keluar?')) return;
    try { await api(`/api/auth${all ? '?all=1' : ''}`, { method: 'DELETE' }); }
    catch (err) { if (all) return toast(err.message, true); }
    state.content = null;
    $('#savebar').hidden = true;
    showLogin();
  };
  $('#logout').addEventListener('click', logout(false));
  $('#logout-all').addEventListener('click', logout(true));

  async function start() {
    const [c, b] = await Promise.all([api('/api/content'), api('/api/bookings')]);
    state.content = c.content;
    state.saved = JSON.stringify(c.content);
    state.meta = c.meta;
    state.bookings = b.bookings;
    state.statuses = b.statuses;
    $('#login').hidden = true;
    $('#app').hidden = false;
    const notes = [];
    if (c.meta.storage === 'none') notes.push('<b>Database belum terhubung.</b> Perubahan dan reservasi belum bisa disimpan. Di Vercel: Storage → hubungkan Upstash Redis → Redeploy.');
    if (c.meta.weakPassword) notes.push('<b>Password admin terlalu pendek.</b> Ganti ADMIN_PASSWORD di Vercel → Settings → Environment Variables dengan minimal 12 karakter acak, lalu Redeploy.');
    if (!c.meta.uploads) notes.push('<b>Upload foto belum aktif.</b> Di Vercel: Storage → hubungkan Blob → Redeploy. Sementara itu, gunakan "pakai link gambar".');
    $('#notice').hidden = !notes.length;
    $('#notice').innerHTML = notes.map((n) => `<div>${n}</div>`).join('');
    buildNav();
    updateBadge();
    markDirty();
    route();
  }

  /* =================== save bar & drawer =================== */
  $('#save').addEventListener('click', async () => {
    const btn = $('#save');
    btn.disabled = true; btn.textContent = 'Menyimpan…';
    if (await saveContent()) render();
    btn.disabled = false; btn.textContent = 'Simpan';
  });
  $('#discard').addEventListener('click', () => {
    if (!confirm('Batalkan semua perubahan yang belum disimpan?')) return;
    state.content = JSON.parse(state.saved);
    markDirty();
    render();
    toast('Perubahan dibatalkan.');
  });
  window.addEventListener('beforeunload', (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

  let drawerSave = null;
  function openDrawer(title, body, onSave) {
    $('#drawer-title').textContent = title;
    $('#drawer-body').replaceChildren(...[body].flat().filter(Boolean));
    $('#drawer-body').scrollTop = 0;
    drawerSave = onSave;
    $('#drawer').hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('#drawer-body input:not([type=file]), #drawer-body textarea')?.focus(), 60);
  }
  function closeDrawer() {
    $('#drawer').hidden = true;
    document.body.style.overflow = '';
    drawerSave = null;
  }
  $('#drawer').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeDrawer(); });
  $('#drawer-save').addEventListener('click', async () => {
    const btn = $('#drawer-save');
    btn.disabled = true; btn.textContent = 'Menyimpan…';
    const ok = drawerSave ? await drawerSave() : true;
    btn.disabled = false; btn.textContent = 'Simpan';
    if (ok) closeDrawer();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#drawer').hidden) closeDrawer();
    document.body.classList.remove('menu-open');
  });

  /* =================== image upload =================== */
  async function compress(file, maxSide = 2000) {
    if (file.type && !file.type.startsWith('image/')) throw new Error(`${file.name}: bukan file foto.`);
    let bmp;
    try { bmp = await createImageBitmap(file); }
    catch { throw new Error(/heic|heif/i.test(file.type + file.name) ? 'Format HEIC (iPhone) tidak bisa dibaca browser ini. Ubah ke JPG atau unggah dari HP.' : `${file.name}: file foto rusak atau formatnya tidak didukung.`); }
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    let blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.82));
    if (!blob || blob.type !== 'image/webp') blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
    return blob;
  }
  async function upload(file) {
    const blob = await compress(file);
    const { url } = await api('/api/upload', { method: 'POST', raw: blob, type: blob.type });
    return url;
  }
  function pickFiles(multiple, cb) {
    const input = h('input', { type: 'file', accept: 'image/*', multiple });
    input.addEventListener('change', () => cb([...input.files]));
    input.click();
  }
  const thumbUrl = (src) => (/images\.unsplash\.com/.test(src) ? `${src.split('?')[0]}?auto=format&fit=crop&w=400&q=60` : src);

  /* =================== form fields =================== */
  /**
   * def: { k, label, type, help, full, placeholder, max, ideal, rows, options, inputType, onChange }
   * Binds directly to obj[def.k].
   */
  function field(def, obj) {
    const set = (v) => { obj[def.k] = v; markDirty(); def.onChange?.(v); };
    const wrapCls = `div.fld${def.full ? '.full' : ''}`;
    const counter = def.ideal ? h('span.counter') : null;
    const updCounter = () => {
      if (!counter) return;
      const n = String(obj[def.k] || '').length;
      counter.textContent = `${n} / ${def.ideal} karakter${n > def.ideal ? ' — terlalu panjang' : ''}`;
      counter.classList.toggle('over', n > def.ideal);
    };
    const wrap = (control) => { updCounter(); return h(`label.${wrapCls.slice(4)}`, h('span', def.label), control, counter, def.help && h('small', def.help)); };

    switch (def.type) {
      case 'textarea':
        return wrap(h('textarea', { rows: def.rows || 4, value: obj[def.k] ?? '', placeholder: def.placeholder, maxLength: def.max, oninput: (e) => { set(e.target.value); updCounter(); } }));
      case 'number':
        return wrap(h('input', { type: 'number', inputMode: 'numeric', min: def.min ?? 0, value: obj[def.k] ?? 0, oninput: (e) => set(Number(e.target.value)) }));
      case 'optnum': // empty = not known yet (null)
        return wrap(h('input', { type: 'number', inputMode: 'numeric', min: 1, value: obj[def.k] ?? '', placeholder: def.placeholder || 'Belum ada',
          oninput: (e) => set(e.target.value === '' ? null : Math.max(1, Math.round(Number(e.target.value)) || 1)) }));
      case 'money': {
        const fmt = () => (Number(obj[def.k]) || 0).toLocaleString('id-ID');
        return wrap(h('div.money', h('input', { inputMode: 'numeric', value: fmt(),
          oninput: (e) => set(Number(e.target.value.replace(/\D/g, '')) || 0),
          onblur: (e) => { e.target.value = fmt(); } })));
      }
      case 'optmoney': { // empty = not set (null)
        const fmt = () => (obj[def.k] ? Number(obj[def.k]).toLocaleString('id-ID') : '');
        return wrap(h('div.money', h('input', { inputMode: 'numeric', value: fmt(), placeholder: def.placeholder || 'Belum diisi',
          oninput: (e) => { const n = Number(e.target.value.replace(/\D/g, '')); set(n > 0 ? n : null); },
          onblur: (e) => { e.target.value = fmt(); } })));
      }
      case 'select':
        return wrap(h('select', { onchange: (e) => set(e.target.value) }, def.options.map(([v, t]) => h('option', { value: v, selected: obj[def.k] === v }, t))));
      case 'checkbox':
        return h(`label.fld.check${def.full ? '.full' : ''}`,
          h('input', { type: 'checkbox', checked: Boolean(obj[def.k]), onchange: (e) => set(e.target.checked) }),
          h('div', h('b', def.label), def.help && h('small', def.help)));
      case 'image': return imageField(def, obj, set);
      default:
        return wrap(h('input', { type: def.inputType || 'text', value: obj[def.k] ?? '', placeholder: def.placeholder, maxLength: def.max,
          oninput: (e) => { set(e.target.value); updCounter(); } }));
    }
  }

  function imageField(def, obj, set) {
    const thumb = h('div.thumb', svg(IC.img));
    const upBtn = h('button.btn.sm.gold', { type: 'button' });
    const urlIn = h('input.input', { placeholder: 'https://…', value: obj[def.k] || '' });
    const urlRow = h('div.url', urlIn, h('button.btn.sm', { type: 'button', onclick: () => {
      const v = urlIn.value.trim();
      if (v && !/^https?:\/\//.test(v) && !v.startsWith('/uploads/')) return toast('Link harus diawali https://', true);
      set(v); show(); toast('Foto diganti. Jangan lupa klik Simpan.');
    } }, 'Pakai'));
    urlRow.hidden = true;
    const show = () => {
      const v = obj[def.k];
      thumb.style.backgroundImage = v ? `url("${thumbUrl(v)}")` : '';
      thumb.classList.toggle('has', Boolean(v));
      upBtn.replaceChildren(svg(IC.upload), v ? 'Ganti foto' : 'Unggah foto');
    };
    upBtn.addEventListener('click', () => pickFiles(false, async ([f]) => {
      if (!f) return;
      upBtn.disabled = true; upBtn.replaceChildren('Mengunggah…');
      try { const u = await upload(f); urlIn.value = u; set(u); toast('Foto diunggah. Jangan lupa klik Simpan.'); }
      catch (err) { toast(err.message, true); }
      finally { upBtn.disabled = false; show(); }
    }));
    show();
    return h('div.fld.full', h('span', def.label),
      h('div.imgf', thumb, h('div.ctl',
        h('div.row', upBtn),
        h('button.link', { type: 'button', onclick: () => { urlRow.hidden = !urlRow.hidden; if (!urlRow.hidden) urlIn.focus(); } }, 'atau pakai link gambar'),
        urlRow,
        h('small.help', def.help || 'JPG/PNG/WebP. Otomatis diperkecil agar website tetap cepat.'))));
  }

  const grid = (...kids) => h('div.grid', ...kids);
  const label = (text) => h('div.section-label', text);
  const tip = (text, warn = false) => h(`div.tip${warn ? '.warn' : ''}`, svg(IC.info), h('div', { html: text }));
  const card = ({ title, desc, acts }, ...body) => h('section.card',
    h('div.card-head', h('div', h('h2', title), desc && h('p', desc)), acts && h('div.acts', acts)), ...body);
  const viewLink = (anchor, text = 'Lihat di website') => h('a.view-link', { href: `/#${anchor}`, target: '_blank', rel: 'noopener' }, `${text} ↗`);
  const move = (arr, i, d) => { [arr[i], arr[i + d]] = [arr[i + d], arr[i]]; markDirty(); };

  /** Inline editable rows — for short lists (stats, distances, points, facilities). */
  function rowsEditor({ arr, cols, template, blank, addLabel, max = 50, min = 0, prefix, noun = 'baris' }) {
    const wrap = h('div.rows');
    const draw = () => {
      wrap.replaceChildren(
        ...arr.map((item, i) => {
          const pre = prefix ? prefix(item) : null;
          const fields = cols.map((c) => field({ ...c, onChange: () => { if (pre && c.k === 'icon') pre.replaceChildren(iconFac(item.icon)); } }, item));
          return h('div.rowi', pre, h('div.cols', { style: `grid-template-columns:${template}` }, fields),
            h('div.tools',
              h('button.icon-btn', { type: 'button', title: 'Pindah ke atas', disabled: i === 0, onclick: () => { move(arr, i, -1); draw(); } }, svg(IC.up)),
              h('button.icon-btn', { type: 'button', title: 'Pindah ke bawah', disabled: i === arr.length - 1, onclick: () => { move(arr, i, 1); draw(); } }, svg(IC.down)),
              h('button.icon-btn.danger', { type: 'button', title: 'Hapus', onclick: () => {
                if (arr.length <= min) return toast(`Minimal ${min} ${noun}.`, true);
                arr.splice(i, 1); markDirty(); draw();
              } }, svg(IC.trash))));
        }),
        arr.length < max
          ? h('button.btn.sm', { type: 'button', style: 'justify-self:start', onclick: () => { arr.push(structuredClone(blank)); markDirty(); draw(); $$('input', wrap).at(-cols.length)?.focus(); } }, svg(IC.plus), addLabel)
          : h('p.help', `Sudah mencapai batas maksimal (${max} ${noun}).`));
    };
    draw();
    return wrap;
  }

  /* =================== bookings helpers =================== */
  const STATUS_INFO = {
    baru: 'Minta survey atau bertanya dari website, belum bayar. Tanggal BELUM dicoret di kalender.',
    'dp-masuk': 'Tamu sudah bayar DP via QRIS dan mengunggah bukti. Tanggal dikunci sementara (lama kunci diatur di Kontak & Pengaturan). Cek bukti transfer, lalu konfirmasi (atau batalkan bila tidak valid). Bila tidak dikonfirmasi tepat waktu, tanggal terbuka lagi.',
    dikonfirmasi: 'Villa tersedia dan tamu sudah setuju. Tanggal dicoret di kalender website.',
    lunas: 'Tamu sudah membayar (DP/pelunasan). Tanggal tetap dicoret.',
    selesai: 'Tamu sudah check-out.',
    batal: 'Dibatalkan atau tidak jadi. Tanggal kembali kosong di kalender.',
  };
  const NEXT = {
    baru: ['dikonfirmasi', 'Konfirmasi pesanan'],
    'dp-masuk': ['dikonfirmasi', 'Bukti DP valid, konfirmasi'],
    dikonfirmasi: ['lunas', 'Tandai sudah bayar'],
    lunas: ['selesai', 'Tandai selesai'],
  };
  const legend = () => h('div.legend', Object.entries(STATUS_INFO).map(([s, t]) => h('div', h(`span.st.st-${s}`, cap(s)), t)));

  function updateBadge() {
    const n = state.bookings.filter(isOpen).length;
    $$('[data-badge]').forEach((el) => { el.hidden = !n; el.textContent = n; });
  }
  async function patchBooking(b, patch, msg) {
    try {
      const res = await api('/api/bookings', { method: 'PATCH', body: { id: b.id, ...patch } });
      Object.assign(b, res.booking);
      updateBadge();
      toast(msg || 'Reservasi diperbarui.');
      return true;
    } catch (err) { toast(err.message, true); return false; }
  }
  const villaOf = (b) => b.villaName || b.roomName || '-';
  /** WhatsApp link to the guest — only when a phone number is known (the website form does not ask for it). */
  function guestWa(b) {
    if (!b.phone) return null;
    const msg = `Halo ${b.name}, terima kasih sudah menghubungi ${state.content.settings.siteName}.\n\nVilla: ${villaOf(b)}\nCheck-in: ${fmtDate(b.checkin)}\nCheck-out: ${fmtDate(b.checkout)} (${b.nights} malam)\nTamu: ${b.guests} orang\n\n`;
    return `https://wa.me/${waNumber(b.phone)}?text=${encodeURIComponent(msg)}`;
  }
  /** Proofs are private files: the admin opens them through the server, never by their raw URL. */
  const proofSrc = (url) => `/api/payment-proof?u=${encodeURIComponent(url)}`;
  /** How long a website DP still holds its dates (until the admin confirms it). */
  function holdNote(b) {
    if (!b.holdUntil) return null;
    const left = new Date(b.holdUntil) - Date.now();
    if (left <= 0) return h('small.hold.is-over', 'Waktu kunci habis: tanggal sudah terbuka lagi di kalender. Konfirmasi bila DP valid (selama tanggalnya belum dipesan orang lain).');
    const hrs = Math.floor(left / 3600e3), min = Math.ceil((left % 3600e3) / 60e3);
    return h('small.hold', `Tanggal dikunci ${hrs ? `${hrs} jam ` : ''}${min} menit lagi. Konfirmasi sebelum waktunya habis.`);
  }
  function bookingCard(b) {
    const next = NEXT[b.status];
    const wa = guestWa(b);
    return h(`article.bk${isOpen(b) ? '.is-baru' : ''}`,
      h('div.bk-head',
        h('div.who', h('b', b.name), h(`span.st.st-${b.status}`, cap(b.status)), b.source === 'admin' && h('span.src', 'dicatat admin'),
          b.type === 'survey' && h('span.src.kind', 'minta survey'), b.type === 'dp' && h('span.src.kind.dp', 'DP via QRIS'), h('br'),
          wa && h('a', { href: wa, target: '_blank', rel: 'noopener', title: 'Chat via WhatsApp' }, waPretty(b.phone))),
        // The code the guest saw after booking (and may quote on WhatsApp).
        h('div.amt', h('code', { title: 'Kode booking yang dilihat tamu' }, `#${b.id.slice(0, 8).toUpperCase()}`), h('small', `Masuk ${fmtDateTime(b.createdAt)}`))),
      h('div.bk-info',
        h('div', h('span', 'Villa'), h('select.input.bk-villa', { 'aria-label': 'Villa untuk reservasi ini', onchange: async (e) => {
          const prev = b.villaId || '';
          if (!(await patchBooking(b, { villa: e.target.value }, 'Villa diperbarui.'))) e.target.value = prev;
          render();
        } }, h('option', { value: '', selected: !b.villaId }, 'Belum dipilih (minta rekomendasi)'),
        state.content.villas.map((v) => h('option', { value: v.id, selected: b.villaId === v.id }, v.name)))),
        h('div', h('span', 'Tanggal menginap'), h('b', `${fmtDate(b.checkin, { day: 'numeric', month: 'short' })} → ${fmtDate(b.checkout, { day: 'numeric', month: 'short', year: 'numeric' })} · ${b.nights} malam`)),
        h('div', h('span', 'Jumlah tamu'), h('b', `${b.guests} orang`))),
      b.type === 'dp' && h('div.bk-pay',
        b.proofUrl && h('a.proof', { href: proofSrc(b.proofUrl), target: '_blank', rel: 'noopener', title: 'Buka bukti transfer' }, h('img', { src: proofSrc(b.proofUrl), alt: 'Bukti transfer DP', loading: 'lazy' })),
        h('div',
          h('b', b.dpAmount ? `DP ${rupiah(b.dpAmount)}` : 'DP (nominal dari chat WhatsApp)'),
          b.total && h('small', `Total ${rupiah(b.total)} · DP ${b.dpPercent || 50}%`),
          b.proofUrl && h('a', { href: proofSrc(b.proofUrl), target: '_blank', rel: 'noopener' }, 'Lihat bukti transfer ↗'),
          b.status === 'dp-masuk' && holdNote(b),
          b.status === 'dp-masuk' && h('small.help', 'Cocokkan nominal dan nama di bukti dengan mutasi QRIS Anda sebelum konfirmasi.'))),
      b.type === 'survey' && h('div.bk-note', h('b', 'Minta survey: '), b.surveyDate ? `rencana survey ${fmtDate(b.surveyDate, { weekday: 'long', day: 'numeric', month: 'long' })}. ` : 'jadwal survey belum ditentukan. ', 'Tanggal belum dikunci sampai DP dibayar.'),
      b.notes && h('div.bk-note', h('b', 'Pesan tamu: '), b.notes),
      h('div.bk-act',
        wa && h('a.btn.sm.wa', { href: wa, target: '_blank', rel: 'noopener' }, svg(IC.wa), 'Balas via WhatsApp'),
        next && h('button.btn.sm.green', { onclick: async () => {
          if (next[0] === 'dikonfirmasi' && !b.villaId) return toast('Pilih villanya dulu agar tanggal bisa dicoret di kalender.', true);
          if (await patchBooking(b, { status: next[0] }, next[0] === 'dikonfirmasi' ? 'Dikonfirmasi. Tanggal dicoret di kalender website.' : `Status: ${cap(next[0])}`)) render();
        } }, svg(IC.check), next[1]),
        h('span.spacer'),
        h('label', 'Status',
          h('select', { 'aria-label': 'Ubah status', onchange: async (e) => { if (await patchBooking(b, { status: e.target.value }, `Status: ${cap(e.target.value)}`)) render(); } },
            state.statuses.map((s) => h('option', { value: s, selected: b.status === s }, cap(s))))),
        h('button.icon-btn.danger', { title: 'Hapus reservasi', onclick: async () => {
          if (!confirm(`Hapus reservasi atas nama ${b.name}? Data tidak bisa dikembalikan.`)) return;
          try {
            await api(`/api/bookings?id=${encodeURIComponent(b.id)}`, { method: 'DELETE' });
            state.bookings = state.bookings.filter((x) => x !== b);
            updateBadge(); render(); toast('Reservasi dihapus.');
          } catch (err) { toast(err.message, true); }
        } }, svg(IC.trash))),
      h('div.bk-internal',
        h('span.help', 'Catatan internal (hanya terlihat admin)'),
        h('textarea.input', { rows: 2, placeholder: 'Mis. DP sudah transfer 12 Des, minta extra bed…', value: b.adminNote || '',
          onchange: (e) => patchBooking(b, { adminNote: e.target.value }, 'Catatan disimpan.') })));
  }
  /** "Tutup tanggal": record a stay booked outside the website so the calendar strikes it out. */
  function openManualBooking() {
    const t = todayISO();
    const m = { villa: '', checkin: t, checkout: addDaysISO(t, 1), name: 'Pesanan luar website', guests: 1, phone: '', status: 'dikonfirmasi', adminNote: '' };
    const villaSel = h('select', { onchange: (e) => { m.villa = e.target.value; } },
      h('option', { value: '' }, '— Pilih villa —'), state.content.villas.map((v) => h('option', { value: v.id }, v.name)));
    const ci = h('input', { type: 'date', value: m.checkin, min: t, onchange: (e) => { m.checkin = e.target.value; if (co.value <= m.checkin) { co.value = m.checkout = addDaysISO(m.checkin, 1); } co.min = addDaysISO(m.checkin, 1); } });
    const co = h('input', { type: 'date', value: m.checkout, min: addDaysISO(t, 1), onchange: (e) => { m.checkout = e.target.value; } });
    const fld = (labelText, control, help) => h('label.fld', h('span', labelText), control, help && h('small', help));
    const body = grid(
      tip('Untuk pesanan lewat WhatsApp langsung, telepon, atau platform lain. Tanggal yang ditutup langsung <b>dicoret</b> di kalender halaman villa.'),
      h('label.fld.full', h('span', 'Villa'), villaSel),
      fld('Check-in', ci),
      fld('Check-out', co, 'Hari check-out tetap bisa dipakai tamu berikutnya untuk check-in.'),
      field({ k: 'name', label: 'Nama tamu / keterangan', full: true, max: 80 }, m),
      field({ k: 'phone', label: 'WhatsApp tamu (opsional)', inputType: 'tel', placeholder: '08…' }, m),
      field({ k: 'guests', label: 'Jumlah tamu', type: 'number', min: 1 }, m),
      field({ k: 'status', label: 'Status', type: 'select', options: [['dikonfirmasi', 'Dikonfirmasi'], ['lunas', 'Lunas']], full: true }, m),
      field({ k: 'adminNote', label: 'Catatan internal (opsional)', type: 'textarea', rows: 2, full: true }, m),
    );
    openDrawer('Tutup tanggal / tambah pesanan', body, async () => {
      if (!m.villa) { toast('Pilih villa dulu.', true); return false; }
      if (!m.checkin || !m.checkout || m.checkout <= m.checkin) { toast('Check-out harus setelah check-in.', true); return false; }
      try {
        const res = await api('/api/bookings', { method: 'POST', body: { manual: true, villa: m.villa, checkin: m.checkin, checkout: m.checkout, name: m.name.trim() || 'Pesanan luar website', phone: m.phone, guests: m.guests, status: m.status, adminNote: m.adminNote } });
        state.bookings.unshift(res.booking);
        updateBadge(); render();
        toast('Tanggal ditutup. Kalender website langsung ikut berubah.');
        return true;
      } catch (err) { toast(err.message, true); return false; }
    });
  }

  function exportCsv(list) {
    const cols = [['createdAt', 'Masuk'], ['status', 'Status'], ['name', 'Nama'], ['phone', 'WhatsApp'], ['villa', 'Villa'], ['checkin', 'Check-in'], ['checkout', 'Check-out'], ['nights', 'Malam'], ['guests', 'Tamu'], ['notes', 'Catatan tamu'], ['type', 'Jenis'], ['surveyDate', 'Rencana survey'], ['dpAmount', 'DP (Rp)'], ['proofUrl', 'Bukti transfer'], ['adminNote', 'Catatan internal']];
    // A leading = + - @ (or tab/CR) would run as a formula in Excel: prefix it with ' so it stays text.
    const q = (v) => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, (c) => `'${c}`).replace(/"/g, '""')}"`;
    const csv = [cols.map((c) => q(c[1])).join(','), ...list.map((b) => cols.map(([k]) => q(k === 'villa' ? villaOf(b) : b[k])).join(','))].join('\n');
    const a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })), download: `reservasi-villa-${todayISO()}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* =================== villa editor (drawer) =================== */
  const isIllustration = (src) => /images\.unsplash\.com/.test(src || '');
  /** All photos of a villa in one place: pick or drop many at once, uploads run in parallel.
   *  The first photo is the cover (villa.image); the rest are the gallery. */
  const MAX_PHOTOS = 40;
  function photosEditor(villa) {
    let list = [villa.image && { src: villa.image, alt: villa.imageAlt || '' }, ...(villa.gallery || [])].filter(Boolean);
    const pending = []; // { id, name, status: 'antre' | 'unggah' | 'gagal', error }
    const commit = () => {
      villa.image = list[0]?.src || '';
      villa.imageAlt = list[0]?.alt || '';
      villa.gallery = list.slice(1);
      markDirty();
    };
    const wrap = h('div.fld.full.photos');
    const busy = () => pending.some((p) => p.status !== 'gagal');

    async function addFiles(files) {
      files = files.filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
      const room = MAX_PHOTOS - list.length - pending.filter((p) => p.status !== 'gagal').length;
      if (!files.length) return toast('Pilih file foto (JPG, PNG, atau WebP).', true);
      if (room <= 0) return toast(`Maksimal ${MAX_PHOTOS} foto per villa.`, true);
      if (files.length > room) toast(`Hanya ${room} foto pertama yang diunggah (maks ${MAX_PHOTOS} foto per villa).`, true);
      const jobs = files.slice(0, room).map((file, i) => ({ id: `${Date.now()}-${i}`, name: file.name, file, status: 'antre' }));
      pending.push(...jobs);
      draw();
      let ok = 0;
      const queue = [...jobs];
      const worker = async () => {
        for (let job = queue.shift(); job; job = queue.shift()) {
          job.status = 'unggah'; draw();
          try {
            const src = await upload(job.file);
            list.push({ src, alt: '' }); commit(); ok++;
            pending.splice(pending.indexOf(job), 1);
          } catch (err) { job.status = 'gagal'; job.error = err.message; }
          draw();
        }
      };
      await Promise.all([worker(), worker(), worker()]); // 3 uploads at a time
      const failed = jobs.filter((j) => j.status === 'gagal').length;
      if (ok) toast(`${ok} foto berhasil diunggah${failed ? `, ${failed} gagal` : ''}. Klik Simpan agar tampil di website.`, Boolean(failed));
      else if (failed) toast(`${failed} foto gagal diunggah. Lihat keterangan di kotak merah.`, true);
    }

    const draw = () => {
      const total = list.length;
      const uploading = pending.filter((p) => p.status !== 'gagal').length;
      const pickBtn = h('button.btn.gold', { type: 'button', disabled: total + uploading >= MAX_PHOTOS, onclick: () => pickFiles(true, addFiles) },
        svg(IC.upload), uploading ? `Mengunggah… (${uploading} tersisa)` : 'Pilih foto (bisa banyak sekaligus)');
      const drop = h('div.dropzone', pickBtn,
        h('p', 'atau seret & lepas banyak foto ke kotak ini'),
        h('small', `JPG, PNG, atau WebP · ${total}/${MAX_PHOTOS} foto · otomatis diperkecil agar website cepat`));
      ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
      ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
      drop.addEventListener('drop', (e) => addFiles([...(e.dataTransfer?.files || [])]));

      const cells = list.map((p, i) => h(`div.gal-cell${i === 0 ? '.is-cover' : ''}`,
        h('div.gal-ph', { style: `background-image:url("${thumbUrl(p.src)}")` },
          h('span.pos', i === 0 ? '★ Sampul' : `#${i + 1}`),
          isIllustration(p.src) && h('span.tg', 'Ilustrasi')),
        h('input.input', { value: p.alt, placeholder: 'Keterangan, mis. Kolam renang', maxLength: 160, 'aria-label': `Keterangan foto ${i + 1}`,
          oninput: (e) => { p.alt = e.target.value; commit(); } }),
        h('div.gal-acts',
          h('button.icon-btn', { type: 'button', title: 'Geser ke kiri', disabled: i === 0, onclick: () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; commit(); draw(); } }, svg(IC.left)),
          h('button.icon-btn', { type: 'button', title: 'Geser ke kanan', disabled: i === total - 1, onclick: () => { [list[i + 1], list[i]] = [list[i], list[i + 1]]; commit(); draw(); } }, svg(IC.right)),
          h('button.icon-btn', { type: 'button', title: 'Jadikan sampul', disabled: i === 0, onclick: () => { list.unshift(...list.splice(i, 1)); commit(); draw(); } }, '★'),
          h('button.icon-btn.danger', { type: 'button', title: 'Hapus foto', onclick: () => { list.splice(i, 1); commit(); draw(); } }, svg(IC.trash)))));
      const waits = pending.map((p) => h(`div.gal-cell.pending${p.status === 'gagal' ? '.failed' : ''}`,
        h('div.gal-ph', p.status === 'gagal' ? h('span.err', p.error || 'Gagal') : h('span.spin', p.status === 'unggah' ? 'Mengunggah…' : 'Antre…')),
        h('small.name', p.name),
        p.status === 'gagal' && h('button.btn.sm', { type: 'button', onclick: () => { pending.splice(pending.indexOf(p), 1); draw(); } }, 'Tutup')));

      wrap.replaceChildren(
        h('span', `Foto villa (${total}/${MAX_PHOTOS})`),
        drop,
        total || pending.length ? h('div.gal-admin', cells, waits) : null,
        h('small', 'Foto pertama (★ Sampul) tampil di kartu daftar villa. Semua foto tampil di halaman villa dan bisa diperbesar. Tombol ★ menjadikan foto sebagai sampul.'),
        h('button.link', { type: 'button', onclick: () => {
          const v = (prompt('Tempel link gambar (https://…)') || '').trim();
          if (!v) return;
          if (!/^https?:\/\//.test(v)) return toast('Link harus diawali https://', true);
          if (list.length >= MAX_PHOTOS) return toast(`Maksimal ${MAX_PHOTOS} foto per villa.`, true);
          list.push({ src: v, alt: '' }); commit(); draw();
        } }, '+ tambah foto dari link gambar'));
    };
    draw();
    wrap.isBusy = busy;
    return wrap;
  }

  /** Videos: YouTube / Instagram / TikTok link, or a video file uploaded straight to Vercel Blob. */
  let blobClient;
  async function uploadVideo(file, onProgress) {
    if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) throw new Error(`${file.name}: format video harus MP4, WebM, atau MOV.`);
    if (file.size > 300 * 1024 * 1024) throw new Error('Video terlalu besar (maks 300 MB). Unggah ke YouTube lalu tempel link-nya.');
    blobClient ||= await import('https://esm.sh/@vercel/blob@2.9.0/client').catch(() => { throw new Error('Gagal memuat pengunggah video. Periksa koneksi.'); });
    const name = `videos/${file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+/, '') || 'video.mp4'}`;
    try {
      const blob = await blobClient.upload(name, file, {
        access: 'public', handleUploadUrl: '/api/upload-video', headers: { 'x-pz-admin': '1' }, contentType: file.type, multipart: file.size > 20e6,
        onUploadProgress: ({ percentage }) => onProgress?.(Math.round(percentage)),
      });
      return blob.url;
    } catch (err) {
      const m = /"error":"([^"]+)"/.exec(err.message || '');
      throw new Error(m ? m[1] : (err.message || 'Gagal mengunggah video.'));
    }
  }
  function videosEditor(villa) {
    const wrap = h('div.fld.full');
    const kind = (u) => (/youtu\.?be/.test(u) ? 'YouTube' : /\.(mp4|webm|mov|m4v)(\?|$)|blob\.vercel-storage\.com\/videos\//i.test(u) ? 'File video' : /instagram/.test(u) ? 'Instagram' : /tiktok/.test(u) ? 'TikTok' : 'Link');
    const draw = () => {
      const vs = villa.videos;
      const urlIn = h('input.input', { placeholder: 'Tempel link YouTube / Instagram / TikTok', 'aria-label': 'Link video' });
      const addLink = () => {
        const v = urlIn.value.trim();
        if (!v) return;
        if (!/^https?:\/\//.test(v)) return toast('Link harus diawali https://', true);
        vs.push({ url: v, title: '' }); markDirty(); draw();
      };
      urlIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } });
      const upBtn = h('button.btn.sm.gold', { type: 'button', disabled: vs.length >= 12 }, svg(IC.upload), 'Unggah file video');
      upBtn.addEventListener('click', () => {
        const input = h('input', { type: 'file', accept: 'video/mp4,video/webm,video/quicktime' });
        input.addEventListener('change', async () => {
          const f = input.files[0];
          if (!f) return;
          upBtn.disabled = true; upBtn.replaceChildren('Menyiapkan…');
          try {
            const url = await uploadVideo(f, (p) => upBtn.replaceChildren(`Mengunggah ${p}%…`));
            vs.push({ url, title: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120) }); markDirty();
            toast('Video diunggah. Jangan lupa klik Simpan.');
          } catch (err) { toast(err.message, true); }
          draw();
        });
        input.click();
      });
      wrap.replaceChildren(
        h('span', `Video (${vs.length}/12)`),
        vs.length
          ? h('div.vid-admin', vs.map((x, i) => h('div.vid-row',
            h('span.vid-kind', kind(x.url)),
            h('div.vid-fields',
              h('input.input', { value: x.title, placeholder: 'Judul video, mis. Tur villa', maxLength: 120, 'aria-label': `Judul video ${i + 1}`, oninput: (e) => { x.title = e.target.value; markDirty(); } }),
              h('a.small', { href: x.url, target: '_blank', rel: 'noopener' }, x.url.length > 60 ? x.url.slice(0, 57) + '…' : x.url)),
            h('div.gal-acts',
              h('button.icon-btn', { type: 'button', title: 'Naik', disabled: i === 0, onclick: () => { move(vs, i, -1); draw(); } }, svg(IC.up)),
              h('button.icon-btn', { type: 'button', title: 'Turun', disabled: i === vs.length - 1, onclick: () => { move(vs, i, 1); draw(); } }, svg(IC.down)),
              h('button.icon-btn.danger', { type: 'button', title: 'Hapus video', onclick: () => { vs.splice(i, 1); markDirty(); draw(); } }, svg(IC.trash))))))
          : h('div.empty.small', svg(IC.img), 'Belum ada video. Video tur villa sangat membantu calon tamu.'),
        h('div.url', urlIn, h('button.btn.sm', { type: 'button', disabled: vs.length >= 12, onclick: addLink }, 'Tambah link')),
        h('div.row', upBtn),
        h('small', 'YouTube diputar langsung di halaman villa. File video maks 300 MB (MP4/WebM/MOV). Instagram & TikTok tampil sebagai tombol "Tonton".'));
    };
    draw();
    return wrap;
  }

  /** Moving background for a section: built-in stock clip, own upload, a video link, or off. */
  const STOCK_VIDEOS = {
    hero: ['/assets/video/villa-kolam.mp4', 'villa dengan kolam & taman'],
    about: ['/assets/video/bukit-hijau.mp4', 'perbukitan hijau & langit biru'],
    facilities: ['/assets/video/kolam-palem.mp4', 'kolam renang & pohon palem'],
    cta: ['/assets/video/teh-awan.mp4', 'awan di atas kebun teh'],
    villas: ['/assets/video/pagi-berkabut.mp4', 'kabut pagi di perbukitan'],
    location: ['/assets/video/hutan-langit.mp4', 'hutan hijau & langit biru'],
    how: ['/assets/video/kebun-teh.mp4', 'kebun teh dari udara'],
    booking: ['/assets/video/kolam-daun.mp4', 'kolam renang & daun palem'],
    faq: ['/assets/video/sawah-gunung.mp4', 'sawah & pegunungan'],
    villaPage: ['/assets/video/rumah-bukit.mp4', 'rumah di lereng bukit hijau'],
  };
  const SECTION_VIDEO_FIELDS = [
    ['villas', 'Daftar villa (judul bagian)'],
    ['location', 'Area & wisata (judul bagian)'],
    ['how', 'Cara pesan (judul bagian)'],
    ['booking', 'Pesan villa (di samping formulir)'],
    ['faq', 'Tanya jawab (judul bagian)'],
    ['villaPage', 'Halaman detail villa (judul atas)'],
  ];
  function heroVideoField(obj, key = 'video', which = 'hero', title = 'Video latar bergerak') {
    const [DEF, defName] = STOCK_VIDEOS[which];
    const hero = { get video() { return obj[key]; }, set video(v) { obj[key] = v; } };
    const HERO_VIDEO_DEFAULT = DEF;
    const wrap = h('div.fld.full');
    const draw = () => {
      const v = hero.video ?? HERO_VIDEO_DEFAULT;
      const kind = !v ? 'Mati (hanya foto)' : v === HERO_VIDEO_DEFAULT ? `Video contoh: ${defName} (ilustrasi)` : 'Video Anda';
      const preview = v ? h('video.hero-vid-prev', { src: v, muted: true, loop: true, autoplay: true, playsInline: true }) : h('div.hero-vid-prev.off', 'Video mati — website menampilkan foto latar');
      const set = (val, msg) => { hero.video = val; markDirty(); draw(); toast(msg); };
      const upBtn = h('button.btn.sm.gold', { type: 'button' }, svg(IC.upload), 'Unggah video sendiri');
      upBtn.addEventListener('click', () => {
        const input = h('input', { type: 'file', accept: 'video/mp4,video/webm,video/quicktime' });
        input.addEventListener('change', async () => {
          const f = input.files[0];
          if (!f) return;
          upBtn.disabled = true; upBtn.replaceChildren('Menyiapkan…');
          try { set(await uploadVideo(f, (p) => upBtn.replaceChildren(`Mengunggah ${p}%…`)), 'Video diunggah. Klik Simpan agar tampil di website.'); }
          catch (err) { toast(err.message, true); draw(); }
        });
        input.click();
      });
      const urlIn = h('input.input', { placeholder: 'https://… (link langsung ke file .mp4)', 'aria-label': 'Link video latar' });
      wrap.replaceChildren(
        h('span', title),
        h('div.hero-vid', preview, h('div.ctl',
          h('b', kind),
          h('div.row', upBtn,
            v !== HERO_VIDEO_DEFAULT && h('button.btn.sm', { type: 'button', onclick: () => set(HERO_VIDEO_DEFAULT, 'Kembali ke video contoh. Klik Simpan.') }, 'Pakai video contoh'),
            v && h('button.btn.sm', { type: 'button', onclick: () => set('', 'Video dimatikan. Klik Simpan.') }, 'Matikan video')),
          h('div.url', urlIn, h('button.btn.sm', { type: 'button', onclick: () => {
            const u = urlIn.value.trim();
            if (!/^https:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(u)) return toast('Tempel link langsung ke file .mp4 atau .webm (bukan link YouTube).', true);
            set(u, 'Video diganti. Klik Simpan.');
          } }, 'Pakai link')),
          h('small.help', 'Video berputar tanpa suara. Disarankan 10–30 detik, 720p, maks ±10 MB agar website tetap cepat. Pengunjung yang memilih "kurangi animasi" atau mode hemat data melihat foto saja.'))));
    };
    draw();
    return wrap;
  }

  function openVillaEditor(index) {
    const isNew = index == null;
    const villa = isNew
      ? { id: '', name: '', area: 'Puncak, Bogor', bedrooms: null, bathrooms: null, capacity: null, features: [], description: '', image: '', gallery: [], videos: [], details: '', mapsUrl: '' }
      : { gallery: [], videos: [], details: '', mapsUrl: '', ...structuredClone(state.content.villas[index]) };
    const features = state.meta.features || {};
    const featureBoxes = h('div.fld.full', h('span', 'Fasilitas villa (tampil sebagai lencana)'),
      h('div.checks', Object.entries(features).map(([k, text]) => h('label.check-pill',
        h('input', { type: 'checkbox', checked: villa.features.includes(k), onchange: (e) => {
          villa.features = e.target.checked ? [...villa.features, k] : villa.features.filter((x) => x !== k);
        } }), text))),
      h('small', '"Kolam renang" juga dipakai untuk filter "Ada kolam renang" di website.'));
    const photos = photosEditor(villa);
    const body = grid(
      label('Foto villa'),
      photos,
      label('Informasi villa'),
      field({ k: 'name', label: 'Nama villa', placeholder: 'mis. Villa Dinar 2', full: true }, villa),
      field({ k: 'area', label: 'Area / alamat singkat', placeholder: 'mis. Jl. Ciburial Km 85, Tugu, Cisarua', full: true }, villa),
      tip('Kosongkan angka yang belum pasti. Website akan menulis <b>"Detail kamar &amp; kapasitas via admin"</b> dan tidak mengarang data.'),
      field({ k: 'bedrooms', label: 'Kamar tidur', type: 'optnum' }, villa),
      field({ k: 'bathrooms', label: 'Kamar mandi', type: 'optnum' }, villa),
      field({ k: 'capacity', label: 'Maksimal tamu', type: 'optnum', help: 'Dipakai untuk filter "20+ orang" dan "30+ orang".' }, villa),
      field({ k: 'price', label: 'Harga per malam (Rp)', type: 'optmoney', placeholder: 'mis. 2.500.000', help: 'Untuk menghitung DP otomatis saat tamu memilih "Langsung DP". Kosongkan bila harga berubah-ubah: tamu diminta menanyakan nominal DP ke admin.' }, villa),
      featureBoxes,
      field({ k: 'description', label: 'Keterangan singkat (opsional)', type: 'textarea', rows: 2, full: true, ideal: 140, help: 'Satu kalimat, tampil di kartu villa. Mis. "Kolam renang pribadi dan aula."' }, villa),
      field({ k: 'details', label: 'Detail lengkap (halaman villa)', type: 'textarea', rows: 6, full: true, max: 4000, placeholder: 'Ceritakan villa: tata ruang, kamar, dapur, area luar, aturan rumah. Pisahkan paragraf dengan baris kosong.', help: 'Tampil di bagian "Tentang villa ini" pada halaman detail.' }, villa),
      field({ k: 'mapsUrl', label: 'Link Google Maps (opsional)', placeholder: 'https://maps.app.goo.gl/…', full: true, help: 'Buka lokasi villa di Google Maps → Bagikan → Salin link.' }, villa),
      label('Video villa'),
      videosEditor(villa),
    );
    openDrawer(isNew ? 'Tambah villa' : `Edit: ${villa.name}`, body, async () => {
      if (!villa.name.trim()) { toast('Nama villa wajib diisi.', true); return false; }
      if (photos.isBusy()) { toast('Tunggu sampai semua foto selesai diunggah.', true); return false; }
      const backup = JSON.stringify(state.content);
      if (isNew) state.content.villas.push(villa); else state.content.villas[index] = villa;
      const ok = await saveContent();
      if (!ok) { state.content = JSON.parse(backup); markDirty(); }
      render();
      return ok;
    });
  }

  /* =================== views =================== */
  const VIEWS = {
    ringkasan() {
      const today = todayISO(), week = addDaysISO(today, 7), month = today.slice(0, 7);
      const bs = state.bookings;
      const fresh = bs.filter(isOpen);
      const upcoming = bs.filter((b) => b.status !== 'batal' && b.checkin >= today).sort((a, b) => a.checkin.localeCompare(b.checkin));
      const thisWeek = upcoming.filter((b) => b.checkin <= week);
      const monthGuests = bs.filter((b) => ['dikonfirmasi', 'lunas', 'selesai'].includes(b.status) && b.checkin.startsWith(month)).reduce((s, b) => s + (Number(b.guests) || 0), 0);
      const hr = new Date().getHours();
      const greet = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam';
      const showStatus = (s) => () => { state.filter.status = s; go('reservasi'); };
      const stat = (ic, cls, label, value, note, onclick) => h('a.stat', { href: '#reservasi', onclick: (e) => { e.preventDefault(); onclick(); } },
        h(`span.ic${cls ? '.' + cls : ''}`, svg(ic)), h('span', label), h('strong', value), h('small', note));
      const s = state.content.settings;
      const samplePhotos = state.content.villas.filter((v) => isIllustration(v.image)).length;

      return [
        h('div.greet', h('h2', `${greet}, Admin`), h('p', new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))),
        fresh.length > 0 && h('div.alert', h('span.ic', svg(IC.bell)),
          h('div', h('b', `${fresh.length} reservasi menunggu tindakan`), h('span', 'Cek bukti DP yang masuk, atau balas permintaan survey lewat WhatsApp.')),
          h('button.btn.primary', { onclick: showStatus('baru') }, 'Lihat permintaan')),
        h('div.stats',
          stat(IC.bell, 'gold', 'Permintaan baru', fresh.length, 'menunggu balasan', showStatus('baru')),
          stat(IC.cal, 'blue', 'Check-in 7 hari ke depan', thisWeek.length, 'tamu akan datang', showStatus('semua')),
          stat(IC.users, 'green', `Tamu ${new Date().toLocaleDateString('id-ID', { month: 'long' })}`, monthGuests, 'dari pesanan terkonfirmasi', showStatus('semua')),
          stat(IC.list, '', 'Total reservasi', bs.length, 'sejak awal', showStatus('semua'))),
        h('div.two',
          card({ title: 'Tamu yang akan datang', desc: 'Urut dari tanggal check-in terdekat.' },
            upcoming.length
              ? h('div.mini', upcoming.slice(0, 6).map((b) => h('a.mini-row', { href: '#reservasi' },
                h('span.date-chip', h('b', parseISO(b.checkin).getDate()), h('i', fmtDate(b.checkin, { month: 'short' }))),
                h('div.d', h('b', b.name), h('small', `${villaOf(b)} · ${b.nights} malam · ${b.guests} tamu`)),
                h(`span.st.st-${b.status}`, cap(b.status)))))
              : h('div.empty', svg(IC.cal), 'Belum ada tamu yang dijadwalkan.')),
          card({ title: 'Mulai di sini', desc: 'Langkah penting sebelum website dipromosikan.' },
            h('div.steps',
              [['pengaturan', 'Periksa nomor WhatsApp', `Pesanan dikirim ke ${waPretty(s.whatsapp)}.`],
                ['villa', 'Lengkapi data villa', 'Isi jumlah kamar, kapasitas, dan fasilitas yang masih kosong.'],
                ['villa', 'Ganti dengan foto asli', samplePhotos ? `${samplePhotos} villa masih memakai foto ilustrasi.` : 'Semua villa sudah memakai foto asli.'],
                ['panduan', 'Baca panduan singkat', 'Cara menangani pesanan masuk.']]
                .map(([t, title, desc], i) => h('a.step', { href: `#${t}` }, h('span.n', i + 1), h('div', h('b', title), h('span', desc)), svg(IC.right)))))),
      ];
    },

    reservasi() {
      const f = state.filter;
      const counts = Object.fromEntries(state.statuses.map((s) => [s, state.bookings.filter((b) => b.status === s).length]));
      const listEl = h('div.bk-list');
      const filtered = () => {
        const q = f.q.toLowerCase().trim();
        const list = state.bookings.filter((b) => (f.status === 'semua' || b.status === f.status)
          && (!q || `${b.name} ${b.phone || ''} ${villaOf(b)}`.toLowerCase().includes(q)));
        return f.sort === 'checkin' ? list.sort((a, b) => a.checkin.localeCompare(b.checkin)) : list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      };
      const draw = () => {
        const list = filtered();
        listEl.replaceChildren(...(list.length ? list.map(bookingCard)
          : [h('div.empty', svg(IC.cal), state.bookings.length ? 'Tidak ada reservasi yang cocok dengan filter ini.' : 'Belum ada reservasi. Pesanan dari form booking website akan muncul di sini.')]));
      };
      draw();
      return [
        card({ title: 'Daftar reservasi', desc: 'Setiap pesanan juga terkirim ke WhatsApp Anda. Di sini Anda mencatat statusnya.',
          acts: [h('button.btn.sm.gold', { onclick: openManualBooking }, svg(IC.plus), 'Tutup tanggal'), h('button.btn.sm', { onclick: async () => {
            try { const b = await api('/api/bookings'); state.bookings = b.bookings; updateBadge(); render(); toast('Data terbaru dimuat.'); } catch (err) { toast(err.message, true); }
          } }, 'Muat ulang'), h('button.btn.sm', { onclick: () => exportCsv(filtered()) }, 'Unduh Excel (CSV)')] },
        h('div.filters',
          h('div.tabs', [['semua', 'Semua', state.bookings.length], ...state.statuses.map((s) => [s, cap(s), counts[s]])].map(([v, t, n]) =>
            h(`button${f.status === v ? '.on' : ''}`, { onclick: () => { f.status = v; render(); } }, t, h('i', n)))),
          h('div.filter-row',
            h('div.search', svg(IC.search), h('input.input', { type: 'search', placeholder: 'Cari nama, nomor, atau kamar…', value: f.q, oninput: (e) => { f.q = e.target.value; draw(); } })),
            h('select.input', { 'aria-label': 'Urutkan', onchange: (e) => { f.sort = e.target.value; draw(); } },
              h('option', { value: 'baru', selected: f.sort === 'baru' }, 'Urut: terbaru masuk'),
              h('option', { value: 'checkin', selected: f.sort === 'checkin' }, 'Urut: tanggal check-in')))),
        listEl),
        card({ title: 'Arti status', desc: 'Klik tombol hijau di setiap reservasi untuk maju ke status berikutnya.' }, legend()),
      ];
    },

    villa() {
      const villas = state.content.villas;
      const c = state.content;
      const featureNames = state.meta.features || {};
      return [
        tip('Isi <b>Harga per malam</b> di Edit villa agar nominal DP dihitung otomatis di formulir pesan. Tanpa harga, tamu diminta menanyakan nominal DP lewat WhatsApp.'),
        card({ title: `Villa (${villas.length})`, desc: 'Klik "Edit" untuk mengubah data villa. Urutan di sini sama dengan di website.',
          acts: [viewLink('villa'), h('button.btn.gold.sm', { onclick: () => openVillaEditor(null) }, svg(IC.plus), 'Tambah villa')] },
        h('div.room-grid',
          villas.map((v, i) => {
            const facts = [v.bedrooms && `${v.bedrooms} kamar`, v.bathrooms && `${v.bathrooms} kamar mandi`, v.capacity && `maks ${v.capacity} tamu`].filter(Boolean);
            return h('article.room',
              h('div.ph', { style: v.image ? `background-image:url("${thumbUrl(v.image)}")` : '' }, isIllustration(v.image) && h('span.tg', 'Foto ilustrasi'), h('span.pos', `#${i + 1}`)),
              h('div.bd',
                h('div', h('h3', v.name), h('p.meta', v.area || '-'),
                  h('p.meta', facts.length ? facts.join(' · ') : 'Detail kamar & kapasitas belum diisi'),
                  v.features.length > 0 && h('p.meta', v.features.map((k) => featureNames[k] || k).join(', ')),
                  h('p.meta', `${1 + (v.gallery?.length || 0)} foto · ${v.videos?.length || 0} video`),
                  v.id && h('a.view-link', { href: `/villa/${v.id}`, target: '_blank', rel: 'noopener' }, 'Lihat halaman villa ↗'))),
              h('div.ft',
                h('button.btn.sm.primary', { onclick: () => openVillaEditor(i) }, svg(IC.edit), 'Edit'),
                h('button.icon-btn', { title: 'Geser ke kiri', disabled: i === 0, onclick: () => { move(villas, i, -1); render(); } }, svg(IC.left)),
                h('button.icon-btn', { title: 'Geser ke kanan', disabled: i === villas.length - 1, onclick: () => { move(villas, i, 1); render(); } }, svg(IC.right)),
                h('button.icon-btn.danger', { title: 'Hapus villa', onclick: () => {
                  if (villas.length <= 1) return toast('Minimal harus ada 1 villa.', true);
                  if (!confirm(`Hapus "${v.name}"? Klik Simpan setelahnya agar terhapus dari website.`)) return;
                  villas.splice(i, 1); markDirty(); render();
                } }, svg(IC.trash))));
          }),
          h('button.room.add', { onclick: () => openVillaEditor(null) }, svg(IC.plus), 'Tambah villa'))),
        card({ title: 'Catatan di atas daftar villa', desc: 'Kalimat pendek di bawah judul "Daftar villa".' },
          grid(field({ k: 'villasNote', label: 'Teks catatan', type: 'textarea', rows: 2, full: true }, c))),
      ];
    },


    konten() {
      const c = state.content;
      const SUB = [
        ['hero', 'Bagian atas'], ['about', 'Tentang kami'], ['facilities', 'Fasilitas'],
        ['location', 'Area & wisata'], ['policy', 'Pembayaran & pembatalan'], ['faq', 'Tanya jawab'], ['cta', 'Penutup'], ['videos', 'Video bagian'],
      ];
      const sub = SUB.some(([k]) => k === state.kontenTab) ? state.kontenTab : 'hero';
      const tabs = h('div.subtabs', { role: 'tablist' }, SUB.map(([k, t]) => h(`button${k === sub ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(k === sub), onclick: () => { state.kontenTab = k; render(); } }, t)));
      const textRows = (arr, noun, placeholder) => rowsEditor({ arr, max: 8, noun, addLabel: 'Tambah poin', template: 'minmax(0,1fr)', blank: { text: '' },
        cols: [{ k: 'text', label: 'Poin', placeholder }] });
      const views = {
        hero: () => card({ title: 'Bagian atas (layar pertama)', desc: 'Hal pertama yang dilihat pengunjung: foto besar, judul, dan kalimat pembuka.', acts: viewLink('top') },
          grid(
            field({ k: 'eyebrow', label: 'Teks kecil di atas judul', full: true, placeholder: 'mis. Sewa villa · Cisarua · Tugu Selatan' }, c.hero),
            field({ k: 'title', label: 'Judul', full: true, ideal: 70 }, c.hero),
            field({ k: 'lead', label: 'Kalimat pembuka', type: 'textarea', rows: 3, full: true, ideal: 220 }, c.hero),
            heroVideoField(c.hero, 'video', 'hero'),
            field({ k: 'image', label: 'Foto latar', type: 'image', help: 'Dipakai untuk gambar saat dibagikan (WhatsApp/Facebook), dan sebagai latar bila video dimatikan atau memakai video Anda sendiri. Saat video contoh aktif, layar pertama memakai cuplikan video.' }, c.hero),
            field({ k: 'imageAlt', label: 'Keterangan foto (dibaca Google)', full: true }, c.hero))),
        about: () => [
          card({ title: 'Tentang kami', desc: 'Perkenalan singkat villapuncak_paz.', acts: viewLink('tentang') },
            grid(
              field({ k: 'title', label: 'Judul', full: true }, c.about),
              field({ k: 'text', label: 'Isi', type: 'textarea', rows: 5, full: true, help: 'Tekan Enter dua kali untuk membuat paragraf baru.' }, c.about),
              field({ k: 'sister', label: 'Kalimat bisnis saudara (PAZROOM)', full: true, help: 'Cukup satu kalimat. Kosongkan untuk menyembunyikan.' }, c.about),
              field({ k: 'image', label: 'Foto', type: 'image' }, c.about),
              field({ k: 'imageAlt', label: 'Keterangan foto (dibaca Google)', full: true }, c.about),
              heroVideoField(c.about, 'video', 'about', 'Video bergerak (menggantikan foto saat diputar)'))),
          card({ title: 'Poin keunggulan', desc: 'Daftar bertanda centang di bawah paragraf.' }, textRows(c.about.points, 'poin', 'mis. Pemesanan cukup lewat WhatsApp')),
        ],
        facilities: () => [
          card({ title: 'Fasilitas umum', desc: 'Pilih ikon yang paling sesuai, lalu tulis nama dan keterangannya.', acts: viewLink('fasilitas') },
            rowsEditor({ arr: c.facilities, max: 16, noun: 'fasilitas', addLabel: 'Tambah fasilitas', template: 'minmax(0,1fr) minmax(0,1.2fr) minmax(0,2fr)', blank: { icon: 'mountain', title: '', text: '' },
              prefix: (item) => h('span.ico-prev', iconFac(item.icon)),
              cols: [
                { k: 'icon', label: 'Ikon', type: 'select', options: (state.meta.icons || []).map((i) => [i, ICON_LABELS[i] || i]) },
                { k: 'title', label: 'Nama', placeholder: 'Kolam renang' },
                { k: 'text', label: 'Keterangan', placeholder: 'Untuk berenang santai bersama keluarga' }] })),
          card({ title: 'Catatan fasilitas' }, grid(field({ k: 'facilitiesNote', label: 'Teks catatan', type: 'textarea', rows: 2, full: true }, c),
            heroVideoField(c, 'facilitiesVideo', 'facilities', 'Video banner di atas daftar fasilitas'))),
        ],
        location: () => [
          tip('Titik peta diatur di menu <a href="#pengaturan">Kontak &amp; Pengaturan</a>. Jangan tulis waktu tempuh dalam menit karena jalur Puncak sering berubah.'),
          card({ title: 'Tempat wisata terdekat', acts: viewLink('lokasi') },
            rowsEditor({ arr: c.attractions, max: 12, noun: 'tempat', addLabel: 'Tambah tempat', template: 'minmax(0,1fr) minmax(0,2fr)', blank: { name: '', text: '' },
              cols: [{ k: 'name', label: 'Nama tempat', placeholder: 'Taman Safari Indonesia' }, { k: 'text', label: 'Keterangan', placeholder: 'Wisata satwa favorit keluarga' }] })),
          card({ title: 'Catatan perjalanan' }, grid(field({ k: 'travelNote', label: 'Teks catatan', type: 'textarea', rows: 3, full: true }, c))),
        ],
        policy: () => [
          tip('Jam check-in dan check-out diatur di menu <a href="#pengaturan">Kontak &amp; Pengaturan</a> dan ikut tampil di kotak Pembayaran.'),
          card({ title: 'Pembayaran', acts: viewLink('cara') }, textRows(c.policy.payment, 'poin', 'mis. DP 50% via transfer bank atau QRIS')),
          card({ title: 'Pembatalan', acts: viewLink('cara') }, textRows(c.policy.cancel, 'poin', 'mis. Batal 3 hari sebelum check-in: DP kembali penuh')),
        ],
        faq: () => card({ title: 'Tanya jawab (FAQ)', desc: 'Pertanyaan yang sering ditanyakan tamu. Google juga bisa menampilkannya di hasil pencarian.', acts: viewLink('faq') }, faqEditor(c.faq)),
        cta: () => card({ title: 'Penutup (ajakan memesan)', desc: 'Bagian dengan tombol "Pesan Sekarang" tepat sebelum footer.' },
          grid(
            field({ k: 'title', label: 'Judul', full: true }, c.cta),
            field({ k: 'text', label: 'Teks', full: true }, c.cta),
            field({ k: 'image', label: 'Foto latar (akan digelapkan)', type: 'image' }, c.cta),
            heroVideoField(c.cta, 'video', 'cta', 'Video latar bergerak (juga tampil di halaman detail villa)'))),
        videos: () => card({ title: 'Video di bagian lain', desc: 'Judul tiap bagian tampil di atas video bergerak. Matikan untuk memakai judul biasa. Halaman detail villa memakai video villa itu sendiri (file mp4 di Edit villa) bila ada.' },
          grid(...SECTION_VIDEO_FIELDS.map(([k, t]) => heroVideoField(c.sectionVideos, k, k, t)))),
      };
      return [tabs, ...[views[sub]()].flat()];
    },

    pengaturan() {
      const s = state.content.settings;
      const waPreview = h('small.help');
      const waTest = h('a.view-link', { target: '_blank', rel: 'noopener' }, 'Tes buka WhatsApp ↗');
      const updWa = () => {
        const n = waNumber(s.whatsapp);
        const ok = /^62\d{8,13}$/.test(n);
        waPreview.textContent = ok ? `Tampil di website sebagai ${waPretty(n)}` : 'Format nomor belum benar. Contoh: 085129427471';
        waPreview.style.color = ok ? '' : 'var(--red)';
        waTest.href = `https://wa.me/${n}`;
      };
      updWa();
      const gp = { t: h('div.t'), d: h('div.d'), u: h('div.u') };
      const updGp = () => {
        gp.t.textContent = s.seoTitle;
        gp.d.textContent = s.seoDescription;
        gp.u.textContent = (s.siteUrl || location.origin).replace(/^https?:\/\//, '');
      };
      updGp();
      return [
        card({ title: 'WhatsApp & kontak', desc: 'Semua pesanan dari website dikirim ke nomor WhatsApp ini.' },
          grid(
            h('div.fld', field({ k: 'whatsapp', label: 'Nomor WhatsApp', inputType: 'tel', placeholder: '085129427471', onChange: updWa }, s), waPreview, waTest),
            field({ k: 'email', label: 'Email (opsional)', inputType: 'email', placeholder: 'nama@email.com' }, s),
            field({ k: 'instagram', label: 'Link Instagram (opsional)', full: true, placeholder: 'https://instagram.com/namaakun' }, s))),
        card({ title: 'Pemberitahuan pesanan', desc: 'Dikirim setiap ada DP masuk atau permintaan survey dari website, agar DP tidak terlewat selama tanggalnya dikunci.' },
          grid(
            state.meta.telegram ? tip('<b>Telegram aktif.</b> Setiap pesanan baru dikirim ke bot Telegram admin.') : tip('Telegram belum terhubung (TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID di Vercel).', true),
            !state.meta.notify && tip('Email belum aktif: butuh domain sendiri dan Resend (Vercel → Integrations). Sampai saat itu, kolom di bawah belum dipakai.'),
            field({ k: 'notifyEmail', label: 'Kirim pemberitahuan ke email', inputType: 'email', full: true, placeholder: 'nama@gmail.com', help: 'Kosongkan bila tidak ingin menerima email. Foto bukti transfer tidak dilampirkan (tetap hanya bisa dibuka di admin).' }, s))),
        card({ title: 'Area & peta', desc: 'Peta di bagian Area & wisata website.', acts: viewLink('lokasi') },
          grid(
            field({ k: 'address', label: 'Area usaha (untuk Google)', full: true, placeholder: 'Cisarua, Bogor, Jawa Barat' }, s),
            field({ k: 'mapsQuery', label: 'Kata kunci peta', full: true, help: 'Teks yang dicari di Google Maps untuk menampilkan peta, mis. Cisarua, Bogor, Jawa Barat.' }, s),
            h('a.view-link', { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapsQuery)}`, target: '_blank', rel: 'noopener' }, 'Cek di Google Maps ↗'))),
        card({ title: 'Pembayaran DP (QRIS)', desc: 'Tamu yang memilih "Langsung DP" scan QRIS ini, membayar, lalu wajib mengunggah bukti transfer sebelum bisa konfirmasi booking.' },
          grid(
            field({ k: 'dpPercent', label: 'Besar DP (% dari total)', type: 'optnum', help: 'Contoh 50 = DP 50%. Dipakai bila villa punya harga per malam.' }, s),
            field({ k: 'holdHours', label: 'Lama tanggal dikunci (jam)', type: 'optnum', help: 'Setelah tamu mengunggah bukti DP, tanggal dikunci selama ini (2–48 jam) sambil Anda mengecek transfer. Makin singkat, makin sulit kalender diblokir dengan bukti palsu.' }, s),
            field({ k: 'qris', label: 'Gambar QRIS', type: 'image', help: 'Pakai gambar QRIS asli dari bank/aplikasi Anda (jangan dikompres berlebihan agar tetap bisa di-scan).' }, s))),
        card({ title: 'Jam check-in & check-out' },
          grid(
            field({ k: 'checkin', label: 'Check-in mulai', inputType: 'time' }, s),
            field({ k: 'checkout', label: 'Check-out paling lambat', inputType: 'time' }, s))),
        card({ title: 'Tampilan di Google', desc: 'Judul dan deskripsi yang muncul saat website Anda dicari di Google.' },
          grid(
            field({ k: 'siteName', label: 'Nama bisnis', full: true }, s),
            field({ k: 'seoTitle', label: 'Judul di Google', full: true, ideal: 60, onChange: updGp }, s),
            field({ k: 'seoDescription', label: 'Deskripsi di Google', type: 'textarea', rows: 3, full: true, ideal: 160, onChange: updGp }, s),
            h('div.gpreview', h('small.help', { style: 'display:block;margin-bottom:.4rem;font-family:Poppins,sans-serif' }, 'Pratinjau di Google:'), gp.u, gp.t, gp.d),
            field({ k: 'siteUrl', label: 'Domain sendiri (opsional)', full: true, placeholder: 'https://www.namadomain.com', help: 'Kosongkan jika belum punya domain sendiri. Website otomatis memakai alamat yang sedang aktif.' }, s))),
        card({ title: 'Password admin' },
          tip('Password diatur di <b>Vercel → Settings → Environment Variables → ADMIN_PASSWORD</b>. Setelah diganti, klik Redeploy. Semua perangkat yang sedang login otomatis keluar.')),
      ];
    },

    panduan() {
      const item = (q, ...steps) => h('details', h('summary', q), steps[0] instanceof Node ? h('div', { style: 'padding:0 1rem 1rem' }, steps) : h('ol', steps.map((s) => h('li', { html: s }))));
      return [
        card({ title: 'Panduan singkat', desc: 'Klik pertanyaan untuk melihat langkah-langkahnya.' },
          h('div.help-list',
            item('Ada pesanan masuk — apa yang harus dilakukan?',
              'Setiap pesanan dari formulir website masuk ke <b>WhatsApp admin</b> dan juga tercatat di menu <b>Reservasi</b>.',
              'Balas tamu di WhatsApp dengan harga dan ketersediaan villa.',
              'Jika villa tersedia dan tamu setuju, klik tombol hijau <b>Konfirmasi pesanan</b>.',
              'Setelah tamu transfer DP 50% atau pelunasan, klik <b>Tandai sudah bayar</b>.',
              'Setelah tamu check-out, klik <b>Tandai selesai</b>. Jika batal, pilih status <b>Batal</b>.',
              'Tulis hal penting di kolom <b>Catatan internal</b> (tidak terlihat tamu).'),
            item('Cara melengkapi data villa',
              'Buka <b>Daftar Villa</b> lalu klik <b>Edit</b> pada villa yang diinginkan.',
              'Isi jumlah kamar tidur, kamar mandi, dan maksimal tamu. Kosongkan jika belum pasti, website akan menulis "Detail kamar &amp; kapasitas via admin".',
              'Centang fasilitas villa. "Kolam renang" dipakai untuk filter di website.',
              'Klik <b>Simpan</b> di bagian bawah panel.'),
            item('Cara mengganti foto ilustrasi dengan foto asli',
              'Foto villa: buka <b>Daftar Villa</b> → <b>Edit</b> → <b>Ganti foto</b>. Foto yang Anda unggah tampil tanpa label "Foto ilustrasi".',
              'Foto utama website: buka <b>Teks &amp; Konten</b> → <b>Bagian atas</b> → <b>Ganti foto</b>.',
              'Foto di bagian Tentang kami dan Penutup diganti dengan cara yang sama di tab masing-masing.'),
            item('Cara mengubah tulisan di website',
              'Buka <b>Teks &amp; Konten</b>, pilih bagian di tab atas (Bagian atas, Tentang kami, Fasilitas, dst.).',
              'Ubah tulisan yang diinginkan. Bar "Ada perubahan yang belum disimpan" akan muncul.',
              'Klik <b>Simpan</b>. Gunakan tautan <b>Lihat di website ↗</b> untuk mengecek hasilnya.'),
            item('Kapan perubahan tampil di website?',
              'Sekitar <b>30 detik</b> setelah klik Simpan. Muat ulang (refresh) halaman website untuk melihatnya.',
              'Selama bar "belum disimpan" masih terlihat, perubahan <b>belum</b> tampil di website.'),
            item('Arti setiap status reservasi', legend()),
            item('Kenapa harga tidak tampil di website?',
              'Harga villa berbeda tiap tanggal dan jumlah tamu, jadi calon tamu menanyakannya lewat WhatsApp.',
              'Formulir website hanya mengirim pilihan villa, tanggal, jumlah tamu, nama, dan catatan.'),
            item('Mengganti password atau lupa password',
              'Password diatur di Vercel: <b>Settings → Environment Variables → ADMIN_PASSWORD</b>.',
              'Ubah nilainya, lalu buka <b>Deployments → Redeploy</b>. Gunakan password baru untuk login.'))),
      ];
    },
  };
  const ICON_LABELS = { pool: 'Kolam renang', mic: 'Karaoke', bbq: 'BBQ', heater: 'Air panas', kitchen: 'Dapur', wifi: 'Wi-Fi', tv: 'TV', parking: 'Parkir', mountain: 'Gunung', hall: 'Aula / rombongan', garden: 'Taman', coffee: 'Kopi / sarapan', bed: 'Tempat tidur', security: 'Keamanan' };

  function faqEditor(arr) {
    const wrap = h('div.acc');
    let openIdx = -1;
    const draw = () => {
      wrap.replaceChildren(
        ...arr.map((f, i) => {
          const title = h('span.t', f.q || 'Pertanyaan baru');
          const stop = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
          return h('details', { open: i === openIdx, ontoggle: (e) => { if (e.target.open) openIdx = i; } },
            h('summary', h('span.chev', svg(IC.chev)), title,
              h('button.icon-btn', { type: 'button', title: 'Pindah ke atas', disabled: i === 0, onclick: stop(() => { move(arr, i, -1); openIdx = -1; draw(); }) }, svg(IC.up)),
              h('button.icon-btn', { type: 'button', title: 'Pindah ke bawah', disabled: i === arr.length - 1, onclick: stop(() => { move(arr, i, 1); openIdx = -1; draw(); }) }, svg(IC.down)),
              h('button.icon-btn.danger', { type: 'button', title: 'Hapus', onclick: stop(() => { if (confirm(`Hapus pertanyaan "${f.q}"?`)) { arr.splice(i, 1); openIdx = -1; markDirty(); draw(); } }) }, svg(IC.trash))),
            h('div.body',
              field({ k: 'q', label: 'Pertanyaan', onChange: () => { title.textContent = f.q || 'Pertanyaan baru'; } }, f),
              field({ k: 'a', label: 'Jawaban', type: 'textarea', rows: 3 }, f)));
        }),
        h('button.btn.sm', { type: 'button', style: 'justify-self:start', onclick: () => { arr.push({ q: '', a: '' }); openIdx = arr.length - 1; markDirty(); draw(); $$('details', wrap).at(-1)?.querySelector('input')?.focus(); } }, svg(IC.plus), 'Tambah pertanyaan'));
    };
    draw();
    return wrap;
  }

  /* =================== boot =================== */
  (async () => {
    try {
      const s = await api('/api/auth');
      $('#login-hint').hidden = !s.defaultPassword;
      if (!s.configured) $('#login-error').textContent = 'Password admin belum diatur. Tambahkan ADMIN_PASSWORD di Vercel → Settings → Environment Variables, lalu Redeploy.';
      if (s.loggedIn) await start(); else showLogin();
    } catch (err) {
      showLogin();
      $('#login-error').textContent = err.message;
    }
  })();
})();
