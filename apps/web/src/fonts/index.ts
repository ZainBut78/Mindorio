import { Inter, Playfair_Display } from 'next/font/google';

/**
 * Variable fonts: Playfair Display covers 600/700, Inter 400/600/700.
 * Both load `latin` + `latin-ext` (Turkish ğ ş ı İ, Polish ą ę ł ś ż ź ć ń ó, Portuguese, Italian)
 * from the same self-hosted files; unicode-range makes the browser fetch only what a page uses.
 * display:swap + next/font's size-adjusted fallback keeps layout shift at 0.
 *
 * Preloads: Turbopack emits the `latin` AND `latin-ext` preloads on every page. English only needs
 * latin, so scripts/postbuild.ts removes the latin-ext preloads from /en/ and asserts that tr/it/pl/pt-br
 * keep all four (see "font preloads" there). Do not turn the preloads off here, that would lose them
 * on the four languages that need them.
 */
export const playfair = Playfair_Display({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-playfair',
  display: 'swap',
});
export const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-inter',
  display: 'swap',
});
