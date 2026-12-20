import { describe, expect, it } from 'vitest';
import { ENGINE_ID } from './index';

describe('@mindorio/engine-solitaire skeleton', () => {
  it('exposes its engine id', () => {
    expect(ENGINE_ID).toBe('solitaire');
  });
});
