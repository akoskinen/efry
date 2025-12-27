import { getTierFromVisits } from "@/lib/membership";
import type { FmiPointForecastSeries } from "@/lib/fmi";

export type SpotKey = "herttoniemenranta" | "suomenlinna";

export type SuggestionSlot = {
  spot: SpotKey;
  startIsoLocal: string;
  endIsoLocal: string;
  score: number;
  reason: string;
  summary: string;
};

export type MemberPrefs = {
  wantsWeeklyEmail: boolean;
  activityPreference: "mixed" | "racetrack" | "flatwater" | "waves";
};

function epochToLocalIso(epochSeconds: number): string {
  // Represent in local time, but keep ISO-like output without timezone suffix.
  const d = new Date(epochSeconds * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function avg(values: number[]) {
  if (values.length === 0) return NaN;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function dirInRangeDeg(dir: number, min: number, max: number) {
  // Handles wrap-around if needed.
  if (min <= max) return dir >= min && dir <= max;
  return dir >= min || dir <= max;
}

export function scoreSlotsForSpot(args: {
  spot: SpotKey;
  forecast: FmiPointForecastSeries;
  visitsThisSeason: number;
  prefs: MemberPrefs;
  // slot length in hours
  slotHours?: number;
  // only consider starts between local hours
  startHourMin?: number;
  startHourMax?: number;
}): SuggestionSlot[] {
  const slotHours = args.slotHours ?? 2;
  const startHourMin = args.startHourMin ?? 8;
  const startHourMax = args.startHourMax ?? 19;

  const tier = getTierFromVisits(args.visitsThisSeason);

  const t = args.forecast.times;
  const ws = args.forecast.params["WindSpeedMS"] ?? [];
  const wd = args.forecast.params["WindDirection"] ?? [];
  const pr = args.forecast.params["PrecipitationAmount"] ?? [];
  const tmp = args.forecast.params["Temperature"] ?? [];

  const out: SuggestionSlot[] = [];
  const step = 1; // hours; FMI is usually hourly here

  for (let i = 0; i < t.length; i += step) {
    const start = new Date(t[i] * 1000);
    const hour = start.getHours();
    if (hour < startHourMin || hour > startHourMax) continue;

    // Find end index
    const endEpoch = t[i] + slotHours * 3600;
    const jEnd = t.findIndex((x) => x >= endEpoch);
    const j = jEnd === -1 ? t.length : jEnd;

    const wsv = ws.slice(i, j);
    const wdv = wd.slice(i, j);
    const prv = pr.slice(i, j);
    const tmpv = tmp.slice(i, j);

    if (wsv.length < slotHours) continue;

    const wAvg = avg(wsv);
    const dAvg = avg(wdv);
    const pSum = avg(prv); // precip amount per timestep (rough proxy)
    const tAvg = avg(tmpv);

    // Base constraints by tier for safety
    const maxWind =
      tier.key === "license_to_fly"
        ? 6
        : tier.key === "basic"
          ? 7
          : tier.key === "bronze"
            ? 9
            : tier.key === "silver"
              ? 11
              : 14;

    let score = 0;
    let reason = "";

    if (args.spot === "suomenlinna" || args.prefs.activityPreference === "waves") {
      // Wave day heuristic: wind S / SW and above 8 m/s
      const goodDir = dirInRangeDeg(dAvg, 170, 240); // S -> SW
      const goodWind = wAvg >= 8;
      score += goodDir ? 40 : -20;
      score += Math.min(30, Math.max(-30, (wAvg - 8) * 8));
      score -= Math.max(0, wAvg - maxWind) * 10;
      score -= Math.max(0, pSum - 0.5) * 20;
      reason = `Waves/open water: wind ${Math.round(wAvg)} m/s from ${Math.round(
        dAvg,
      )}° (S–SW preferred), precip ${pSum.toFixed(2)}.`;
    } else {
      // Racetrack/flatwater: light wind with some texture, low rain
      const target = args.prefs.activityPreference === "flatwater" ? 2.5 : 3.5;
      score += 40 - Math.abs(wAvg - target) * 10;
      score -= Math.max(0, wAvg - maxWind) * 10;
      score -= Math.max(0, pSum - 0.3) * 25;
      score += Math.max(-10, Math.min(10, (tAvg - 5) * 1.2));
      reason = `Skill: ${tier.label}. Wind ~${Math.round(wAvg)} m/s, precip ${pSum.toFixed(
        2,
      )}, temp ~${Math.round(tAvg)}°C.`;
    }

    const startIso = epochToLocalIso(t[i]);
    const endIso = epochToLocalIso(endEpoch);
    out.push({
      spot: args.spot,
      startIsoLocal: startIso,
      endIsoLocal: endIso,
      score,
      reason,
      summary:
        args.spot === "suomenlinna"
          ? "Wave / open-water session"
          : args.prefs.activityPreference === "flatwater"
            ? "Flatwater fundamentals"
            : "Racetrack practice",
    });
  }

  return out.sort((a, b) => b.score - a.score);
}



