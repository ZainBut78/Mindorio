'use client';

import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@mindorio/core';
import {
  DURATIONS,
  elapsedMs,
  LESSON_LAYOUTS,
  resultsOf,
  type Duration,
  type TypingConfig,
  type TypingState,
} from '@mindorio/engine-typing';
import type { TypingTexts } from '@mindorio/engine-typing/texts';
import { Button } from '@mindorio/ui';
import { Choice } from '../shell/Choice';
import { countForStreak } from '../shell/countForStreak';
import { formatTime, NextGames, Stat } from '../shell/GameFrame';
import type { GameLabels } from '../shell/types';
import { KeyboardPicture } from './KeyboardPicture';
import type { TypingLabels, TypingMode } from './labels';
import { LeftTab } from './LeftTab';
import { ResultPanel } from './ResultPanel';
import { readBest, saveBest } from './saved';
import { TypingBox } from './TypingBox';
import { TypingFrame } from './TypingFrame';
import { useKeyboardChoice } from './useKeyboardChoice';
import { FIRST_SEED, useTyping } from './useTyping';

const MODES: readonly TypingMode[] = ['text', 'words'];
const LAYOUT_NAMES = { 'tr-q': 'Q', 'tr-f': 'F' };
/** The speed of the first moment is only noise: one letter in 0.1 seconds is 120 WPM. */
const FIRST_SPEED_MS = 2000;

/** The typing test: 1, 3 or 5 minutes, with whole texts or single words. */
export function TypingIsland({
  language,
  texts,
  labels,
  text,
}: {
  language: Locale;
  texts: TypingTexts;
  labels: GameLabels;
  text: TypingLabels;
}) {
  const [seconds, setSeconds] = useState<Duration>(60);
  const [mode, setMode] = useState<TypingMode>('text');
  const [best, setBest] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const keyboard = useKeyboardChoice(language);
  const frame = useRef<HTMLDivElement>(null);

  const configFor = (newMode: TypingMode, newSeconds: Duration): TypingConfig => ({
    language,
    texts: newMode === 'text' ? texts.texts : texts.words,
    seconds: newSeconds,
  });
  const session = useTyping(configFor(mode, seconds), finish);
  const { state } = session;
  const results = resultsOf(state);

  function finish(finished: TypingState): void {
    const { wpm } = resultsOf(finished);
    const isBetter = wpm > best;
    setIsNewBest(isBetter);
    if (isBetter) {
      saveBest(language, seconds, wpm);
      setBest(wpm);
    }
    countForStreak();
  }

  function start(newMode = mode, newSeconds = seconds, seed?: number): void {
    setMode(newMode);
    setSeconds(newSeconds);
    setBest(readBest(language, newSeconds));
    session.start(configFor(newMode, newSeconds), seed);
  }

  // The first test, after mount. Runs once: a new render must not end a test.
  // New visitors keep the text that they already see. Others get a new one.
  const hasStarted = useRef(false);
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    const isNewVisitor = readBest(language, seconds) === 0;
    start(mode, seconds, isNewVisitor ? FIRST_SEED : undefined);
  });

  /** On phones the keyboard covers half of the screen, so the time and the text go to the top. */
  function moveToTop(): void {
    if (window.matchMedia('(width < 40rem)').matches) frame.current?.scrollIntoView();
  }

  const secondsLeft = seconds - Math.floor(elapsedMs(state) / 1000);
  const hasSpeed = elapsedMs(state) >= FIRST_SPEED_MS;

  const options = (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
      <Choice
        name={text.duration}
        value={`${seconds}`}
        values={DURATIONS.map((duration) => `${duration}` as const)}
        names={{ 60: minutesName(60), 180: minutesName(180), 300: minutesName(300) }}
        onChoose={(value) =>
          start(
            mode,
            DURATIONS.find((one) => `${one}` === value),
          )
        }
      />
      <Choice
        name={text.mode}
        value={mode}
        values={MODES}
        names={text.modes}
        onChoose={(newMode) => start(newMode)}
      />
      {language === 'tr' ? (
        <Choice
          name={text.layout}
          value={keyboard.turkishLayout}
          values={LESSON_LAYOUTS}
          names={LAYOUT_NAMES}
          onChoose={keyboard.chooseTurkishLayout}
        />
      ) : null}
    </div>
  );

  function minutesName(duration: Duration): string {
    return text.minutes.replace('{minutes}', String(duration / 60));
  }

  function board() {
    if (session.hasLeftTab) return <LeftTab labels={text} onRestart={() => start()} />;
    if (state.finished)
      return (
        <ResultPanel
          title={isNewBest ? text.newBest : text.result}
          results={results}
          best={best}
          language={language}
          labels={text}
        >
          <Button variant="gold" onClick={() => start()}>
            {text.tryAgain}
          </Button>
          <NextGames labels={labels} seed={Math.round(state.now)} />
        </ResultPanel>
      );
    return (
      <>
        <TypingBox
          // The first test uses the box that is already on the screen. Later ones get an empty box.
          key={Math.max(session.attempt, 1)}
          text={state.text}
          typed={state.typed}
          // Not when the page opens: that would open the keyboard of a phone.
          autoFocus={session.attempt > 1}
          labels={text}
          onType={session.play}
          onFocus={moveToTop}
        />
        {keyboard.isShown ? (
          <KeyboardPicture
            letter={state.text.charAt(state.typed.length)}
            layout={keyboard.layout}
            language={language}
            labels={text}
          />
        ) : null}
      </>
    );
  }

  return (
    <TypingFrame
      frameRef={frame}
      isReady={session.attempt > 0}
      isKeyboardShown={keyboard.isShown}
      labels={labels}
      text={text}
      onRestart={() => start()}
      onToggleKeyboard={keyboard.toggle}
      options={options}
      stats={
        <>
          <Stat name="time" label={labels.time}>
            {formatTime(secondsLeft * 1000)}
          </Stat>
          <Stat name="wpm" label={text.wpm}>
            {hasSpeed ? results.wpm : 0}
          </Stat>
          <Stat name="best" label={text.best}>
            {best}
          </Stat>
        </>
      }
    >
      {board()}
    </TypingFrame>
  );
}
