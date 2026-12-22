/** One look per colour. The symbol matters: colour-blind players tell balls apart by shape. */
export interface BallStyle {
  fill: string;
  symbol: string;
}

/** Index = colour number used by the engine (0 to 6). Names come from the "lines" messages. */
export const BALL_STYLES: readonly BallStyle[] = [
  { fill: '#f4ecd8', symbol: '●' },
  { fill: '#e8b43c', symbol: '■' },
  { fill: '#4aa8ff', symbol: '▲' },
  { fill: '#46c46f', symbol: '◆' },
  { fill: '#ff8a3d', symbol: '★' },
  { fill: '#c08cff', symbol: '✚' },
  { fill: '#2fd0c6', symbol: '♣' },
];
