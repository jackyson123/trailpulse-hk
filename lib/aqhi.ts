import type { AqhiLevel, AqhiNow, AqhiStationReading, Bi } from "./types";

/**
 * Air quality (AQHI) merged from AirPulse HK (jackyson123/airpulse-hk).
 * Source: Environmental Protection Department AQHI RSS, updated hourly,
 * 18 monitoring stations (15 general + 3 roadside). No invented values:
 * if the feed cannot be read and there is no last-good copy, readings stay
 * empty and the UI labels the score as not including air quality.
 */
export const AQHI_SOURCE_URL =
  "https://www.aqhi.gov.hk/epd/ddata/html/out/aqhi_ind_rss_ChT.xml";

type Station = {
  id: string;
  name: string;
  nameEn: string;
  type: "general" | "roadside";
  lat: number;
  lng: number;
};

/** The 18 EPD stations; coordinates are district reference points (from AirPulse HK). */
export const AQHI_STATIONS: Station[] = [
  { id: "central-western", name: "中西區", nameEn: "Central & Western", type: "general", lat: 22.2878, lng: 114.142 },
  { id: "southern", name: "南區", nameEn: "Southern", type: "general", lat: 22.249, lng: 114.156 },
  { id: "eastern", name: "東區", nameEn: "Eastern", type: "general", lat: 22.284, lng: 114.217 },
  { id: "kwun-tong", name: "觀塘", nameEn: "Kwun Tong", type: "general", lat: 22.3125, lng: 114.2255 },
  { id: "sham-shui-po", name: "深水埗", nameEn: "Sham Shui Po", type: "general", lat: 22.3306, lng: 114.1622 },
  { id: "kwai-chung", name: "葵涌", nameEn: "Kwai Chung", type: "general", lat: 22.3565, lng: 114.131 },
  { id: "tsuen-wan", name: "荃灣", nameEn: "Tsuen Wan", type: "general", lat: 22.3715, lng: 114.1145 },
  { id: "tseung-kwan-o", name: "將軍澳", nameEn: "Tseung Kwan O", type: "general", lat: 22.3075, lng: 114.2595 },
  { id: "yuen-long", name: "元朗", nameEn: "Yuen Long", type: "general", lat: 22.4445, lng: 114.0225 },
  { id: "tuen-mun", name: "屯門", nameEn: "Tuen Mun", type: "general", lat: 22.3915, lng: 113.9765 },
  { id: "tung-chung", name: "東涌", nameEn: "Tung Chung", type: "general", lat: 22.2885, lng: 113.943 },
  { id: "tai-po", name: "大埔", nameEn: "Tai Po", type: "general", lat: 22.4505, lng: 114.1645 },
  { id: "sha-tin", name: "沙田", nameEn: "Sha Tin", type: "general", lat: 22.3825, lng: 114.188 },
  { id: "north", name: "北區", nameEn: "North", type: "general", lat: 22.5015, lng: 114.1285 },
  { id: "tap-mun", name: "塔門", nameEn: "Tap Mun", type: "general", lat: 22.4715, lng: 114.3625 },
  { id: "causeway-bay", name: "銅鑼灣", nameEn: "Causeway Bay", type: "roadside", lat: 22.2805, lng: 114.1845 },
  { id: "central", name: "中環", nameEn: "Central", type: "roadside", lat: 22.282, lng: 114.1585 },
  { id: "mong-kok", name: "旺角", nameEn: "Mong Kok", type: "roadside", lat: 22.319, lng: 114.1695 },
];

const byName = new Map(AQHI_STATIONS.map((s) => [s.name, s]));

/** EPD five-band scale: 低 1–3, 中 4–6, 高 7, 甚高 8–10, 嚴重 10+. */
export function classifyAqhi(value: number, plus = false): AqhiLevel {
  if (plus || value >= 11) return "serious";
  if (value >= 8) return "veryHigh";
  if (value >= 7) return "high";
  if (value >= 4) return "moderate";
  return "low";
}

