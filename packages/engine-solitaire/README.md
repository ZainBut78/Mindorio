# @mindorio/engine-solitaire

Solitaire engine: Klondike and Spider. For a walk through the code (Roman Urdu) read [LEARN.md](LEARN.md).

**Status:** ready (`ENGINE_STATUS = 'ready'`).

Read [ENGINE_GUIDE.md](../../ENGINE_GUIDE.md) for the rules every engine follows.

## Config

| Field       | Values               | Used by  |
| ----------- | -------------------- | -------- |
| `variant`   | `klondike`, `spider` | both     |
| `drawCount` | 1, 3                 | Klondike |
| `suits`     | 1, 2, 4              | Spider   |

## Rules

| Rule           | Klondike                               | Spider                                      |
| -------------- | -------------------------------------- | ------------------------------------------- |
| Columns        | down, alternating colours              | down, any suit                              |
| Moves together | a face-up run                          | a run of one suit                           |
| Empty column   | only a King                            | any card                                    |
| Foundations    | Ace to King by suit, cards may go back | a full King to Ace run goes there by itself |
| Stock          | 1 or 3 cards, unlimited passes         | one card per column, no column may be empty |
| Won            | all 52 cards on the foundations        | 8 finished runs                             |
| Score          | +10 / -15 foundation, +5 turned card   | 500, -1 per move, +100 per run              |

A face-down card turns over by itself when it is uncovered. The game is never lost: a stuck player can undo.

To add a game, add one object to `src/variants.ts`.
