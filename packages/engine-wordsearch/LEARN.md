# Word Search engine: seekhne ki guide

Is game mein huroof ka ek chokor (grid) hota hai aur us mein lafz chhupe hote hain. Player lafz dhoondta hai.
Ye engine teen kaam karta hai: lafz chhupana, player ki line check karna, aur batana ke game jeet li ya nahi.

## 1. Game ka data

Grid asal mein huroof ki **ek seedhi list** hai. Cells ka number baayen se daayen, upar se neeche chalta hai.
10x10 grid mein pehli row 0 se 9 hai, doosri 10 se 19.

```
cell 0   cell 1   ... cell 9
cell 10  cell 11  ... cell 19
```

Row aur column nikalna aasan hai. Cell 23, size 10:

```ts
const row = Math.floor(23 / 10); // 2
const column = 23 % 10; // 3
```

Har chhupa hua lafz ek object hai:

```ts
// src/types.ts
export interface HiddenWord {
  readonly text: string; // 'RIVER'
  readonly cells: readonly number[]; // [23, 24, 25, 26, 27]
  readonly found: boolean; // player ne dhoond liya?
}
```

Poori game (`WordSearchState`) mein ye cheezen hain: `seed`, `settings` (zaban, theme, level), `size`, `letters` aur `words`.

Move sirf ek qisam ka hai: line ka pehla aur aakhri cell.

```ts
{ kind: 'select', from: 23, to: 27 }
```

## 2. Naya grid kaise banta hai

Ye sab `src/start.ts` mein hai. `tryGrid` upar se neeche parho, wo paanch qadam chalta hai:

1. `pickWords` theme ki list se lafz chunta hai. RAIN aur RAINBOW saath nahi aate, warna RAIN do dafa mil jata.
2. `hideWords` har lafz ko random jagah par rakhta hai. Lamba lafz pehle, kyun ke us ke liye jagah kam hoti hai.
3. `fillGrid` baqi cells mein us zaban ke random huroof daalta hai.
4. `withoutRudeWords` dekhta hai ke random huroof se koi bura lafz to nahi ban gaya. Ban gaya ho to us ka ek random harf
   badal deta hai, jab tak grid saaf na ho. Bure lafzon ki list `blockedWords.ts` mein hai.
5. `countInGrid` ginta hai ke har lafz grid mein kitni dafa hai. Jawab 1 na ho to `null` wapas aata hai.

`null` ka matlab: ye koshish nahi chali, dobara karo.

```ts
let state = tryGrid(config, seed, random);
while (!state) state = tryGrid(config, seed, random);
```

Teeno level sirf ek table se farq hote hain:

```ts
easy: { size: 10, wordCount: 8, steps: [RIGHT, DOWN] },
medium: { size: 12, wordCount: 10, steps: [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT] },
hard: { size: 14, wordCount: 14, steps: ALL_STEPS },
```

`RIGHT` ka matlab `[0, 1]`: 0 row neeche, 1 column daayen. `UP_RIGHT` hai `[-1, 1]`: ek row upar, ek column daayen.

**Capital huroof:** Turkish mein `i` ka capital `İ` hai aur `ı` ka `I`. Aam `toUpperCase()` ko ye nahi pata, is liye
`alphabet.ts` ka `toCapitals` zaban bhi leta hai.

## 3. Ek move ka safar

Player ne RIVER par ungli chalayi. Dekho kya hota hai:

1. **`WordGrid.tsx`** ungli ki jagah se cell nikalta hai: shuru 23, aakhir 27. Ungli thori terhi ho to `snapToLine` usay
   qareeb tareen seedhi line par le aata hai.
2. **`WordSearchIsland.tsx`** ka `finishLine` engine se poochta hai: is line par koi lafz hai?
3. **`moves.ts`** ka `wordFoundBy` jawab deta hai. Sirf dono sire dekhne kaafi hain, kyun ke har lafz grid mein ek hi dafa hai:

   ```ts
   (from === first && to === last) || (from === last && to === first);
   ```

   Doosra hissa ulti line ke liye hai.

4. Lafz mil gaya to `applyMove` **nayi** state banata hai jis mein `found: true` hai. Purani state nahi badalti, is liye
   Undo bas purani state par wapas chala jata hai.
5. `isWon` dekhta hai ke har lafz mil gaya. React nayi state dikhata hai: grid mein rang, list mein lafz par line.

Lafz na mile to move khela hi nahi jata. Screen bas ek chhota sa paigham dikhati hai.

## 4. Kaunsi file kya karti hai

| File              | Kaam                                             |
| ----------------- | ------------------------------------------------ |
| `types.ts`        | data ki shakal, themes aur levels ke naam        |
| `words/*.json`    | lafzon ki lists, 5 zabanein                      |
| `words.ts`        | lists parhta hai (sirf server par)               |
| `alphabet.ts`     | har zaban ke huroof aur capital huroof           |
| `blockedWords.ts` | bure lafz jo random huroof se nahi banne chahiye |
| `grid.ts`         | seedhi lines ka hisaab                           |
| `start.ts`        | naya grid                                        |
| `moves.ts`        | rules, hint, jeet, score                         |
| `save.ts`         | saved game ko check kar ke kholta hai            |
| `engine.ts`       | sab ko jor kar `wordsearchEngine` banata hai     |

Screen ki files `apps/web/src/games/wordsearch/` mein hain. `PrintSheet.tsx` print wale do pages banati hai.

## 5. Tests chalao

```powershell
pnpm --filter @mindorio/engine-wordsearch test
```

`start.test.ts` har zaban aur har level ke 200 grids banata hai (kul 3000) aur dekhta hai ke har lafz ek hi dafa hai.

## 6. Mashq

1. **Aasan:** `moves.ts` mein `POINTS_PER_WORD` ko 10 se 20 karo aur tests chalao. Kaunsa test fail hota hai, aur kyun?
   Phir wapas 10 kar do.
2. **Darmiyana:** `start.ts` mein `easy` ko `wordCount: 6` karo. Tests ka paigham parho: wo batata hai ke kya expected
   tha aur kya mila. Phir wapas 8 kar do.
3. **Thora mushkil:** `moves.ts` mein ek naya function `longestWordLeft(state)` likho jo wo sab se lamba lafz de jo abhi
   nahi mila. Ishara: pehle `filter`, phir `sort`. Us ka ek test bhi `moves.test.ts` mein likho.
