import type { ReactNode } from 'react';
import { KEYBOARDS, pressFor, type KeyPress, type Layout } from '@mindorio/engine-typing';
import { cn } from '@mindorio/ui';
import type { TypingLabels } from './labels';
import styles from './typing.module.css';

/** The index fingers rest on these two keys of the home row. Real keyboards have a small bar there. */
const INDEX_FINGER_KEYS = [3, 6];
const HOME_ROW = 2;
const BOTTOM_ROW = 3;

function Key({
  isNext,
  hasBar = false,
  wide = false,
  children,
}: {
  isNext: boolean;
  hasBar?: boolean;
  wide?: boolean;
  children?: ReactNode;
}) {
  return (
    <span
      data-next-key={isNext ? '' : undefined}
      className={cn(
        styles.key,
        wide && styles.wideKey,
        hasBar && styles.barKey,
        isNext && styles.nextKey,
      )}
    >
      {children}
    </span>
  );
}

/** All keys to press for one letter, for example "Shift + A". */
function keyNames(press: KeyPress, language: string, space: string): string {
  if (press.key === ' ') return space;
  const names = [press.key.toLocaleUpperCase(language)];
  if (press.altGr) names.unshift('AltGr');
  if (press.shift) names.unshift('Shift');
  return names.join(' + ');
}

/** A picture of the keyboard with the next key, and the finger for it. Only for desktop. */
export function KeyboardPicture({
  letter,
  layout,
  language,
  labels,
}: {
  letter: string;
  layout: Layout;
  language: string;
  labels: TypingLabels;
}) {
  const press = pressFor(letter, layout);
  const presses = [press?.before, press].filter((one) => one !== undefined);
  // Shift is for the other hand.
  const needsShift = (hand: 'left' | 'right'): boolean =>
    presses.some((one) => one.shift && !one.finger.startsWith(hand));

  return (
    <div data-keyboard={layout} className={styles.keyboard}>
      <p className={styles.nextKeyText}>
        {press ? (
          <>
            {labels.nextKey}:{' '}
            <strong>
              {presses.map((one) => keyNames(one, language, labels.space)).join(', ')}
            </strong>{' '}
            · {labels.fingers[press.finger]}
          </>
        ) : null}
      </p>
      <div aria-hidden="true">
        {KEYBOARDS[layout].rows.map(({ base }, rowIndex) => (
          <div key={rowIndex} className={styles.keyRow}>
            {rowIndex === 0 ? null : (
              <Key wide isNext={rowIndex === BOTTOM_ROW && needsShift('left')}>
                {['', '⇥', '⇪', '⇧'][rowIndex]}
              </Key>
            )}
            {[...base].map((key, keyIndex) =>
              key === ' ' ? null : (
                <Key
                  key={key}
                  isNext={presses.some((one) => one.key === key)}
                  hasBar={rowIndex === HOME_ROW && INDEX_FINGER_KEYS.includes(keyIndex)}
                >
                  {key.toLocaleUpperCase(language)}
                </Key>
              ),
            )}
            <Key wide isNext={rowIndex === BOTTOM_ROW && needsShift('right')}>
              {['⌫', '', '⏎', '⇧'][rowIndex]}
            </Key>
          </div>
        ))}
        <div className={styles.keyRow}>
          <span className={styles.spaceBar}>
            <Key isNext={press?.key === ' '}>{labels.space}</Key>
          </span>
          <Key wide isNext={press?.altGr === true}>
            AltGr
          </Key>
        </div>
      </div>
    </div>
  );
}
