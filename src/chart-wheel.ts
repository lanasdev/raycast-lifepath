import { createWriteStream, mkdirSync } from "fs";
import { dirname } from "path";
import { type Context, encodePNGToStream, make, registerFont } from "pureimage";
import type { WesternSignName } from "./reading";
import { TROPICAL_SIGNS, type BirthChart, type ChartBodyName, chartBodies } from "./sky";

const SIZE = 1024;
const CENTER = SIZE / 2;
const BAND_OUTER = 470;
const BAND_INNER = 356;
const SIGN_GLYPH_RADIUS = 413;
const ARC_RADIUS = 338;
const PLANET_RADIUS = 300;
const LANE_GAP = 50;

const INK = "#2F3A8C";
const CREAM = "#FFF8EC";

const ZODIAC_FAMILY = "ChartZodiac";
const TEXT_FAMILY = "ChartText";

let fontsReady = false;

export type ChartFonts = {
  zodiac: string;
  text: string;
};

export async function writeBirthChartImage(
  chart: BirthChart,
  caption: string,
  filePath: string,
  fonts: ChartFonts,
): Promise<string> {
  prepareFonts(fonts);
  const bitmap = make(SIZE, SIZE);
  const context = bitmap.getContext("2d");
  const log = console.log;
  console.log = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].startsWith("can't project")) {
      return;
    }
    log(...args);
  };
  try {
    drawWheel(context, chart, caption);
  } finally {
    console.log = log;
  }
  mkdirSync(dirname(filePath), { recursive: true });
  await encodePNGToStream(bitmap, createWriteStream(filePath));
  return filePath;
}

function drawWheel(context: Context, chart: BirthChart, caption: string): void {
  const markers = chartBodies(chart).map((entry) => ({
    name: entry.name,
    placement: entry.placement,
    longitude: midpoint(entry.placement.from, entry.placement.to),
  }));
  const lanes = assignLanes(markers.map((marker) => marker.longitude));

  context.clearRect(0, 0, SIZE, SIZE);
  fillDisk(context, CENTER, CENTER, BAND_OUTER, CREAM);

  TROPICAL_SIGNS.forEach((sign, index) => {
    drawWedge(context, index * 30, (index + 1) * 30, BAND_INNER, BAND_OUTER, elementColor(sign));
    drawGlyph(context, signGlyph(sign), point(index * 30 + 15, SIGN_GLYPH_RADIUS), 52, CREAM, ZODIAC_FAMILY);
  });

  drawTicks(context);
  strokeCircle(context, CENTER, CENTER, BAND_OUTER, CREAM, 8);
  strokeCircle(context, CENTER, CENTER, BAND_INNER, CREAM, 6);

  markers.forEach((marker, index) => {
    const lane = lanes[index] ?? 0;
    const radius = PLANET_RADIUS - lane * LANE_GAP;
    const glyphPoint = point(marker.longitude, radius);
    const anchor = point(marker.longitude, ARC_RADIUS);
    if (marker.placement.status === "uncertain") {
      strokeArc(context, marker.placement.from, marker.placement.to, ARC_RADIUS, INK, 8);
    }
    strokeLine(context, anchor, glyphPoint, INK, 2);
    fillDisk(context, glyphPoint.x, glyphPoint.y, 18, CREAM);
    strokeCircle(context, glyphPoint.x, glyphPoint.y, 18, INK, 2);
    if (marker.name === "Sun") {
      drawSun(context, glyphPoint);
    } else {
      drawGlyph(context, planetGlyph(marker.name), glyphPoint, 26, INK, ZODIAC_FAMILY);
    }
  });

  fillDisk(context, CENTER, CENTER, 78, CREAM);
  strokeCircle(context, CENTER, CENTER, 78, INK, 3);
  context.font = `28px ${TEXT_FAMILY}`;
  context.fillStyle = INK;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(caption, CENTER, CENTER);
}

function drawTicks(context: Context): void {
  for (let degree = 0; degree < 360; degree += 10) {
    const inner = degree % 30 === 0 ? BAND_INNER + 18 : BAND_INNER + 8;
    const start = point(degree, BAND_INNER);
    const end = point(degree, inner);
    strokeLine(context, start, end, CREAM, degree % 30 === 0 ? 3 : 1.5);
  }
}

