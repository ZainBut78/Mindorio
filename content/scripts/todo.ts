import { LOCALES } from '@mindorio/core';
import { registry, textBundles } from '../index';

let routeTodos = 0;
for (const locale of LOCALES) {
  if (locale === 'en') continue;
  const meta = registry.filter((e) => e.locales[locale].translation === 'todo').length;
  const body = registry.filter((e) => !textBundles[locale][e.id]).length;
  routeTodos += meta + body;
  console.log(
    `${locale.padEnd(6)} meta needing review: ${meta}/${registry.length}   body texts missing: ${body}/${registry.length}`,
  );
}
console.log(`\nTODO-translate items: ${routeTodos}`);
