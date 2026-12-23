import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { cn } from '@mindorio/ui';
import styles from './typing.module.css';

const BLOCK_LENGTH = 200;

/** Cuts the long text into parts, always after a space. Only the parts near the cursor are drawn. */
function splitIntoBlocks(text: string): string[] {
  const blocks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const space = text.indexOf(' ', start + BLOCK_LENGTH);
    const end = space < 0 ? text.length : space + 1;
    blocks.push(text.slice(start, end));
    start = end;
  }
  return blocks;
}

function letterClass(letter: string, typedLetter: string | undefined): string | undefined {
  if (typedLetter === undefined) return undefined;
  return letter === typedLetter ? styles.right : styles.wrong;
}

/** One part of the text. `typed` is what the player typed of this part, `cursor` the next letter. */
const Block = memo(function Block({
  text,
  typed,
  cursor,
}: {
  text: string;
  typed: string;
  cursor: number;
}) {
  return (
    <p>
      {[...text].map((letter, i) => (
        <span
          key={i}
          data-letter={i === cursor ? 'current' : undefined}
          className={cn(letterClass(letter, typed[i]), i === cursor && styles.current)}
        >
          {letter}
        </span>
      ))}
    </p>
  );
});

/** The text to type. It moves up line by line, so that the current line is always visible. */
export function TypedText({ text, typed }: { text: string; typed: string }) {
  const lines = useRef<HTMLDivElement>(null);
  const blocks = useMemo(() => splitIntoBlocks(text), [text]);

  useLayoutEffect(() => {
    const box = lines.current;
    const current = box?.querySelector<HTMLElement>('[data-letter="current"]');
    const first = box?.querySelector<HTMLElement>('span');
    if (!box || !current || !first) return;
    const lineHeight = parseFloat(getComputedStyle(box).lineHeight);
    const line = Math.round((current.offsetTop - first.offsetTop) / lineHeight);
    // One finished line stays above the current one.
    box.style.transform = `translateY(${-Math.max(0, line - 1) * lineHeight}px)`;
  }, [text, typed]);

  let start = 0;
  const placed = blocks.map((block) => {
    const place = { block, start };
    start += block.length;
    return place;
  });
  const currentBlock = placed.findIndex(
    ({ block, start: from }) => typed.length < from + block.length,
  );

  return (
    <div aria-hidden="true" data-typing-text className={styles.window}>
      <div ref={lines} className={styles.lines}>
        {placed.map(({ block, start: from }, i) =>
          Math.abs(i - currentBlock) > 1 ? null : (
            <Block
              key={from}
              text={block}
              typed={typed.slice(from, from + block.length)}
              cursor={typed.length - from}
            />
          ),
        )}
      </div>
    </div>
  );
}
