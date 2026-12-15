// Bot balasan otomatis WhatsApp villapuncak_paz. Jalankan di laptop/PC: `npm start` di folder bot/.
//
// - Tersambung sebagai "perangkat tertaut" ke nomor WhatsApp admin (seperti WhatsApp Web), jadi
//   admin tetap bisa membalas dari HP seperti biasa.
// - Membalas: menu, cek tanggal kosong, kode booking, daftar villa, info, QRIS (lihat replies.js).
// - Saat admin membalas sendiri di sebuah chat, bot diam di chat itu selama 12 jam.
// - Saat admin mengubah status di panel admin (dikonfirmasi / lunas / batal), tamu yang pernah
//   mengirim kode booking-nya (atau yang nomornya tercatat) mendapat pesan otomatis.
// - Perintah di chat "Kirim pesan ke diri sendiri": bot off · bot on · bot status.
//
// Tidak resmi (WhatsApp Web lewat Baileys): WhatsApp dapat memblokir nomor yang dipakai bot.
// Bot hanya membalas pesan masuk, tidak pernah mengirim pesan massal.
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, rmSync, appendFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import makeWASocket, {
  useMultiFileAuthState, makeCacheableSignalKeyStore, fetchLatestBaileysVersion, DisconnectReason, Browsers,
  normalizeMessageContent, isJidGroup, isJidBroadcast, isJidNewsletter, isJidStatusBroadcast, isLidUser, isPnUser, jidNormalizedUser,
} from 'baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';

const BOT_DIR = resolve(fileURLToPath(new URL('.', import.meta.url)));
const ROOT = resolve(BOT_DIR, '..');
const DATA = join(BOT_DIR, 'data');
const AUTH = join(DATA, 'auth');
const STATE_FILE = join(DATA, 'state.json');

// Same env files as the website's local server: .env.local holds the Upstash Redis keys.
for (const f of [join(BOT_DIR, '.env'), join(ROOT, '.env.local'), join(ROOT, '.env')]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
process.chdir(ROOT); // without Redis, lib/store.js reads the local .data/ folder of the website
const store = await import('../lib/store.js');
const { replyTo, statusChangeText, menuText, bookingCode } = await import('./replies.js');
const { withDefaults } = await import('../lib/defaults.js');
const { askAI, aiReady, aiModels } = await import('./ai.js');

// After the admin types in a chat, the bot waits this long after the admin's LAST message, then answers again.
const PAUSE_MINUTES = Number(process.env.BOT_PAUSE_MINUTES) || 60;
const POLL_SECONDS = 60; // how often the admin panel's status changes are checked
const LOG_FILE = join(DATA, 'bot.log');
const stamp = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' });
function log(...a) {
  console.log(new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }), ...a);
  try { appendFileSync(LOG_FILE, `${stamp()} ${a.join(' ')}\n`); } catch { /* the log is a convenience */ }
}
// The AI module writes its errors with console.error: those go to the log file too.
const consoleError = console.error.bind(console);
console.error = (...a) => { consoleError(...a); try { appendFileSync(LOG_FILE, `${stamp()} ${a.join(' ')}\n`); } catch { /* ignore */ } };

/* ---------- state (data/state.json) ---------- */
mkdirSync(DATA, { recursive: true });
try { if (statSync(join(DATA, 'bot.log')).size > 2e6) renameSync(join(DATA, 'bot.log'), join(DATA, 'bot.old.log')); } catch { /* no log yet */ }
const state = Object.assign({ enabled: true, chats: {}, links: {}, seen: null }, existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : {});
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    writeFileSync(`${STATE_FILE}.tmp`, JSON.stringify(state, null, 2));
    renameSync(`${STATE_FILE}.tmp`, STATE_FILE);
  }, 500);
}
const chat = (jid) => (state.chats[jid] ||= { greetedAt: 0, pausedUntil: 0, hits: [], mediaAt: 0 });

/* ---------- the admin's own way of writing (data/state.json) ---------- */
// Replies the admin types on the phone become style examples for the AI. Messages with prices,
// numbers, links or account details are never kept, so the AI cannot copy them.
const MONEY = /(rp\.?\s?\d|\d\s?(rb|ribu|k|jt|juta)\b|\d[.,]\d{3}|\d{5,}|rek(ening)?\b|norek|bca|bri|bni|mandiri|dana|ovo|gopay|https?:|www\.|@)/i;
function learnStyle(text) {
  const t = String(text || '').trim();
  if (t.length < 6 || t.length > 300 || MONEY.test(t)) return;
  const list = (state.adminSamples ||= []).filter((x) => x !== t);
  list.push(t);
  state.adminSamples = list.slice(-40);
  save();
}
const adminSamples = () => (state.adminSamples || []).slice(-25);

