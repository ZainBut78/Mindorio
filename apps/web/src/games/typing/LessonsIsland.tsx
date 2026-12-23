'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LESSON_IDS,
  LESSON_LAYOUTS,
  LESSONS,
  resultsOf,
  type LessonId,
  type LessonLayout,
  type TypingConfig,
} from '@mindorio/engine-typing';
import { Button, cn, Label, Panel } from '@mindorio/ui';
import { Choice } from '../shell/Choice';
import { Stat } from '../shell/GameFrame';
import type { GameLabels } from '../shell/types';
import { KeyboardPicture } from './KeyboardPicture';
import type { TypingLabels } from './labels';
import { LeftTab } from './LeftTab';
import { ResultPanel } from './ResultPanel';
import { readDoneExercises, readTurkishLayout, saveDoneExercises } from './saved';
import { TypingBox } from './TypingBox';
import { TypingFrame } from './TypingFrame';
import { useKeyboardChoice } from './useKeyboardChoice';
import { useTyping } from './useTyping';

const LAYOUT_NAMES = { 'tr-q': 'Q', 'tr-f': 'F' };

interface Exercise {
  readonly layout: LessonLayout;
  readonly lesson: LessonId;
  /** 0 to 4. */
  readonly index: number;
}

/** The name of an exercise in the storage. */
const nameOf = ({ layout, lesson, index }: Exercise): string => `${layout}-${lesson}-${index}`;

const exercisesOf = (layout: LessonLayout): Exercise[] =>
  LESSON_IDS.flatMap((lesson) =>
    LESSONS[layout][lesson].map((_text, index) => ({ layout, lesson, index })),
  );

const configFor = ({ layout, lesson, index }: Exercise): TypingConfig => ({
  language: 'tr',
  texts: [LESSONS[layout][lesson][index] ?? ''],
  seconds: null,
});

const FIRST: Exercise = { layout: 'tr-q', lesson: 'home', index: 0 };

/** The first exercise of a keyboard that is not done yet, or its very first one. */
const nextToDo = (layout: LessonLayout, done: readonly string[]): Exercise =>
  exercisesOf(layout).find((one) => !done.includes(nameOf(one))) ?? { ...FIRST, layout };

/** Ten finger lessons. Only Turkish has them, so far. */
export function LessonsIsland({ labels, text }: { labels: GameLabels; text: TypingLabels }) {
  const [exercise, setExercise] = useState(FIRST);
  const [done, setDone] = useState<readonly string[]>([]);
  const keyboard = useKeyboardChoice('tr');
  const session = useTyping(configFor(exercise), finish);
  const { state } = session;
  const frame = useRef<HTMLDivElement>(null);
  const all = exercisesOf(exercise.layout);
  const next = all[all.findIndex((one) => nameOf(one) === nameOf(exercise)) + 1];

  function finish(): void {
    const names = [...new Set([...done, nameOf(exercise)])];
    saveDoneExercises(names);
    setDone(names);
  }

  function start(chosen: Exercise = exercise): void {
    setExercise(chosen);
    session.start(configFor(chosen));
  }

  function chooseLayout(layout: LessonLayout): void {
    keyboard.chooseTurkishLayout(layout);
    start(nextToDo(layout, done));
  }

  /** Goes on with the first exercise that is not done yet. */
  function continueLessons(): void {
    const saved = readDoneExercises();
    setDone(saved);
    start(nextToDo(readTurkishLayout(), saved));
  }

  // After mount, because the server cannot read the storage. Runs once.
  const hasStarted = useRef(false);
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    continueLessons();
  });

  function board() {
    if (session.hasLeftTab) return <LeftTab labels={text} onRestart={() => start()} />;
    if (state.finished)
      return (
        <ResultPanel
          title={text.exerciseDone}
          results={resultsOf(state)}
          language="tr"
          labels={text}
        >
          <div className="flex flex-wrap justify-center gap-3">
            {next ? (
              <Button variant="gold" onClick={() => start(next)}>
                {text.nextExercise}
              </Button>
            ) : null}
            <Button onClick={() => start()}>{text.tryAgain}</Button>
          </div>
        </ResultPanel>
      );
    return (
      <>
        <TypingBox
          key={session.attempt}
          text={state.text}
          typed={state.typed}
          autoFocus={session.attempt > 1}
          labels={text}
          onType={session.play}
          onFocus={() => undefined}
        />
        {keyboard.isShown ? (
          <KeyboardPicture
            letter={state.text.charAt(state.typed.length)}
            layout={exercise.layout}
            language="tr"
            labels={text}
          />
        ) : null}
      </>
    );
  }

  return (
    <>
      <TypingFrame
        frameRef={frame}
        isReady={session.attempt > 0}
        isKeyboardShown={keyboard.isShown}
        labels={labels}
        text={text}
        onRestart={() => start()}
        onToggleKeyboard={keyboard.toggle}
        options={
          <Choice
            name={text.layout}
            value={exercise.layout}
            values={LESSON_LAYOUTS}
            names={LAYOUT_NAMES}
            onChoose={chooseLayout}
          />
        }
        stats={
          <>
            <span data-exercise>
              {text.lessons[exercise.lesson]} · {text.exercise} {exercise.index + 1}/5
            </span>
            <Stat name="progress" label={text.progress}>
              {all.filter((one) => done.includes(nameOf(one))).length}/{all.length}
            </Stat>
          </>
        }
      >
        {board()}
      </TypingFrame>
      <div className="grid gap-3 sm:grid-cols-2">
        {LESSON_IDS.map((lesson, lessonIndex) => (
          <Panel key={lesson} as="section" className="flex flex-col gap-2 p-4">
            <h2>
              <Label>
                {text.lesson} {lessonIndex + 1}: {text.lessons[lesson]}
              </Label>
            </h2>
            <div className="flex flex-wrap gap-2">
              {all
                .filter((one) => one.lesson === lesson)
                .map((one) => {
                  const isDone = done.includes(nameOf(one));
                  const isChosen = nameOf(one) === nameOf(exercise);
                  return (
                    <Button
                      key={one.index}
                      size="icon"
                      variant={isChosen ? 'gold' : 'default'}
                      aria-pressed={isChosen}
                      aria-label={`${text.lessons[lesson]}, ${text.exercise} ${one.index + 1}${isDone ? ', ✓' : ''}`}
                      onClick={() => start(one)}
                      className={cn(isDone && 'border-gold')}
                    >
                      {one.index + 1}
                      {isDone ? '✓' : ''}
                    </Button>
                  );
                })}
            </div>
          </Panel>
        ))}
      </div>
    </>
  );
}
