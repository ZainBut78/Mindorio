/** Ten finger lessons for the two Turkish keyboards. */
export const LESSON_LAYOUTS = ['tr-q', 'tr-f'] as const;
export type LessonLayout = (typeof LESSON_LAYOUTS)[number];

export const LESSON_IDS = ['home', 'top', 'bottom', 'all'] as const;
export type LessonId = (typeof LESSON_IDS)[number];

/** Capital letters, punctuation and the whole alphabet. The same for both keyboards. */
const ALL_LETTERS = [
  'Bugün hava çok güzel. Pencereyi açtım ve dışarı baktım.',
  "Iğdır'da ılık bir gün, İzmir'de ise uzun bir yaz var.",
  'Şu küçük çocuk, büyük köpeğin yanında hiç korkmadı!',
  'Çayın yanında börek mi var, yoksa sıcak poğaça mı?',
  'Jale önce fırına uğradı, sonra hepimize taze simit ve jöle getirdi.',
];

/**
 * 5 short exercises for each lesson. The first ones are finger drills, the last ones are words.
 * "home" uses only the home row. "top" and "bottom" add their own row to it.
 */
export const LESSONS: Record<LessonLayout, Record<LessonId, readonly string[]>> = {
  'tr-q': {
    home: [
      'ff jj fj jf dd kk dk kd ff jj fj jf dd kk dk kd',
      'ss ll sl ls aa şş aş şa ss ll sl ls aa şş aş şa',
      'gg hh gh hg ii şi iş il gg hh gh hg ii şi iş il',
      'sal dal kal şal fal dil fil kil diş iş kaş aş ilk aşk',
      'kasa kafa şaka dalga sahil silgi ilgi hafif kişi dikiş asla gidiş',
    ],
    top: [
      'ty ut rt yu er ui ty ut rt yu er ui re iu tr uy',
      'wq po ıo ğp üğ qw op oı pğ ğü wq po ıo ğp üğ',
      'yol su ot et üst alt ışık ateş yeşil okul kapı kuş',
      'kitap toprak yağ dağ sağ sol doğru eğri soğuk tuğla küp',
      'ay ışığı yola düştü, kuşlar uyudu, su duruldu',
    ],
    bottom: [
      'vb nm vn bm cv mn vb nm vn bm cv mn vb nm',
      'zx çö xz öç z. xç ö. cz zx çö xz öç z. xç',
      'cam can çam biz siz zil göl çöl bal mal van zam',
      'zaman masa mavi çizgi bilgi çakmak balina hamam nisan saman',
      'sabah mavi bina, sakin liman, hafif sis, gizli ada.',
    ],
    all: ALL_LETTERS,
  },
  'tr-f': {
    home: [
      'aa kk ak ka ee mm em me aa kk ak ka ee mm em me',
      'ii ll il li uu yy uy yu ii ll il li uu yy uy yu',
      'üü tt üt tü şş xx yş uş üü tt üt tü şş xx yş uş',
      'el ay ilk tek ak kale elma kalem ekmek yemek kule tilki',
      'yeşil ülke kelime kulak leylek yaşam ayak kumaş ütü ümit',
    ],
    top: [
      'ıo dr od rı go nd ıo dr od rı go nd ıo dr od rı',
      'fg ğn hp qw pf gğ fg ğn hp qw pf gğ fg ğn hp qw',
      'dağ yol ada oda kapı okul gün nar ışık kır fal ip',
      'kitap toprak doğru hafta orman yağmur defter papatya',
      'yağmur dindi ama yollar tıkalı kaldı',
    ],
    bottom: [
      'çz cs vb çs zc sb çz cs vb çs zc sb çz cs vb çs',
      'jö ., öv j. ,s öb jö ., öv j. ,s öb jö ., öv j.',
      'ses cam biz siz söz çay çam çit süt bez iz us',
      'çiçek mavi müze bebek çöl ceviz masal beyaz jilet mucize',
      'bize süt, bal ve çilek al. bu kekle çay içelim.',
    ],
    all: ALL_LETTERS,
  },
};
