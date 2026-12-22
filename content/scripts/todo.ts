import { LOCALES } from '@mindorio/core';
import { registry, textBundles } from '../index';

let routeTodos = 0;
for (const locale of LOCALES) {
  if (locale === 'en') continue;
  const pages = registry.filter((e) => e.locales[locale]);
  const meta = pages.filter((e) => e.locales[locale]?.translation === 'todo').length;
  const body = pages.filter((e) => !textBundles[locale][e.id]).length;
  routeTodos += meta + body;
  console.log(
    `${locale.padEnd(6)} meta needing review: ${meta}/${pages.length}   body texts missing: ${body}/${pages.length}`,
  );
}
console.log(`\nTODO-translate items: ${routeTodos}`);