export const AQHI_LEVEL_META: Record<
  AqhiLevel,
  { label: Bi; color: string; soft: string }
> = {
  low: { label: { zh: "低", en: "Low" }, color: "#047857", soft: "#ecfdf5" },
  moderate: { label: { zh: "中", en: "Moderate" }, color: "#b45309", soft: "#fffbeb" },
  high: { label: { zh: "高", en: "High" }, color: "#b91c1c", soft: "#fef2f2" },
  veryHigh: { label: { zh: "甚高", en: "Very high" }, color: "#6d28d9", soft: "#f5f3ff" },
  serious: { label: { zh: "嚴重", en: "Serious" }, color: "#881337", soft: "#fff1f2" },
};

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function stripCdata(text: string): string {
  const cdata = text.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
  if (cdata) return cdata[1];
  return text.replace(/<[^>]+>/g, "");
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decodeEntities(stripCdata(m[1])).trim() : null;
}

function toIso(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export type ParsedAqhi = {
  publishedAt: string | null;
  readings: AqhiStationReading[];
};

/** Parse the EPD "current AQHI by station" RSS feed (same format AirPulse HK uses). */
export function parseAqhiCurrent(xml: string): ParsedAqhi {
  const channelPublished = xml.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
  const publishedAt = toIso(channelPublished ? channelPublished[1].trim() : null);

  const readings: AqhiStationReading[] = [];
  const seen = new Set<string>();
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];

  for (const block of blocks) {
    const title = tag(block, "title");
    const description = tag(block, "description");
    if (!title || !description) continue;

    const m = description.match(
      /^(.*?)\s*[-–]\s*(一般監測站|路邊監測站)\s*[:：]\s*(\d{1,2})(\+)?\s*(低|中|高|甚高|嚴重)/,
    );
    if (!m) continue;

    const station = byName.get((m[1] || title).trim());
    if (!station || seen.has(station.id)) continue;
    seen.add(station.id);

    const value = Number(m[3]);
    const plus = m[4] === "+";
    readings.push({
      id: station.id,
      name: station.name,
      nameEn: station.nameEn,
      type: m[2] === "路邊監測站" ? "roadside" : "general",
      lat: station.lat,
      lng: station.lng,
      value,
      plus,
      level: classifyAqhi(value, plus),
    });
  }

  return { publishedAt, readings };
}

export function summarizeAqhi(
  readings: AqhiStationReading[],
  publishedAt: string | null,
  fetchedAt: string,
  stale: boolean,
): AqhiNow {
  const general = readings.filter((r) => r.type === "general");
  const sorted = [...general].sort((a, b) => a.value - b.value);
  let generalMedian: number | null = null;
  let generalMedianPlus = false;
  if (sorted.length) {
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) {
      generalMedian = sorted[mid].value;
      generalMedianPlus = sorted[mid].plus;
    } else {
      generalMedian = (sorted[mid - 1].value + sorted[mid].value) / 2;
      generalMedianPlus = sorted[mid - 1].plus && sorted[mid].plus;
    }
  }
  const generalMax = general.length
    ? general.reduce((best, r) => (r.value > best.value || (r.plus && !best.plus) ? r : best))
    : null;

  return {
    status: readings.length ? "ok" : "error",
    stale,
    publishedAt,
    fetchedAt,
    readings,
    generalMedian,
    generalMedianPlus,
    generalMax,
    sourceUrl: AQHI_SOURCE_URL,
  };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Nearest general (non-roadside) station to a point, e.g. a route start.
 * Roadside stations are excluded: they reflect kerbside traffic, not the
 * air on the trail. Distance is to the station's district reference point.
 */
