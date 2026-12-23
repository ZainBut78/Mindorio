import type { RouteEntry } from '@mindorio/content';
import { DEFAULT_CONFIG, type SolitaireConfig } from '@mindorio/engine-solitaire';

/** The settings a solitaire page starts with, from the registry. The player can change them. */
export function solitaireConfigFor(entry: RouteEntry): SolitaireConfig {
  const raw = entry.engine?.config ?? {};
  if (raw['variant'] !== 'spider')
    return { ...DEFAULT_CONFIG, drawCount: raw['drawCount'] === 3 ? 3 : 1 };
  const suits = raw['suits'];
  return { variant: 'spider', drawCount: 1, suits: suits === 2 || suits === 4 ? suits : 1 };
}
