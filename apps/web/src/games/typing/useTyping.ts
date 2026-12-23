import { useEffect, useRef, useState } from 'react';
import {
  typingEngine,
  type TypingConfig,
  type TypingMove,
  type TypingState,
} from '@mindorio/engine-typing';
import { freshSeed } from '../shell/useGameSession';

const TICK_MS = 200;

/** A move without its time: the hook adds the time. */
export type TypingAction =
  | { readonly kind: 'letter'; readonly letter: string }
  | { readonly kind: 'backspace' }
  | { readonly kind: 'time' };

/**
 * Runs one typing test or exercise after the other. It is the clock of the engine: every move gets
 * the time here. There is no undo, pause or saved game, so `useGameSession` does not fit.
 */
export function useTyping(firstConfig: TypingConfig, onFinish: (state: TypingState) => void) {
  // Server and browser start with the same text. After mount a random one takes its place.
  const [state, setState] = useState(() => typingEngine.create(firstConfig, 0));
  const [hasLeftTab, setHasLeftTab] = useState(false);
  /** Counts the starts. 0 until the page is ready. */
  const [attempt, setAttempt] = useState(0);
  // Two keys can come before React draws again, so the newest state is kept here too.
  const newest = useRef(state);

  function show(next: TypingState): void {
    newest.current = next;
    setState(next);
  }

  function start(config: TypingConfig): void {
    show(typingEngine.create(config, freshSeed()));
    setHasLeftTab(false);
    setAttempt((count) => count + 1);
  }

  function play(action: TypingAction): void {
    const move: TypingMove = { ...action, at: performance.now() };
    if (!typingEngine.isValidMove(newest.current, move)) return;
    const next = typingEngine.apply(newest.current, move);
    show(next);
    if (next.finished) onFinish(next);
  }

  const isRunning = state.startedAt !== null && !state.finished && !hasLeftTab;

  // The newest `play`, for the timer below: it must not start again after every key.
  const newestPlay = useRef(play);
  useEffect(() => {
    newestPlay.current = play;
  });

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => newestPlay.current({ kind: 'time' }), TICK_MS);
    const onHide = (): void => {
      if (document.hidden) setHasLeftTab(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [isRunning]);

  return { state, attempt, isRunning, hasLeftTab, start, play };
}

export type TypingSession = ReturnType<typeof useTyping>;
