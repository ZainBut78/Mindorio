import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCALES } from '@mindorio/core';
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
const lastmod = new Date().toISOString().slice(0, 10);

// 1) Every registry page must exist as static HTML.
const missing: string[] = [];
for (const entry of registry) {
  for (const locale of LOCALES) {
    const file = path.join(out, pathOf(entry, locale), 'index.html');
    if (!existsSync(file)) missing.push(pathOf(entry, locale));
  }
}
if (missing.length > 0) {
  console.error(`✗ missing from out/: ${missing.join(', ')}`);
  process.exit(1);
}

// 2) Sitemaps, robots.txt and _headers are generated from the registry.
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
  `✓ postbuild: ${registry.length * LOCALES.length} pages, ${LOCALES.length} sitemaps + index, robots.txt, _headers (indexing ${INDEXING ? 'ON' : 'OFF → noindex'})`,
);
