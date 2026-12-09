// `npm run check` — syntax-check all JS and render the page once with default content.
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const files = ['serve.mjs', ...['api', 'lib', 'assets/js', 'admin', 'scripts'].flatMap((d) =>
  readdirSync(d).filter((f) => /\.m?js$/.test(f)).map((f) => join(d, f)))];
for (const f of files) execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });

const { renderPage } = await import('../lib/page.js');
const { withDefaults } = await import('../lib/defaults.js');
const { sanitizeContent } = await import('../lib/validate.js');
const content = withDefaults(null);
sanitizeContent(content); // defaults must pass validation
const html = renderPage(content, { origin: 'https://example.com' });
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
if (!html.includes('6285129427471')) throw new Error('WhatsApp number missing');
console.log(`OK — ${files.length} files, page ${Math.round(html.length / 1024)} KB`);
