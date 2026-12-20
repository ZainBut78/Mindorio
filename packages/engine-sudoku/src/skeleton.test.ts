import { describe, expect, it } from 'vitest';
import { ENGINE_ID } from './index';

describe('@mindorio/engine-sudoku skeleton', () => {
  it('exposes its engine id', () => {
    expect(ENGINE_ID).toBe('sudoku');
  });
});
