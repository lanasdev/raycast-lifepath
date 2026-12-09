import { Body, Ecliptic, GeoVector } from "astronomy-engine";
import { formatSignName, type DateParts, type WesternSignName } from "./reading";

export const TROPICAL_SIGNS: readonly WesternSignName[] = [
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

export type SkyPlacement =
  | {
      status: "known";
      sign: WesternSignName;
      start: number;
      end: number;
      from: number;
      to: number;
    }
  | {
      status: "uncertain";
      signs: readonly WesternSignName[];
      from: number;
      to: number;
    };

const CHART_BODIES = [
  ["Sun", Body.Sun],
  ["Moon", Body.Moon],
  ["Mercury", Body.Mercury],
  ["Venus", Body.Venus],
  ["Mars", Body.Mars],
  ["Jupiter", Body.Jupiter],
  ["Saturn", Body.Saturn],
  ["Uranus", Body.Uranus],
  ["Neptune", Body.Neptune],
  ["Pluto", Body.Pluto],
] as const;

export type ChartBodyName = (typeof CHART_BODIES)[number][0];

export type BirthChart = Record<ChartBodyName, SkyPlacement>;

export function birthChart(parts: DateParts): BirthChart {
  const chart = {} as BirthChart;
  for (const [name, body] of CHART_BODIES) {
    chart[name] = placement(body, parts);
  }
  return chart;
}

export function formatChartSign(placement: SkyPlacement): string {
  switch (placement.status) {
    case "known":
      return `${formatSignName(placement.sign)}, ${formatAngle(placement.start)}–${formatAngle(placement.end)}`;
    case "uncertain":
      return placement.signs.map((sign) => formatSignName(sign)).join(" or ");
    default: {
      const exhaustive: never = placement;
      return exhaustive;
    }
  }
}

export function formatBirthChart(chart: BirthChart): string {
  return CHART_BODIES.map(([name]) => `${name}: ${formatChartSign(chart[name])}`).join("\n");
}

export function chartBodies(chart: BirthChart): { name: ChartBodyName; placement: SkyPlacement }[] {
  return CHART_BODIES.map(([name]) => ({ name, placement: chart[name] }));
}

export function formatSaturn(placement: SkyPlacement): string {
  return formatBody("Saturn", placement);
}

export function formatSun(placement: SkyPlacement): string {
  return formatBody("Sun", placement);
}

export function skyNote(body: "Sun" | "Saturn", placement: SkyPlacement): string {
  switch (placement.status) {
    case "known":
      return `${body} stays in ${formatSignName(placement.sign)} for this whole date, from ${formatAngle(placement.start)} to ${formatAngle(placement.end)}, in every time zone.`;
    case "uncertain":
      return `${body} changes signs on this date, so it could be ${placement.signs.map((sign) => formatSignName(sign)).join(" or ")}. Birth time and place would decide.`;
    default: {
      const exhaustive: never = placement;
      return exhaustive;
    }
  }
}

function placement(body: Body, parts: DateParts): SkyPlacement {
  const start = Date.UTC(parts.year, parts.month - 1, parts.day - 1, 10, 0, 0);
  const end = Date.UTC(parts.year, parts.month - 1, parts.day + 1, 12, 0, 0);
  const samples: { sign: WesternSignName; degree: number; longitude: number }[] = [];
  const step = 3 * 60 * 60 * 1000;

  for (let time = start; time <= end; time += step) {
    samples.push(positionAt(body, new Date(time)));
  }
  samples.push(positionAt(body, new Date(end)));

  const signs: WesternSignName[] = [];
  for (const sample of samples) {
    if (!signs.includes(sample.sign)) {
      signs.push(sample.sign);
    }
  }

  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last) {
    throw new Error(`Missing ${body} position`);
  }

  if (signs.length === 1) {
    const sign = signs[0];
    if (!sign) {
      throw new Error(`Missing ${body} sign`);
    }
    const degrees = samples.map((sample) => sample.degree);
    return {
      status: "known",
      sign,
      start: Math.min(...degrees),
      end: Math.max(...degrees),
      from: first.longitude,
      to: last.longitude,
    };
  }

  return { status: "uncertain", signs, from: first.longitude, to: last.longitude };
}

function positionAt(body: Body, date: Date): { sign: WesternSignName; degree: number; longitude: number } {
  const longitude = Ecliptic(GeoVector(body, date, true)).elon;
  const normalized = ((longitude % 360) + 360) % 360;
  const sign = TROPICAL_SIGNS[Math.floor(normalized / 30) % 12];
  if (!sign) {
    throw new Error(`Unexpected ${body} longitude ${longitude}`);
  }
  return { sign, degree: normalized % 30, longitude: normalized };
}

function formatBody(body: "Sun" | "Saturn", placement: SkyPlacement): string {
  switch (placement.status) {
    case "known":
      return `${body} in ${formatSignName(placement.sign)}`;
    case "uncertain":
      return `${body} in ${placement.signs.map((sign) => formatSignName(sign)).join(" or ")}`;
    default: {
      const exhaustive: never = placement;
      return exhaustive;
    }
  }
}

function formatAngle(value: number): string {
  const totalMinutes = Math.min(29 * 60 + 59, Math.max(0, Math.round(value * 60)));
  const degrees = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${degrees}°${String(minutes).padStart(2, "0")}′`;
}
