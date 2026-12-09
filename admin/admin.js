/* =========================================================
   Villa Pazroom — admin panel (vanilla JS, no dependencies)
   ========================================================= */
(() => {
  'use strict';

  /* =================== helpers =================== */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const rupiah = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const parseISO = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const fmtDate = (iso, opt = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) => (iso ? parseISO(iso).toLocaleDateString('id-ID', opt) : '');
  const fmtDateTime = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const addDaysISO = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
  const waNumber = (p) => String(p || '').replace(/\D/g, '').replace(/^0/, '62');
  const waPretty = (n) => waNumber(n).replace(/^62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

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
    { tab: 'kamar', label: 'Kamar & Harga', icon: IC.bed, sub: 'Tipe kamar, harga per malam, kapasitas, dan fotonya.' },
    { tab: 'galeri', label: 'Galeri Foto', icon: IC.img, sub: 'Foto-foto yang tampil di bagian Galeri website.' },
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
    const short = { ringkasan: 'Ringkasan', reservasi: 'Reservasi', kamar: 'Kamar', galeri: 'Galeri' };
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
    document.title = `${TAB[state.tab].label} — Admin Pazroom`;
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
  $('#logout').addEventListener('click', async () => {
    if (dirty() && !confirm('Ada perubahan yang belum disimpan. Tetap keluar?')) return;
    await api('/api/auth', { method: 'DELETE' }).catch(() => {});
    state.content = null;
    $('#savebar').hidden = true;
    showLogin();
  });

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
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error(`${file.name}: format harus JPG, PNG, atau WebP.`);
    const bmp = await createImageBitmap(file);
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
    const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple });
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
      case 'money': {
        const fmt = () => (Number(obj[def.k]) || 0).toLocaleString('id-ID');
        return wrap(h('div.money', h('input', { inputMode: 'numeric', value: fmt(),
          oninput: (e) => set(Number(e.target.value.replace(/\D/g, '')) || 0),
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
    baru: 'Baru masuk dari website, belum dibalas.',
    dikonfirmasi: 'Kamar tersedia dan tamu sudah setuju.',
    lunas: 'Tamu sudah membayar (DP/pelunasan).',
    selesai: 'Tamu sudah check-out.',
    batal: 'Dibatalkan atau tidak jadi.',
  };
  const NEXT = {
    baru: ['dikonfirmasi', 'Konfirmasi pesanan'],
    dikonfirmasi: ['lunas', 'Tandai sudah bayar'],
    lunas: ['selesai', 'Tandai selesai'],
  };
  const legend = () => h('div.legend', Object.entries(STATUS_INFO).map(([s, t]) => h('div', h(`span.st.st-${s}`, s), t)));

  function updateBadge() {
    const n = state.bookings.filter((b) => b.status === 'baru').length;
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
  function guestWa(b) {
    const msg = `Halo ${b.name}, terima kasih sudah memesan di Villa Pazroom Podomoro Golf View.\n\nKamar: ${b.roomName}\nCheck-in: ${fmtDate(b.checkin)}\nCheck-out: ${fmtDate(b.checkout)} (${b.nights} malam)\nTamu: ${b.guests} orang\nEstimasi: ${rupiah(b.estimate)}\n\n`;
    return `https://wa.me/${waNumber(b.phone)}?text=${encodeURIComponent(msg)}`;
  }
  function bookingCard(b) {
    const next = NEXT[b.status];
    return h(`article.bk${b.status === 'baru' ? '.is-baru' : ''}`,
      h('div.bk-head',
        h('div.who', h('b', b.name), h(`span.st.st-${b.status}`, b.status), h('br'),
          h('a', { href: guestWa(b), target: '_blank', rel: 'noopener', title: 'Chat via WhatsApp' }, waPretty(b.phone))),
        h('div.amt', h('b', rupiah(b.estimate)), h('small', `estimasi · ${b.nights} malam`))),
      h('div.bk-info',
        h('div', h('span', 'Kamar'), h('b', b.roomName)),
        h('div', h('span', 'Tanggal menginap'), h('b', `${fmtDate(b.checkin, { day: 'numeric', month: 'short' })} → ${fmtDate(b.checkout, { day: 'numeric', month: 'short', year: 'numeric' })}`)),
        h('div', h('span', 'Jumlah tamu'), h('b', `${b.guests} orang`))),
      b.notes && h('div.bk-note', h('b', 'Pesan tamu: '), b.notes),
      h('div.bk-act',
        h('a.btn.sm.wa', { href: guestWa(b), target: '_blank', rel: 'noopener' }, svg(IC.wa), 'Balas via WhatsApp'),
        next && h('button.btn.sm.green', { onclick: async () => { if (await patchBooking(b, { status: next[0] }, `Status: ${cap(next[0])}`)) render(); } }, `✓ ${next[1]}`),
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
        h('span.help', `Catatan internal (hanya terlihat admin) · masuk ${fmtDateTime(b.createdAt)}`),
        h('textarea.input', { rows: 2, placeholder: 'Mis. DP sudah transfer 12 Des, minta extra bed…', value: b.adminNote || '',
          onchange: (e) => patchBooking(b, { adminNote: e.target.value }, 'Catatan disimpan.') })));
  }
  function exportCsv(list) {
    const cols = [['createdAt', 'Masuk'], ['status', 'Status'], ['name', 'Nama'], ['phone', 'WhatsApp'], ['roomName', 'Kamar'], ['checkin', 'Check-in'], ['checkout', 'Check-out'], ['nights', 'Malam'], ['guests', 'Tamu'], ['estimate', 'Estimasi'], ['notes', 'Pesan tamu'], ['adminNote', 'Catatan internal']];
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.map((c) => q(c[1])).join(','), ...list.map((b) => cols.map(([k]) => q(b[k])).join(','))].join('\n');
    const a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })), download: `reservasi-pazroom-${todayISO()}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* =================== room editor (drawer) =================== */
  function openRoomEditor(index) {
    const isNew = index == null;
    const room = isNew
      ? { id: '', name: '', tag: '', featured: false, maxGuests: 2, bed: '', size: '', description: '', weekday: 500000, weekend: 600000, image: '' }
      : structuredClone(state.content.rooms[index]);
    const body = grid(
      label('Informasi kamar'),
      field({ k: 'name', label: 'Nama kamar', placeholder: 'mis. Studio Golf View', full: true }, room),
      field({ k: 'description', label: 'Deskripsi singkat', type: 'textarea', rows: 3, full: true, ideal: 160, help: '1–2 kalimat tentang keunggulan kamar ini.' }, room),
      field({ k: 'maxGuests', label: 'Maksimal tamu', type: 'number', min: 1, help: 'Form booking menolak jumlah tamu di atas angka ini.' }, room),
      field({ k: 'bed', label: 'Tempat tidur', placeholder: 'mis. 1 Queen bed' }, room),
      field({ k: 'size', label: 'Luas kamar', placeholder: 'mis. 24 m²' }, room),
      field({ k: 'tag', label: 'Label di foto (opsional)', placeholder: 'mis. Paling populer' }, room),
      field({ k: 'featured', label: 'Jadikan kamar unggulan', help: 'Kartu kamar diberi bingkai emas agar lebih menonjol.', type: 'checkbox', full: true }, room),
      label('Harga per malam'),
      field({ k: 'weekday', label: 'Hari biasa', type: 'money', help: 'Malam Minggu s/d Kamis.' }, room),
      field({ k: 'weekend', label: 'Akhir pekan', type: 'money', help: 'Malam Jumat & Sabtu.' }, room),
      label('Foto kamar'),
      field({ k: 'image', label: 'Foto utama kamar', type: 'image', help: 'Gunakan foto lanskap yang terang. Otomatis diperkecil.' }, room),
    );
    openDrawer(isNew ? 'Tambah tipe kamar' : `Edit: ${room.name}`, body, async () => {
      if (!room.name.trim()) { toast('Nama kamar wajib diisi.', true); return false; }
      if (!room.weekday) { toast('Harga hari biasa wajib diisi.', true); return false; }
      const backup = JSON.stringify(state.content);
      if (isNew) state.content.rooms.push(room); else state.content.rooms[index] = room;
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
      const fresh = bs.filter((b) => b.status === 'baru');
      const upcoming = bs.filter((b) => b.status !== 'batal' && b.checkin >= today).sort((a, b) => a.checkin.localeCompare(b.checkin));
      const thisWeek = upcoming.filter((b) => b.checkin <= week);
      const revenue = bs.filter((b) => ['dikonfirmasi', 'lunas', 'selesai'].includes(b.status) && b.checkin.startsWith(month)).reduce((s, b) => s + b.estimate, 0);
      const hr = new Date().getHours();
      const greet = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam';
      const showStatus = (s) => () => { state.filter.status = s; go('reservasi'); };
      const stat = (ic, cls, label, value, note, onclick) => h('a.stat', { href: '#reservasi', onclick: (e) => { e.preventDefault(); onclick(); } },
        h(`span.ic${cls ? '.' + cls : ''}`, svg(ic)), h('span', label), h('strong', value), h('small', note));
      const s = state.content.settings;
      const usesSamplePhotos = /images\.unsplash\.com/.test(state.content.hero.image);

      return [
        h('div.greet', h('h2', `${greet} 👋`), h('p', new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))),
        fresh.length > 0 && h('div.alert', h('span.ic', svg(IC.bell)),
          h('div', h('b', `${fresh.length} permintaan baru menunggu balasan`), h('span', 'Balas lewat WhatsApp, lalu klik "Konfirmasi pesanan" jika kamar tersedia.')),
          h('button.btn.primary', { onclick: showStatus('baru') }, 'Lihat permintaan')),
        h('div.stats',
          stat(IC.bell, 'gold', 'Permintaan baru', fresh.length, 'menunggu balasan', showStatus('baru')),
          stat(IC.cal, 'blue', 'Check-in 7 hari ke depan', thisWeek.length, 'tamu akan datang', showStatus('semua')),
          stat(IC.money, 'green', `Pendapatan ${new Date().toLocaleDateString('id-ID', { month: 'long' })}`, rupiah(revenue), 'dari pesanan terkonfirmasi', showStatus('semua')),
          stat(IC.list, '', 'Total reservasi', bs.length, 'sejak awal', showStatus('semua'))),
        h('div.two',
          card({ title: 'Tamu yang akan datang', desc: 'Urut dari tanggal check-in terdekat.' },
            upcoming.length
              ? h('div.mini', upcoming.slice(0, 6).map((b) => h('a.mini-row', { href: '#reservasi' },
                h('span.date-chip', h('b', parseISO(b.checkin).getDate()), h('i', fmtDate(b.checkin, { month: 'short' }))),
                h('div.d', h('b', b.name), h('small', `${b.roomName} · ${b.nights} malam · ${b.guests} tamu`)),
                h(`span.st.st-${b.status}`, b.status))))
              : h('div.empty', svg(IC.cal), 'Belum ada tamu yang dijadwalkan.')),
          card({ title: 'Mulai di sini', desc: 'Langkah penting sebelum website dipromosikan.' },
            h('div.steps',
              [['pengaturan', 'Periksa nomor WhatsApp', `Pesanan dikirim ke ${waPretty(s.whatsapp)}.`],
                ['kamar', 'Sesuaikan harga kamar', 'Cek harga hari biasa & akhir pekan.'],
                ['galeri', 'Ganti dengan foto asli', usesSamplePhotos ? 'Saat ini masih memakai foto contoh.' : 'Tambah foto terbaru villa Anda.'],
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
          && (!q || `${b.name} ${b.phone} ${b.roomName}`.toLowerCase().includes(q)));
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
          acts: [h('button.btn.sm', { onclick: async () => {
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

    kamar() {
      const rooms = state.content.rooms;
      const c = state.content;
      return [
        tip('Harga <b>akhir pekan</b> berlaku untuk malam Jumat & Sabtu; malam lainnya memakai harga <b>hari biasa</b>. Di website tampil harga terendah sebagai "Mulai Rp…".'),
        card({ title: `Tipe kamar (${rooms.length})`, desc: 'Klik "Edit" untuk mengubah nama, harga, kapasitas, atau foto. Urutan di sini sama dengan di website.',
          acts: [viewLink('kamar'), h('button.btn.gold.sm', { onclick: () => openRoomEditor(null) }, svg(IC.plus), 'Tambah kamar')] },
        h('div.room-grid',
          rooms.map((r, i) => h(`article.room${r.featured ? '.featured' : ''}`,
            h('div.ph', { style: r.image ? `background-image:url("${thumbUrl(r.image)}")` : '' }, r.tag && h('span.tg', r.tag), h('span.pos', `#${i + 1}`)),
            h('div.bd',
              h('div', h('h3', r.name), h('p.meta', [`Maks. ${r.maxGuests} tamu`, r.bed, r.size].filter(Boolean).join(' · '))),
              h('div.prices', h('div', h('span', 'Hari biasa'), h('b', rupiah(r.weekday))), h('div', h('span', 'Akhir pekan'), h('b', rupiah(r.weekend))))),
            h('div.ft',
              h('button.btn.sm.primary', { onclick: () => openRoomEditor(i) }, svg(IC.edit), 'Edit'),
              h('button.icon-btn', { title: 'Geser ke kiri', disabled: i === 0, onclick: () => { move(rooms, i, -1); render(); } }, svg(IC.left)),
              h('button.icon-btn', { title: 'Geser ke kanan', disabled: i === rooms.length - 1, onclick: () => { move(rooms, i, 1); render(); } }, svg(IC.right)),
              h('button.icon-btn.danger', { title: 'Hapus kamar', onclick: () => {
                if (rooms.length <= 1) return toast('Minimal harus ada 1 tipe kamar.', true);
                if (!confirm(`Hapus kamar "${r.name}"? Klik Simpan setelahnya agar terhapus dari website.`)) return;
                rooms.splice(i, 1); markDirty(); render();
              } }, svg(IC.trash))))),
          h('button.room.add', { onclick: () => openRoomEditor(null) }, svg(IC.plus), 'Tambah tipe kamar'))),
        card({ title: 'Catatan di bawah daftar kamar', desc: 'Info tambahan yang tampil di bawah kartu kamar, mis. apa saja yang sudah termasuk.' },
          grid(field({ k: 'roomsNote', label: 'Teks catatan', type: 'textarea', rows: 2, full: true }, c))),
      ];
    },

    galeri() {
      const g = state.content.gallery;
      const cats = state.meta.categories || ['kamar', 'interior', 'fasilitas', 'lingkungan'];
      const gridEl = h('div.gal');
      const drawGrid = () => {
        gridEl.replaceChildren(...(g.length ? g.map((item, i) => h('div.gcard',
          h('div.ph', { style: `background-image:url("${thumbUrl(item.src)}")` }, h('span.n', `Foto ${i + 1}`)),
          h('div.bd',
            field({ k: 'alt', label: 'Keterangan foto', placeholder: 'mis. Kamar tidur utama' }, item),
            h('div.row',
              field({ k: 'category', label: 'Kategori', type: 'select', options: cats.map((k) => [k, cap(k)]) }, item),
              field({ k: 'size', label: 'Ukuran', type: 'select', options: [['normal', 'Normal'], ['wide', 'Lebar'], ['tall', 'Tinggi']] }, item))),
          h('div.ft',
            h('span', h('button.icon-btn', { title: 'Geser ke kiri', disabled: i === 0, onclick: () => { move(g, i, -1); drawGrid(); } }, svg(IC.left)),
              h('button.icon-btn', { title: 'Geser ke kanan', disabled: i === g.length - 1, onclick: () => { move(g, i, 1); drawGrid(); } }, svg(IC.right))),
            h('button.icon-btn.danger', { title: 'Hapus foto', onclick: () => { if (confirm('Hapus foto ini dari galeri?')) { g.splice(i, 1); markDirty(); drawGrid(); } } }, svg(IC.trash)))))
          : [h('div.empty', { style: 'grid-column:1/-1' }, svg(IC.img), 'Galeri masih kosong. Tambahkan foto di atas.')]));
        countEl.textContent = `Foto di galeri (${g.length})`;
      };
      const countEl = h('h2');
      const progress = h('p.progress');
      const addFiles = async (files) => {
        files = files.filter((f) => f.type.startsWith('image/'));
        if (!files.length) return;
        let done = 0;
        for (const [n, f] of files.entries()) {
          progress.textContent = `Mengunggah foto ${n + 1} dari ${files.length}…`;
          try {
            const src = await upload(f);
            g.push({ src, alt: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), category: 'interior', size: 'normal' });
            done++; markDirty(); drawGrid();
          } catch (err) { toast(err.message, true); }
        }
        progress.textContent = done ? `✓ ${done} foto ditambahkan. Lengkapi keterangannya, lalu klik Simpan.` : '';
      };
      const drop = h('div.drop', {
        ondragover: (e) => { e.preventDefault(); drop.classList.add('over'); },
        ondragleave: () => drop.classList.remove('over'),
        ondrop: (e) => { e.preventDefault(); drop.classList.remove('over'); addFiles([...e.dataTransfer.files]); },
      }, svg(IC.upload), h('b', 'Seret foto ke sini'), h('span', 'atau'),
      h('button.btn.gold', { onclick: () => pickFiles(true, addFiles) }, 'Pilih foto dari perangkat'),
      h('small.help', 'Bisa pilih banyak foto sekaligus. Foto otomatis diperkecil agar website tetap cepat.'), progress);

      const urlIn = h('input.input', { placeholder: 'https://…' });
      const urlRow = h('div.filter-row', { style: 'margin-top:1rem' }, h('div.search', urlIn), h('button.btn.sm', { onclick: () => {
        const v = urlIn.value.trim();
        if (!/^https?:\/\//.test(v)) return toast('Link harus diawali https://', true);
        g.push({ src: v, alt: '', category: 'interior', size: 'normal' }); urlIn.value = ''; markDirty(); drawGrid();
      } }, 'Tambahkan'));
      urlRow.hidden = true;
      const gridCard = h('section.card',
        h('div.card-head', h('div', countEl, h('p', 'Urutan di sini sama dengan urutan di website. "Lebar" = 2 kolom, "Tinggi" = 2 baris.')), h('div.acts', viewLink('galeri'))),
        gridEl);
      drawGrid();
      return [
        card({ title: 'Tambah foto' }, drop,
          h('p', { style: 'margin-top:.8rem;text-align:center' }, h('button.link', { onclick: () => { urlRow.hidden = !urlRow.hidden; } }, 'atau tambahkan dari link gambar')), urlRow),
        gridCard,
      ];
    },

    konten() {
      const c = state.content;
      const SUB = [
        ['hero', 'Bagian atas'], ['stats', 'Angka unggulan'], ['about', 'Tentang kami'], ['facilities', 'Fasilitas'],
        ['location', 'Lokasi'], ['faq', 'Tanya jawab'], ['cta', 'Penutup'],
      ];
      const sub = state.kontenTab;
      const tabs = h('div.subtabs', { role: 'tablist' }, SUB.map(([k, t]) => h(`button${k === sub ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(k === sub), onclick: () => { state.kontenTab = k; render(); } }, t)));
      const views = {
        hero: () => card({ title: 'Bagian atas (layar pertama)', desc: 'Hal pertama yang dilihat pengunjung: foto besar, judul, dan kalimat pembuka.', acts: viewLink('top') },
          grid(
            field({ k: 'eyebrow', label: 'Teks kecil di atas judul', full: true, placeholder: 'mis. Staycation premium · Cimanggis – Bogor' }, c.hero),
            field({ k: 'title', label: 'Judul — bagian putih', placeholder: 'Tenang, Mewah, dengan' }, c.hero),
            field({ k: 'titleAccent', label: 'Judul — bagian emas (miring)', placeholder: 'Pemandangan Golf' }, c.hero),
            field({ k: 'lead', label: 'Kalimat pembuka', type: 'textarea', rows: 3, full: true, ideal: 220 }, c.hero),
            field({ k: 'image', label: 'Foto latar', type: 'image', help: 'Foto lanskap terbaik Anda (minimal 2000px lebar). Bagian tengah foto paling terlihat.' }, c.hero),
            field({ k: 'imageAlt', label: 'Keterangan foto (dibaca Google)', full: true }, c.hero))),
        stats: () => card({ title: 'Angka unggulan', desc: 'Empat angka singkat di bawah foto utama, mis. "4.9/5 — Kepuasan tamu".', acts: viewLink('tentang') },
          rowsEditor({ arr: c.stats, max: 4, noun: 'angka', addLabel: 'Tambah angka', template: 'minmax(0,1fr) minmax(0,1fr) minmax(0,2fr)', blank: { value: '', unit: '', label: '' },
            cols: [{ k: 'value', label: 'Angka', placeholder: '4.9' }, { k: 'unit', label: 'Satuan', placeholder: '/5' }, { k: 'label', label: 'Keterangan', placeholder: 'Kepuasan tamu' }] })),
        about: () => [
          card({ title: 'Tentang kami', desc: 'Perkenalan singkat villa Anda.', acts: viewLink('tentang') },
            grid(
              field({ k: 'title', label: 'Judul', full: true }, c.about),
              field({ k: 'text', label: 'Isi', type: 'textarea', rows: 5, full: true, help: 'Tekan Enter dua kali untuk membuat paragraf baru.' }, c.about),
              field({ k: 'image', label: 'Foto', type: 'image' }, c.about),
              field({ k: 'badgeTitle', label: 'Kotak kecil di foto — judul', placeholder: 'Golf View' }, c.about),
              field({ k: 'badgeText', label: 'Kotak kecil di foto — teks', placeholder: 'Pemandangan hijau dari jendela' }, c.about))),
          card({ title: 'Poin keunggulan', desc: 'Daftar bertanda centang di bawah paragraf.' },
            rowsEditor({ arr: c.about.points, max: 8, noun: 'poin', addLabel: 'Tambah poin', template: 'minmax(0,1fr)', blank: { text: '' },
              cols: [{ k: 'text', label: 'Poin', placeholder: 'mis. Kasur premium & linen hotel' }] })),
        ],
        facilities: () => card({ title: 'Fasilitas', desc: 'Pilih ikon yang paling sesuai, lalu tulis nama dan keterangannya.', acts: viewLink('fasilitas') },
          rowsEditor({ arr: c.facilities, max: 16, noun: 'fasilitas', addLabel: 'Tambah fasilitas', template: 'minmax(0,1fr) minmax(0,1.2fr) minmax(0,2fr)', blank: { icon: 'bed', title: '', text: '' },
            prefix: (item) => h('span.ico-prev', iconFac(item.icon)),
            cols: [
              { k: 'icon', label: 'Ikon', type: 'select', options: (state.meta.icons || []).map((i) => [i, ICON_LABELS[i] || i]) },
              { k: 'title', label: 'Nama', placeholder: 'Kolam Renang' },
              { k: 'text', label: 'Keterangan', placeholder: 'Infinity pool dengan view golf' }] })),
        location: () => [
          tip('Alamat dan titik peta diatur di menu <a href="#pengaturan">Kontak &amp; Pengaturan</a>.'),
          card({ title: 'Jarak ke tempat penting', desc: 'Membantu calon tamu menilai lokasi, mis. "Akses Tol Jagorawi — ± 5 menit".', acts: viewLink('lokasi') },
            rowsEditor({ arr: c.distances, max: 12, noun: 'tujuan', addLabel: 'Tambah tujuan', template: 'minmax(0,2fr) minmax(0,1fr)', blank: { place: '', time: '± 10 menit' },
              cols: [{ k: 'place', label: 'Tempat', placeholder: 'Stasiun LRT' }, { k: 'time', label: 'Waktu tempuh', placeholder: '± 10 menit' }] })),
        ],
        faq: () => card({ title: 'Tanya jawab (FAQ)', desc: 'Pertanyaan yang sering ditanyakan tamu. Google juga bisa menampilkannya di hasil pencarian.', acts: viewLink('faq') }, faqEditor(c.faq)),
        cta: () => card({ title: 'Penutup (ajakan memesan)', desc: 'Bagian dengan tombol "Pesan Sekarang" tepat sebelum footer.' },
          grid(
            field({ k: 'title', label: 'Judul', full: true }, c.cta),
            field({ k: 'text', label: 'Teks', full: true }, c.cta),
            field({ k: 'image', label: 'Foto latar (akan digelapkan)', type: 'image' }, c.cta))),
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
        card({ title: 'Alamat & peta', desc: 'Tampil di bagian Lokasi dan footer website.', acts: viewLink('lokasi') },
          grid(
            field({ k: 'address', label: 'Alamat lengkap', type: 'textarea', rows: 2, full: true }, s),
            field({ k: 'mapsQuery', label: 'Kata kunci peta', full: true, help: 'Teks yang dicari di Google Maps untuk menampilkan peta, mis. nama tower/apartemen.' }, s),
            h('a.view-link', { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapsQuery)}`, target: '_blank', rel: 'noopener' }, 'Cek di Google Maps ↗'))),
        card({ title: 'Jam check-in & check-out' },
          grid(
            field({ k: 'checkin', label: 'Check-in mulai', inputType: 'time' }, s),
            field({ k: 'checkout', label: 'Check-out paling lambat', inputType: 'time' }, s))),
        card({ title: 'Tampilan di Google', desc: 'Judul dan deskripsi yang muncul saat website Anda dicari di Google.' },
          grid(
            field({ k: 'siteName', label: 'Nama bisnis', full: true }, s),
            field({ k: 'seoTitle', label: 'Judul di Google', full: true, ideal: 60, onChange: updGp }, s),
            field({ k: 'seoDescription', label: 'Deskripsi di Google', type: 'textarea', rows: 3, full: true, ideal: 160, onChange: updGp }, s),
            h('div.gpreview', h('small.help', { style: 'display:block;margin-bottom:.4rem;font-family:Inter,sans-serif' }, 'Pratinjau di Google:'), gp.u, gp.t, gp.d),
            field({ k: 'siteUrl', label: 'Domain sendiri (opsional)', full: true, placeholder: 'https://www.villapazroom.com', help: 'Kosongkan jika belum punya domain sendiri. Website otomatis memakai alamat yang sedang aktif.' }, s))),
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
              'Buka menu <b>Reservasi</b>. Pesanan baru ditandai garis emas di kiri.',
              'Klik <b>Balas via WhatsApp</b> untuk menghubungi tamu (pesan sudah terisi otomatis).',
              'Jika kamar tersedia dan tamu setuju, klik tombol hijau <b>Konfirmasi pesanan</b>.',
              'Setelah tamu transfer DP/pelunasan, klik <b>Tandai sudah bayar</b>.',
              'Setelah tamu check-out, klik <b>Tandai selesai</b>. Jika batal, pilih status <b>Batal</b>.',
              'Tulis hal penting di kolom <b>Catatan internal</b> (tidak terlihat tamu).'),
            item('Cara mengubah harga kamar',
              'Buka <b>Kamar &amp; Harga</b> lalu klik <b>Edit</b> pada kamar yang diinginkan.',
              'Ubah <b>Hari biasa</b> (malam Minggu–Kamis) dan <b>Akhir pekan</b> (malam Jumat–Sabtu).',
              'Klik <b>Simpan</b> di bagian bawah panel. Selesai — harga di website ikut berubah.'),
            item('Cara mengganti atau menambah foto',
              'Foto galeri: buka <b>Galeri Foto</b>, klik <b>Pilih foto dari perangkat</b> (bisa banyak sekaligus).',
              'Isi <b>Keterangan foto</b> dan pilih kategorinya, lalu klik <b>Simpan</b> di bar bawah.',
              'Foto kamar: buka <b>Kamar &amp; Harga</b> → <b>Edit</b> → <b>Ganti foto</b>.',
              'Foto utama website: buka <b>Teks &amp; Konten</b> → <b>Bagian atas</b> → <b>Ganti foto</b>.'),
            item('Cara mengubah tulisan di website',
              'Buka <b>Teks &amp; Konten</b>, pilih bagian di tab atas (Bagian atas, Tentang kami, Fasilitas, dst.).',
              'Ubah tulisan yang diinginkan. Bar hijau "Ada perubahan yang belum disimpan" akan muncul.',
              'Klik <b>Simpan</b>. Gunakan tautan <b>Lihat di website ↗</b> untuk mengecek hasilnya.'),
            item('Kapan perubahan tampil di website?',
              'Sekitar <b>30 detik</b> setelah klik Simpan. Muat ulang (refresh) halaman website untuk melihatnya.',
              'Selama bar "belum disimpan" masih terlihat, perubahan <b>belum</b> tampil di website.'),
            item('Arti setiap status reservasi', legend()),
            item('Bagaimana pendapatan dihitung?',
              'Dari estimasi harga pesanan berstatus <b>Dikonfirmasi</b>, <b>Lunas</b>, atau <b>Selesai</b> yang check-in di bulan ini.',
              'Estimasi dihitung otomatis dari harga kamar saat tamu memesan. Harga final tetap sesuai kesepakatan dengan tamu.'),
            item('Mengganti password atau lupa password',
              'Password diatur di Vercel: <b>Settings → Environment Variables → ADMIN_PASSWORD</b>.',
              'Ubah nilainya, lalu buka <b>Deployments → Redeploy</b>. Gunakan password baru untuk login.'))),
      ];
    },
  };
  const ICON_LABELS = { pool: 'Kolam renang', wifi: 'Wi-Fi', tv: 'TV', ac: 'AC', kitchen: 'Dapur', parking: 'Parkir', security: 'Keamanan', heater: 'Air panas', bed: 'Tempat tidur', coffee: 'Kopi / sarapan', washer: 'Mesin cuci', gym: 'Gym', garden: 'Taman', bbq: 'BBQ' };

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
