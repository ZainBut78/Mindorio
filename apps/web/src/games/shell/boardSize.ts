/**
 * Width of a square 9×9 board. The rem value is the height of everything above the board, so the
 * whole board fits on the first screen. Phones have less space around the title. Desktop (xl) has the button bar above the board.
 */
export const BOARD_SIZE_CLASS =
  'w-full max-w-[min(34rem,calc(100svh_-_17rem))] sm:max-w-[min(34rem,calc(100svh_-_20rem))] xl:max-w-[min(34rem,calc(100svh_-_23.5rem))]';
