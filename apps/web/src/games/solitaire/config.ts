import type { RouteEntry } from '@mindorio/content';
import { VARIANT_NAMES, type SolitaireConfig } from '@mindorio/engine-solitaire';

/** The settings a solitaire page starts with, from the registry. The player can change them. */
export function solitaireConfigFor(entry: RouteEntry): SolitaireConfig {
  const raw = entry.engine?.config ?? {};
  const suits = raw['suits'];
  return {
    variant: VARIANT_NAMES.find((name) => name === raw['variant']) ?? 'klondike',
    drawCount: raw['drawCount'] === 3 ? 3 : 1,
    suits: suits === 1 || suits === 2 ? suits : 4,
  };
}
