import { Action, ActionPanel, Detail, environment, Icon } from "@raycast/api";
import { join } from "path";
import { useEffect, useState } from "react";
import { writeBirthChartImage } from "./chart-wheel";
import {
  type ChineseZodiac,
  chineseMatch,
  formatBirthday,
  formatIso,
  formatBirthDay,
  formatLifePath,
  formatSignName,
  formatWesternName,
  formatZodiacAnimal,
  formatZodiacMarks,
  formatZodiacSign,
  type ZodiacAnimal,
  type Reading,
  type SignMatch,
  westernMatch,
  zodiacBoundaryNote,
} from "./reading";
import { type BirthChart, chartBodies, formatBirthChart, formatChartSign, type SkyPlacement, skyNote } from "./sky";

const GG33_LIFE_PATH_URL = "https://gg33.info/life-path/";

export function LifePathDetail({ reading }: { reading: Reading }) {
  const lifePathLabel = formatLifePath(reading.lifePath);
  const birthDayLabel = formatBirthDay(reading.birthDay);
  const markdown = [
    `# ${lifePathLabel}`,
    "",
    reading.lifePath.summary,
    "",
    "## Count",
    "",
    `\`${reading.lifePath.expression}\``,
    "",
    "Every digit of the month, day, and year is added. Keep adding the digits of that total until one digit remains. Stop if the total is 11, 22, or 33.",
    "",
    "## Date of birth",
    "",
    `**${birthDayLabel}** · the ${ordinal(reading.birthDay.day)}`,
    "",
    reading.birthDay.summary,
  ].join("\n");

  return (
    <Detail
      navigationTitle="Life Path"
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Birthday" text={formatBirthday(reading.birthday)} icon={Icon.Calendar} />
          <Detail.Metadata.Label title="Life Path" text={lifePathLabel} />
          <Detail.Metadata.Label title="Count" text={reading.lifePath.expression} />
          <Detail.Metadata.Separator />
          <Detail.Metadata.Label title="Date of Birth" text={birthDayLabel} />
          <Detail.Metadata.Label title="Calendar Day" text={ordinal(reading.birthDay.day)} />
          <Detail.Metadata.Separator />
          <Detail.Metadata.Link title="GG33" target={GG33_LIFE_PATH_URL} text="Life Path Numbers" />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Details" content={markdownToText(markdown)} />
        </ActionPanel>
      }
    />
  );
}

export function ZodiacDetail({ reading }: { reading: Reading }) {
  const label = zodiacTitle(reading.zodiac);
  const markdown = [
    `# ${label}`,
    "",
    zodiacBoundaryNote(reading.zodiac),
    ...(reading.zodiac.status === "known"
      ? [
          "",
          "The animal follows the 12-year cycle of the lunar year. The element follows that year's final digit, and an even lunar year is Yang.",
          "",
          "## Partner and enemy",
          "",
          matchProse(chineseMatch(reading.zodiac.sign.animal)),
          ...catAliasNote([reading.zodiac.sign.animal]),
        ]
      : [
          "",
          "## Partner and enemy",
          "",
          `**${formatZodiacAnimal(reading.zodiac.earlier.animal)}**`,
          "",
          matchProse(chineseMatch(reading.zodiac.earlier.animal)),
          "",
          `**${formatZodiacAnimal(reading.zodiac.later.animal)}**`,
          "",
          matchProse(chineseMatch(reading.zodiac.later.animal)),
          ...catAliasNote([reading.zodiac.earlier.animal, reading.zodiac.later.animal]),
        ]),
  ].join("\n");

  return (
    <Detail
      navigationTitle="Chinese Zodiac"
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Birthday" text={formatBirthday(reading.birthday)} icon={Icon.Calendar} />
          <Detail.Metadata.Label title="Zodiac" text={label} />
          {reading.zodiac.status === "known" ? (
            <Detail.Metadata.Label title="Lunar Year" text={String(reading.zodiac.sign.lunarYear)} />
          ) : (
            <Detail.Metadata.Label
              title="Lunar Year"
              text={`${reading.zodiac.earlier.lunarYear} or ${reading.zodiac.later.lunarYear}`}
            />
          )}
          <Detail.Metadata.Separator />
          {reading.zodiac.status === "known" ? (
            <MatchLabels match={chineseMatch(reading.zodiac.sign.animal)} />
          ) : (
            <>
              <MatchLabels
                match={chineseMatch(reading.zodiac.earlier.animal)}
                label={formatZodiacAnimal(reading.zodiac.earlier.animal)}
              />
              <MatchLabels
                match={chineseMatch(reading.zodiac.later.animal)}
                label={formatZodiacAnimal(reading.zodiac.later.animal)}
              />
            </>
          )}
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Details" content={markdownToText(markdown)} />
        </ActionPanel>
      }
    />
  );
}

