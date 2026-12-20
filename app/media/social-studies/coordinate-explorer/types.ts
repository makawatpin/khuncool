import type { LonLat } from "./geo";

export type Category = "coords" | "line" | "direction" | "place" | "terrain" | "disaster";
export type ViewId = "asean" | "thailand";

export type Target =
  | { kind: "point"; at: LonLat }
  /** Gold zone; several polygons mean any one of them counts. */
  | { kind: "zone"; polygons: LonLat[][] }
  /** A line of latitude or longitude that only counts on one country's land (ISO A3). */
  | { kind: "line"; axis: "lat" | "lon"; value: number; onCountry: string };

export type Mission = {
  id: string;
  category: Category;
  level: 1 | 2 | 3;
  view: ViewId;
  prompt: string;
  target: Target;
  rings?: [number, number, number];
  hideLabels?: boolean;
  relief?: boolean;
  hideCoords?: boolean;
  /** Where the satellite hint centres for a line target (a point on that country's stretch of line). */
  hintAt?: LonLat;
  /** ISO A3 the point target must lie in; checked by the mission tests. */
  country?: string;
  knowledge: string;
  source: string;
};

/** ISO A3 → outer rings of that country's land. */
export type Countries = Record<string, LonLat[][]>;
export type Medal = "gold" | "silver" | "bronze" | "none";
export type PinScore = { km: number; medal: Medal; points: number };
