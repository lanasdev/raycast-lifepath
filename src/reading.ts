import { chineseNewYear } from "./chinese-new-year";

export type DateParts = {
  year: number;
  month: number;
  day: number;
};

export type LifePathNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 11 | 22 | 33;

type LifePathProfile = {
  title: string;
  summary: string;
};

const LIFE_PATHS: Record<LifePathNumber, LifePathProfile> = {
  1: {
    title: "Leader",
    summary: "The 1 goes first. GG33 reads it as the leader and the aggressor: start it and make the opening move.",
  },
  2: {
    title: "Peacemaker",
    summary: "The 2 settles conflict. GG33 reads it as peace, the energy for making things right with someone.",
  },
  3: {
    title: "Expression",
    summary:
      "The 3 is the entertainer and the communicator. GG33 reads it as being seen: talk, create, and work the room.",
  },
  4: {
    title: "Work",
    summary:
      "The 4 is law, order, and the worker. GG33 reads it as the head-down build: hours, structure, and a foundation.",
  },
  5: {
    title: "Freedom",
    summary: "The 5 is freedom and movement. GG33 reads it as change, travel, and the unexpected.",
  },
  6: {
    title: "Home",
    summary: "The 6 is home and family. GG33 reads it as the pull toward the people and the place you love.",
  },
  7: {
    title: "Genius",
    summary: "The 7 is the genius. GG33 reads it as study, insight, and planning, rather than forcing a result.",
  },
  8: {
    title: "Money",
    summary: "The 8 is money. GG33 reads a total of 8 as the energy for selling, closing, and building wealth.",
  },
  9: {
    title: "Release",
    summary: "The 9 closes the cycle. GG33 reads it as finishing, letting go, and adapting to the era you are in.",
  },
  11: {
    title: "Charisma",
    summary: "The 11 is the first master number. GG33 reads it as charisma and emotion: the mouthpiece a room follows.",
  },
  22: {
    title: "Master Builder",
    summary:
      "The 22 is the master builder and the master destroyer. GG33 reads it as old-soul energy that builds, or breaks, on the largest scale.",
  },
  33: {
    title: "Master Teacher",
    summary:
      "The 33 is the rarest master number. GG33 reads it as the master teacher and the trailblazer, the one who goes first.",
  },
};

export type LifePath = {
  number: LifePathNumber;
  title: string;
  summary: string;
  expression: string;
};

export type ZodiacAnimal =
  "rat" | "ox" | "tiger" | "rabbit" | "dragon" | "snake" | "horse" | "goat" | "monkey" | "rooster" | "dog" | "pig";

export type ZodiacElement = "wood" | "fire" | "earth" | "metal" | "water";

export type ElementPolarity = "yang" | "yin";

const ZODIAC_ANIMALS: readonly ZodiacAnimal[] = [
  "rat",
  "ox",
  "tiger",
  "rabbit",
  "dragon",
  "snake",
  "horse",
  "goat",
  "monkey",
  "rooster",
  "dog",
  "pig",
];

const RAT_YEAR = 2020;

export type ZodiacSign = {
  lunarYear: number;
  animal: ZodiacAnimal;
  element: ZodiacElement;
  polarity: ElementPolarity;
};

export type ChineseZodiac =
  | {
      status: "known";
      sign: ZodiacSign;
      beforeNewYear: boolean;
      newYear: DateParts | null;
    }
  | {
      status: "ambiguous";
      earlier: ZodiacSign;
      later: ZodiacSign;
    };

export type WesternSignName =
  | "capricorn"
  | "aquarius"
  | "pisces"
  | "aries"
  | "taurus"
  | "gemini"
  | "cancer"
  | "leo"
  | "virgo"
  | "libra"
  | "scorpio"
  | "sagittarius";

export type WesternSign = {
  name: WesternSignName;
  glyph: string;
  range: string;
};

export type BirthDayNumber = Exclude<LifePathNumber, 33> | 28;

export type BirthDay = {
  day: number;
  number: BirthDayNumber;
  title: string;
  summary: string;
};

export type Reading = {
  birthday: DateParts;
  lifePath: LifePath;
  birthDay: BirthDay;
  zodiac: ChineseZodiac;
  western: WesternSign;
};

const MONTH_NAME =
  "january|february|march|april|june|july|august|september|october|november|december|sept|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";