export function WesternDetail({ reading, chart }: { reading: Reading; chart: BirthChart }) {
  const sun = chart.Sun;
  const calendarName = formatWesternName(reading.western);
  const sunName = placementName(sun);
  const mismatch =
    sun.status === "known" && sun.sign !== reading.western.name
      ? `The common range, ${reading.western.range}, would call this ${calendarName}. The Sun's position on this date is ${formatSignName(sun.sign)}.`
      : `The common calendar range is ${reading.western.range}.`;

  const caption = formatBirthday(reading.birthday);
  const chartFile = join(environment.supportPath, `birth-chart-${formatIso(reading.birthday)}.png`);
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setChartReady(false);
    void writeBirthChartImage(chart, caption, chartFile, {
      zodiac: join(environment.assetsPath, "fonts", "NotoSansSymbols-Regular.ttf"),
      text: join(environment.assetsPath, "fonts", "NotoSans-Regular.ttf"),
    })
      .then(() => {
        if (!cancelled) {
          setChartReady(true);
        }
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    return () => {
      cancelled = true;
    };
  }, [caption, chart, chartFile]);

  const markdown = [
    `# ${sunName}`,
    "",
    ...(chartReady ? [`![Birth chart](<${chartFile}?raycast-width=360&raycast-height=360>)`, ""] : []),
    "## Sun",
    "",
    skyNote("Sun", sun),
    "",
    "## Partner and enemy",
    "",
    sunMatchProse(sun),
    "",
    mismatch,
    "",
    "## Planets",
    "",
    formatBirthChart(chart),
    "",
    "Each line is that planet's place across every time zone on this date. Two signs mean it changes signs that day. The rising sign and the twelve houses need a birth time and a birthplace.",
  ].join("\n");

  return (
    <Detail
      isLoading={!chartReady}
      navigationTitle="Birth Chart"
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Birthday" text={formatBirthday(reading.birthday)} icon={Icon.Calendar} />
          <Detail.Metadata.Label title="Calendar Range" text={reading.western.range} />
          <Detail.Metadata.Separator />
          {sun.status === "known" ? (
            <MatchLabels match={westernMatch(sun.sign)} />
          ) : (
            sun.signs.map((sign) => <MatchLabels key={sign} match={westernMatch(sign)} label={formatSignName(sign)} />)
          )}
          <Detail.Metadata.Separator />
          {chartBodies(chart).map((entry) => (
            <Detail.Metadata.Label key={entry.name} title={entry.name} text={formatChartSign(entry.placement)} />
          ))}
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Details" content={markdownToText(markdown)} />
          {chartReady ? <Action.ShowInFinder path={chartFile} title="Show Chart Image" /> : null}
        </ActionPanel>
      }
    />
  );
}

function zodiacTitle(zodiac: ChineseZodiac): string {
  switch (zodiac.status) {
    case "known":
      return `${formatZodiacSign(zodiac.sign)} ${formatZodiacMarks(zodiac.sign)}`;
    case "ambiguous":
      return `${formatZodiacSign(zodiac.earlier)} or ${formatZodiacSign(zodiac.later)}`;
    default: {
      const exhaustive: never = zodiac;
      return exhaustive;
    }
  }
}

function MatchLabels({ match, label }: { match: SignMatch; label?: string }) {
  const partnerTitle = match.partners.length === 1 ? "Partner" : "Partners";
  return (
    <>
      <Detail.Metadata.Label
        title={label ? `${label} ${partnerTitle.toLowerCase()}` : partnerTitle}
        text={match.soulmate ? `${match.partners.join(", ")} · soulmate` : match.partners.join(", ")}
      />
      <Detail.Metadata.Label title={label ? `${label} enemy` : "Enemy"} text={match.enemy} />
    </>
  );
}

function catAliasNote(animals: readonly ZodiacAnimal[]): string[] {
  const mentionsCat = animals.some((animal) => {
    const match = chineseMatch(animal);
    return animal === "rabbit" || match.enemy === "Cat" || match.partners.includes("Cat");
  });
  return mentionsCat ? ["", "GG33 calls the Rabbit the Cat."] : [];
}

function matchProse(match: SignMatch): string {
  const title = match.partners.length === 1 ? "Partner" : "Partners";
  const partners = match.partners.join(" and ");
  const soulmate = match.soulmate ? " Rat and Ox are the only soulmate pair GG33 names." : "";
  return `**${title}:** ${partners}.${soulmate}\n\n**Enemy:** ${match.enemy}.`;
}

function sunMatchProse(sun: SkyPlacement): string {
  switch (sun.status) {
    case "known":
      return matchProse(westernMatch(sun.sign));
    case "uncertain":
      return sun.signs.map((sign) => `**${formatSignName(sign)}**\n\n${matchProse(westernMatch(sign))}`).join("\n\n");
    default: {
      const exhaustive: never = sun;
      return exhaustive;
    }
  }
}

function placementName(placement: SkyPlacement): string {
  switch (placement.status) {
    case "known":
      return formatSignName(placement.sign);
    case "uncertain":
      return placement.signs.map((sign) => formatSignName(sign)).join(" or ");
    default: {
      const exhaustive: never = placement;
      return exhaustive;
    }
  }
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

function markdownToText(markdown: string): string {
  return markdown
    .replaceAll(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replaceAll("**", "")
    .replaceAll("`", "")
    .replaceAll(/\n{3,}/g, "\n\n")
    .trim();
}
