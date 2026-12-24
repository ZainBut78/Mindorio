// Tiny static server for ./out that behaves like Cloudflare Pages: directory index.html,
// trailing-slash redirects, gzip, `_redirects` (exact rules) and `_headers` (path rules incl. trailing /*).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../out');
const port = Number(process.env.PORT ?? 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

async function parseRedirects() {
  try {
    const text = await readFile(path.join(root, '_redirects'), 'utf8');
    return text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .map((l) => {
        const [from, to, status] = l.split(/\s+/);
        return { from, to, status: Number(status ?? 302) };
      });
  } catch {
    return [];
  }
}

async function parseHeaders() {
  try {
    const text = await readFile(path.join(root, '_headers'), 'utf8');
    const rules = [];
    let cur = null;
    for (const raw of text.split('\n')) {
      if (!raw.trim() || raw.trim().startsWith('#')) continue;
      if (!/^\s/.test(raw)) {
        cur = { pattern: raw.trim(), headers: {} };
        rules.push(cur);
      } else if (cur) {
        const i = raw.indexOf(':');
        cur.headers[raw.slice(0, i).trim()] = raw.slice(i + 1).trim();
      }
    }
    return rules;
  } catch {
    return [];
  }
}

const matches = (pattern, p) =>
  pattern.endsWith('*') ? p.startsWith(pattern.slice(0, -1)) : pattern === p;

async function resolveFile(urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, '');
  const full = path.join(root, clean);
  if (!full.startsWith(root)) return null;
  try {
    const s = await stat(full);
    if (s.isDirectory()) {
      if (!urlPath.endsWith('/')) return { redirect: `${urlPath}/` };
      return { file: path.join(full, 'index.html') };
    }
    return { file: full };
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  // Re-read on every request so a rebuild (e.g. indexing on/off) is picked up without restarting.
  const redirects = await parseRedirects();
  const headerRules = await parseHeaders();
  const url = new URL(req.url ?? '/', 'http://localhost');
  const extra = {};
  for (const rule of headerRules) {
    if (matches(rule.pattern, url.pathname)) Object.assign(extra, rule.headers);
  }

  const redirect = redirects.find((r) => r.from === url.pathname);
  if (redirect) {
    res.writeHead(redirect.status, { Location: redirect.to, ...extra });
    return res.end();
  }

  const r = await resolveFile(url.pathname);
  if (r?.redirect) {
    res.writeHead(308, { Location: r.redirect + url.search, ...extra });
    return res.end();
  }
  try {
    if (!r?.file) throw new Error('not found');
    const type = MIME[path.extname(r.file)] ?? 'application/octet-stream';
    const zip = /text|json|xml/.test(type) && /gzip/.test(req.headers['accept-encoding'] ?? '');
    const file = await readFile(r.file);
    const body = zip ? gzipSync(file) : file;
    res.writeHead(200, {
      'Content-Type': type,
      ...(zip ? { 'Content-Encoding': 'gzip' } : {}),
      ...extra,
    });
    return res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    let body = 'Not found';
    try {
      body = await readFile(path.join(root, '404.html'), 'utf8');
    } catch {
      /* no 404.html */
    }
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...extra });
    return res.end(body);
  }
}).listen(port, () => console.log(`Serving ${root} on http://localhost:${port}`));
