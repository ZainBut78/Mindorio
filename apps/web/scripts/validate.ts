import { allPages, textBundles, validateRegistry } from '@mindorio/content';
import { checkHreflang } from '@mindorio/seo';
import { SITE_URL } from '../src/lib/site';

const problems = [
  ...validateRegistry(allPages, textBundles.en),
  ...checkHreflang(allPages, SITE_URL).map((p) => `${p.id}: hreflang – ${p.message}`),
];

if (problems.length > 0) {
  console.error(`\nBUILD STOPPED – route registry has ${problems.length} problem(s):\n`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  console.error('');
  process.exit(1);
}
console.log(
  `✓ route registry valid (${allPages.length} pages × 5 locales, hreflang complete, titles/descriptions unique)`,
);
