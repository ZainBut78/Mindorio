import { registry, textBundles, validateRegistry } from '../index';

const errors = validateRegistry(registry, textBundles.en);
if (errors.length > 0) {
  console.error(
    `\nRoute registry is INVALID (${errors.length} problem${errors.length === 1 ? '' : 's'}):\n`,
  );
  for (const e of errors) console.error(`  ✗ ${e}`);
  console.error('');
  process.exit(1);
}
console.log(`✓ route registry valid: ${registry.length} pages × 5 locales`);
