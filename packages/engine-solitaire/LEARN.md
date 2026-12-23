# Solitaire engine: seekhne ki guide

Ye engine saat games chalata hai: **Klondike, Spider, Golf, Scorpion, Forty Thieves, Eight Off** aur **Russian**.
Sab mein cards ek pile se doosri pile par jaate hain, is liye code ek hi hai. Jo farq hai, wo `src/variants.ts` mein hai.

## 1. Game ka data

Ek card teen cheezon se banta hai:

```ts
// src/types.ts
export interface Card {
  readonly suit: Suit; // 'S' spades, 'H' hearts, 'D' diamonds, 'C' clubs
  readonly rank: number; // 1 Ace, 11 Jack, 12 Queen, 13 King
  readonly faceUp: boolean; // true: card khula hai
}
```

Poori table **piles ki ek list** hai. Pile ka aakhri card sab se upar hota hai.

| Pile         | Kaam                                | Klondike | Spider | Golf | Scorpion | Forty Thieves | Eight Off | Russian |
| ------------ | ----------------------------------- | -------- | ------ | ---- | -------- | ------------- | --------- | ------- |
| `stock`      | band cards, jahan se naye aate hain | 1        | 1      | 1    | 1        | 1             | nahi      | nahi    |
| `waste`      | stock se khule hue cards            | 1        | nahi   | 1    | nahi     | 1             | nahi      | nahi    |
| `cell`       | ek card rakhne ki khali jagah       | nahi     | nahi   | nahi | nahi     | nahi          | 8         | nahi    |
| `foundation` | mukammal cards                      | 4        | 8      | nahi | nahi     | 8             | 4         | 4       |
| `column`     | jahan player khelta hai             | 7        | 10     | 7    | 7        | 10            | 8         | 7       |

Move sirf do qisam ke hain:

```ts
{ kind: 'cards', from: 6, to: 8, count: 2 } // pile 6 ke upar wale 2 cards pile 8 par
{ kind: 'stock' } // stock istemal karo
```

## 2. Variant kya hota hai

`src/variants.ts` mein har game ka ek object hai. Us mein sirf wo rules hain jo badalte hain:

```ts
const spider: VariantRules = {
  fitsOn: isOneLower, // kisi bhi suit par, bas ek number chhota
  fitsOnEmpty: () => true, // khali column par koi bhi card
  movesWith: isSameSuitRun, // saath sirf same suit chalte hain
  useStock: dealRow, // har column par ek card
  afterMove: removeFullRuns, // King se Ace tak ki run hata do
  // ... deal, deck, score, isWon
};
```

Klondike ka object bhi aisa hi hai, bas jawab alag hain: `fitsOnEmpty` sirf King ko haan kehta hai.
Nayi game banani ho to ek aur object likho aur usay `VARIANTS` list mein daalo. Poora tareeqa agle hisse mein hai.

## 3. Nayi solitaire game kaise banate hain (misaal: Golf)

**Qadam 1: rules kaagaz par likho.** Golf mein 7 columns hain, har ek mein 5 khule cards. Column ka upar wala card waste
par jata hai agar wo ek number bara ya chhota ho. Stock sirf ek dafa chalta hai. Columns khali hon to jeet.

**Qadam 2: naam do.** `src/types.ts` mein `VariantName` ke andar `'golf'` likho. Ab TypeScript khud batayega ke
`VARIANTS` list mein Golf ka object abhi nahi hai. Ye error dost hai, dushman nahi.

**Qadam 3: object likho** (`src/variants.ts`). Har rule ek chhota sawal hai:

```ts
const golf: VariantRules = {
  score: { ...NO_POINTS, toWaste: 10 }, // sirf wo points likho jo is game mein hain
  createDeck: () => makeDeck(SUITS), // 52 cards
  deal: (deck) => [
    { kind: 'stock', cards: deck.slice(36) }, // aakhri 16
    { kind: 'waste', cards: deck.slice(35, 36).map(turnUp) }, // 1 card
    ...dealColumns(deck, [5, 5, 5, 5, 5, 5, 5], []), // 35 cards, koi band nahi
  ],
  fitsOn: never, // column par kuch nahi rakhte
  fitsOnEmpty: never, // khali column par bhi nahi
  movesWith: never, // ek waqt mein ek hi card
  buildsFoundations: false,
  fitsOnWaste: (card, top) => Math.abs(card.rank - top.rank) === 1,
  canGetStuck: true, // screen "No moves left" dikhaye
  useStock: turnStockOnce,
  isWon: (piles) => piles.every((pile) => pile.kind !== 'column' || pile.cards.length === 0),
};
```

**Qadam 4: naya rule sirf zaroorat par.** Purani games mein waste par card rakhna mumkin hi nahi tha. Is liye
`VariantRules` mein ek naya optional rule bana: `fitsOnWaste?`. `?` ka matlab: jis game ko nahi chahiye, wo likhe hi na.
Is tarah Klondike aur Spider bilkul nahi badle. `moves.ts` mein `canPutDown` ye rule poochta hai.

**Qadam 5: tests.** `fixtures.ts` mein `GOLF` config banao aur `ALL_CONFIGS` mein daalo: is se random games, save aur
hint ke tests Golf par khud chal jaate hain. Phir `golf.test.ts` mein deal aur har rule, legal aur illegal.

