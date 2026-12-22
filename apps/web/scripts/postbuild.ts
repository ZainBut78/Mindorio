import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_LOCALE, LOCALES } from '@mindorio/core';
import { pathOf, registry } from '@mindorio/content';
import {
  buildHeadersFile,
  buildLocaleSitemap,
  buildRobotsTxt,
  buildSitemapIndex,
  sitemapFileName,
} from '@mindorio/seo';
import { INDEXING, SITE_URL } from '../src/lib/site';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../out');
// Pages that exist in a locale (partial-locale pages like sudoku-evil have fewer).
const pageCount = registry.reduce((n, e) => n + Object.keys(e.locales).length, 0);
const lastmod = new Date().toISOString().slice(0, 10);

// 1) Every registry page must exist as static HTML.
const missing: string[] = [];
for (const entry of registry) {
  for (const locale of LOCALES) {
    if (!entry.locales[locale]) continue; // pages that do not exist in this locale
    const file = path.join(out, pathOf(entry, locale), 'index.html');
    if (!existsSync(file)) missing.push(pathOf(entry, locale));
  }
}
if (missing.length > 0) {
  console.error(`✗ missing from out/: ${missing.join(', ')}`);
  process.exit(1);
}

// 2) Font preloads per locale (see src/fonts/index.ts):
//    English preloads only the `latin` files; tr/it/pl/pt-br also preload `latin-ext`
//    so Turkish / Polish / Portuguese / Italian letters never swap after first paint.
async function filesUnder(dir: string, ext: string): Promise<string[]> {
  const found: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) found.push(...(await filesUnder(p, ext)));
    else if (e.name.endsWith(ext)) found.push(p);
  }
  return found;
}

const extFiles = new Set<string>();
for (const f of await filesUnder(path.join(out, '_next/static'), '.css')) {
  const css = await readFile(f, 'utf8');
  for (const m of css.matchAll(/@font-face\{[^}]*\}/g)) {
    const face = m[0];
    // latin-ext = the subset whose unicode-range starts at U+0100 (Ā …).
    if (!/unicode-range:\s*u\+0*100-0*2ba/i.test(face)) continue;
    const file = /url\(([^)]+\.woff2)\)/.exec(face)?.[1]?.split('/').pop();
    if (file) extFiles.add(file);
  }
}
if (extFiles.size !== 2) {
  console.error(`✗ expected 2 latin-ext font files (Inter, Playfair), found ${extFiles.size}`);
  process.exit(1);
}

const preloadRe =
  /<link rel="preload"[^>]*href="[^"]*\/media\/([^"/]+\.woff2)"[^>]*as="font"[^>]*\/?>/g;
const fontPreloads = (html: string): { file: string; tag: string }[] =>
  [...html.matchAll(preloadRe)].map((m) => ({ file: m[1] ?? '', tag: m[0] }));

/**
 * Next also repeats every preload as a flight hint (`:HL["/_next/static/media/x.woff2","font",{…}]`) in the
 * inline RSC payload and in the *.txt files used for client navigation; React turns those back into
 * preload links after hydration. English must lose them too, or the browser fetches latin-ext anyway.
 */
function stripFontHints(text: string): string {
  let out = text;
  for (const f of extFiles) {
    const re = new RegExp(
      `:HL\\[\\\\?"[^"\\\\]*/${f.replace(/\./g, '\\.')}\\\\?",[^\\]]*\\](?:\\\\n|\\n)`,
      'g',
    );
    out = out.replace(re, '');
  }
  return out;
}

// English flight payloads (client navigation files) lose the latin-ext hints as well.
for (const file of await filesUnder(path.join(out, DEFAULT_LOCALE), '.txt')) {
  const text = await readFile(file, 'utf8');
  const stripped = stripFontHints(text);
  if (stripped !== text) await writeFile(file, stripped);
}

const fontErrors: string[] = [];
for (const file of await filesUnder(out, '.html')) {
  const rel = path.relative(out, file).replaceAll('\\', '/');
  const lang = rel.split('/')[0] ?? '';
  const isEnglish = lang === DEFAULT_LOCALE || rel === '404.html';
  let html = await readFile(file, 'utf8');
  if (isEnglish) {
    for (const { file: f, tag } of fontPreloads(html)) {
      if (extFiles.has(f)) html = html.replace(tag, '');
    }
    html = stripFontHints(html);
    await writeFile(file, html);
  }
  if (isEnglish && [...extFiles].some((f) => html.includes(f)))
    fontErrors.push(`${rel}: still references a latin-ext font file`);
  const pre = fontPreloads(html);
  const ext = pre.filter((p) => extFiles.has(p.file)).length;
  if (isEnglish && ext !== 0) fontErrors.push(`${rel}: latin-ext must NOT be preloaded`);
  if ((LOCALES as readonly string[]).includes(lang) && !isEnglish) {
    if (ext !== 2) fontErrors.push(`${rel}: latin-ext preloads expected 2, found ${ext}`);
    if (pre.length !== 4) fontErrors.push(`${rel}: expected 4 font preloads, found ${pre.length}`);
  }
  if (isEnglish && rel !== '404.html' && pre.length !== 2)
    fontErrors.push(`${rel}: expected 2 font preloads, found ${pre.length}`);
}
if (fontErrors.length > 0) {
  console.error(`✗ font preloads:\n  ${fontErrors.join('\n  ')}`);
  process.exit(1);
}

// 3) Sitemaps, robots.txt and _headers are generated from the registry.
for (const locale of LOCALES) {
  await writeFile(
    path.join(out, sitemapFileName(locale)),
    buildLocaleSitemap(locale, registry, SITE_URL, lastmod),
  );
}
await mkdir(out, { recursive: true });
await writeFile(path.join(out, 'sitemap.xml'), buildSitemapIndex(SITE_URL, lastmod));
await writeFile(path.join(out, 'robots.txt'), buildRobotsTxt(SITE_URL));
await writeFile(path.join(out, '_headers'), buildHeadersFile(INDEXING));

console.log(
  `✓ postbuild: ${pageCount} pages, ${LOCALES.length} sitemaps + index, robots.txt, _headers (indexing ${INDEXING ? 'ON' : 'OFF → noindex'})`,
);