/* ---------- recent conversation, for the AI (memory only, never written to disk) ---------- */
const AI_PER_CHAT_DAY = Number(process.env.BOT_AI_PER_CHAT_DAY) || 200; // guard against a runaway chat
const AI_PER_DAY = Number(process.env.BOT_AI_PER_DAY) || 3000;
const histories = new Map();
function remember(jid, role, text) {
  if (!text) return;
  const now = Date.now();
  const h = (histories.get(jid) || []).filter((m) => now - m.at < 6 * 3600e3);
  h.push({ role, text: text.slice(0, 2000), at: now });
  histories.set(jid, h.slice(-14));
}
const aiDay = { date: '', n: 0 };
function aiAllowed(c) {
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  if (aiDay.date !== today) { aiDay.date = today; aiDay.n = 0; }
  if (c.aiDate !== today) { c.aiDate = today; c.aiN = 0; }
  if (aiDay.n >= AI_PER_DAY || c.aiN >= AI_PER_CHAT_DAY) return false;
  aiDay.n++; c.aiN++;
  return true;
}

/* ---------- data from the website ---------- */
let contentCache = { at: 0, value: null };
async function content() {
  if (Date.now() - contentCache.at > 60e3) contentCache = { at: Date.now(), value: withDefaults(await store.getContent()) };
  return contentCache.value;
}

/** Saves the guest's number on the booking (admin → Reservasi → WhatsApp), when it has none yet. */
async function savePhone(bookingId, phone) {
  if (!phone) return;
  try {
    await store.withBookingLock(async () => {
      const b = await store.getBooking(bookingId);
      if (!b || b.phone) return;
      b.phone = phone;
      b.updatedAt = new Date().toISOString();
      await store.putBooking(b);
    });
    log(`Nomor ${phone} disimpan di reservasi ${bookingId.slice(0, 8).toUpperCase()}`);
  } catch (err) { log('Gagal menyimpan nomor tamu:', err.message); }
}

/* ---------- "this chat needs you" on Telegram (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID) ---------- */
async function alertAdmin(jid, msg, text, c) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  if (Date.now() - (c.alertedAt || 0) < 10 * 60e3) return; // at most one alert per chat per 10 minutes
  c.alertedAt = Date.now();
  const phone = await phoneOf(msg).catch(() => '');
  const who = msg.pushName || phone || digits(jid);
  const body = `💬 Chat WhatsApp butuh admin\nDari: ${who}${phone ? ` (${phone})` : ''}\nPesan: ${text.slice(0, 500)}\n\nBot sudah membalas "aku cek dulu" dan tetap menjawab pertanyaan lain sampai Anda membalas dari HP.`;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: body, ...(phone && { reply_markup: { inline_keyboard: [[{ text: 'Buka chat WhatsApp', url: `https://wa.me/62${phone.replace(/^0/, '')}` }]] } }) }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) log('Telegram gagal:', res.status);
  } catch (err) { log('Telegram gagal:', err?.name || 'error'); } // the URL holds the token: never logged
}

/* ---------- WhatsApp ---------- */
let sock = null;
const botMsgIds = new Set(); // messages the bot sent itself (not the admin typing)
const sendingTo = new Map(); // jid -> number of bot messages in flight
const globalHits = [];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const digits = (jid) => String(jid || '').split('@')[0].split(':')[0];
const ownJids = () => [sock?.user?.id && jidNormalizedUser(sock.user.id), sock?.user?.lid && jidNormalizedUser(sock.user.lid)].filter(Boolean);

/** The guest's phone number (08…) from a chat id, which may be a privacy id (@lid). */
async function phoneOf(msg) {
  const jid = msg.key.remoteJid;
  let pn = isPnUser(jid) ? jid : isPnUser(msg.key.remoteJidAlt) ? msg.key.remoteJidAlt : null;
  if (!pn && isLidUser(jid)) pn = await sock.signalRepository?.lidMapping?.getPNForLID(jid).catch(() => null);
  const d = pn && digits(pn);
  return d ? `0${d.replace(/^62/, '')}` : '';
}

