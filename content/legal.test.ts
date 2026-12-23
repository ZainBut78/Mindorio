import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '@mindorio/core';
import { CONTACT_EMAIL, getText, OWNER, registry } from './index';

const ROOT = path.resolve(import.meta.dirname, '..');

/**
 * Every place in the code that saves something, and the name in the cookie policy.
 * A new one makes the test below fail: add it here, and to the table in all five languages.
 */
const NAME_IN_POLICY: Record<string, string> = {
  LARGE_TEXT_KEY: 'largeText',
  BOARD_THEME_KEY: 'boardTheme',
  STREAK_KEY: 'streak',
  'saveKey(gameId, daily !== null)': 'game:…',
  'resultKey(gameId, daily !== null)': 'result:…',
  'bestKey(gameId)': 'best:…',
  BEST_KEY: 'typing-best',
  DONE_KEY: 'typing-lessons',
  KEYBOARD_KEY: 'typing-keyboard',
  LAYOUT_KEY: 'typing-layout',
};

/** The first part of every storageSetJSON(…) call: the key. */
function keysInCode(): string[] {
  const files = globSync(['apps/web/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'], {
    cwd: ROOT,
  }).filter((file) => !file.includes('.test.') && !file.endsWith('storage.ts'));
  return files.flatMap((file) => {
    const code = readFileSync(path.join(ROOT, file), 'utf8');
    expect(code, `${file} must save with storageSetJSON`).not.toMatch(
      /document\.cookie|localStorage\.setItem|storageSet\(/,
    );
    const calls = code.matchAll(/storageSetJSON\(\s*((?:[^(),]|\([^()]*\))+),/g);
    return [...calls].map((call) => call[1]!.trim());
  });
}

describe('cookie policy', () => {
  it('has a name for everything that the code saves', () => {
    expect([...new Set(keysInCode())].sort()).toEqual(Object.keys(NAME_IN_POLICY).sort());
  });

  it.each(LOCALES)('%s: the table lists exactly these names', (locale) => {
    const tables = getText(locale, 'legal-cookies').text.sections.flatMap((s) => s.table ?? []);
    expect(tables).toHaveLength(1);
    const names = tables[0]!.rows.map(([name]) => name);
    expect(names).toEqual(Object.values(NAME_IN_POLICY).map((name) => `mindorio:${name}`));
    for (const [, purpose] of tables[0]!.rows) expect(purpose!.length).toBeGreaterThan(10);
  });
});

describe.each(LOCALES)('legal pages: %s', (locale) => {
  const allText = (id: string): string => JSON.stringify(getText(locale, id).text);
  const legalIds = registry.filter((entry) => entry.type === 'legal').map((entry) => entry.id);

  it('name the owner and the email address, and leave no place open', () => {
    for (const id of ['legal-privacy', 'legal-terms', 'legal-about', 'legal-contact']) {
      expect(allText(id), id).toContain(OWNER);
      expect(allText(id), id).toContain(CONTACT_EMAIL);
    }
    for (const id of legalIds) expect(allText(id), id).not.toMatch(/\{\w+\}/);
  });

  it('show the date of the last change', () => {
    for (const id of ['legal-privacy', 'legal-cookies', 'legal-terms'])
      expect(getText(locale, id).text.lead, id).toMatch(/2026/);
  });

  it('the privacy policy names every law and Cloudflare, and no brain test', () => {
    const text = allText('legal-privacy');
    const gdpr = locale === 'pl' ? 'RODO' : 'GDPR';
    for (const name of [gdpr, 'UK GDPR', 'KVKK', 'LGPD', 'Cloudflare', 'Google'])
      expect(text).toContain(name);
    expect(text).not.toMatch(/brain|zeka testi|test QI|test IQ|teste de QI/i);
  });
});
