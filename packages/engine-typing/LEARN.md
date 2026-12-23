# Typing engine: seekhne ki guide

Player ek text dekh kar likhta hai. Engine har harf check karta hai aur aakhir mein raftaar (WPM) batata hai.
Is game mein jeet ya haar nahi hoti, sirf result hota hai.

## 1. Game ka data

Sab se zaroori do cheezen do strings hain: `text` (kya likhna hai) aur `typed` (ab tak kya likha).

```
text:   "hello there ..."
typed:  "hexl"
             ^ agla harf: text ka number 4, yani "o"
```

Agla harf nikalna bohat aasan hai, kyun ke `typed` ki lambai hi hamari jagah hai:

```ts
const expected = state.text.charAt(state.typed.length);
```

Poori state `src/types.ts` mein hai. Baqi zaroori hissay:

- `startedAt`: pehli key ka waqt. Us se pehle `null`.
- `now`: aakhri move ka waqt.
- `rightKeys`: kitni keys sahi thin.
- `wrongKeys`: kis harf par kitni ghaltiyan huin, masalan `{ e: 2, k: 1 }`.
- `seconds`: 60, 180 ya 300. Lesson mein `null`, kyun ke wahan waqt ki had nahi.

Move teen qisam ke hain, aur **har move apna waqt saath lata hai**:

```ts
{ kind: 'letter', letter: 'h', at: 5000 }
{ kind: 'backspace', at: 5200 }
{ kind: 'time', at: 5400 } // kuch likha nahi, bas waqt guzra
```

## 2. Engine mein ghari kyun nahi?

Agar engine khud ghari dekhta to 1 minute ka test check karne ke liye sach mein 1 minute rukna parta. Ab test bas
`at: 61_000` bhej deta hai. Asli ghari screen ke paas hai, `useTyping.ts` mein:

```ts
const move: TypingMove = { ...action, at: performance.now() };
```

## 3. Ek move ka safar

Text "hello" hai aur player ne "h" dabaya:

1. **`TypingBox.tsx`**: ek nazar na aane wala input text ke upar hai. Us ki value `''` se `'h'` ho gayi.
2. **`readInput.ts`** purani aur nayi value ka farq nikalta hai: 0 harf mite, `'h'` naya aaya.
   Phone ke keyboard theek key events nahi bhejte, is liye hum value dekhte hain, key nahi.
3. **`useTyping.ts`** move mein waqt lagata hai aur engine se poochta hai: `isValidMove`?
4. **`moves.ts`** ka `applyMove` nayi state banata hai. Pehli key thi, to `startedAt` bhi yahin set hota hai:

   ```ts
   const next = { ...state, startedAt: state.startedAt ?? move.at, now: move.at };
   ```

   `??` ka matlab: agar baayen taraf `null` hai to daayen wali cheez lo.

5. `typeLetter` harf ko `expected` se milata hai. Sahi ho to `rightKeys` barhta hai, ghalat ho to `wrongKeys`.
6. React nayi state dikhata hai: harf ka rang badla, kala dabba agle harf par chala gaya.

**Backspace** `typed` ka aakhri harf hata deta hai, lekin `wrongKeys` ko nahi chherta. Is liye theek ki hui ghalti bhi
accuracy mein ginti hai.

## 4. Result ka hisaab

`src/results.ts` mein:

```ts
const minutes = milliseconds / 60_000;
return Math.round(correctCharacters / 5 / minutes);
```

Har zaban mein "ek lafz" ka matlab 5 sahi harf hai. Misal: 200 sahi harf, 1 minute: 200 / 5 / 1 = **40 WPM**.

Accuracy: 4 keys sahi, 1 ghalat, to 4 / 5 = **80%**.

## 5. Turkish ke char harf

`i`, `ı`, `İ`, `I` Turkish mein char alag harf hain. Hum harf ko seedha `===` se milate hain, koi capital/small ka jor nahi,
is liye ye kabhi aapas mein nahi milte.

Ek aur masla: `é` do tareeqon se likha ja sakta hai, ek harf ban kar ya `e` + alag accent. Dekhne mein ek jaise, lekin
`===` kehta hai alag. `normalize('NFC')` dono ko ek hi shakal mein le aata hai.

## 6. Kaunsi file kya karti hai

| File           | Kaam                                                  |
| -------------- | ----------------------------------------------------- |
| `types.ts`     | data ki shakal                                        |
| `texts/*.json` | 30 texts aur 200 lafz, 5 zabanein                     |
| `texts.ts`     | ye files parhta hai (sirf server par)                 |
| `start.ts`     | naya test: texts ko mix kar ke jorta hai              |
| `moves.ts`     | rules: harf, Backspace, waqt khatam                   |
| `results.ts`   | WPM, accuracy, weak keys                              |
| `keyboards.ts` | keyboards ki rows, aur kaunsi ungli kaunsi key dabaye |
| `lessons.ts`   | Turkish Q aur F ke 4 lessons                          |
| `save.ts`      | state ko text banana aur wapas kholna                 |
| `engine.ts`    | sab ko jor kar `typingEngine` banata hai              |

Screen ki files `apps/web/src/games/typing/` mein hain: `TypingIsland.tsx` test hai, `LessonsIsland.tsx` lessons.
Best score aur lessons ki progress `saved.ts` rakhta hai, engine nahi.

## 7. Tests chalao

```powershell
pnpm --filter @mindorio/engine-typing test
```

`fixtures.ts` ka `typeText` tests ko chhota rakhta hai. `<` ka matlab Backspace hai:

```ts
const state = typeText(testState('hello'), 'hx<e');
```

## 8. Mashq

1. **Aasan:** `results.ts` mein `WEAK_KEYS_SHOWN` ko 5 se 3 karo aur tests chalao. Kaunsa test fail hota hai? Phir wapas
   5 kar do.
2. **Darmiyana:** `results.test.ts` mein WPM ki table mein apni ek misal likho: 450 sahi harf, 3 minute. Pehle kaghaz par
   hisaab karo, phir test chalao.
3. **Thora mushkil:** `results.ts` mein ek naya function `lettersPerMinute(state)` likho. Ishara: `correctCharacters` aur
   `elapsedMs` pehle se maujood hain. Us ka ek test bhi likho.
