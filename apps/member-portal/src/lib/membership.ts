export type MembershipTierKey =
  | "license_to_fly"
  | "basic"
  | "bronze"
  | "silver"
  | "gold";

export function getTierFromVisits(visits: number): {
  key: MembershipTierKey;
  label: string;
  subtitle: string;
} {
  if (visits >= 8) {
    return { key: "gold", label: "Gold", subtitle: "8+ visits this season" };
  }
  if (visits >= 6) {
    return { key: "silver", label: "Silver", subtitle: "6–7 visits this season" };
  }
  if (visits >= 4) {
    return { key: "bronze", label: "Bronze", subtitle: "4–5 visits this season" };
  }
  if (visits >= 2) {
    return { key: "basic", label: "Basic", subtitle: "2–3 visits this season" };
  }
  return {
    key: "license_to_fly",
    label: "License To Fly",
    subtitle: "Complete 2 sessions to reach Basic",
  };
}

export function getSeasonForDate(now: Date): {
  label: string;
  start: Date;
  end: Date;
} {
  // Season is Apr 1 -> Dec 24 each year.
  const year = now.getFullYear();
  const startThisYear = new Date(Date.UTC(year, 3, 1)); // Apr=3
  const endThisYear = new Date(Date.UTC(year, 11, 24)); // Dec=11

  // If we're before Apr 1, show the last completed season.
  if (now.getTime() < startThisYear.getTime()) {
    const prevYear = year - 1;
    return {
      label: `${prevYear} season`,
      start: new Date(Date.UTC(prevYear, 3, 1)),
      end: new Date(Date.UTC(prevYear, 11, 24)),
    };
  }

  // If we're after Dec 24, still show the season that just ended.
  if (now.getTime() > endThisYear.getTime()) {
    return {
      label: `${year} season`,
      start: startThisYear,
      end: endThisYear,
    };
  }

  return { label: `${year} season`, start: startThisYear, end: endThisYear };
}

export function isDateInSeason(date: Date, season: { start: Date; end: Date }) {
  const t = date.getTime();
  return t >= season.start.getTime() && t <= season.end.getTime();
}

export function formatSeasonRange(season: { start: Date; end: Date }) {
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return `${fmt(season.start)} → ${fmt(season.end)}`;
}


