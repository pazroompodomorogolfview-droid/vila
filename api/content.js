// GET /api/content — current content (admin). PUT — save content (admin).
import { getContent, saveContent, HAS_REDIS, IS_VERCEL } from '../lib/store.js';
import { withDefaults, VILLA_FEATURES } from '../lib/defaults.js';
import { sanitizeContent, FACILITY_ICONS } from '../lib/validate.js';
import { json, readJson, requireAdmin, handle, weakPassword } from '../lib/http.js';
import { ICONS } from '../lib/page.js';
import { notifyReady, telegramReady } from '../lib/notify.js';

export const GET = handle(async (request) => {
  await requireAdmin(request);
  return json({
    content: withDefaults(await getContent()),
    meta: {
      icons: FACILITY_ICONS,
      iconSvg: ICONS,
      features: VILLA_FEATURES,
      storage: HAS_REDIS ? 'redis' : IS_VERCEL ? 'none' : 'local',
      uploads: Boolean(process.env.BLOB_READ_WRITE_TOKEN) || !IS_VERCEL,
      weakPassword: weakPassword(),
      notify: notifyReady(),
      telegram: telegramReady(),
    },
  });
});

export const PUT = handle(async (request) => {
  await requireAdmin(request);
  const content = sanitizeContent(await readJson(request, 500_000));
  await saveContent(content);
  return json({ ok: true, content });
});
