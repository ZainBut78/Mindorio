/** Events emitted by game engines / the game shell (analytics-agnostic, no personal data). */
export type GameEvent =
  | { type: 'game_start'; gameId: string; seed: number | string; daily: boolean }
  | { type: 'game_pause'; gameId: string }
  | { type: 'game_resume'; gameId: string }
  | { type: 'move'; gameId: string; moves: number; score: number }
  | { type: 'undo'; gameId: string; moves: number }
  | { type: 'hint'; gameId: string }
  | { type: 'game_win'; gameId: string; ms: number; moves: number; score: number }
  | { type: 'game_abandon'; gameId: string; ms: number }
  | { type: 'brain_answer'; itemId: string; correct: boolean; ms: number };

export type GameEventType = GameEvent['type'];
export type GameEventListener = (event: GameEvent) => void;

export interface EventBus {
  emit(event: GameEvent): void;
  /** Returns an unsubscribe function. */
  on(listener: GameEventListener): () => void;
}

export function createEventBus(): EventBus {
  const listeners = new Set<GameEventListener>();
  return {
    emit(event) {
      for (const listener of [...listeners]) {
        try {
          listener(event);
        } catch {
          /* one bad listener must never break the game */
        }
      }
    },
    on(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
