import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import worker, { type Env } from './index';

const env = {} as Env;

describe('api worker', () => {
  it('GET /health returns ok', async () => {
    const res = await worker.fetch(new Request('https://api.test/health'), env);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, service: 'mindorio-api' });
  });

  it('rejects other methods on /health and unknown paths', async () => {
    expect(
      (await worker.fetch(new Request('https://api.test/health', { method: 'POST' }), env)).status,
    ).toBe(405);
    expect((await worker.fetch(new Request('https://api.test/nope'), env)).status).toBe(404);
  });

  it('migration defines the anonymous brain_answers table without personal data columns', () => {
    const sql = readFileSync('migrations/0001_brain_answers.sql', 'utf8');
    for (const col of [
      'id',
      'session_id',
      'item_id',
      'answer',
      'correct',
      'ms',
      'locale',
      'created_at',
    ]) {
      expect(sql).toMatch(new RegExp(`\\b${col}\\b`));
    }
    expect(sql).not.toMatch(/\b(email|ip_address|user_agent|name)\b\s+(TEXT|INTEGER)/i);
  });
});
