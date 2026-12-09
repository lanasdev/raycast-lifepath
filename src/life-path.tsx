import { Action, ActionPanel, Form, Grid, Icon, LaunchProps, List, LocalStorage, showToast, Toast } from "@raycast/api";
import { LifePathDetail, WesternDetail, ZodiacDetail } from "./details";
import { useForm } from "@raycast/utils";
import { useEffect, useState, type ReactElement } from "react";
import {
  type ChineseZodiac,
  type DateParts,
  type Reading,
  chineseMatch,
  formatBirthday,
  formatBirthDay,
  formatIso,
  formatLifePath,
  formatMatch,
  formatReading,
  formatWesternName,
  formatZodiacAnimal,
  formatZodiacMarks,
  formatZodiacSign,
  westernMatch,
  parseBirthday,
  partsFromDate,
  readBirthday,
  zodiacBoundaryNote,
} from "./reading";
import { birthChart, formatBirthChart, formatSaturn, skyNote, type SkyPlacement } from "./sky";

const STORAGE_KEY = "birthday";
const GG33_LIFE_PATH_URL = "https://gg33.info/life-path/";
const GG33_X_URL = "https://x.com/MatrixPrime_";

type BirthdayFormValues = {
  typed: string;
  birthday: Date | null;
};

export default function Command({ arguments: args }: LaunchProps<{ arguments: Arguments.LifePath }>) {
  const trimmed = args.birthday?.trim() ?? "";
  const [parts, setParts] = useState<DateParts | null>(() => (trimmed ? parseBirthday(trimmed) : null));
  const [ready, setReady] = useState(trimmed.length > 0);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (trimmed) {
      const parsed = parseBirthday(trimmed);
      if (parsed) {
        setParts(parsed);
        void LocalStorage.setItem(STORAGE_KEY, formatIso(parsed));
      } else {
        void showToast({
          style: Toast.Style.Failure,
          title: "Could not read that birthday",
          message: "Try 7 Jan 1978, 1990-04-12, or 07.01.1978",
        });
      }
      setReady(true);
      return;
    }

    let cancelled = false;
    void LocalStorage.getItem(STORAGE_KEY).then((value) => {
      if (cancelled) {
        return;
      }
      if (typeof value === "string") {
        const saved = parseBirthday(value);
        if (saved) {
          setParts(saved);
        }
      }
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [trimmed]);

  if (!ready) {
    return <List isLoading />;
  }

  if (!parts || editing) {
    return (
      <BirthdayForm
        initial={parts ?? undefined}
        onSelect={(next) => {
          setParts(next);
          setEditing(false);
        }}
      />
    );
  }

  return (
    <LifePathReading
      parts={parts}
      onBirthday={(next) => {
        setParts(next);
        void LocalStorage.setItem(STORAGE_KEY, formatIso(next));
      }}
      onChangeBirthday={() => setEditing(true)}
    />
  );
}

function BirthdayForm({ initial, onSelect }: { initial?: DateParts; onSelect: (parts: DateParts) => void }) {
  const { handleSubmit, itemProps } = useForm<BirthdayFormValues>({
    initialValues: {
      typed: "",
      birthday: initial ? new Date(initial.year, initial.month - 1, initial.day) : null,
    },
    validation: {
      typed: (value) => {
        if (!value?.trim()) {
          return undefined;
        }
        if (!parseBirthday(value)) {
          return "Try 7 Jan 1978, 1990-04-12, or 07.01.1978";
        }
        return undefined;
      },
    },
    onSubmit(values) {
      const typed = values.typed.trim();
      const parsed = typed ? parseBirthday(typed) : values.birthday ? partsFromDate(values.birthday) : null;
      if (!parsed) {
        void showToast({ style: Toast.Style.Failure, title: "Enter a birthday" });
        return;
      }
      void LocalStorage.setItem(STORAGE_KEY, formatIso(parsed));
      onSelect(parsed);
    },
  });

  return (
    <Form
      navigationTitle="Life Path"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Show Life Path" icon={Icon.Stars} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        autoFocus
        title="Birthday"
        placeholder="7 Jan 1978"
        info="Month names, dashes, slashes, and dots all work. When both numbers could be a month, the order follows your region."
        {...itemProps.typed}
      />
      <Form.DatePicker title="Or Pick a Day" type={Form.DatePicker.Type.Date} {...itemProps.birthday} />
      <Form.Description text="Enter a birthday to see the GG33 life path and date of birth, the Chinese zodiac, and the western sun sign and Saturn sign." />
    </Form>
  );
}

function LifePathReading({
  parts,
  onBirthday,
  onChangeBirthday,
}: {
  parts: DateParts;
  onBirthday: (parts: DateParts) => void;
  onChangeBirthday: () => void;
}) {
  const [query, setQuery] = useState("");
  const reading = readBirthday(parts);
  const chart = birthChart(parts);
  const sun = chart.Sun;
  const saturn = chart.Saturn;
  const lifePathLabel = formatLifePath(reading.lifePath);
  const birthDayLabel = `Date of birth · ${formatBirthDay(reading.birthDay)}`;
  const zodiacLabel = zodiacLabelFor(reading.zodiac);
  const sunLabel = formatWesternName(reading.western);
  const saturnLabel = formatSaturn(saturn);
  const readingText = `${formatReading(reading)}\n${formatBirthChart(chart)}\nThe rising sign and the twelve houses need a birth time and a birthplace.`;
  const lifePathTooltip = [reading.lifePath.summary, reading.lifePath.expression, reading.birthDay.summary].join("\n");

  return (
    <Grid
      columns={3}
      aspectRatio="1"
      fit={Grid.Fit.Contain}
      inset={Grid.Inset.Small}
      filtering={false}
      navigationTitle={formatBirthday(parts)}
      searchBarPlaceholder="Type another birthday"
      searchText={query}
      onSearchTextChange={(text) => {
        const parsed = parseBirthday(text);
        if (!parsed) {
          setQuery(text);
          return;
        }
        setQuery("");
        if (formatIso(parsed) !== formatIso(parts)) {
          onBirthday(parsed);
        }
      }}
    >
      <Grid.Item
        id="life-path"
        content={{ value: `icons/life-${reading.lifePath.number}.png`, tooltip: lifePathTooltip }}
        title={lifePathLabel}
        subtitle={birthDayLabel}
        actions={
          <ReadingActions
            readingText={readingText}
            detail={<LifePathDetail reading={reading} />}
            copyTitle="Copy Life Path"
            copyValue={`${lifePathLabel}\n${birthDayLabel}`}
            onChangeBirthday={onChangeBirthday}
          />
        }
      />
      <Grid.Item
        id="zodiac"
        content={{
          value: zodiacIcon(reading.zodiac),
          tooltip: `${zodiacLabel}\n${zodiacBoundaryNote(reading.zodiac)}\n${zodiacRelationDetail(reading.zodiac)}`,
        }}
        title={zodiacLabel}
        subtitle={zodiacRelation(reading.zodiac)}
        actions={
          <ReadingActions
            readingText={readingText}
            detail={<ZodiacDetail reading={reading} />}
            copyTitle="Copy Chinese Zodiac"
            copyValue={`${zodiacLabel}\n${zodiacRelation(reading.zodiac)}`}
            onChangeBirthday={onChangeBirthday}
          />
        }
      />
      <Grid.Item
        id="sun-sign"
        content={{
          value: `icons/west-${reading.western.name}.png`,
          tooltip: `${reading.western.range}\n${skyNote("Sun", sun)}\n${sunRelation(sun, reading.western.name)}\n${saturnLabel}\n${skyNote("Saturn", saturn)}`,
        }}
        title={sunLabel}
        subtitle={saturnLabel}
        actions={
          <ReadingActions
            readingText={readingText}
            detail={<WesternDetail reading={reading} chart={chart} />}
            copyTitle="Copy Sun Sign"
            copyValue={`${sunLabel}\n${sunRelation(sun, reading.western.name)}\n${saturnLabel}`}
            onChangeBirthday={onChangeBirthday}
          />
        }
      />
    </Grid>
  );
}

function ReadingActions({
  readingText,
  detail,
  copyTitle,
  copyValue,
  onChangeBirthday,
}: {
  readingText: string;
  detail: ReactElement;
  copyTitle: string;
  copyValue: string;
  onChangeBirthday: () => void;
}) {
  return (
    <ActionPanel>
      <Action.Push title="Open Details" icon={Icon.Info} target={detail} />
      <Action.CopyToClipboard title={copyTitle} content={copyValue} />
      <Action.CopyToClipboard title="Copy Reading" content={readingText} />
      <Action title="Change Birthday" icon={Icon.Calendar} onAction={onChangeBirthday} />
      <Action.OpenInBrowser title="Open GG33 Life Paths" url={GG33_LIFE_PATH_URL} />
      <Action.OpenInBrowser title="Open GG33 on X" url={GG33_X_URL} />
    </ActionPanel>
  );
}

function zodiacRelationDetail(zodiac: ChineseZodiac): string {
  switch (zodiac.status) {
    case "known":
      return formatMatch(chineseMatch(zodiac.sign.animal));
    case "ambiguous":
      return `${formatZodiacAnimal(zodiac.earlier.animal)}: ${formatMatch(chineseMatch(zodiac.earlier.animal))}\n${formatZodiacAnimal(zodiac.later.animal)}: ${formatMatch(chineseMatch(zodiac.later.animal))}`;
    default: {
      const exhaustive: never = zodiac;
      return exhaustive;
    }
  }
}

function zodiacRelation(zodiac: ChineseZodiac): string {
  switch (zodiac.status) {
    case "known":
      return formatMatch(chineseMatch(zodiac.sign.animal));
    case "ambiguous":
      return "Partner and enemy depend on the lunar year";
    default: {
      const exhaustive: never = zodiac;
      return exhaustive;
    }
  }
}

function sunRelation(sun: SkyPlacement, calendarSign: Reading["western"]["name"]): string {
  switch (sun.status) {
    case "known":
      return formatMatch(westernMatch(sun.sign));
    case "uncertain":
      return formatMatch(westernMatch(calendarSign));
    default: {
      const exhaustive: never = sun;
      return exhaustive;
    }
  }
}

function zodiacIcon(zodiac: ChineseZodiac): string {
  switch (zodiac.status) {
    case "known":
      return `icons/zodiac-${zodiac.sign.animal}-${zodiac.sign.element}.png`;
    case "ambiguous":
      return "icons/zodiac-unknown.png";
    default: {
      const exhaustive: never = zodiac;
      return exhaustive;
    }
  }
}

function zodiacLabelFor(zodiac: ChineseZodiac): string {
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
