export type FmiPointForecastSeries = {
  lat: number;
  lon: number;
  // epoch seconds
  times: number[];
  // paramName -> values aligned with times
  params: Record<string, number[]>;
};

export type FmiForecastParams =
  | "Temperature"
  | "WindSpeedMS"
  | "WindDirection"
  | "PrecipitationAmount";

type FetchPointForecastArgs = {
  lat: number;
  lon: number;
  startTimeIso: string; // e.g. 2025-04-01T00:00:00Z
  endTimeIso: string;
  params: FmiForecastParams[];
};

function extractTagText(xml: string, tagName: string): string | null {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "m");
  const m = xml.match(re);
  return m ? m[1] : null;
}

function parseNumberList(block: string): number[] {
  return block
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n));
}

function parsePositions(positionsBlock: string): {
  lat: number;
  lon: number;
  times: number[];
} {
  // Format: "lat lon epoch" repeated.
  const nums = parseNumberList(positionsBlock);
  const times: number[] = [];

  let lat = NaN;
  let lon = NaN;
  for (let i = 0; i + 2 < nums.length; i += 3) {
    lat = nums[i];
    lon = nums[i + 1];
    times.push(nums[i + 2]);
  }

  return { lat, lon, times };
}

function parseTuples(tupleBlock: string, width: number): number[][] {
  const nums = parseNumberList(tupleBlock);
  const out: number[][] = [];
  for (let i = 0; i + (width - 1) < nums.length; i += width) {
    out.push(nums.slice(i, i + width));
  }
  return out;
}

function parseFieldNames(xml: string): string[] {
  // <swe:field name="Temperature" .../>
  const re = /<swe:field\s+name="([^"]+)"/g;
  const names: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    names.push(m[1]);
  }
  return names;
}

export async function fetchFmiPointForecast(
  args: FetchPointForecastArgs,
): Promise<FmiPointForecastSeries> {
  const query = new URLSearchParams({
    service: "WFS",
    version: "2.0.0",
    request: "getFeature",
    storedquery_id: "fmi::forecast::harmonie::surface::point::multipointcoverage",
    latlon: `${args.lat},${args.lon}`,
    starttime: args.startTimeIso,
    endtime: args.endTimeIso,
    parameters: args.params.join(","),
  });

  const url = `https://opendata.fmi.fi/wfs?${query.toString()}`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "efoil-member-portal/1.0",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`FMI fetch failed: ${res.status} ${res.statusText}`);
  }

  const xml = await res.text();

  const positionsBlock = extractTagText(xml, "gmlcov:positions");
  const tupleBlock = extractTagText(xml, "gml:doubleOrNilReasonTupleList");
  const fieldNames = parseFieldNames(xml);

  if (!positionsBlock || !tupleBlock || fieldNames.length === 0) {
    throw new Error("FMI response missing expected fields.");
  }

  const { lat, lon, times } = parsePositions(positionsBlock);
  const tuples = parseTuples(tupleBlock, fieldNames.length);

  const params: Record<string, number[]> = {};
  for (let j = 0; j < fieldNames.length; j++) {
    params[fieldNames[j]] = tuples.map((row) => row[j]);
  }

  return { lat, lon, times, params };
}