/** Sends like a person: "typing…" first, a pause that grows with the length, then the message. */
async function send(jid, content, { spent = 0 } = {}) {
  const text = content.text || content.caption || '';
  sendingTo.set(jid, (sendingTo.get(jid) || 0) + 1);
  try {
    await sock.sendPresenceUpdate('composing', jid).catch(() => {});
    // An AI answer already took a few seconds to write: no extra pause then.
    // Typing time like a person (about 30 ms a letter), minus the time the AI already took.
    await sleep(Math.max(300, Math.min(1500 + text.length * 30, 7000) + Math.random() * 1000 - spent));
    remember(jid, 'assistant', text);
    const sent = await sock.sendMessage(jid, content);
    if (sent?.key?.id) { botMsgIds.add(sent.key.id); if (botMsgIds.size > 1000) botMsgIds.delete(botMsgIds.values().next().value); }
    await sock.sendPresenceUpdate('paused', jid).catch(() => {});
  } finally {
    setTimeout(() => sendingTo.set(jid, Math.max(0, (sendingTo.get(jid) || 1) - 1)), 3000);
  }
}

/** At most 6 replies per chat per 10 minutes and 20 per minute overall. */
function allowed(c) {
  const now = Date.now();
  c.hits = c.hits.filter((t) => now - t < 10 * 60e3);
  while (globalHits.length && now - globalHits[0] > 60e3) globalHits.shift();
  if (c.hits.length >= 20 || globalHits.length >= 40) return false;
  c.hits.push(now); globalHits.push(now);
  return true;
}

function textOf(message) {
  const m = normalizeMessageContent(message) || {};
  return {
    text: m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || m.documentMessage?.caption || m.documentWithCaptionMessage?.message?.documentMessage?.caption || '',
    media: Boolean(m.imageMessage || m.documentMessage || m.documentWithCaptionMessage || m.videoMessage),
    voice: Boolean(m.audioMessage),
    sticker: Boolean(m.stickerMessage),
    place: m.locationMessage || m.liveLocationMessage ? 'lokasi' : m.contactMessage || m.contactsArrayMessage ? 'kontak' : '',
    control: Boolean(m.protocolMessage || m.reactionMessage),
  };
}

async function onSelfCommand(jid, text) {
  const cmd = text.trim().toLowerCase();
  if (!/^bot\s+(on|off|status|reset)$/.test(cmd)) return;
  if (cmd === 'bot on') state.enabled = true;
  if (cmd === 'bot off') state.enabled = false;
  if (cmd === 'bot reset') for (const c of Object.values(state.chats)) { c.pausedUntil = 0; delete c.pauseReason; }
  save();
  const paused = Object.values(state.chats).filter((c) => c.pausedUntil > Date.now()).length;
  await send(jid, { text: `🤖 Bot ${state.enabled ? '*AKTIF*' : '*MATI*'}.\nChat yang sedang ditangani admin (bot diam): ${paused}.\nPerintah: bot on · bot off · bot status · bot reset (aktifkan lagi semua chat yang diam)` });
  log(`Perintah dari admin: ${cmd}`);
}

