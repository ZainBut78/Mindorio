import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const config: NextConfig = {
  // Fully static site → Cloudflare Pages serves ./out
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
  // Workspace packages are consumed as TypeScript source.
  transpilePackages: [
    '@mindorio/core',
    '@mindorio/content',
    '@mindorio/seo',
    '@mindorio/ui',
    '@mindorio/engine-solitaire',
    '@mindorio/engine-sudoku',
    '@mindorio/engine-wordsearch',
    '@mindorio/engine-typing',
    '@mindorio/engine-lines',
    '@mindorio/engine-quiz',
    '@mindorio/engine-braintest',
  ],
  turbopack: { root },
  outputFileTracingRoot: root,
};

export default withNextIntl(config);
