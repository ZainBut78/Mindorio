/** Small line icons for the game toolbar. They are decorative: the button's aria-label names them. */
export type ToolIconName = 'new' | 'undo' | 'hint' | 'pause' | 'play' | 'erase';

const PATHS: Record<ToolIconName, string> = {
  new: 'M3 12a9 9 0 1 0 3-6.7 M3 4v5h5',
  undo: 'M9 14 4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3',
  hint: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  pause: 'M8 5v14 M16 5v14',
  play: 'M7 5l12 7-12 7z',
  erase: 'M21 5H9l-6 7 6 7h12z M12 9l5 6 M17 9l-5 6',
};

export function ToolIcon({ name }: { name: ToolIconName }) {
  return (
    <svg
      aria-hidden="true"
      className="size-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
