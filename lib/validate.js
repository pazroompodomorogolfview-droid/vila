// Coerces admin-submitted content into the expected shape and safe values.
import { DEFAULT_CONTENT, CONTENT_VERSION, VILLA_FEATURES } from './defaults.js';
import { HttpError } from './http.js';

export const FACILITY_ICONS = ['pool', 'mic', 'bbq', 'heater', 'kitchen', 'wifi', 'tv', 'parking', 'mountain', 'hall', 'garden', 'coffee', 'bed', 'security'];

const str = (v, max = 300) => String(v ?? '').replace(/\s+$/g, '').slice(0, max);
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
/** Optional whole number: empty / invalid → null (= "not known yet"). */
const optInt = (v, min, max) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min ? Math.min(max, n) : null;
};
const texts = (v, max, len) => list(v, max).map((p) => ({ text: str(p?.text, len) })).filter((p) => p.text);

export function url(v) {
  const s = str(v, 1000).trim();
  if (!s) return '';
  if (s.startsWith('/uploads/') || /^\/assets\/(video|img)\/[\w.-]+$/.test(s)) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch { return ''; }
}

const slug = (v) => str(v, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function sanitizeContent(input) {
  if (!input || typeof input !== 'object') throw new HttpError('Konten tidak valid.');
  const d = DEFAULT_CONTENT;
  const s = input.settings || {};
  const wa = String(s.whatsapp || '').replace(/\D/g, '').replace(/^0/, '62');
  if (!/^62\d{8,13}$/.test(wa)) throw new HttpError('Nomor WhatsApp tidak valid. Contoh: 085129427471');

  const seenIds = new Set();
  const villas = list(input.villas, 40).map((v, i) => {
    let id = slug(v.id || v.name) || `villa-${i + 1}`;
    while (seenIds.has(id)) id += '-2';
    seenIds.add(id);
    return {
      id,
      name: str(v.name, 80) || `Villa ${i + 1}`,
      area: str(v.area, 120),
      bedrooms: optInt(v.bedrooms, 1, 50),
      bathrooms: optInt(v.bathrooms, 1, 50),
      capacity: optInt(v.capacity, 1, 500),
      price: optInt(v.price, 1000, 1e9),
      features: [...new Set(list(v.features, 20).filter((f) => f in VILLA_FEATURES))],
      description: str(v.description, 400),
      image: url(v.image),
      imageAlt: str(v.imageAlt, 160),
      gallery: list(v.gallery, 40).map((p) => ({ src: url(p?.src), alt: str(p?.alt, 160) })).filter((p) => p.src),
      videos: list(v.videos, 12).map((x) => ({ url: url(x?.url), title: str(x?.title, 120) })).filter((x) => x.url),
      details: str(v.details, 4000),
      mapsUrl: url(v.mapsUrl),
    };
  });
  if (!villas.length) throw new HttpError('Minimal harus ada 1 villa.');

  return {
    version: CONTENT_VERSION,
    settings: {
      siteName: str(s.siteName, 100) || d.settings.siteName,
      siteUrl: url(s.siteUrl).replace(/\/$/, ''),
      whatsapp: wa,
      instagram: url(s.instagram),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s.email || '').trim()) ? String(s.email).trim().slice(0, 120) : '',
      address: str(s.address, 300),
      mapsQuery: str(s.mapsQuery, 200) || d.settings.mapsQuery,
      checkin: str(s.checkin, 10) || d.settings.checkin,
      checkout: str(s.checkout, 10) || d.settings.checkout,
      dpPercent: optInt(s.dpPercent, 10, 100) ?? d.settings.dpPercent,
      holdHours: optInt(s.holdHours, 2, 48) ?? d.settings.holdHours,
      notifyEmail: /^[^\s@<>",]+@[^\s@<>",]+\.[^\s@<>",]+$/.test(String(s.notifyEmail || '').trim()) ? String(s.notifyEmail).trim().slice(0, 120) : '',
      qris: url(s.qris) || d.settings.qris,
      seoTitle: str(s.seoTitle, 120) || d.settings.seoTitle,
      seoDescription: str(s.seoDescription, 320) || d.settings.seoDescription,
    },
    hero: {
      eyebrow: str(input.hero?.eyebrow, 80),
      title: str(input.hero?.title, 120) || d.hero.title,
      lead: str(input.hero?.lead, 500),
      image: url(input.hero?.image) || d.hero.image,
      imageAlt: str(input.hero?.imageAlt, 160),
      video: input.hero && 'video' in input.hero ? url(input.hero.video) : d.hero.video, // '' = photo only
    },
    about: {
      title: str(input.about?.title, 120),
      text: str(input.about?.text, 2000),
      sister: str(input.about?.sister, 200),
      image: url(input.about?.image) || d.about.image,
      imageAlt: str(input.about?.imageAlt, 160),
      video: input.about && 'video' in input.about ? url(input.about.video) : d.about.video,
      points: texts(input.about?.points, 8, 120),
    },
    villas,
    villasNote: str(input.villasNote, 400),
    facilities: list(input.facilities, 16).map((f) => ({
      icon: FACILITY_ICONS.includes(f.icon) ? f.icon : 'mountain',
      title: str(f.title, 50),
      text: str(f.text, 120),
    })).filter((f) => f.title),
    facilitiesNote: str(input.facilitiesNote, 300),
    facilitiesVideo: 'facilitiesVideo' in input ? url(input.facilitiesVideo) : d.facilitiesVideo,
    attractions: list(input.attractions, 12).map((x) => ({ name: str(x.name, 80), text: str(x.text, 160) })).filter((x) => x.name),
    travelNote: str(input.travelNote, 400),
    policy: {
      payment: texts(input.policy?.payment, 8, 200),
      cancel: texts(input.policy?.cancel, 8, 200),
    },
    sectionVideos: Object.fromEntries(Object.keys(d.sectionVideos).map((k) => [k,
      input.sectionVideos && k in input.sectionVideos ? url(input.sectionVideos[k]) : d.sectionVideos[k]])),
    faq: list(input.faq, 30).map((x) => ({ q: str(x.q, 200), a: str(x.a, 1200) })).filter((x) => x.q && x.a),
    cta: {
      title: str(input.cta?.title, 120),
      text: str(input.cta?.text, 300),
      image: url(input.cta?.image) || d.cta.image,
      video: input.cta && 'video' in input.cta ? url(input.cta.video) : d.cta.video,
    },
  };
}