async function onMessage(msg) {
  const jid = msg.key.remoteJid;
  if (!jid || isJidGroup(jid) || isJidBroadcast(jid) || isJidStatusBroadcast(jid) || isJidNewsletter(jid)) return;
  const sentAt = Number(msg.messageTimestamp || 0) * 1000;
  if (sentAt && Date.now() - sentAt > 5 * 60e3) return; // old messages (history sync, reconnect)
  const { text, media, control, voice, sticker, place } = textOf(msg.message);
  if (control && !text) return;
  if (sticker && !text) return; // a sticker needs no answer

  if (msg.key.fromMe) {
    if (ownJids().includes(jidNormalizedUser(jid))) return onSelfCommand(jid, text);
    if (botMsgIds.has(msg.key.id) || sendingTo.get(jid)) return;
    remember(jid, 'assistant', text);
    learnStyle(text);
    // The admin typed in this chat: the bot steps aside.
    chat(jid).pausedUntil = Date.now() + PAUSE_MINUTES * 60e3;
    chat(jid).pauseReason = 'admin membalas dari HP';
    save();
    log(`Admin membalas ${digits(jid)}: bot diam di chat ini ${PAUSE_MINUTES} menit sejak pesan admin terakhir`);
    return;
  }

  const c = chat(jid);
  log(`Pesan masuk dari ${digits(jid)}: ${(text || (media ? '[foto/berkas]' : '')).slice(0, 80).replace(/\n/g, ' ')}`);
  remember(jid, 'user', text || (media ? '[mengirim foto/berkas]' : ''));
  const [data, bookings] = await Promise.all([content(), store.listBookings()]);
  let r = replyTo(text, { content: data, bookings });
  // With the AI on, the menu answers a bare greeting only: 'halo kak, ada villa untuk 30 orang?' goes to the AI.
  if (r?.intent === 'menu' && aiReady()) r = null; // the AI greets like a person, not with a menu
  // Same for the general info / villa list: "lokasi villa dinar 2 di mana?" gets a real answer.
  if (['info', 'list'].includes(r?.intent) && aiReady() && text.trim().split(/\s+/).length > 4) r = null;

  // A booking code is linked even when the bot is silent, so the DP confirmation still reaches the guest.
  if (r?.link) {
    state.links[r.link] = jid;
    save();
    const b = bookings.find((x) => x.id === r.link);
    if (b && !b.phone) phoneOf(msg).then((p) => savePhone(b.id, p));
  }
  if (!state.enabled) return log(`Pesan dari ${digits(jid)} tidak dibalas: bot MATI (ketik "bot on")`);
  if (c.pausedUntil > Date.now()) return log(`Pesan dari ${digits(jid)} tidak dibalas: chat sedang ditangani admin (${c.pauseReason || 'diam'}, ${Math.round((c.pausedUntil - Date.now()) / 60e3)} menit lagi)`);

  let out = r;
  if (!out && voice) out = { intent: 'voice', text: pick(['Maaf kak, aku lagi gak bisa dengerin VN nih 🙏 Boleh diketik aja?', 'Kak, VN-nya belum bisa aku putar sekarang. Ketik aja ya, biar cepet aku bantu 😊']) };
  if (!out && place && !text) out = { intent: place, text: `Siap kak, ${place}-nya udah aku terima 🙏 Ada yang mau ditanyain soal villa?` };
  if (!out && media && Date.now() - c.mediaAt > 30 * 60e3) {
    c.mediaAt = Date.now();
    out = { intent: 'media', text: 'Siap kak, udah aku terima ya. Aku cek dulu 🙏' };
  }
  const firstContact = Date.now() - c.greetedAt > 24 * 3600e3;
  // Any other question: Claude answers from the website's content and calendar.
  if (!out && text && aiReady()) {
    if (!aiAllowed(c)) log(`Batas jawaban AI hari ini tercapai untuk ${digits(jid)}`);
    else {
      await sock.sendPresenceUpdate('composing', jid).catch(() => {});
      const t0 = Date.now();
      const ai = await askAI(histories.get(jid) || [], { content: data, bookings, adminSamples: adminSamples() });
      if (ai) out = { intent: `${ai.model}${ai.handoff ? ' → admin' : ''}`, text: ai.text, handoff: ai.handoff, ai: true, spent: Date.now() - t0 };
      else await sock.sendPresenceUpdate('paused', jid).catch(() => {});
    }
  }
  if (!out && firstContact) out = { intent: 'menu', text: menuText(data.settings) };
  // Last resort: every AI failed (or none is set up). A short human reply, and the admin is told.
  if (!out && (text || media)) {
    out = { intent: 'cadangan', handoff: true, text: pick(['Bentar ya kak, aku cek dulu 🙏', 'Siap kak, aku cekin dulu ya, nanti aku kabarin 😊', 'Oke kak, sebentar ya aku lihat dulu 🙏']) };
    log(`Semua AI gagal untuk pesan dari ${digits(jid)}: dibalas kalimat cadangan`);
  }
  if (!out) return log(`Pesan dari ${digits(jid)} tidak dibalas: pesan kosong`);
  if (out.intent === 'menu' && Date.now() - c.greetedAt < 2 * 60e3) return;
  if (!allowed(c)) return log(`Batas balasan anti-spam tercapai untuk ${digits(jid)} (20 per 10 menit): pesan ini tidak dibalas`);

  if (out.intent === 'menu') c.greetedAt = Date.now();
  else if (firstContact) c.greetedAt = Date.now();
  // Handed to the admin: the bot keeps answering other questions, and the admin is told
  // (Telegram, if set up). The bot only goes quiet once the admin replies from the phone.
  if (out.intent === 'admin') { c.pausedUntil = Date.now() + 30 * 60e3; c.pauseReason = 'tamu minta bicara dengan admin'; }
  if (out.handoff) {
    log(`Chat ${digits(jid)} butuh admin: "${text.slice(0, 80).replace(/\n/g, ' ')}"`);
    alertAdmin(jid, msg, text, c);
  }
  save();

  if (out.image) {
    const src = /^https?:\/\//.test(out.image) ? out.image : join(ROOT, out.image.replace(/^\/+/, ''));
    if (/^https?:/.test(src) || existsSync(src)) await send(jid, { image: { url: src }, caption: out.caption });
    else await send(jid, { text: out.caption });
  } else if (out.ai) {
    const bubbles = out.text.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
    const parts = bubbles.length > 3 ? [...bubbles.slice(0, 2), bubbles.slice(2).join('\n\n')] : bubbles;
    for (const [i, part] of parts.entries()) await send(jid, { text: part }, { spent: i ? 0 : out.spent });
  } else await send(jid, { text: out.text });
  log(`Balas ${digits(jid)} (${out.intent}): ${(out.text || out.caption || '').slice(0, 120).replace(/\n/g, ' ')}`);
}

