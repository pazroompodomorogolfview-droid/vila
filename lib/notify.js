// Tells the admin when a guest books from the website, so a paid DP is never missed while its dates
// are held: a Telegram message (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID) and/or an email through
// Resend (RESEND_API_KEY + the email set in the admin). Never throws: a failed message must not
// fail the booking.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rupiah = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const time = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

export const notifyReady = () => Boolean(process.env.RESEND_API_KEY);

/** Telegram bot (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID): instant on the admin's phone, no domain needed. */
export const telegramReady = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);

/** Sends every channel that is set up; resolves to the number of messages sent. */
export async function notifyAdmin(booking, settings, origin) {
  const email = notifyReady() && settings?.notifyEmail;
  if (!email && !telegramReady()) return 0;
  const dp = booking.type === 'dp';
  const code = booking.id.slice(0, 8).toUpperCase();
  const subject = dp
    ? `DP masuk #${code}: ${booking.name}, ${booking.villaName} (cek sebelum ${time(booking.holdUntil)})`
    : `Permintaan survey #${code}: ${booking.name}, ${booking.villaName}`;
  const rows = [
    ['Kode booking', `#${code}`],
    ['Nama', booking.name],
    ['Villa', booking.villaName],
    ['Tanggal', `${day(booking.checkin)} → ${day(booking.checkout)} (${booking.nights} malam)`],
    ['Tamu', `${booking.guests} orang`],
    dp && booking.dpAmount && ['DP', `${rupiah(booking.dpAmount)} dari total ${rupiah(booking.total)}`],
    dp && ['Tanggal dikunci sampai', `${time(booking.holdUntil)} WIB`],
    booking.surveyDate && ['Rencana survey', day(booking.surveyDate)],
    booking.notes && ['Pesan tamu', booking.notes],
  ].filter(Boolean);
  const admin = `${(settings.siteUrl || origin).replace(/\/$/, '')}/admin#reservasi`;
  const lead = dp
    ? 'Tamu sudah membayar DP lewat QRIS dan mengunggah bukti transfer. Cocokkan dengan mutasi QRIS Anda, lalu konfirmasi di admin sebelum waktu kunci habis.'
    : 'Ada permintaan survey baru dari website. Tanggal belum dikunci sampai tamu membayar DP.';
  // The proof photo itself is not attached: it stays private and opens only in the admin panel.
  const html = `<div style="font-family:Arial,sans-serif;color:#1F1B15;max-width:560px">
<h2 style="margin:0 0 8px;color:#0B281E">${esc(dp ? 'DP masuk, perlu dicek' : 'Permintaan survey baru')}</h2>
<p style="margin:0 0 16px;color:#554E45">${esc(lead)}</p>
<table style="border-collapse:collapse;width:100%">${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#554E45;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>
<p style="margin:20px 0"><a href="${esc(admin)}" style="background:#0B281E;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Buka reservasi di admin</a></p>
</div>`;
  const text = `${lead}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nBuka admin: ${admin}`;
  const sends = [];
  if (email) {
    sends.push(post('email', 'https://api.resend.com/emails', { Authorization: `Bearer ${process.env.RESEND_API_KEY}` }, {
      // Without a verified domain, Resend only sends from its test address to the account's own email.
      from: process.env.NOTIFY_FROM || `${String(settings.siteName || 'Villa').replace(/[<>"\r\n]/g, '')} <onboarding@resend.dev>`,
      to: [email], subject, html, text,
    }));
  }
  if (telegramReady()) {
    const tg = `<b>${esc(dp ? '💰 DP masuk, perlu dicek' : '📅 Permintaan survey baru')}</b>\n${esc(lead)}\n\n${rows.map(([k, v]) => `${esc(k)}: <b>${esc(v)}</b>`).join('\n')}`;
    sends.push(post('telegram', `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {}, {
      chat_id: process.env.TELEGRAM_CHAT_ID, text: tg, parse_mode: 'HTML', link_preview_options: { is_disabled: true },
      reply_markup: { inline_keyboard: [[{ text: 'Buka reservasi di admin', url: admin }]] },
    }));
  }
  return (await Promise.all(sends)).filter(Boolean).length;
}

/** POSTs JSON; true on success. Logs (without the URL, which holds the bot token) and never throws. */
async function post(channel, url, headers, body) {
  try {
    const res = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(6000) });
    if (!res.ok) { console.error(`notifyAdmin ${channel}`, res.status, (await res.text().catch(() => '')).slice(0, 300)); return false; }
    return true;
  } catch (err) { console.error(`notifyAdmin ${channel}`, err?.name || 'error'); return false; }
}
