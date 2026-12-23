import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import type { Finger, LessonId } from '@mindorio/engine-typing';

export type TypingMode = 'text' | 'words';

/** Text the typing pages need. Built on the server; `{placeholders}` are filled in on the client. */
export interface TypingLabels {
  duration: string;
  /** Template with {minutes}. */
  minutes: string;
  mode: string;
  modes: Record<TypingMode, string>;
  layout: string;
  wpm: string;
  best: string;
  accuracy: string;
  mistakes: string;
  weakKeys: string;
  result: string;
  newBest: string;
  tryAgain: string;
  restart: string;
  showKeyboard: string;
  hideKeyboard: string;
  /** Name of the typing field, for screen readers. */
  field: string;
  startHere: string;
  leftTab: string;
  nextKey: string;
  space: string;
  fingers: Record<Finger, string>;
  lesson: string;
  lessons: Record<LessonId, string>;
  exercise: string;
  exerciseDone: string;
  nextExercise: string;
  progress: string;
}

export async function getTypingLabels(locale: Locale): Promise<TypingLabels> {
  const t = await getTranslations({ locale, namespace: 'typing' });
  return {
    duration: t('duration'),
    minutes: t.raw('minutes') as string,
    mode: t('mode'),
    modes: { text: t('modeText'), words: t('modeWords') },
    layout: t('layout'),
    wpm: t('wpm'),
    best: t('best'),
    accuracy: t('accuracy'),
    mistakes: t('mistakes'),
    weakKeys: t('weakKeys'),
    result: t('result'),
    newBest: t('newBest'),
    tryAgain: t('tryAgain'),
    restart: t('restart'),
    showKeyboard: t('showKeyboard'),
    hideKeyboard: t('hideKeyboard'),
    field: t('field'),
    startHere: t('startHere'),
    leftTab: t('leftTab'),
    nextKey: t('nextKey'),
    space: t('space'),
    fingers: {
      leftLittle: t('leftLittle'),
      leftRing: t('leftRing'),
      leftMiddle: t('leftMiddle'),
      leftIndex: t('leftIndex'),
      rightIndex: t('rightIndex'),
      rightMiddle: t('rightMiddle'),
      rightRing: t('rightRing'),
      rightLittle: t('rightLittle'),
      thumb: t('thumb'),
    },
    lesson: t('lesson'),
    lessons: {
      home: t('lessonHome'),
      top: t('lessonTop'),
      bottom: t('lessonBottom'),
      all: t('lessonAll'),
    },
    exercise: t('exercise'),
    exerciseDone: t('exerciseDone'),
    nextExercise: t('nextExercise'),
    progress: t('progress'),
  };
}