**Qadam 6: screen aur page.** Screen pile ki qisam dekh kar khud banti hai, is liye Golf ke liye naya component nahi bana.
`content/routes.json` mein page daalo jis ka config `{ "variant": "golf" }` ho, aur `content/texts/en.json` mein us ka text.

Agar hint achi na lage to `hint.ts` dekho: Golf ke liye wahan `longestChain` hai, jo sab se lambi zanjeer dhoondta hai.

## 4. Ek move ka safar

Socho player 6 of hearts par tap karta hai:

1. `apps/web/src/games/solitaire/SolitaireIsland.tsx`: `pick()` engine se poochta hai: is card ki best jagah kaun si hai?
2. `bestMoveFor` (`src/hint.ts`): pehle foundation, phir same suit, phir koi column, aakhir mein khali column.
3. `session.play(move)` pehle `isValidMove` (`src/moves.ts`) chalata hai. Us mein do sawal hain:
   - `canPickUp`: kya ye cards uth sakte hain? (khule hon, aur `movesWith` haan kahe)
   - `canPutDown`: kya wahan rakhe ja sakte hain? (`fitsOn`, `fitsOnEmpty`, ya foundation ka agla card)
4. `applyMove` naye piles banata hai. Purana state nahi badalta, is liye Undo aasan hai.
5. Phir `afterMove` (Spider ki mukammal run) aur `turnUncoveredCards` (band card khud khul jata hai).
6. `pointsFor` pehle aur baad ki table ka muqabla karke score nikalta hai.

## 5. Hint kaise sochta hai

`helpOf` har move ko ek number deta hai, aur sab se bara number jeet jata hai:

| Number | Wajah                                                      |
| ------ | ---------------------------------------------------------- |
| 100    | ek band card khulta hai                                    |
| 50     | card foundation par jata hai                               |
| 40     | same suit ki run lambi hoti hai                            |
| 30     | waste ka card kaam aata hai                                |
| 20     | neeche wala card foundation par ja sakega                  |
| 5-15   | galat jagah pada card hat-ta hai, ya column khali hota hai |
| 0      | sirf aage peeche: **kabhi suggest nahi hota**              |

Golf alag hai: us ka hint sab se lambi zanjeer (chain) shuru karta hai. Eight Off mein card cell mein tabhi jata hai jab us
se koi kaam banta ho.

`isStuck` alag sawal hai: kya koi bhi kaam ka move bacha hai? Jawab nahi ho to screen Undo aur New game dikhati hai. Hint
"koi achi move nahi" keh sakta hai jab ke game abhi stuck na ho: chaal mumkin hai, bas faida nazar nahi aata.

Test `following hints never reaches the same table twice` check karta hai ke hints kabhi gol gol nahi ghoomte.

## 6. Files aur unka kaam

| File          | Kaam                                                    |
| ------------- | ------------------------------------------------------- |
| `types.ts`    | Card, Pile, State, Move aur Config ki shape             |
| `cards.ts`    | deck banana, card palatna, chhote helpers               |
| `variants.ts` | saaton games ke rules, har ek ka ek object              |
| `runs.ts`     | kya ye card us card par aata hai? kya run mukammal hai? |
| `stock.ts`    | stock dabane par kya hota hai, har qisam ka ek function |
| `start.ts`    | seed se deck shuffle karke deal karna                   |
| `moves.ts`    | move valid hai ya nahi, move chalana, score, jeet       |
| `hint.ts`     | saare legal moves, hint, tap ki best jagah, auto-finish |
| `save.ts`     | game save karna, aur kharab save ko reject karna        |
| `engine.ts`   | sab ko ek `solitaireEngine` object mein jorna           |
| `fixtures.ts` | tests ke liye: `table(KLONDIKE, { column1: 'S7 H6' })`  |

Screen ki files `apps/web/src/games/solitaire/` mein hain. `useCardDrag.ts` drag sambhalta hai,
`useCardAnimation.ts` card ko phisalta dikhata hai, aur `solitaire.module.css` cards ka size nikalta hai.

## 7. Tests

```powershell
pnpm --filter @mindorio/engine-solitaire test
```

- `start.test.ts`: deal sahi hai, poore 52 ya 104 cards hain.
- `moves.test.ts`: har rule, legal aur illegal dono.
- `golf.test.ts`, `scorpion.test.ts`, `fortyThieves.test.ts`, `eightOff.test.ts`, `russian.test.ts`: har nayi game ke rules.
- `hint.test.ts`: hint ki tarteeb, aur aage peeche wale moves kabhi nahi.
- `save.test.ts`: save aur load, aur 11 qisam ke kharab saves.
- `random.test.ts`: 300 random games ke har state mein har card theek ek dafa hai.
- `engine.test.ts`: engine ka contract. Random Klondike khatam nahi hota, is liye `canGoOnForever: true` hai.

## 8. Chhoti exercises

1. `moves.test.ts` mein ek test likho: Klondike mein red Queen black King par ja sakti hai, black Queen nahi.
   (Madad: `table(KLONDIKE, { column1: 'H12', column2: 'S13' })`.)
2. `src/variants.ts` mein Klondike ka `turnedCard: 5` ko 50 karo aur tests chalao. Kaun sa test fail hota hai, aur kyun?
   Phir wapas 5 kar do.
3. Kaagaz par socho: agar aisi game banani ho jahan khali column par **koi bhi** card aa sake lekin baqi rules Klondike
   ke hon, to kaun si ek line badlegi? (Jawab: `fitsOnEmpty: () => true`.)
