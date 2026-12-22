# Sudoku engine: Roman Urdu guide

Yeh file engine ko samajhne ke liye hai: sudoku ka data kaisa dikhta hai, ek move code mein kaise safar karti hai,
aur har file kya karti hai. Code, naam aur comments English mein hain.

## 1. Game ka data

Game ek **state** hai: ek saaf-suthra object jo JSON mein save ho sakta hai.

```ts
// src/types.ts
export interface SudokuState {
  readonly seed: Seed; // shuru mein diya gaya seed
  readonly solution: readonly number[]; // 81 sahi digits
  readonly givens: readonly Cell[]; // shuru ke clues (null = khali)
  readonly cages: readonly Cage[]; // sirf killer mein; classic mein khali list
  readonly digits: readonly Cell[]; // abhi screen par jo digits hain
  readonly notes: readonly number[]; // har khane ke pencil notes (bitmask)
  readonly mistakes: number; // ab tak kitni galat digits lagi hain
  readonly mistakeLimit: number | null; // null matlab koi limit nahi
}
```

- `Cell` ka matlab hai: `1` se `9` tak digit, ya `null` (khali khana).
- Khana number `r * 9 + c` se milta hai. Row `r` aur column `c` dono 0 se shuru hote hain.
- `notes` ka bitmask: digit `d` ka bit `1 << (d - 1)` hai. Agar bit on hai to note mein `d` likha hai.
- Ek **move** chhota object hai: `{ kind: 'place', cell: 40, digit: 5 }`. Teen kinds hain: `place`, `erase`, `note`.

## 2. Puzzle kahan se aata hai

Puzzle files `puzzles/<level>.json` mein hain. Har level mein 100 puzzles hain.
`create(config, seed)` (`src/start.ts`) yeh karta hai:

1. `rng.pick(puzzles)`: seed se ek puzzle chunta hai. Same seed, same puzzle.
2. Classic mein `rng.shuffle(DIGITS)`: digits ko naye naam deta hai (5 ki jagah 8 wagaira). Isse har game thodi alag lagti hai, lekin logic wahi rehti hai.

Page sirf apne level ki file load karta hai (`src/bank.ts` ko sirf server import karta hai), is liye browser mein baaqi levels nahi jaate.

## 3. Ek move ka safar

Jab player ek khane par click karke digit dabata hai, yeh raasta hota hai:

1. `apps/web/src/games/sudoku/SudokuIsland.tsx` → `placeDigit()` ek move banata hai: `{ kind: 'place', cell, digit }`.
2. `session.play(move)` (`games/shell/useGameSession.ts`) engine se poochta hai: `isValidMove`.
3. `isValidMove` (`src/moves.ts`) dekhta hai ke khana clue to nahi, aur game khatam to nahi.
4. Agar valid ho, `applyMove` naya state banata hai (purana state change nahi hota):
   - `placeDigit` digit likhta hai, aur us khane ke notes khatam karta hai.
   - Same row, column aur box ke peers se us digit ka note hata deta hai (`peersOf` in `src/grid.ts`).
   - Agar digit `solution` se mel na khaye to `mistakes` ek barhta hai.
5. `isWon` (`src/status.ts`) dekhta hai ke saare 81 khane solution se mel khate hain ya nahi.

Yeh sab **pure** hai: ek hi state aur move se hamesha ek hi naya state nikalta hai. Isi ki wajah se tests aasan hain.

## 4. Files aur unka kaam

| File          | Kaam                                                 |
| ------------- | ---------------------------------------------------- |
| `types.ts`    | State, Move aur Config ki shape                      |
| `grid.ts`     | row, column, box, peers, note bits                   |
| `cages.ts`    | killer ke cages parhna, aur ek cell ka cage dhoondna |
| `start.ts`    | seed se naya game banana                             |
| `moves.ts`    | valid moves, apply, legal moves, hint                |
| `status.ts`   | jeetna, haarna, score                                |
| `save.ts`     | state ko JSON mein save aur wapas load karna         |
| `bank.ts`     | sab puzzle files ko ek jagah rakhna (server only)    |
| `engine.ts`   | sab pieces ko ek `sudokuEngine` object mein jorna    |
| `fixtures.ts` | tests ke liye chhota sample puzzle                   |

## 5. Puzzles kaise bane

`scripts/make-puzzles.ts` sudoku-core library se puzzles banata hai, aur har puzzle ko check karta hai:
ek hi solution ho, level sahi ho, aur koi duplicate na ho. Ye script sirf kabhi kabhi chalti hai:

