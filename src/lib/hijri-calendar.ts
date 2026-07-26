export type HijriOccasionTone = "gold" | "green" | "red" | "navy";

export type HijriDateParts = {
  day: string;
  month: string;
  year: string;
  label: string;
};

export type HijriOccasion = {
  title: string;
  tone: HijriOccasionTone;
};

export function getHijriDateParts(date: Date): HijriDateParts {
  const formatter = new Intl.DateTimeFormat("en-u-ca-islamic", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const parts = formatter.formatToParts(date);

  return {
    day: parts.find((part) => part.type === "day")?.value ?? "",
    month: parts.find((part) => part.type === "month")?.value ?? "",
    year: parts.find((part) => part.type === "year")?.value ?? "",
    label: formatter.format(date),
  };
}

export function getHijriDateKey(date: Date) {
  const hijri = getHijriDateParts(date);

  return `${hijri.day}-${hijri.month}`;
}

export function shortHijriMonth(month: string) {
  const map: Record<string, string> = {
    Muharram: "Muh",
    Safar: "Saf",
    "Rabiʻ I": "Rab I",
    "Rabiʻ II": "Rab II",
    "Jumada I": "Jum I",
    "Jumada II": "Jum II",
    Rajab: "Raj",
    Shaʻban: "Sha",
    Ramadan: "Ram",
    Shawwal: "Shaw",
    "Dhuʻl-Qiʻdah": "Dhu Q",
    "Dhuʻl-Hijjah": "Dhu H",
  };

  return map[month] ?? month.slice(0, 5);
}

export function getHijriOccasion(date: Date): HijriOccasion | null {
  const key = getHijriDateKey(date);

  const occasions: Record<string, HijriOccasion> = {
    "1-Muharram": {
      title: "Islamic New Year",
      tone: "gold",
    },

    "10-Muharram": {
      title: "Ashura",
      tone: "navy",
    },

    "12-Rabiʻ I": {
      title: "Mawlid",
      tone: "green",
    },

    "27-Rajab": {
      title: "Isra and Mi'raj",
      tone: "gold",
    },

    "15-Shaʻban": {
      title: "Mid-Sha'ban",
      tone: "navy",
    },

    "1-Ramadan": {
      title: "Ramadan begins",
      tone: "green",
    },

    "27-Ramadan": {
      title: "Laylat al-Qadr",
      tone: "gold",
    },

    "1-Shawwal": {
      title: "Eid al-Fitr",
      tone: "green",
    },

    "9-Dhuʻl-Hijjah": {
      title: "Arafah Day",
      tone: "gold",
    },

    "10-Dhuʻl-Hijjah": {
      title: "Eid al-Adha",
      tone: "green",
    },
  };

  return occasions[key] ?? null;
}
