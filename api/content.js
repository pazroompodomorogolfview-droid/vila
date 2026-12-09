// GET /api/content — current content (admin). PUT — save content (admin).
import { getContent, saveContent, HAS_REDIS, IS_VERCEL } from '../lib/store.js';
import { withDefaults } from '../lib/defaults.js';
import { sanitizeContent, FACILITY_ICONS, GALLERY_CATEGORIES } from '../lib/validate.js';
import { json, readJson, requireAdmin, handle } from '../lib/http.js';
import { ICONS } from '../lib/page.js';

export const GET = handle(async (request) => {
  requireAdmin(request);
  return json({
    content: withDefaults(await getContent()),
    meta: {
      icons: FACILITY_ICONS,
      iconSvg: ICONS,
      categories: GALLERY_CATEGORIES,
      storage: HAS_REDIS ? 'redis' : IS_VERCEL ? 'none' : 'local',
      uploads: Boolean(process.env.BLOB_READ_WRITE_TOKEN) || !IS_VERCEL,
    },
  });
});

export const PUT = handle(async (request) => {
  requireAdmin(request);
  const content = sanitizeContent(await readJson(request, 500_000));
  await saveContent(content);
  return json({ ok: true, content });
});