export function parseBirthday(value: string): DateParts | null {
  const compact = value.trim();
  const digits = /^(\d{4})(\d{2})(\d{2})$/.exec(compact);
  if (digits) {
    return validDate(Number(digits[1]), Number(digits[2]), Number(digits[3]));
  }

  const normalized = compact.replace(/,/g, " ").replace(/[./-]/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized) {
    return null;
  }

  const yearFirst = /^(\d{4}) (\d{1,2}) (\d{1,2})$/.exec(normalized);
  if (yearFirst) {
    return validDate(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3]));
  }

  const named = parseNamedDate(normalized);
  if (named) {
    return named;
  }

  const numeric = /^(\d{1,2}) (\d{1,2}) (\d{2,4})$/.exec(normalized);
  if (numeric) {
    return parseNumericDate(Number(numeric[1]), Number(numeric[2]), Number(numeric[3]));
  }

  return null;
}

export function partsFromDate(date: Date): DateParts | null {
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return validDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function formatIso(parts: DateParts): string {
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function formatBirthday(parts: DateParts): string {
  return `${monthName(parts.month)} ${parts.day}, ${parts.year}`;
}

export function readBirthday(parts: DateParts): Reading {
  return {
    birthday: parts,
    lifePath: lifePath(parts),
    birthDay: birthDay(parts.day),
    zodiac: chineseZodiac(parts),
    western: westernSign(parts.month, parts.day),
  };
}

export function formatLifePath(lifePathReading: LifePath): string {
  return `${lifePathReading.number} · ${lifePathReading.title}`;
}

const WESTERN_SIGNS: readonly WesternSignName[] = [
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces",
];

export type SignMatch = {
  partners: readonly string[];
  enemy: string;
  soulmate: boolean;
};

export function formatZodiacSign(sign: ZodiacSign): string {
  return `${polarityName(sign.polarity)} ${elementName(sign.element)} ${animalName(sign.animal)}`;
}

export function formatZodiacAnimal(animal: ZodiacAnimal): string {
  return animal === "rabbit" ? "Cat" : animalName(animal);
}

export function chineseMatch(animal: ZodiacAnimal): SignMatch {
  const partners = bestChineseMatches(animal).map((match) => formatZodiacAnimal(match));
  return {
    partners,
    enemy: formatZodiacAnimal(offsetAnimal(animal, 6)),
    soulmate: animal === "rat" || animal === "ox",
  };
}

export function westernMatch(name: WesternSignName): SignMatch {
  return {
    partners: [offsetSign(name, 4), offsetSign(name, 8)].map((sign) => formatSignName(sign)),
    enemy: formatSignName(offsetSign(name, 6)),
    soulmate: false,
  };
}

export function formatMatch(match: SignMatch): string {
  const partnerLabel = match.partners.length === 1 ? "Partner" : "Partners";
  const partner = match.soulmate ? `${match.partners.join(", ")} · soulmate` : match.partners.join(", ");
  return `${partnerLabel} ${partner} · Enemy ${match.enemy}`;
}

export function formatZodiacMarks(sign: ZodiacSign): string {
  return `${polarityCharacter(sign.polarity)}${elementCharacter(sign.element)}${animalCharacter(sign.animal)}`;
}

export function formatSignName(name: WesternSignName): string {
  return signName(name);
}

export function formatWesternName(sign: WesternSign): string {
  return formatSignName(sign.name);
}

export function formatBirthDay(birthDayReading: BirthDay): string {
  return `${birthDayReading.number} · ${birthDayReading.title}`;
}

export function formatWesternSign(sign: WesternSign): string {
  return `${signName(sign.name)} ${sign.glyph}`;
}

export function formatReading(reading: Reading): string {
  const lines = [
    formatBirthday(reading.birthday),
    "",
    `Life path: ${formatLifePath(reading.lifePath)}`,
    reading.lifePath.expression,
    `Date of birth: ${formatBirthDay(reading.birthDay)} (the ${ordinal(reading.birthDay.day)})`,
    reading.birthDay.summary,
    "",
    `Chinese zodiac: ${formatZodiacSummary(reading.zodiac)}`,
    ...chineseMatchLines(reading.zodiac),
    `Sun sign: ${formatWesternSign(reading.western)} (${reading.western.range})`,
    `Western ${formatMatch(westernMatch(reading.western.name))}`,
  ];

  lines.push("", "Life path follows GG33 (Gary Grinberg): add every digit of the birthday and keep 11, 22, and 33.");

  return lines.join("\n");
}

export function zodiacBoundaryNote(zodiac: ChineseZodiac): string {
  switch (zodiac.status) {
    case "known":
      if (zodiac.newYear) {
        const newYear = formatBirthday(zodiac.newYear);
        if (zodiac.beforeNewYear) {
          return `This birthday falls before Chinese New Year on ${newYear}, so the animal year is still ${zodiac.sign.lunarYear}.`;
        }
        return `Chinese New Year ${zodiac.sign.lunarYear} began on ${newYear}.`;
      }
      if (zodiac.beforeNewYear) {
        return `Chinese New Year never falls before January 21, so this birthday is still in ${zodiac.sign.lunarYear}.`;
      }
      return `Chinese New Year never falls after February 20, so this birthday is in ${zodiac.sign.lunarYear}.`;
    case "ambiguous":
      return `Chinese New Year falls between January 21 and February 20. This birthday is in that window, and the year is outside the 1900–2100 table, so it could be a ${formatZodiacSign(zodiac.earlier)} (${zodiac.earlier.lunarYear}) or a ${formatZodiacSign(zodiac.later)} (${zodiac.later.lunarYear}).`;
    default: {
      const exhaustive: never = zodiac;
      return exhaustive;
    }
  }
}

function chineseMatchLines(zodiac: ChineseZodiac): string[] {
  switch (zodiac.status) {
    case "known":
      return [`Chinese ${formatMatch(chineseMatch(zodiac.sign.animal))}`];
    case "ambiguous":
      return [
        `${formatZodiacAnimal(zodiac.earlier.animal)}: ${formatMatch(chineseMatch(zodiac.earlier.animal))}`,
        `${formatZodiacAnimal(zodiac.later.animal)}: ${formatMatch(chineseMatch(zodiac.later.animal))}`,
      ];
    default: {
      const exhaustive: never = zodiac;
      return exhaustive;
    }
  }
}

function bestChineseMatches(animal: ZodiacAnimal): readonly ZodiacAnimal[] {
  switch (animal) {
    case "rat":
      return ["ox"];
    case "ox":
      return ["rat"];
    case "tiger":
      return ["horse", "dog"];
    case "rabbit":
      return ["goat", "pig"];
    case "dragon":
      return ["rat", "monkey"];
    case "snake":
      return ["rooster"];
    case "horse":
      return ["dog"];
    case "goat":
      return ["pig"];
    case "monkey":
      return ["rat", "dragon"];
    case "rooster":
      return ["snake"];
    case "dog":
      return ["horse"];
    case "pig":
      return ["goat"];
    default: {
      const exhaustive: never = animal;
      return exhaustive;
    }
  }
}

function offsetAnimal(animal: ZodiacAnimal, offset: number): ZodiacAnimal {
  const index = ZODIAC_ANIMALS.indexOf(animal);
  const next = ZODIAC_ANIMALS[(index + offset) % ZODIAC_ANIMALS.length];
  if (!next) {
    throw new Error(`Missing zodiac animal ${offset} places from ${animal}`);
  }
  return next;
}

function offsetSign(name: WesternSignName, offset: number): WesternSignName {
  const index = WESTERN_SIGNS.indexOf(name);
  const next = WESTERN_SIGNS[(index + offset) % WESTERN_SIGNS.length];
  if (!next) {
    throw new Error(`Missing western sign ${offset} places from ${name}`);
  }
  return next;
}

function lifePath(parts: DateParts): LifePath {
  const digits = `${parts.month}${parts.day}${parts.year}`.split("").map((character) => Number(character));
  let total = digits.reduce((sum, digit) => sum + digit, 0);
  const reductions = [total];

  while (total > 9 && !isMasterNumber(total)) {
    total = sumDigits(total);
    reductions.push(total);
  }

  if (!isLifePathNumber(total)) {
    throw new Error(`Life path reduced to an unexpected number: ${total}`);
  }

  const profile = LIFE_PATHS[total];
  return {
    number: total,
    title: profile.title,
    summary: profile.summary,
    expression: `${digits.join(" + ")} = ${reductions.join(" = ")}`,
  };
}

function birthDay(day: number): BirthDay {
  if (day === 11 || day === 29) {
    return {
      day,
      number: 11,
      title: LIFE_PATHS[11].title,
      summary: `Born on the ${ordinal(day)}. GG33 reads the 11th and the 29th as 11 days of charisma.`,
    };
  }
  if (day === 20) {
    return {
      day,
      number: 11,
      title: LIFE_PATHS[11].title,
      summary: "Born on the 20th. GG33 reads the 20th as an 11 day of charisma, not as a 2.",
    };
  }
  if (day === 22) {
    return {
      day,
      number: 22,
      title: LIFE_PATHS[22].title,
      summary:
        "Born on the 22nd. GG33 treats that calendar day as the master builder, separate from the life path total.",
    };
  }
  if (day === 28) {
    return {
      day,
      number: 28,
      title: "Wealth",
      summary: "Born on the 28th. GG33 calls 28 the wealth day: a 2 and an 8, the money number, reducing to a 1.",
    };
  }

  let total = day;
  while (total > 9 && !isMasterNumber(total)) {
    total = sumDigits(total);
  }
  if (!isLifePathNumber(total) || total === 33) {
    throw new Error(`Birth day reduced to an unexpected number: ${total}`);
  }

  return {
    day,
    number: total,
    title: LIFE_PATHS[total].title,
    summary: `Born on the ${ordinal(day)}. ${LIFE_PATHS[total].summary}`,
  };
}

function ordinal(day: number): string {
  const lastTwo = day % 100;
  if (lastTwo >= 11 && lastTwo <= 13) {
    return `${day}th`;
  }
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

function chineseZodiac(parts: DateParts): ChineseZodiac {
  const key = parts.month * 100 + parts.day;
  const boundary = chineseNewYear(parts.year);

  if (boundary) {
    const beforeNewYear = key < boundary.month * 100 + boundary.day;
    const lunarYear = beforeNewYear ? parts.year - 1 : parts.year;
    return {
      status: "known",
      sign: zodiacSign(lunarYear),
      beforeNewYear,
      newYear: { year: parts.year, month: boundary.month, day: boundary.day },
    };
  }

  if (key <= 120) {
    return {
      status: "known",
      sign: zodiacSign(parts.year - 1),
      beforeNewYear: true,
      newYear: null,
    };
  }

  if (key >= 221) {
    return {
      status: "known",
      sign: zodiacSign(parts.year),
      beforeNewYear: false,
      newYear: null,
    };
  }

  return {
    status: "ambiguous",
    earlier: zodiacSign(parts.year - 1),
    later: zodiacSign(parts.year),
  };
}

function zodiacSign(lunarYear: number): ZodiacSign {
  return {
    lunarYear,
    animal: zodiacAnimal(lunarYear),
    element: zodiacElement(lunarYear),
    polarity: elementPolarity(lunarYear),
  };
}

function zodiacAnimal(year: number): ZodiacAnimal {
  const index = (((year - RAT_YEAR) % 12) + 12) % 12;
  const animal = ZODIAC_ANIMALS[index];
  if (!animal) {
    throw new Error(`Missing zodiac animal at index ${index}`);
  }
  return animal;
}

function zodiacElement(year: number): ZodiacElement {
  const lastDigit = Math.abs(year) % 10;
  switch (lastDigit) {
    case 0:
    case 1:
      return "metal";
    case 2:
    case 3:
      return "water";
    case 4:
    case 5:
      return "wood";
    case 6:
    case 7:
      return "fire";
    case 8:
    case 9:
      return "earth";
    default:
      throw new Error(`Unexpected year digit: ${lastDigit}`);
  }
}

function elementPolarity(year: number): ElementPolarity {
  return Math.abs(year) % 2 === 0 ? "yang" : "yin";
}

function westernSign(month: number, day: number): WesternSign {
  const key = month * 100 + day;
  const name = westernSignName(key);
  return {
    name,
    glyph: westernGlyph(name),
    range: westernRange(name),
  };
}

function westernSignName(key: number): WesternSignName {
  if (key >= 1222 || key <= 119) {
    return "capricorn";
  }
  if (key <= 218) {
    return "aquarius";
  }
  if (key <= 320) {
    return "pisces";
  }
  if (key <= 419) {
    return "aries";
  }
  if (key <= 520) {
    return "taurus";
  }
  if (key <= 620) {
    return "gemini";
  }
  if (key <= 722) {
    return "cancer";
  }
  if (key <= 822) {
    return "leo";
  }
  if (key <= 922) {
    return "virgo";
  }
  if (key <= 1022) {
    return "libra";
  }
  if (key <= 1121) {
    return "scorpio";
  }
  return "sagittarius";
}

function formatZodiacSummary(zodiac: ChineseZodiac): string {
  switch (zodiac.status) {
    case "known":
      return `${formatZodiacSign(zodiac.sign)} (lunar year ${zodiac.sign.lunarYear})`;
    case "ambiguous":
      return `${formatZodiacSign(zodiac.earlier)} (${zodiac.earlier.lunarYear}) or ${formatZodiacSign(zodiac.later)} (${zodiac.later.lunarYear})`;
    default: {
      const exhaustive: never = zodiac;
      return exhaustive;
    }
  }
}

function isLifePathNumber(value: number): value is LifePathNumber {
  switch (value) {
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
    case 6:
    case 7:
    case 8:
    case 9:
    case 11:
    case 22:
    case 33:
      return true;
    default:
      return false;
  }
}

function isMasterNumber(value: number): boolean {
  return value === 11 || value === 22 || value === 33;
}

function sumDigits(value: number): number {
  let sum = 0;
  let remaining = Math.abs(value);
  while (remaining > 0) {
    sum += remaining % 10;
    remaining = Math.floor(remaining / 10);
  }
  return sum;
}

function parseNamedDate(value: string): DateParts | null {
  const dayFirst = new RegExp(
    `^(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+(${MONTH_NAME})\\s+(\\d{2,4})$`,
    "i",
  );
  const fromDay = dayFirst.exec(value);
  if (fromDay) {
    const month = monthNumber(fromDay[2] ?? "");
    return month ? validDate(expandYear(Number(fromDay[3])), month, Number(fromDay[1])) : null;
  }

  const monthFirst = new RegExp(`^(${MONTH_NAME})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s+(\\d{2,4})$`, "i");
  const fromMonth = monthFirst.exec(value);
  if (fromMonth) {
    const month = monthNumber(fromMonth[1] ?? "");
    return month ? validDate(expandYear(Number(fromMonth[3])), month, Number(fromMonth[2])) : null;
  }

  const yearFirst = new RegExp(`^(\\d{4})\\s+(${MONTH_NAME})\\s+(\\d{1,2})(?:st|nd|rd|th)?$`, "i");
  const fromYear = yearFirst.exec(value);
  if (fromYear) {
    const month = monthNumber(fromYear[2] ?? "");
    return month ? validDate(Number(fromYear[1]), month, Number(fromYear[3])) : null;
  }

  return null;
}

function parseNumericDate(first: number, second: number, yearRaw: number): DateParts | null {
  const year = expandYear(yearRaw);
  const dayFirst = validDate(year, second, first);
  const monthFirst = validDate(year, first, second);
  if (first > 12) {
    return dayFirst;
  }
  if (second > 12) {
    return monthFirst;
  }
  return prefersDayFirst() ? dayFirst : monthFirst;
}

function expandYear(year: number): number {
  if (year >= 100) {
    return year;
  }
  return year >= 30 ? 1900 + year : 2000 + year;
}

function prefersDayFirst(): boolean {
  const parts = new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).formatToParts(new Date(2000, 11, 31));
  const dayIndex = parts.findIndex((part) => part.type === "day");
  const monthIndex = parts.findIndex((part) => part.type === "month");
  return dayIndex !== -1 && monthIndex !== -1 && dayIndex < monthIndex;
}

function monthNumber(name: string): number | null {
  switch (name.toLowerCase()) {
    case "jan":
    case "january":
      return 1;
    case "feb":
    case "february":
      return 2;
    case "mar":
    case "march":
      return 3;
    case "apr":
    case "april":
      return 4;
    case "may":
      return 5;
    case "jun":
    case "june":
      return 6;
    case "jul":
    case "july":
      return 7;
    case "aug":
    case "august":
      return 8;
    case "sep":
    case "sept":
    case "september":
      return 9;
    case "oct":
    case "october":
      return 10;
    case "nov":
    case "november":
      return 11;
    case "dec":
    case "december":
      return 12;
    default:
      return null;
  }
}

function validDate(year: number, month: number, day: number): DateParts | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return { year, month, day };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function monthName(month: number): string {
  switch (month) {
    case 1:
      return "January";
    case 2:
      return "February";
    case 3:
      return "March";
    case 4:
      return "April";
    case 5:
      return "May";
    case 6:
      return "June";
    case 7:
      return "July";
    case 8:
      return "August";
    case 9:
      return "September";
    case 10:
      return "October";
    case 11:
      return "November";
    case 12:
      return "December";
    default:
      throw new Error(`Unexpected month: ${month}`);
  }
}

function polarityName(polarity: ElementPolarity): string {
  switch (polarity) {
    case "yang":
      return "Yang";
    case "yin":
      return "Yin";
    default: {
      const exhaustive: never = polarity;
      return exhaustive;
    }
  }
}

function elementName(element: ZodiacElement): string {
  switch (element) {
    case "wood":
      return "Wood";
    case "fire":
      return "Fire";
    case "earth":
      return "Earth";
    case "metal":
      return "Metal";
    case "water":
      return "Water";
    default: {
      const exhaustive: never = element;
      return exhaustive;
    }
  }
}

function animalName(animal: ZodiacAnimal): string {
  switch (animal) {
    case "rat":
      return "Rat";
    case "ox":
      return "Ox";
    case "tiger":
      return "Tiger";
    case "rabbit":
      return "Rabbit";
    case "dragon":
      return "Dragon";
    case "snake":
      return "Snake";
    case "horse":
      return "Horse";
    case "goat":
      return "Goat";
    case "monkey":
      return "Monkey";
    case "rooster":
      return "Rooster";
    case "dog":
      return "Dog";
    case "pig":
      return "Pig";
    default: {
      const exhaustive: never = animal;
      return exhaustive;
    }
  }
}

function polarityCharacter(polarity: ElementPolarity): string {
  switch (polarity) {
    case "yang":
      return "阳";
    case "yin":
      return "阴";
    default: {
      const exhaustive: never = polarity;
      return exhaustive;
    }
  }
}

function elementCharacter(element: ZodiacElement): string {
  switch (element) {
    case "wood":
      return "木";
    case "fire":
      return "火";
    case "earth":
      return "土";
    case "metal":
      return "金";
    case "water":
      return "水";
    default: {
      const exhaustive: never = element;
      return exhaustive;
    }
  }
}

function animalCharacter(animal: ZodiacAnimal): string {
  switch (animal) {
    case "rat":
      return "鼠";
    case "ox":
      return "牛";
    case "tiger":
      return "虎";
    case "rabbit":
      return "兔";
    case "dragon":
      return "龙";
    case "snake":
      return "蛇";
    case "horse":
      return "马";
    case "goat":
      return "羊";
    case "monkey":
      return "猴";
    case "rooster":
      return "鸡";
    case "dog":
      return "狗";
    case "pig":
      return "猪";
    default: {
      const exhaustive: never = animal;
      return exhaustive;
    }
  }
}

function signName(name: WesternSignName): string {
  switch (name) {
    case "capricorn":
      return "Capricorn";
    case "aquarius":
      return "Aquarius";
    case "pisces":
      return "Pisces";
    case "aries":
      return "Aries";
    case "taurus":
      return "Taurus";
    case "gemini":
      return "Gemini";
    case "cancer":
      return "Cancer";
    case "leo":
      return "Leo";
    case "virgo":
      return "Virgo";
    case "libra":
      return "Libra";
    case "scorpio":
      return "Scorpio";
    case "sagittarius":
      return "Sagittarius";
    default: {
      const exhaustive: never = name;
      return exhaustive;
    }
  }
}

function westernGlyph(name: WesternSignName): string {
  switch (name) {
    case "capricorn":
      return "♑";
    case "aquarius":
      return "♒";
    case "pisces":
      return "♓";
    case "aries":
      return "♈";
    case "taurus":
      return "♉";
    case "gemini":
      return "♊";
    case "cancer":
      return "♋";
    case "leo":
      return "♌";
    case "virgo":
      return "♍";
    case "libra":
      return "♎";
    case "scorpio":
      return "♏";
    case "sagittarius":
      return "♐";
    default: {
      const exhaustive: never = name;
      return exhaustive;
    }
  }
}

function westernRange(name: WesternSignName): string {
  switch (name) {
    case "capricorn":
      return "December 22 – January 19";
    case "aquarius":
      return "January 20 – February 18";
    case "pisces":
      return "February 19 – March 20";
    case "aries":
      return "March 21 – April 19";
    case "taurus":
      return "April 20 – May 20";
    case "gemini":
      return "May 21 – June 20";
    case "cancer":
      return "June 21 – July 22";
    case "leo":
      return "July 23 – August 22";
    case "virgo":
      return "August 23 – September 22";
    case "libra":
      return "September 23 – October 22";
    case "scorpio":
      return "October 23 – November 21";
    case "sagittarius":
      return "November 22 – December 21";
    default: {
      const exhaustive: never = name;
      return exhaustive;
    }
  }
}