function drawWedge(context: Context, start: number, end: number, inner: number, outer: number, color: string): void {
  const outerPoints = arcPoints(start, end, outer);
  const innerPoints = arcPoints(end, start, inner);
  const first = outerPoints[0];
  if (!first) {
    return;
  }
  context.beginPath();
  context.moveTo(first.x, first.y);
  for (const next of outerPoints) {
    context.lineTo(next.x, next.y);
  }
  for (const next of innerPoints) {
    context.lineTo(next.x, next.y);
  }
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function strokeArc(context: Context, from: number, to: number, radius: number, color: string, width: number): void {
  const points = arcPoints(from, to, radius);
  const first = points[0];
  if (!first) {
    return;
  }
  context.beginPath();
  context.moveTo(first.x, first.y);
  for (const next of points) {
    context.lineTo(next.x, next.y);
  }
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

function drawSun(context: Context, at: Point): void {
  strokeCircle(context, at.x, at.y, 8, INK, 2);
  fillDisk(context, at.x, at.y, 2.5, INK);
}

function drawGlyph(context: Context, glyph: string, at: Point, size: number, fill: string, family: string): void {
  context.font = `${size}px ${family}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = fill;
  context.fillText(glyph, at.x, at.y);
}

function assignLanes(longitudes: readonly number[]): number[] {
  const lanes: number[] = [];
  for (let index = 0; index < longitudes.length; index++) {
    const longitude = longitudes[index];
    if (longitude === undefined) {
      lanes[index] = 0;
      continue;
    }
    let lane = 0;
    let open = false;
    while (!open) {
      open = !longitudes.some((other, otherIndex) => {
        if (otherIndex >= index) {
          return false;
        }
        return lanes[otherIndex] === lane && angularGap(longitude, other) < 12;
      });
      if (!open) {
        lane += 1;
      }
    }
    lanes[index] = Math.min(lane, 3);
  }
  return lanes;
}

function midpoint(from: number, to: number): number {
  return wrap(from + travel(from, to) / 2);
}

function arcPoints(from: number, to: number, radius: number): Point[] {
  const delta = travel(from, to);
  const steps = Math.max(2, Math.ceil(Math.abs(delta)));
  const points: Point[] = [];
  for (let step = 0; step <= steps; step++) {
    points.push(point(wrap(from + (delta * step) / steps), radius));
  }
  return points;
}

function travel(from: number, to: number): number {
  let delta = to - from;
  if (delta > 180) {
    delta -= 360;
  }
  if (delta < -180) {
    delta += 360;
  }
  return delta;
}

function angularGap(from: number, to: number): number {
  return Math.abs(travel(from, to));
}

function wrap(longitude: number): number {
  return ((longitude % 360) + 360) % 360;
}

type Point = { x: number; y: number };

function point(longitude: number, radius: number): Point {
  const radians = (longitude * Math.PI) / 180;
  return {
    x: CENTER - radius * Math.sin(radians),
    y: CENTER - radius * Math.cos(radians),
  };
}

function fillDisk(context: Context, x: number, y: number, radius: number, color: string): void {
  const points = circlePoints(x, y, radius);
  const first = points[0];
  if (!first) {
    return;
  }
  context.beginPath();
  context.moveTo(first.x, first.y);
  for (const next of points) {
    context.lineTo(next.x, next.y);
  }
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function strokeCircle(context: Context, x: number, y: number, radius: number, color: string, width: number): void {
  const points = circlePoints(x, y, radius);
  const first = points[0];
  if (!first) {
    return;
  }
  context.beginPath();
  context.moveTo(first.x, first.y);
  for (const next of points) {
    context.lineTo(next.x, next.y);
  }
  context.closePath();
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

function circlePoints(x: number, y: number, radius: number): Point[] {
  const points: Point[] = [];
  for (let degree = 0; degree < 360; degree += 2) {
    const radians = (degree * Math.PI) / 180;
    points.push({ x: x + radius * Math.cos(radians), y: y + radius * Math.sin(radians) });
  }
  return points;
}

function strokeLine(context: Context, from: Point, to: Point, color: string, width: number): void {
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

function elementColor(sign: WesternSignName): string {
  switch (sign) {
    case "aries":
    case "leo":
    case "sagittarius":
      return "#C44536";
    case "taurus":
    case "virgo":
    case "capricorn":
      return "#C47B2B";
    case "gemini":
    case "libra":
    case "aquarius":
      return "#5E6872";
    case "cancer":
    case "scorpio":
    case "pisces":
      return "#2A6F97";
    default: {
      const exhaustive: never = sign;
      return exhaustive;
    }
  }
}

function signGlyph(sign: WesternSignName): string {
  switch (sign) {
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
    case "capricorn":
      return "♑";
    case "aquarius":
      return "♒";
    case "pisces":
      return "♓";
    default: {
      const exhaustive: never = sign;
      return exhaustive;
    }
  }
}

function planetGlyph(name: ChartBodyName): string {
  switch (name) {
    case "Sun":
      return "";
    case "Moon":
      return "☽";
    case "Mercury":
      return "☿";
    case "Venus":
      return "♀";
    case "Mars":
      return "♂";
    case "Jupiter":
      return "♃";
    case "Saturn":
      return "♄";
    case "Uranus":
      return "♅";
    case "Neptune":
      return "♆";
    case "Pluto":
      return "♇";
    default: {
      const exhaustive: never = name;
      return exhaustive;
    }
  }
}

function prepareFonts(fonts: ChartFonts): void {
  if (fontsReady) {
    return;
  }
  registerFont(fonts.zodiac, ZODIAC_FAMILY).loadSync();
  registerFont(fonts.text, TEXT_FAMILY).loadSync();
  fontsReady = true;
}