```powershell
pnpm --filter @mindorio/engine-sudoku make-puzzles
```

Browser library nahi chalata; sirf banaye gaye JSON files chalte hain.

## 6. Tests kya check karte hain

- `start.test.ts`: same seed, same puzzle.
- `moves.test.ts`: har rule (clue nahi badal sakte, note peers se hat jata hai, mistake ginta hai).
- `legal.test.ts`: hint hamesha sahi digit deta hai, aur hints se game solve ho jata hai.
- `save.test.ts`: save aur load ke baad state barabar rehta hai.
- `engine.test.ts`: contract test (random games khatam hon, invalid move reject ho).
- `killer-bank.test.ts`: killer ke 300 puzzles: ek hi solution, cages har cell ko ek dafa cover karein, sums sahi.
- `bank.test.ts`: har level ke 100 puzzles ka ek hi solution hai aur sahi level ki rating hai.

## 7. Killer sudoku

Killer mein classic ke saare rules hain, aur do naye:

- Grid **cages** mein kati hoti hai: 2 se 5 aapas mein jure hue khane. Cage ke digits ka jorh us ke `sum` ke barabar hota hai.
- Ek cage mein koi digit do dafa nahi aa sakta.

```ts
// src/types.ts
export interface Cage {
  readonly sum: number;
  readonly cells: readonly number[]; // pehla cell wo hai jahan sum likha hota hai
}
```

**Puzzle file mein cage kaise likha hai?** 81 letters ki ek string, har khane ka ek letter. Same letter matlab same cage.
Sum file mein nahi hota: `readCages` (`src/cages.ts`) usay solution se jorh kar nikalta hai, is liye sum kabhi galat nahi ho sakta.

```ts
const cells = ALL_CELLS.filter((cell) => letters[cell] === letter);
const sum = cells.reduce((total, cell) => total + (solution[cell] ?? 0), 0);
```

**Digits shuffle kyun nahi hote?** Socho cage `1 + 2 = 3` hai. Agar 1 ka naam 7 kar dein to jorh 9 ho jayega aur puzzle toot jayega.
Is liye `turnPuzzle` (`src/start.ts`) poori grid ko cages ke saath ghumata hai (`rotateGrid`) ya ulta karta hai (`mirrorGrid`).
Is se ek puzzle ki 8 shaklein banti hain, aur jorh wahi rehte hain.

**Move mein kya farq hai?** Sirf ek: digit rakhne par us ka note cage ke doosre khanon se bhi hatta hai.

```ts
// src/moves.ts, placeDigit
const cageCells = cageOf(state, cell)?.cells ?? [];
```

Classic mein `cageOf` ko kuch nahi milta, list khali rehti hai, aur wahi code dono games ke liye chalta hai.

**Killer puzzles kaise bane?** `scripts/make-killer-puzzles.ts`:

1. Ek classic puzzle ka solution leta hai.
2. `cutIntoCages` usay cages mein kaatta hai (easy: 2-3 khane, medium: 2-4, hard: 2-5).
3. `solveKiller` (`scripts/killer-solver.ts`) solutions dhoondta hai. Do mil gaye to puzzle theek nahi.
4. Phir `addClues` us khane ka digit dikhata hai jahan dono solutions alag hain, aur dobara check karta hai.

```powershell
pnpm --filter @mindorio/engine-sudoku make-killer-puzzles
```

Hard level sab se zyada time leta hai (kai minute). Solver browser mein kabhi nahi jata.

## 8. Chhote exercises

1. `src/grid.ts` mein `peersOf(0)` ko console.log karo. Kitne khane milte hain? Kyun 20? (Jawab: row ke 8, column ke 8, box ke 4 extra.)
2. `moves.test.ts` mein ek naya test likho: note bitmask mein digit 7 ka bit kya hoga? (`noteBit(7)` ka value 64 hona chahiye.)
3. `src/status.ts` mein `scoreOf` samjho. Agar player 3 sahi digits lagaye aur 1 galat, to score kya hoga? Test likh kar check karo.
4. Killer: `src/fixtures.ts` mein `KILLER_PUZZLE` dekho. Cage `A` ke khane 0 aur 1 hain, digits 5 aur 3. `readCages` se us ka sum nikalo. (Jawab: 8.)
5. Killer: kaagaz par likho ke 2 khanon ka cage, sum 17, kaun se digits le sakta hai. (Jawab: sirf 8 aur 9.)
