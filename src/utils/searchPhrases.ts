/**
 * Spanish, Dutch, Chinese and Tamil search phrases, rewritten into the English
 * ones `parseSearchQuery` reads. This is a table, not a second parser: add a
 * phrase here with a row in `src/tests/searchParserLanguages.test.ts`.
 */
type Rule = [string, string];

const PERIODS = { week: "week", month: "month", year: "year" };

const periods = (
  words: Record<keyof typeof PERIODS, string>,
  phrase: (word: string, key: keyof typeof PERIODS) => Rule[],
) =>
  (Object.keys(words) as (keyof typeof PERIODS)[]).flatMap((key) =>
    phrase(words[key], key),
  );

const ENGLISH_MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
const months = (names: string): Rule[] =>
  names
    .split(" ")
    .map((name, i): Rule => [name, ENGLISH_MONTHS[i]])
    .filter(([from, to]) => from !== to);

// Longer phrases first: "antes de" before "de".
const SPANISH: Rule[] = [
  ...periods({ week: "semana", month: "mes", year: "año" }, (word, key) => [
    [`(?:la |el )?${word} pasad[oa]`, `last ${key}`],
    [`(?:est[ea]) ${word}`, `this ${key}`],
    [`(?:el |la )?(?:próxim[oa]|proxim[oa]) ${word}`, `next ${key}`],
    [`(?:el |la )?${word} que viene`, `next ${key}`],
  ]),
  ["(?:los )?(?:últimos|ultimos) (\\d+) (?:días|dias)", "last $1 days"],
  ["(?:los )?(?:últimos|ultimos) (\\d+) meses", "last $1 months"],
  ["entre (\\S+) y (\\S+)", "between $1 and $2"],
  ["gastos?", "expenses"],
  ["ingresos?", "income"],
  ["(?:más|mas) de", "over"],
  ["menos de", "under"],
  ["antes de", "before"],
  ["(?:después|despues) de", "after"],
  ["desde", "since"],
  ["hoy", "today"],
  ["ayer", "yesterday"],
  ["mañana", "tomorrow"],
  ...months(
    "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre",
  ),
];

const DUTCH: Rule[] = [
  ...periods({ week: "week", month: "maand", year: "jaar" }, (word, key) => [
    [`(?:vorige|afgelopen|vorig) ${word}`, `last ${key}`],
    [`(?:deze|dit) ${word}`, `this ${key}`],
    [`(?:volgende|volgend) ${word}`, `next ${key}`],
  ]),
  ["(?:de )?(?:afgelopen|laatste) (\\d+) dagen", "last $1 days"],
  ["(?:de )?(?:afgelopen|laatste) (\\d+) maanden", "last $1 months"],
  ["tussen (\\S+) en (\\S+)", "between $1 and $2"],
  ["uitgaven?", "expenses"],
  ["inkomsten", "income"],
  ["(?:meer dan|boven)", "over"],
  ["(?:minder dan|onder)", "under"],
  ["vóór", "before"],
  ["sinds", "since"],
  ["vandaag", "today"],
  ["gisteren", "yesterday"],
  ["morgen", "tomorrow"],
  ...months(
    "januari februari maart april mei juni juli augustus september oktober november december",
  ),
];

const TAMIL: Rule[] = [
  ...periods(
    { week: "வாரம்", month: "மாதம்", year: "(?:ஆண்டு|வருடம்)" },
    (word, key) => [
      [`(?:கடந்த|சென்ற) ${word}`, `last ${key}`],
      [`இந்த ${word}`, `this ${key}`],
      [`அடுத்த ${word}`, `next ${key}`],
    ],
  ),
  ["(?:கடந்த|கடைசி) (\\d+) (?:நாட்கள்|நாள்)", "last $1 days"],
  ["(\\d+) ?க்கு மேல்", "over $1"],
  ["(\\d+) ?க்கு (?:கீழ்|குறைவாக)", "under $1"],
  ["(?:செலவுகள்|செலவு)", "expenses"],
  ["வருமானம்", "income"],
  ["இன்று", "today"],
  ["நேற்று", "yesterday"],
  ["நாளை", "tomorrow"],
  ...months(
    "ஜனவரி பிப்ரவரி மார்ச் ஏப்ரல் மே ஜூன் ஜூலை ஆகஸ்ட் செப்டம்பர் அக்டோபர் நவம்பர் டிசம்பர்",
  ),
];

// Chinese has no spaces between words, so these match anywhere.
const CHINESE: Rule[] = [
  ["上(?:个)?月", "last month"],
  ["(?:这个|本)月", "this month"],
  ["下(?:个)?月", "next month"],
  ["上(?:个)?(?:周|星期)", "last week"],
  ["(?:这个?|本)(?:周|星期)", "this week"],
  ["下(?:个)?(?:周|星期)", "next week"],
  ["去年", "last year"],
  ["今年", "this year"],
  ["明年", "next year"],
  ["(?:最近|过去)(\\d+)天", "last $1 days"],
  ["(?:最近|过去)(\\d+)个月", "last $1 months"],
  ["(?:超过|大于)(\\d+)", "over $1"],
  ["(?:低于|小于)(\\d+)", "under $1"],
  ["支出|花费", "expenses"],
  ["收入", "income"],
  ["今天", "today"],
  ["昨天", "yesterday"],
  ["明天", "tomorrow"],
  ["(\\d{4})年", "$1"],
  // Highest first, so "12月" is not read as "1" and "2月".
  ...ENGLISH_MONTHS.map((name, i): Rule => [`${i + 1}月`, name]).reverse(),
];

/** Small words left over once a sentence has been understood. */
const LEFTOVERS = /^(?:el|la|los|las|en|de|del|het|in|van|的)$/i;

const compile = (rules: Rule[], spaced: boolean) =>
  rules.map(([from, to]): [RegExp, string] => [
    new RegExp(
      spaced
        ? `(?<![\\p{L}\\p{M}\\p{N}])(?:${from})(?![\\p{L}\\p{M}\\p{N}])`
        : `(?:${from})`,
      "giu",
    ),
    to,
  ]);

const RULES = [
  ...compile([...SPANISH, ...DUTCH, ...TAMIL], true),
  ...compile(CHINESE, false),
];

/**
 * The query with foreign phrases in English. A phrase that is part of one of
 * the person's own names stays as typed.
 */
export const englishPhrases = (query: string, names: string[]): string => {
  const own = names.map((name) => name.toLowerCase());
  let translated = false;
  let result = query.normalize("NFC");
  for (const [pattern, english] of RULES) {
    result = result.replace(pattern, (match: string, ...groups: unknown[]) => {
      const typed = match.toLowerCase();
      if (own.some((name) => name.includes(typed))) return match;
      translated = true;
      return ` ${english.replace(/\$(\d)/g, (_, n) => String(groups[n - 1]))} `;
    });
  }
  if (!translated) return query;
  return result
    .split(/\s+/)
    .filter((word) => word && !LEFTOVERS.test(word))
    .join(" ");
};