export function nearestGeneralStation(
  readings: AqhiStationReading[],
  lat: number,
  lng: number,
): { reading: AqhiStationReading; distanceKm: number } | null {
  let best: { reading: AqhiStationReading; distanceKm: number } | null = null;
  for (const reading of readings) {
    if (reading.type !== "general") continue;
    const distanceKm = haversineKm(lat, lng, reading.lat, reading.lng);
    if (!best || distanceKm < best.distanceKm) best = { reading, distanceKm };
  }
  return best;
}

/** Suitability points deducted for a representative (median) AQHI value. */
export function aqhiPenalty(value: number, plus = false): number {
  if (plus || value >= 11) return 40;
  if (value >= 10) return 32;
  if (value >= 9) return 28;
  if (value >= 8) return 24;
  if (value >= 7) return 16;
  if (value >= 6) return 10;
  if (value >= 5) return 7;
  if (value >= 4) return 4;
  return 0;
}

/**
 * Guidance for elderly hikers, children and people with respiratory or
 * heart conditions, following the EPD AQHI health advice bands (as in
 * AirPulse HK). General information only, not medical advice.
 */
export function sensitiveAqhiNote(level: AqhiLevel): Bi {
  switch (level) {
    case "low":
      return {
        zh: "長者、兒童及呼吸敏感人士可如常行山，但留意咳嗽、氣促；隨身帶備醫生處方藥物（如適用）。",
        en: "Elderly, children and respiratory-sensitive hikers can hike as usual, but watch for coughing or breathlessness and carry prescribed medication if applicable.",
      };
    case "moderate":
      return {
        zh: "長者、兒童及呼吸／心臟敏感人士宜減少戶外體力消耗：揀短啲、易啲嘅路線，避開繁忙馬路邊，唔舒服就停低休息。",
        en: "Elderly, children and respiratory/heart-sensitive hikers should reduce outdoor exertion: pick a shorter, easier route, avoid busy roadsides, and rest if unwell.",
      };
    case "high":
      return {
        zh: "長者、兒童及呼吸／心臟敏感人士宜減少戶外逗留同體力消耗，建議縮短行程、避免上斜谷氣，嚴重不適應改期。",
        en: "Elderly, children and respiratory/heart-sensitive hikers should cut outdoor time and exertion, shorten the hike, avoid hard climbs, and postpone if symptoms appear.",
      };
    case "veryHigh":
      return {
        zh: "長者、兒童及呼吸／心臟敏感人士應避免戶外體力消耗，建議取消或押後行山，盡量留在室內。",
        en: "Elderly, children and respiratory/heart-sensitive hikers should avoid outdoor exertion — cancel or postpone the hike and stay indoors where possible.",
      };
    case "serious":
      return {
        zh: "長者、兒童及呼吸／心臟敏感人士應留在室內，避免行山；出現氣促、胸悶應盡快求醫。",
        en: "Elderly, children and respiratory/heart-sensitive hikers should stay indoors and not hike; seek medical help promptly for breathlessness or chest tightness.",
      };
  }
}

/** Last successful copy on this server instance, for upstream blips. */
let lastGood: AqhiNow | null = null;

/**
 * Fetch the EPD AQHI RSS server-side (hourly data, fetched fresh per
 * request like the HKO weather). On failure, fall back to the last-good
 * copy marked stale; with no copy, return an explicit error state.
 */
export async function getAqhi(): Promise<AqhiNow> {
  const fetchedAt = new Date().toISOString();
  try {
    const res = await fetch(AQHI_SOURCE_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
      headers: {
        accept: "application/rss+xml,application/xml,text/xml,*/*",
        "User-Agent": "TrailPulseHK/1.1 (+https://trailpulse-hk.vercel.app)",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parsed = parseAqhiCurrent(await res.text());
    if (!parsed.readings.length) throw new Error("AQHI feed had no station readings");
    const fresh = summarizeAqhi(parsed.readings, parsed.publishedAt, fetchedAt, false);
    lastGood = fresh;
    return fresh;
  } catch {
    if (lastGood) return { ...lastGood, stale: true, fetchedAt };
    return summarizeAqhi([], null, fetchedAt, false);
  }
}
