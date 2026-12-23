import type { Locale } from '@mindorio/core';
import { toCapitals } from './alphabet';

/**
 * Rude words that the random letters must never spell. Short on purpose: long words almost never
 * appear by chance. Like the word lists, every language except English needs a native check.
 */
const BLOCKED_WORDS: Record<Locale, string> = {
  en:
    'ass cum fag kkk nig poo sex tit anal anus arse boob cock coon crap cunt dick dyke fuck homo ' +
    'nazi nude paki piss poop porn pube rape shit slut spic turd twat wank bitch penis whore',
  tr:
    'amk bok çük döl göt kıç piç sik sıç gavat ibne kaka kahpe kaltak meme nazi osur porno puşt ' +
    'salak seks sikiş taşak yarak amcık fahişe orospu',
  it:
    'ano cul cacca cazzi cazzo culi culo fica figa merda negra negro nazi pene piscio porno sega ' +
    'sesso tetta tette troia froci puttana stronzo',
  pl:
    'cyc huj jeb kał chuj cipa ciota cwel dupa dziwka fiut gówno gwałt jebać kurwa kutas nazi ' +
    'pedał penis pizda porno seks srać suka szmata',
  'pt-br':
    'cus fdp pum sex anal ânus bosta bunda cagar cocô foda merda mijo nazi peido pênis pica piru ' +
    'porno porra puta puto sexo teta viado xana xota buceta',
};

/** The blocked words of a language, in capitals like the letters in the grid. */
export const blockedWords = (language: Locale): string[] =>
  toCapitals(BLOCKED_WORDS[language], language).split(' ');
