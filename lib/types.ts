export type Lang = "zh" | "en";

export type Bi = { zh: string; en: string };

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type RouteTag =
  | "sea"
  | "grass"
  | "family"
  | "dog"
  | "sunset"
  | "reservoir"
  | "waterfall"
  | "viewpoint"
  | "heritage"
  | "forest"
  | "night"
  | "island"
  | "beach"
  | "ridge"
  | "geopark";

export type Region = "港島" | "九龍" | "新界東" | "新界西" | "大嶼山" | "離島";

export type Point = { name: string; at: [number, number]; note: Bi };

export type Route = {
  id: string;
  name: Bi;
  region: Region;
  district: Bi;
  difficulty: Difficulty;
  timeMin: number;
  computedTimeMin: number;
  shade: number;
  tags: RouteTag[];
  summary: Bi;
  highlights: Bi[];
  startTransport: Bi;
  endTransport: Bi;
  start: { name: string; lat: number; lng: number };
  end: { name: string; lat: number; lng: number };
  distanceKm: number;
  ascentM: number;
  descentM: number;
  maxElevM: number;
  minElevM: number;
  family: boolean;
  exposure: number;
  path: [number, number][];
  profile: [number, number][];
  supply: Point[];
  retreat: Point[];
  waypointElevations: { name: string; elev: number; offM: number }[];
};

export type Warning = { code: string; name: string; nameEn?: string; actionCode?: string };

export type WeatherNow = {
  updatedAt: string;
  temperature: { place: string; placeEn?: string; value: number }[];
  humidity: number | null;
  uv: { value: number; desc: string; descEn?: string } | null;
  rainfall: { place: string; max: number }[];
  icon: number[];
  warnings: Warning[];
  situation: string;
  situationEn?: string;
  forecastDesc: string;
  forecastDescEn?: string;
  outlook: string;
  outlookEn?: string;
  days: { date: string; week: string; min: number | null; max: number | null; icon: number | null; psr: string }[];
  stale: boolean;
};

export type AqhiLevel = "low" | "moderate" | "high" | "veryHigh" | "serious";

export type AqhiStationReading = {
  id: string;
  name: string;
  nameEn: string;
  type: "general" | "roadside";
  lat: number;
  lng: number;
  value: number;
  plus: boolean;
  level: AqhiLevel;
};

/**
 * EPD AQHI snapshot (hourly RSS, 18 stations).
 * `status: "error"` with no readings means the feed could not be read and
 * there is no last-good copy — the UI must say so instead of claiming live
 * data. `stale: true` means readings are the last successful copy.
 */
export type AqhiNow = {
  status: "ok" | "error";
  stale: boolean;
  /** EPD feed publication time (ISO), null when unknown. */
  publishedAt: string | null;
  /** When this server last tried to fetch the feed (ISO). */
  fetchedAt: string;
  readings: AqhiStationReading[];
  /** Median AQHI across the general (non-roadside) stations present. */
  generalMedian: number | null;
  /** True when the median general station itself reads 10+. */
  generalMedianPlus: boolean;
  /** Highest general-station reading present. */
  generalMax: AqhiStationReading | null;
  sourceUrl: string;
};

export type Suitability = {
  score: number;
  grade: "great" | "good" | "fair" | "poor";
  reasons: Bi[];
  latestStart: string | null;
  /** Points deducted for air quality (0 when AQHI is low or unavailable). */
  airPenalty: number;
  /** Whether AQHI was actually included in the score. */
  airIncluded: boolean;
  /** Extra guidance for elderly / children / respiratory-sensitive hikers. */
  sensitiveNote: Bi | null;
};

export type Filters = {
  q: string;
  difficulty: number[];
  duration: string;
  region: string;
  tags: RouteTag[];
  sort: "recommended" | "shortest" | "easiest" | "climb";
};

export type ChecklistItem = {
  id: string;
  label: Bi;
  reason: Bi;
  group: "water" | "wear" | "gear" | "safety";
  essential?: boolean;
};
