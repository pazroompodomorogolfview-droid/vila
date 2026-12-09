// Coerces admin-submitted content into the expected shape and safe values.
import { DEFAULT_CONTENT } from './defaults.js';
import { HttpError } from './http.js';

export const FACILITY_ICONS = ['pool', 'wifi', 'tv', 'ac', 'kitchen', 'parking', 'security', 'heater', 'bed', 'coffee', 'washer', 'gym', 'garden', 'bbq'];
export const GALLERY_CATEGORIES = ['kamar', 'interior', 'fasilitas', 'lingkungan'];

const str = (v, max = 300) => String(v ?? '').replace(/\s+$/g, '').slice(0, max);
const int = (v, min, max) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export function url(v) {
  const s = str(v, 1000).trim();
  if (!s) return '';
  if (s.startsWith('/uploads/')) return s;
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
  const rooms = list(input.rooms, 20).map((r, i) => {
    let id = slug(r.id || r.name) || `kamar-${i + 1}`;
    while (seenIds.has(id)) id += '-2';
    seenIds.add(id);
    return {
      id,
      name: str(r.name, 80) || `Kamar ${i + 1}`,
      tag: str(r.tag, 40),
      featured: Boolean(r.featured),
      maxGuests: int(r.maxGuests, 1, 50),
      bed: str(r.bed, 60),
      size: str(r.size, 30),
      description: str(r.description, 600),
      weekday: int(r.weekday, 0, 1e9),
      weekend: int(r.weekend || r.weekday, 0, 1e9),
      image: url(r.image),
    };
  });
  if (!rooms.length) throw new HttpError('Minimal harus ada 1 tipe kamar.');

  return {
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
      seoTitle: str(s.seoTitle, 120) || d.settings.seoTitle,
      seoDescription: str(s.seoDescription, 320) || d.settings.seoDescription,
    },
    hero: {
      eyebrow: str(input.hero?.eyebrow, 80),
      title: str(input.hero?.title, 80),
      titleAccent: str(input.hero?.titleAccent, 60),
      lead: str(input.hero?.lead, 500),
      image: url(input.hero?.image) || d.hero.image,
      imageAlt: str(input.hero?.imageAlt, 160),
    },
    stats: list(input.stats, 4).map((x) => ({ value: str(x.value, 10), unit: str(x.unit, 10), label: str(x.label, 50) })),
    about: {
      title: str(input.about?.title, 120),
      text: str(input.about?.text, 2000),
      image: url(input.about?.image) || d.about.image,
      badgeTitle: str(input.about?.badgeTitle, 40),
      badgeText: str(input.about?.badgeText, 80),
      points: list(input.about?.points, 8).map((p) => ({ text: str(p.text, 120) })).filter((p) => p.text),
    },
    rooms,
    roomsNote: str(input.roomsNote, 400),
    facilities: list(input.facilities, 16).map((f) => ({
      icon: FACILITY_ICONS.includes(f.icon) ? f.icon : 'bed',
      title: str(f.title, 50),
      text: str(f.text, 120),
    })),
    gallery: list(input.gallery, 60).map((g) => ({
      src: url(g.src),
      alt: str(g.alt, 160),
      category: GALLERY_CATEGORIES.includes(g.category) ? g.category : 'interior',
      size: ['normal', 'wide', 'tall'].includes(g.size) ? g.size : 'normal',
    })).filter((g) => g.src),
    distances: list(input.distances, 12).map((x) => ({ place: str(x.place, 80), time: str(x.time, 30) })).filter((x) => x.place),
    faq: list(input.faq, 30).map((x) => ({ q: str(x.q, 200), a: str(x.a, 1200) })).filter((x) => x.q && x.a),
    cta: {
      title: str(input.cta?.title, 120),
      text: str(input.cta?.text, 300),
      image: url(input.cta?.image) || d.cta.image,
    },
  };
}
