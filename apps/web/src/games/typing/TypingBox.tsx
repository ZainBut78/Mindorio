import { useRef, useState, type CompositionEvent, type FormEvent } from 'react';
import type { TypingLabels } from './labels';
import { readInput, withoutWaitingAccent } from './readInput';
import { TypedText } from './TypedText';
import type { TypingAction } from './useTyping';
import styles from './typing.module.css';

/** Ways to put in text without typing it. */
const NOT_TYPED = ['insertFromPaste', 'insertFromDrop', 'insertReplacementText'];

/**
 * The text with an invisible field on top of it. A real field is needed for phone keyboards and
 * accent keys. For a new test the parent gives another `key`, which also empties the field.
 */
export function TypingBox({
  text,
  typed,
  autoFocus,
  labels,
  onType,
  onFocus,
}: {
  text: string;
  typed: string;
  autoFocus: boolean;
  labels: TypingLabels;
  onType: (action: TypingAction) => void;
  onFocus: () => void;
}) {
  const [hasFocus, setHasFocus] = useState(false);
  const lastValue = useRef('');

  function readValue(value: string): void {
    const { removed, added } = readInput(lastValue.current, value);
    lastValue.current = value;
    for (let i = 0; i < removed; i += 1) onType({ kind: 'backspace' });
    for (const letter of added) onType({ kind: 'letter', letter });
  }

  function onInput(event: FormEvent<HTMLInputElement>): void {
    const field = event.currentTarget;
    const { inputType, isComposing } = event.nativeEvent as InputEvent;
    if (NOT_TYPED.includes(inputType)) {
      field.value = lastValue.current;
      return;
    }
    const value = field.value.normalize('NFC');
    readValue(isComposing ? withoutWaitingAccent(value) : value);
  }

  function onCompositionEnd(event: CompositionEvent<HTMLInputElement>): void {
    readValue(event.currentTarget.value.normalize('NFC'));
  }

  /** The cursor always stays at the end: there is nothing to edit in the middle. */
  function keepCursorAtEnd(event: FormEvent<HTMLInputElement>): void {
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    if (selectionStart === value.length && selectionEnd === value.length) return;
    event.currentTarget.setSelectionRange(value.length, value.length);
  }

  return (
    <div className={styles.box}>
      <TypedText text={text} typed={typed} />
      <p id="typing-text" className="sr-only">
        {text.slice(typed.length, typed.length + 300)}
      </p>
      <input
        type="text"
        aria-label={labels.field}
        aria-describedby="typing-text"
        autoFocus={autoFocus}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onInput={onInput}
        onCompositionEnd={onCompositionEnd}
        onSelect={keepCursorAtEnd}
        onFocus={() => {
          setHasFocus(true);
          onFocus();
        }}
        onBlur={() => setHasFocus(false)}
        className={styles.field}
      />
      {hasFocus ? null : <p className={styles.startHere}>{labels.startHere}</p>}
    </div>
  );
}
