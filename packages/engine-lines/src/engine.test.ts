import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, ENGINE_STATUS, linesEngine } from './index';

describe('@mindorio/engine-lines', () => {
  it('exposes its engine id, default config and status', () => {
    expect(linesEngine.id).toBe('lines');
    expect(DEFAULT_CONFIG).toEqual({ mode: 'classic' });
    expect(ENGINE_STATUS).toBe('skeleton');
  });
});