/* ---------- admin panel status changes → message to the guest ---------- */
async function pollStatuses() {
  let bookings;
  try { bookings = await store.listBookings(); } catch (err) { return log('Gagal membaca reservasi:', err.message); }
  const first = !state.seen;
  state.seen ||= {};
  const s = (await content()).settings;
  for (const b of bookings) {
    const prev = state.seen[b.id];
    state.seen[b.id] = b.status;
    if (first || prev === undefined || prev === b.status || !state.enabled || !sock?.user) continue;
    const text = statusChangeText(b, s);
    const target = state.links[b.id] || (b.phone && `62${b.phone.replace(/\D/g, '').replace(/^(62|0)/, '')}@s.whatsapp.net`);
    const fresh = !b.updatedAt || Date.now() - Date.parse(b.updatedAt) < 3 * 864e5;
    if (!text || !target || !fresh) continue;
    try { await send(target, { text }); log(`Status ${b.status} dikirim ke tamu ${bookingCode(b)}`); }
    catch (err) { log(`Gagal mengirim status ${bookingCode(b)}:`, err.message); }
  }
  const ids = new Set(bookings.map((b) => b.id));
  for (const id of Object.keys(state.seen)) if (!ids.has(id)) { delete state.seen[id]; delete state.links[id]; }
  save();
}

/* ---------- connection ---------- */
const usePairingCode = process.argv.includes('--kode');
let pairingAsked = false;

async function connect() {
  const { state: auth, saveCreds } = await useMultiFileAuthState(AUTH);
  const logger = pino({ level: 'silent' });
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: undefined }));
  sock = makeWASocket({
    ...(version && { version }),
    auth: { creds: auth.creds, keys: makeCacheableSignalKeyStore(auth.keys, logger) },
    logger,
    browser: Browsers.windows('Desktop'),
    markOnlineOnConnect: false, // the admin's phone keeps getting notifications
    syncFullHistory: false,
  });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr && !auth.creds.registered) {
      if (usePairingCode && !pairingAsked) {
        pairingAsked = true;
        const s = (await content()).settings;
        const number = (process.env.BOT_PHONE || s.whatsapp).replace(/\D/g, '');
        const code = await sock.requestPairingCode(number);
        log(`Kode tautan untuk ${number}: ${code}`);
        log('Di HP: WhatsApp → Perangkat tertaut → Tautkan perangkat → Tautkan dengan nomor telepon, lalu masukkan kode di atas.');
      } else if (!usePairingCode) {
        console.log('\nScan QR ini dari HP: WhatsApp → Perangkat tertaut → Tautkan perangkat\n');
        qrcode.generate(qr, { small: true });
      }
    }
    if (connection === 'open') {
      log(`✅ Bot tersambung sebagai ${digits(sock.user.id)}. Bot ${state.enabled ? 'AKTIF' : 'MATI (ketik "bot on" di chat ke diri sendiri)'}.`);
      log(aiReady() ? `🧠 Jawaban AI aktif: ${aiModels()}.` : '🧠 Jawaban AI belum aktif: isi GEMINI_API_KEY (gratis) atau ANTHROPIC_API_KEY di file .env.local (lihat bot/README.md).');
      if (!store.HAS_REDIS) log('⚠️  Belum ada kunci Upstash Redis: bot membaca data lokal .data/, bukan data website online. Lihat bot/README.md.');
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        rmSync(AUTH, { recursive: true, force: true });
        log('Perangkat dilepas dari WhatsApp. Jalankan lagi `npm start` lalu scan QR baru.');
        process.exit(1);
      }
      if (code === DisconnectReason.connectionReplaced) {
        log('Bot dibuka di jendela lain. Tutup salah satunya: jendela ini berhenti.');
        process.exit(2); // mulai-bot.bat does not restart on 2
      }
      log('Koneksi terputus, menyambung ulang…');
      setTimeout(connect, code === DisconnectReason.restartRequired ? 0 : 5000);
    }
  });
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    for (const msg of messages) {
      if (type !== 'notify' && !msg.key.fromMe) continue;
      try { await onMessage(msg); } catch (err) { log('Gagal memproses pesan:', err.message); }
    }
  });
}

await connect();
await pollStatuses();
setInterval(pollStatuses, POLL_SECONDS * 1000);
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    clearTimeout(saveTimer);
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
    log('Bot berhenti.');
    process.exit(0);
  });
}
