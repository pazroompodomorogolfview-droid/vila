// Local development server: `npm run dev`
// Mirrors the Vercel setup: static files + /api/* functions + the same rewrites.
// Without Redis/Blob env vars, data is stored in .data/ and uploads in uploads/.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
process.chdir(root);

// Load .env.local (simple KEY=VALUE parser)
for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const port = Number(process.env.PORT) || 5173;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
};
const PUBLIC = ['assets', 'admin', 'uploads', 'favicon.svg', 'site.webmanifest', '404.html'];
const REWRITES = { '/': '/api/page', '/robots.txt': '/api/seo?f=robots', '/sitemap.xml': '/api/seo?f=sitemap', '/admin': '/admin/index.html', '/admin/': '/admin/index.html' };

async function callApi(name, req, res, url) {
  const file = join(root, 'api', `${name}.js`);
  if (!/^[a-z-]+$/.test(name) || !existsSync(file)) return false;
  const mod = await import(pathToFileURL(file).href);
  const handler = mod[req.method];
  if (!handler) { res.writeHead(405).end(); return true; }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
  const request = new Request(url, { method: req.method, headers: req.headers, body });
  const response = await handler(request);
  const headers = {};
  response.headers.forEach((v, k) => { headers[k] = v; });
  res.writeHead(response.status, headers);
  res.end(Buffer.from(await response.arrayBuffer()));
  return true;
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    const villaMatch = /^\/villa\/([a-z0-9-]+)\/?$/.exec(url.pathname);
    const target = REWRITES[url.pathname] || (villaMatch && `/api/villa?id=${villaMatch[1]}`);
    const effective = target ? new URL(target, url) : url;
    if (target) for (const [k, v] of url.searchParams) effective.searchParams.set(k, v);

    if (effective.pathname.startsWith('/api/')) {
      if (await callApi(effective.pathname.slice(5), req, res, effective)) return;
    } else {
      const path = decodeURIComponent(effective.pathname);
      const file = normalize(join(root, path));
      const top = file.slice(root.length + 1).split(sep)[0];
      if (file.startsWith(root + sep) && PUBLIC.includes(top) && (await stat(file).catch(() => null))?.isFile()) {
        const type = types[extname(file).toLowerCase()] || 'application/octet-stream';
        const data = await readFile(file);
        const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
        if (range && type.startsWith('video/')) { // videos need byte ranges to stream and loop
          const startByte = range[1] ? Number(range[1]) : data.length - Number(range[2]);
          const endByte = range[1] && range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
          res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${startByte}-${endByte}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': endByte - startByte + 1 });
          res.end(data.subarray(startByte, endByte + 1));
          return;
        }
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache', ...(type.startsWith('video/') && { 'Accept-Ranges': 'bytes' }) });
        res.end(data);
        return;
      }
    }
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(await readFile(join(root, '404.html')));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500).end('Server error');
  }
}).listen(port, () => {
  console.log(`Website : http://localhost:${port}`);
  console.log(`Admin   : http://localhost:${port}/admin  (password: ${process.env.ADMIN_PASSWORD ? 'dari .env.local' : 'admin123 — hanya lokal'})`);
});
