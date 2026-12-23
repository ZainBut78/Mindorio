# @mindorio/engine-solitaire

Solitaire engine: Klondike, Spider, Golf, Scorpion, Forty Thieves, Eight Off and Russian. For a walk through the code (Roman Urdu) read [LEARN.md](LEARN.md).

**Status:** ready (`ENGINE_STATUS = 'ready'`).

Read [ENGINE_GUIDE.md](../../ENGINE_GUIDE.md) for the rules every engine follows.

## Config

| Field       | Values                                                                            | Used by  |
| ----------- | --------------------------------------------------------------------------------- | -------- |
| `variant`   | `klondike`, `spider`, `golf`, `scorpion`, `forty-thieves`, `eight-off`, `russian` | all      |
| `drawCount` | 1, 3                                                                              | Klondike |
| `suits`     | 1, 2, 4                                                                           | Spider   |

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

| Rule           | Golf                        | Scorpion                      | Forty Thieves          | Eight Off                          | Russian                       |
| -------------- | --------------------------- | ----------------------------- | ---------------------- | ---------------------------------- | ----------------------------- |
| Columns        | nothing is built            | down, same suit               | down, same suit        | down, same suit                    | down, same suit               |
| Moves together | one card                    | any face-up card and its tail | one card               | a run, if the empty cells allow it | any face-up card and its tail |
| Empty column   | stays empty                 | only a King                   | any card               | only a King                        | only a King                   |
| Foundations    | none                        | none, runs stay on the table  | 8, two for each suit   | 4                                  | 4                             |
| Stock          | 1 card, one pass            | 3 cards, once                 | 1 card, one pass       | none                               | none                          |
| Won            | all columns are empty       | 4 runs from King to Ace       | all 104 on foundations | all 52 on foundations              | all 52 on foundations         |
| Score          | +10 for a card on the waste | +5 turned card, +100 per run  | +10 / -15 foundation   | +10 / -15 foundation               | +10 / -15, +5 turned card     |

A face-down card turns over by itself when it is uncovered. The game is never lost: a stuck player can undo. `isStuck` tells
the screen when no move is left.

To add a game, add one object to `src/variants.ts`.
