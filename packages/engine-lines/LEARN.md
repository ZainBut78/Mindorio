# Lines engine: Roman Urdu guide

Yeh file engine ko samajhne ke liye hai: game ka data kaisa dikhta hai, ek move code mein kaise safar karti hai,
aur har file kya karti hai. Code, naam aur comments English mein hain.

## 1. Game ka data

Game ek **state** hai: ek saaf-suthra object jo JSON mein save ho sakta hai.

```ts
// src/types.ts
export interface LinesState {
  readonly seed: Seed; // shuru mein diya gaya seed
  readonly turn: number; // ab tak kitni moves hui hain
  readonly board: readonly Cell[]; // 81 khane, ek ek row ke saath
  readonly next: readonly number[]; // agle 3 rang (player ko dikhte hain)
  readonly score: number;
}
```

- `Cell` ka matlab hai: `0` se `6` tak rang ka number, ya `null` (khali khana).
- Khana number `r * 9 + c` se milta hai. Row `r` aur column `c` dono 0 se shuru hote hain.
- Ek **move** ek chhota object hai: `{ kind: 'move', from: 13, to: 4 }`. Matlab: cell 13 wali ball ko cell 4 par le jao.

## 2. Ek move ka safar

Jab player do click karta hai (pehle ball, phir khali khana), yeh raasta hota hai:

1. `apps/web/src/games/lines/LinesIsland.tsx` → `pickCell()` click ko move banata hai.
2. `session.play(move)` (`games/shell/useGameSession.ts`) engine se poochta hai: `isValidMove`.
3. `isValidMove` (`src/moves.ts`) `reachableCells` (`src/board.ts`) chalata hai. Yeh **BFS** hai: queue mein
   cells daal kar, sirf khali padosiyon mein ghoomta hai, taake ball raaste se hi jaye.
4. Agar valid ho, `applyMove` naya state banata hai (purana state change nahi hota):
   - `moveBall` ek copy banata hai jisme ball naye khane par hai.
   - `clearLines` dekhta hai ke 5 ya zyada ki line bani ya nahi.
   - Agar line bani: woh khane khali, score barh gaya, koi naya ball nahi.
   - Agar line nahi bani: `spawnAfterMove` 3 naye ball rakhta hai (`next` ke rang), phir dobara line check.
5. `useGameSession` naya state shell mein `commit` karta hai, save karta hai, aur agar board bhar gaya to game khatam.

Yeh sab **pure** hai: ek hi state aur move se hamesha ek hi naya state nikalta hai. Isi ki wajah se
game test ho sakti hai aur daily challenge sab ke liye same rahega.

## 3. Random bhi deterministic kyun hai?

`Math.random()` use nahi hota (ESLint isse rokta hai). Har turn ka random seed bnta hai:

```ts
// src/moves.ts
const rng = createRng(`${state.seed}|${state.turn}`);
```

Seed aur turn ek hi hon to rang aur khane hamesha wahi nikalte hain. Isliye `turn` state mein rakha gaya hai.

## 4. Har file kya karti hai

| File        | Kaam                                                                                                            |
| ----------- | --------------------------------------------------------------------------------------------------------------- |
| `types.ts`  | Data ki shape: Config, State, Move                                                                              |
| `board.ts`  | Board ke chhote helpers: khane, padosi, BFS (`reachableCells`), line check (`findLineCells`), `movingMakesLine` |
| `random.ts` | Random rang aur random khane par ball rakhna                                                                    |
| `start.ts`  | Naya game (`startingState`): 5 ball, lekin shuru mein koi line nahi                                             |
| `moves.ts`  | Move ke rules: `isValidMove`, `applyMove`, `legalMoves`, `hintMove`                                             |
| `save.ts`   | `serialize` / `deserialize`: save sirf valid ho to qabool                                                       |
| `engine.ts` | Sab ko jod kar `linesEngine` banata hai (GameEngine interface)                                                  |
| `*.test.ts` | Har rule ka test. `engine.test.ts` poore contract ka random games se test karta hai                             |

## 5. Points aur end

- Har ball jo line mein hati, 1 point (`POINTS_PER_BALL` in `moves.ts`).
- `isWon` hamesha `false` hai: yeh endless game hai.
- `isLost` tab `true` hai jab koi khana khali na ho (`isBoardFull`).

## 6. Teen chhoti exercises

1. **Points double karo.** `POINTS_PER_BALL` ko `2` karo. Phir `src/moves.test.ts` mein line wala test chalao:
   `pnpm --filter @mindorio/engine-lines test`. Kaunsa `expect` fail hota hai aur kyun?
2. **Line ki length badlo.** `LINE_LENGTH` ko `4` karo. Kya `start.test.ts` ab bhi pass hota hai? Kyun ya kyun nahi?
3. **Naya test likho.** Ek state banao jahan ball diagonal mein line banaye (jaise cells 0, 10, 20, 30, 40 same rang).
   Check karo `movingMakesLine` aur `applyMove` dono ek hi jawab dete hain. `src/legal.test.ts` ka
   `stateWith` helper use karo.

Engine ki rules tabdeel karne se pehle `ENGINE_GUIDE.md` zaroor parho.
