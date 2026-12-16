import { ALL_TERRITORY_IDS, TERRITORY_META, type TerritoryId } from "@13k/engine";
import * as THREE from "three";
import { ISLAND_POSITIONS } from "../scene/Archipelago3D";
import type { NpcRole } from "./HeroModel";

/**
 * Dwipantara geography.
 * Each island is a union of soft "blobs" so shapes read like the real archipelago:
 * long Sumatra and Java chains, a round Borneo, a K-shaped Sulawesi, a vast Papua.
 */

/** World units per old map unit — wide seas between big islands */
const SPREAD = 26;
/** Island shapes are authored small and scaled up */
const SHAPE_SCALE = 1.55;
export const SEA_LEVEL = -0.35;
const PLAZA_Y = 0.85;

/* ------------------------------------------------------------------ */
/* Biomes                                                              */
/* ------------------------------------------------------------------ */

export type TreeKind = "palm" | "broad" | "pine" | "bush" | "frangipani" | "clove" | "lontar";
export type Feature = "volcano" | "mountain" | "lake" | "terraces" | "cliffs" | "none";

export interface Biome {
  label: string;
  grass: string;
  grassDark: string;
  sand: string;
  features: Feature[];
  trees: Partial<Record<TreeKind, number>>;
  /** Trees per 20 square units of land */
  treeDensity: number;
  hill: number;
}

export const BIOMES: Record<TerritoryId, Biome> = {
  nusa: { label: "Sawah emas", grass: "#93c94a", grassDark: "#5e9e36", sand: "#f0d9a0", features: ["terraces"], trees: { palm: 3, broad: 2, bush: 2 }, treeDensity: 1.3, hill: 2.2 },
  merapi: { label: "Lereng gunung api", grass: "#7bb24a", grassDark: "#4a7f35", sand: "#c9b58c", features: ["volcano"], trees: { broad: 3, pine: 1, bush: 2 }, treeDensity: 1.3, hill: 2 },
  sunda: { label: "Hutan kabut", grass: "#69b44f", grassDark: "#3d8a3f", sand: "#ead3a0", features: ["none"], trees: { broad: 5, palm: 1, bush: 2 }, treeDensity: 2.2, hill: 3 },
  madura: { label: "Pesisir garam", grass: "#b7c46a", grassDark: "#8d9a48", sand: "#f6e6c2", features: ["none"], trees: { lontar: 4, bush: 3, palm: 1 }, treeDensity: 0.9, hill: 1.1 },
  bali: { label: "Subak bertingkat", grass: "#8fd14f", grassDark: "#4e9a3a", sand: "#f2dcaa", features: ["terraces"], trees: { frangipani: 3, palm: 3, broad: 1 }, treeDensity: 1.4, hill: 2.6 },
  lombok: { label: "Tebing karang", grass: "#86c055", grassDark: "#57923c", sand: "#f7e8c8", features: ["cliffs"], trees: { palm: 4, bush: 2 }, treeDensity: 1.2, hill: 2 },
  sumba: { label: "Sabana", grass: "#c9c26a", grassDark: "#a49a4a", sand: "#efdcae", features: ["none"], trees: { lontar: 3, bush: 4 }, treeDensity: 0.7, hill: 1.8 },
  minang: { label: "Bukit hijau", grass: "#78bd4e", grassDark: "#468a37", sand: "#e6cf9c", features: ["none"], trees: { broad: 3, palm: 2, bush: 2 }, treeDensity: 1.5, hill: 4 },
  batak: { label: "Danau dataran tinggi", grass: "#6fae4c", grassDark: "#3e7d3a", sand: "#d9c79a", features: ["lake"], trees: { pine: 4, broad: 1, bush: 1 }, treeDensity: 1.5, hill: 3.2 },
  bugis: { label: "Tanjung pelaut", grass: "#80bf52", grassDark: "#4f8f3b", sand: "#f4e2b8", features: ["cliffs"], trees: { palm: 5, bush: 2 }, treeDensity: 1.3, hill: 2 },
  dayak: { label: "Rimba raya", grass: "#5ea94a", grassDark: "#2f7a35", sand: "#dcc690", features: ["none"], trees: { broad: 6, pine: 1, bush: 2 }, treeDensity: 2.4, hill: 2.6 },
  maluku: { label: "Kebun rempah", grass: "#74b84d", grassDark: "#477f37", sand: "#efdaa8", features: ["volcano"], trees: { clove: 5, palm: 2, broad: 1 }, treeDensity: 1.5, hill: 2 },
  papua: { label: "Pegunungan salju", grass: "#62ab4b", grassDark: "#2f7836", sand: "#e3cd99", features: ["mountain"], trees: { broad: 4, pine: 3, palm: 1 }, treeDensity: 2, hill: 2.6 },
};

/* ------------------------------------------------------------------ */
/* Island shapes: [dx, dz, radius] blobs around the island centre       */
/* ------------------------------------------------------------------ */

type Blob = [number, number, number];

const SHAPES: Record<TerritoryId, Blob[]> = {
  batak: [[0, 0, 19], [-13, -11, 15], [12, 10, 14]],
  minang: [[0, 0, 18], [-11, -12, 14], [10, 13, 14]],
  merapi: [[0, 0, 18], [-17, 2, 14], [16, 3, 13]],
  nusa: [[0, 0, 18], [-16, 1, 14], [17, -2, 12]],
  sunda: [[0, 0, 17], [-14, -3, 13], [12, 4, 12]],
  madura: [[0, 0, 14], [-15, 1, 11], [15, -1, 10]],
  bali: [[0, 0, 17], [-11, 8, 11], [11, -6, 9]],
  lombok: [[0, 0, 16], [9, -9, 11], [-9, 7, 9]],
  sumba: [[0, 0, 15], [-14, -2, 12], [13, 3, 11]],
  dayak: [[0, 0, 26], [-18, 12, 16], [17, -10, 17], [6, 20, 12]],
  bugis: [[0, 0, 13], [-14, -14, 10], [14, -14, 10], [14, 14, 10], [-6, 17, 9]],
  maluku: [[0, 0, 15], [12, 11, 9], [-11, 9, 8]],
  papua: [[0, 0, 24], [-19, 6, 16], [20, -4, 19], [3, -17, 12]],
};

export interface IslandSpec {
  id: TerritoryId;
  /** Centre of the main blob — always land */
  cx: number;
  cz: number;
  /** Bounding radius from (cx, cz) */
  radius: number;
  blobs: Array<{ x: number; z: number; r: number }>;
  bbox: { minX: number; maxX: number; minZ: number; maxZ: number };
  k1: number;
  k2: number;
  palace: [number, number];
  /** Foot of the palace stairs, where you interact */
  gate: [number, number];
  /** Candi bentar split gate at the plaza entrance */
  entrance: [number, number];
  /** Centre of the flat palace plaza */
  plaza: [number, number];
  /** Volcano / mountain / lake centre, on a far lobe */
  feature: [number, number];
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/** Small seeded RNG for scattering props */
export function rng(seed: number) {
  let s = Math.floor(seed * 2 ** 31) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ISLANDS: Record<TerritoryId, IslandSpec> = Object.fromEntries(
  ALL_TERRITORY_IDS.map((id) => {
    const [x, , z] = ISLAND_POSITIONS[id];
    const cx = x * SPREAD;
    const cz = z * SPREAD;
    const blobs = SHAPES[id].map(([dx, dz, r]) => ({ x: cx + dx * SHAPE_SCALE, z: cz + dz * SHAPE_SCALE, r: r * SHAPE_SCALE }));
    const main = blobs[0];
    const radius = Math.max(...blobs.map((b) => Math.hypot(b.x - cx, b.z - cz) + b.r));
    const pad = 9;
    const bbox = {
      minX: Math.min(...blobs.map((b) => b.x - b.r)) - pad,
      maxX: Math.max(...blobs.map((b) => b.x + b.r)) + pad,
      minZ: Math.min(...blobs.map((b) => b.z - b.r)) - pad,
      maxZ: Math.max(...blobs.map((b) => b.z + b.r)) + pad,
    };
    const palace: [number, number] = [main.x, main.z - main.r * 0.42];
    // landmark on the lobe farthest from the palace
    const far =
      [...blobs.slice(1)].sort((a, b) => Math.hypot(b.x - palace[0], b.z - palace[1]) - Math.hypot(a.x - palace[0], a.z - palace[1]))[0] ?? main;
    const spec: IslandSpec = {
      id,
      cx,
      cz,
      radius,
      blobs,
      bbox,
      k1: hash(id) * 6.28,
      k2: hash(id + "b") * 6.28,
      palace,
      gate: [palace[0], palace[1] + 4.0],
      plaza: [palace[0], palace[1] + 5.4],
      entrance: [palace[0], palace[1] + 9.2],
      feature: [far.x, far.z],
    };
    return [id, spec];
  }),
) as Record<TerritoryId, IslandSpec>;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Cheap smooth noise in [-1, 1] for natural coastlines */
function noise2(x: number, z: number): number {
  return (
    Math.sin(x * 0.11 + Math.cos(z * 0.07) * 2) * 0.5 +
    Math.sin(z * 0.13 + Math.sin(x * 0.05) * 2.3) * 0.35 +
    Math.sin((x + z) * 0.31) * 0.15
  );
}

/** Normalised distance to the island's blob union: <1 is land */
function islandDistance(s: IslandSpec, x: number, z: number): number {
  let d = Infinity;
  for (const b of s.blobs) {
    const v = Math.hypot(x - b.x, z - b.z) / b.r;
    if (v < d) d = v;
  }
  return d + noise2(x + s.k1 * 10, z + s.k2 * 10) * 0.09;
}

function inBox(s: IslandSpec, x: number, z: number): boolean {
  return x > s.bbox.minX && x < s.bbox.maxX && z > s.bbox.minZ && z < s.bbox.maxZ;
}

export function islandAt(x: number, z: number): TerritoryId | null {
  for (const id of ALL_TERRITORY_IDS) {
    const s = ISLANDS[id];
    if (inBox(s, x, z) && islandDistance(s, x, z) < 0.95) return id;
  }
  return null;
}

const VOLCANO_R = 10;
const MOUNTAIN_R = 13;
const LAKE_R = 6.5;

function islandHeight(s: IslandSpec, x: number, z: number): number {
  const d = islandDistance(s, x, z);
  if (d > 1.3) return -2.2;
  const b = BIOMES[s.id];
  const cliffs = b.features.includes("cliffs");
  const shore = cliffs ? smoothstep(1.03, 0.95, d) : smoothstep(1.1, 0.88, d);
  let h = -2.2 + shore * (cliffs ? 3.6 : 2.55);
  const inland = smoothstep(0.85, 0.4, d);
  const hills =
    (Math.sin(x * 0.17 + s.k1) * Math.cos(z * 0.15 + s.k2) * 0.5 + 0.5) * b.hill +
    (Math.sin(x * 0.41 + z * 0.33) * 0.5 + 0.5) * b.hill * 0.25;
  h += inland * (0.35 + hills);

  if (b.features.includes("terraces")) {
    const step = 0.36;
    const stepped = Math.floor(h / step) * step + 0.02;
    h = h * (1 - inland) + stepped * inland;
  }

  const fd = Math.hypot(x - s.feature[0], z - s.feature[1]);
  if (b.features.includes("volcano") && fd < VOLCANO_R) {
    const k = 1 - fd / VOLCANO_R;
    h += Math.pow(k, 1.3) * (s.id === "maluku" ? 8 : 12);
    if (fd < 1.8) h -= (1.8 - fd) * 2.2; // crater
  }
  if (b.features.includes("mountain") && fd < MOUNTAIN_R) {
    const k = 1 - fd / MOUNTAIN_R;
    h += Math.pow(k, 1.4) * 15 + Math.sin(x * 0.9) * Math.cos(z * 0.8) * 0.8 * k;
  }
  if (b.features.includes("lake") && fd < LAKE_R + 2.5) {
    const k = smoothstep(LAKE_R + 2.5, LAKE_R - 1, fd);
    h = h * (1 - k) + (SEA_LEVEL - 0.7) * k;
  }

  // Village greens are levelled a little so houses sit nicely
  const props = propsCache.get(s.id);
  if (props) {
    for (const v of props.villages) {
      const vd = Math.hypot(x - v.x, z - v.z);
      if (vd < 7) {
        const k = smoothstep(7, 4, vd);
        h = h * (1 - k * 0.7) + v.y * k * 0.7;
      }
    }
  }

  // Flat stone plaza in front of the palace, and level ground under it
  const pd = Math.hypot(x - s.plaza[0], (z - s.plaza[1]) * 0.85);
  const pk = Math.hypot(x - s.palace[0], z - s.palace[1]);
  const plaza = Math.max(smoothstep(5.4, 4.1, pd), smoothstep(5.6, 4.6, pk));
  return h * (1 - plaza) + PLAZA_Y * plaza;
}

/** Terrain height anywhere in the world */
export function groundHeight(x: number, z: number): number {
  let best = -2.2;
  for (const id of ALL_TERRITORY_IDS) {
    const s = ISLANDS[id];
    if (!inBox(s, x, z)) continue;
    const h = islandHeight(s, x, z);
    if (h > best) best = h;
  }
  return best;
}

export function isWater(x: number, z: number): boolean {
  return groundHeight(x, z) < SEA_LEVEL + 0.12;
}

/* ------------------------------------------------------------------ */
/* Terrain colour                                                      */
/* ------------------------------------------------------------------ */

const tmp = new THREE.Color();
const ROCK = new THREE.Color("#8a8178");
const ASH = new THREE.Color("#5b524c");
const SNOW = new THREE.Color("#f4f6fb");
const STONE = new THREE.Color("#cdbb98");
const PATH = new THREE.Color("#c8a874");
const RICE_WET = new THREE.Color("#a9dcc4");
const SHALLOW = new THREE.Color("#3fb8b8");
export const SEA_FLOOR = new THREE.Color("#0b4f6c");

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

/** Distance from a point to the island's footpaths */
export function pathDistance(id: TerritoryId, x: number, z: number): number {
  const p = propsCache.get(id);
  if (!p) return Infinity;
  let d = Infinity;
  for (const path of p.paths) {
    for (let i = 1; i < path.length; i++) {
      const v = segDist(x, z, path[i - 1][0], path[i - 1][1], path[i][0], path[i][1]);
      if (v < d) d = v;
    }
  }
  return d;
}

export function terrainColor(id: TerritoryId, x: number, z: number, h: number, out: THREE.Color): THREE.Color {
  const s = ISLANDS[id];
  const b = BIOMES[id];
  const pd = Math.hypot(x - s.plaza[0], (z - s.plaza[1]) * 0.85);
  const fd = Math.hypot(x - s.feature[0], z - s.feature[1]);

  if (h < SEA_LEVEL - 0.05) {
    // shallows fade into the deep sea floor colour so terrain tiles never show seams
    const t = THREE.MathUtils.clamp((SEA_LEVEL - h) / 1.85, 0, 1);
    out.set(b.sand).lerp(SHALLOW, Math.min(1, t * 1.8));
    return out.lerp(SEA_FLOOR, THREE.MathUtils.smoothstep(t, 0.45, 0.95));
  }
  const slope =
    Math.abs(groundHeight(x + 0.4, z) - groundHeight(x - 0.4, z)) + Math.abs(groundHeight(x, z + 0.4) - groundHeight(x, z - 0.4));

  if (h < 0.5) out.set(b.sand);
  else if (pd < 4.3 || Math.hypot(x - s.palace[0], z - s.palace[1]) < 4.7) out.copy(STONE);
  else {
    out.set(b.grass).lerp(tmp.set(b.grassDark), THREE.MathUtils.clamp((h - 1) / 4, 0, 1));
    if (b.features.includes("terraces") && h > 0.7 && h < 5) {
      const stepIdx = Math.floor(h / 0.36);
      if (stepIdx % 3 === 0) out.lerp(RICE_WET, 0.55);
      else if (stepIdx % 3 === 1) out.lerp(tmp.set("#c8d65a"), 0.35);
    }
    // large soft meadow patches break up the green
    const patch = noise2(x * 1.7, z * 1.7);
    if (patch > 0.55) out.lerp(tmp.set(b.grassDark), 0.25);
    else if (patch < -0.6) out.lerp(tmp.set("#c9c27a"), 0.18);
  }
  if (h >= 0.5 && pathDistance(id, x, z) < 1.15) out.lerp(PATH, 0.85);
  if (slope > 1.1 && h > 0.4) out.lerp(ROCK, Math.min(1, (slope - 1.1) * 0.7));
  if (b.features.includes("volcano") && fd < VOLCANO_R) out.lerp(h > 5 ? ASH : ROCK, THREE.MathUtils.clamp((h - 2) / 3, 0, 1));
  if (b.features.includes("mountain") && h > 9) out.lerp(SNOW, THREE.MathUtils.clamp((h - 9) / 2, 0, 1));
  const n = Math.sin(x * 12.9 + z * 78.2) * 43758.5;
  out.offsetHSL(0, 0, (n - Math.floor(n) - 0.5) * 0.05);
  return out;
}

/* ------------------------------------------------------------------ */
/* Spawns                                                              */
/* ------------------------------------------------------------------ */

export interface PropSpot {
  x: number;
  z: number;
  y: number;
  scale: number;
  rot: number;
}

export interface TreeSpot extends PropSpot {
  kind: TreeKind;
  tint: number;
}

export interface NpcSpawn {
  key: string;
  territoryId: TerritoryId;
  role: NpcRole;
  name: string;
  x: number;
  z: number;
  seed: number;
  wander: number;
}

export interface ChestSpawn {
  key: string;
  territoryId: TerritoryId;
  x: number;
  z: number;
  gold: number;
}

export interface Dock {
  x: number;
  z: number;
  rot: number;
  endX: number;
  endZ: number;
}

export interface Village {
  x: number;
  z: number;
  y: number;
  name: string;
}

export interface IslandProps {
  trees: TreeSpot[];
  rocks: PropSpot[];
  houses: PropSpot[];
  tufts: PropSpot[];
  flowers: PropSpot[];
  npcs: NpcSpawn[];
  /** The first is the island's main hoard; the rest are smaller caches */
  chests: ChestSpawn[];
  /** Petilasan: an old shrine on high ground, worth a pilgrimage */
  shrine: { key: string; territoryId: TerritoryId; x: number; z: number; y: number };
  dock: Dock;
  villages: Village[];
  /** Footpaths as polylines of [x, z] */
  paths: Array<Array<[number, number]>>;
}

const NAMES_M = ["Pak Darmo", "Mas Joko", "Bli Wayan", "Daeng Rudi", "Bang Togar", "Kang Asep", "Pak Ruslan", "Om Yance", "Cak Mamat", "Uda Rizal", "Pak Sabar", "Bli Made"];
const NAMES_F = ["Mbok Sri", "Bu Ratna", "Ni Luh", "Uni Mega", "Kak Rosa", "Teh Euis", "Bu Lastri", "Nona Ina", "Mak Ijah"];
const VILLAGE_NAMES = ["Kampung Tepi", "Desa Wetan", "Dusun Kulon", "Kampung Ilir", "Desa Hulu", "Dusun Karang", "Kampung Baru", "Desa Gede"];

type Circle = [number, number, number];

interface SpotOpts {
  minY?: number;
  maxY?: number;
  maxSlope?: number;
  /** Extra rejection test */
  reject?: (x: number, z: number) => boolean;
}

/** Random land point inside a random blob (area weighted) */
function landSpot(s: IslandSpec, r: () => number, minD: number, maxD: number, avoid: Circle[], opts: SpotOpts = {}): PropSpot | null {
  const { minY = 0.45, maxY = 6, maxSlope = 0.8, reject } = opts;
  const total = s.blobs.reduce((a, b) => a + b.r * b.r, 0);
  for (let tries = 0; tries < 40; tries++) {
    let pick = r() * total;
    let blob = s.blobs[0];
    for (const b of s.blobs) {
      pick -= b.r * b.r;
      if (pick <= 0) {
        blob = b;
        break;
      }
    }
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(minD * minD + r() * (maxD * maxD - minD * minD));
    const x = blob.x + Math.cos(a) * blob.r * d;
    const z = blob.z + Math.sin(a) * blob.r * d;
    if (avoid.some(([ax, az, ar]) => Math.abs(x - ax) < ar && Math.abs(z - az) < ar && Math.hypot(x - ax, z - az) < ar)) continue;
    if (reject?.(x, z)) continue;
    const y = groundHeight(x, z);
    if (y < minY || y > maxY) continue;
    const slope = Math.abs(groundHeight(x + 0.5, z) - groundHeight(x - 0.5, z)) + Math.abs(groundHeight(x, z + 0.5) - groundHeight(x, z - 0.5));
    if (slope > maxSlope) continue;
    return { x, z, y, scale: 0.8 + r() * 0.6, rot: r() * Math.PI * 2 };
  }
  return null;
}

function pickWeighted<T extends string>(weights: Partial<Record<T, number>>, roll: number): T {
  const entries = Object.entries(weights) as Array<[T, number]>;
  const total = entries.reduce((a, [, w]) => a + w, 0);
  let acc = roll * total;
  for (const [k, w] of entries) {
    acc -= w;
    if (acc <= 0) return k;
  }
  return entries[0][0];
}

/** Pier on the coast facing the nearest neighbouring island */
function makeDock(s: IslandSpec): Dock {
  const neighbors = TERRITORY_META[s.id].neighbors.map((n) => ISLANDS[n]);
  const nearest = neighbors.sort((a, b) => Math.hypot(a.cx - s.cx, a.cz - s.cz) - Math.hypot(b.cx - s.cx, b.cz - s.cz))[0];
  let angle = Math.atan2(nearest.cz - s.cz, nearest.cx - s.cx);
  if (Math.sin(angle) < -0.55) angle += angle > -Math.PI / 2 ? 0.9 : -0.9; // keep clear of the palace side
  let x = s.cx;
  let z = s.cz;
  for (let rad = 4; rad < s.radius + 12; rad += 0.25) {
    x = s.cx + Math.cos(angle) * rad;
    z = s.cz + Math.sin(angle) * rad;
    if (groundHeight(x, z) < 0.2) break;
  }
  const len = 7;
  return { x, z, rot: Math.atan2(Math.cos(angle), Math.sin(angle)), endX: x + Math.cos(angle) * len, endZ: z + Math.sin(angle) * len };
}

/** Gently curving footpath between two points, kept on land */
function makePath(r: () => number, a: [number, number], b: [number, number]): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const n = Math.max(3, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
  const bend = (r() - 0.5) * 8;
  const nx = -(b[1] - a[1]);
  const nz = b[0] - a[0];
  const nl = Math.hypot(nx, nz) || 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = Math.sin(t * Math.PI) * bend;
    let x = a[0] + (b[0] - a[0]) * t + (nx / nl) * w;
    let z = a[1] + (b[1] - a[1]) * t + (nz / nl) * w;
    if (groundHeight(x, z) < 0.4) {
      x = a[0] + (b[0] - a[0]) * t;
      z = a[1] + (b[1] - a[1]) * t;
    }
    pts.push([x, z]);
  }
  return pts;
}

const propsCache = new Map<TerritoryId, IslandProps>();

export function islandProps(id: TerritoryId): IslandProps {
  const hit = propsCache.get(id);
  if (hit) return hit;
  const s = ISLANDS[id];
  const b = BIOMES[id];
  const r = rng(hash(id + "props"));
  const plaza: Circle = [s.plaza[0], s.plaza[1], 6.5];
  const palaceZone: Circle = [s.palace[0], s.palace[1], 6.5];
  const featureR = b.features.includes("volcano") ? VOLCANO_R * 0.8 : b.features.includes("mountain") ? MOUNTAIN_R * 0.7 : b.features.includes("lake") ? LAKE_R + 2 : 0;
  const featureZone: Circle = [s.feature[0], s.feature[1], featureR];
  const dock = makeDock(s);
  const dockZone: Circle = [dock.x, dock.z, 4];
  const avoid: Circle[] = [plaza, palaceZone, dockZone, featureZone];

  // Villages scattered across the lobes
  const villages: Village[] = [];
  const villageCount = Math.min(5, Math.max(3, s.blobs.length + 1));
  for (let i = 0; i < villageCount; i++) {
    const p = landSpot(s, r, 0.15, 0.65, [[s.plaza[0], s.plaza[1], 18], [s.palace[0], s.palace[1], 16], ...avoid.slice(2), ...villages.map((v) => [v.x, v.z, 22] as Circle)], { maxY: 4, maxSlope: 0.9 });
    if (!p) continue;
    villages.push({ x: p.x, z: p.z, y: p.y, name: VILLAGE_NAMES[Math.floor(r() * VILLAGE_NAMES.length)] });
  }
  for (const v of villages) avoid.push([v.x, v.z, 3]);

  // Footpaths: palace entrance → dock and → each village
  const entranceOut: [number, number] = [s.entrance[0], s.entrance[1] + 1.5];
  const paths: Array<Array<[number, number]>> = [makePath(r, entranceOut, [dock.x, dock.z]), ...villages.map((v) => makePath(r, entranceOut, [v.x, v.z]))];
  const offPath = (x: number, z: number) => {
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        if (segDist(x, z, path[i - 1][0], path[i - 1][1], path[i][0], path[i][1]) < 1.6) return true;
      }
    }
    return false;
  };

  // Registered early so islandHeight can level the village greens
  propsCache.set(id, {
    trees: [],
    rocks: [],
    houses: [],
    tufts: [],
    flowers: [],
    npcs: [],
    chests: [],
    shrine: { key: `${id}-shrine`, territoryId: id, x: s.cx, z: s.cz, y: 1 },
    dock,
    villages,
    paths,
  });

  // Houses ring each village green
  const houses: PropSpot[] = [];
  for (const v of villages) {
    const n = 4 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.4;
      const x = v.x + Math.cos(a) * (4.4 + r() * 1.4);
      const z = v.z + Math.sin(a) * (4.4 + r() * 1.4);
      const y = groundHeight(x, z);
      if (y < 0.4 || offPath(x, z)) continue;
      houses.push({ x, z, y, scale: 1, rot: Math.atan2(v.x - x, v.z - z) });
    }
  }
  for (const h of houses) avoid.push([h.x, h.z, 2.4]);

  // People
  const npcs: NpcSpawn[] = [];
  const addNpc = (role: NpcRole, x: number, z: number, wander: number) => {
    const seed = Math.floor(r() * 1000);
    const female = seed % 3 === 0;
    const names = female ? NAMES_F : NAMES_M;
    // no two people on one island share a name
    let pickName = names[seed % names.length];
    for (let k = 1; k < names.length && npcs.some((n) => n.name.endsWith(pickName.split(" ")[1])); k++) pickName = names[(seed + k) % names.length];
    const name = role === "elder" ? `Sesepuh ${pickName.split(" ")[1]}` : pickName;
    npcs.push({ key: `${id}-${role}-${npcs.length}`, territoryId: id, role, name, x, z, seed, wander });
  };
  addNpc("elder", s.entrance[0] + 3.4, s.entrance[1] + 1.2, 0.8);
  addNpc("merchant", dock.x - Math.sin(dock.rot) * 2 + Math.cos(dock.rot) * 1.6, dock.z - Math.cos(dock.rot) * 2 - Math.sin(dock.rot) * 1.6, 0.8);
  villages.forEach((v, i) => {
    addNpc(i % 2 ? "villager" : "farmer", v.x + 1.5, v.z + 1, 3.5);
    if (i === 0) addNpc("villager", v.x - 1.5, v.z - 1, 3.5);
  });
  for (const n of npcs) avoid.push([n.x, n.z, 1.2]);

  // Treasure hides near the coast, away from paths
  const cp =
    landSpot(s, r, 0.72, 0.92, avoid, { maxY: 3, reject: offPath }) ??
    landSpot(s, r, 0.5, 0.95, [plaza, palaceZone]) ?? { x: s.cx, z: s.cz + 5, y: 0.5, scale: 1, rot: 0 };
  avoid.push([cp.x, cp.z, 2]);
  const chests: ChestSpawn[] = [{ key: `${id}-chest`, territoryId: id, x: cp.x, z: cp.z, gold: 30 + Math.floor(r() * 40) }];
  // Two smaller caches, kept well apart so each is its own little expedition
  for (let i = 1; i <= 2; i++) {
    const far: Circle[] = chests.map((c) => [c.x, c.z, 18] as Circle);
    const p = landSpot(s, r, 0.3, 0.92, [...avoid, ...far], { maxY: 6, maxSlope: 1.4, reject: offPath });
    if (!p) continue;
    chests.push({ key: `${id}-chest-${i}`, territoryId: id, x: p.x, z: p.z, gold: 15 + Math.floor(r() * 20) });
    avoid.push([p.x, p.z, 2]);
  }

  // Petilasan sits on the highest quiet ground we can find
  let sp: PropSpot | null = null;
  for (let i = 0; i < 12; i++) {
    const c = landSpot(s, r, 0.1, 0.7, [...avoid, [s.plaza[0], s.plaza[1], 16]], { minY: 1.2, maxY: 5, maxSlope: 0.8, reject: offPath });
    if (c && (!sp || c.y > sp.y)) sp = c;
  }
  sp ??= { x: s.cx + 6, z: s.cz + 8, y: groundHeight(s.cx + 6, s.cz + 8), scale: 1, rot: 0 };
  const shrine = { key: `${id}-shrine`, territoryId: id, x: sp.x, z: sp.z, y: sp.y };
  avoid.push([sp.x, sp.z, 3]);

  // Forests scale with land area
  const area = s.blobs.reduce((a, bl) => a + Math.PI * bl.r * bl.r, 0) * 0.7;
  const treeCount = Math.round((area / 20) * b.treeDensity);
  const trees: TreeSpot[] = [];
  const treeAvoid: Circle[] = [[s.plaza[0], s.plaza[1], 5.2], [s.palace[0], s.palace[1], 5], ...avoid.slice(2)];
  for (let i = 0; i < treeCount; i++) {
    const kind = pickWeighted(b.trees, r());
    const shoreLover = kind === "palm" || kind === "lontar";
    const p = landSpot(s, r, shoreLover ? 0.55 : 0, shoreLover ? 1 : 0.92, treeAvoid, {
      minY: shoreLover ? 0.3 : 0.55,
      maxY: kind === "pine" ? 11 : 8,
      maxSlope: 2.4,
      reject: offPath,
    });
    if (!p) continue;
    trees.push({ ...p, kind, tint: r() });
    treeAvoid.push([p.x, p.z, kind === "bush" ? 0.45 : shoreLover ? 0.9 : 0.75]);
  }

  const rocks: PropSpot[] = [];
  for (let i = 0; i < Math.round(area / 90); i++) {
    const p = landSpot(s, r, 0.2, 1.02, [plaza], { minY: -0.3, maxY: 12, maxSlope: 4, reject: offPath });
    if (p) rocks.push(p);
  }

  const tufts: PropSpot[] = [];
  for (let i = 0; i < Math.round(area / 3.2); i++) {
    const p = landSpot(s, r, 0, 0.95, [plaza, palaceZone], { minY: 0.6, maxY: 8, maxSlope: 1.6 });
    if (p) tufts.push(p);
  }
  const flowers: PropSpot[] = [];
  for (let i = 0; i < Math.round(area / 12); i++) {
    const p = landSpot(s, r, 0, 0.9, [plaza, palaceZone], { minY: 0.6, maxY: 5, maxSlope: 1 });
    if (p) flowers.push(p);
  }

  const props: IslandProps = { trees, rocks, houses, tufts, flowers, npcs, chests, shrine, dock, villages, paths };
  propsCache.set(id, props);
  return props;
}

/** Solid circles the king can't walk through: palace, houses, tree trunks */
export const COLLIDERS: Circle[] = ALL_TERRITORY_IDS.flatMap((id) => {
  const s = ISLANDS[id];
  const p = islandProps(id);
  return [
    [s.palace[0] - 2.2, s.palace[1], 3.1] as Circle,
    [s.palace[0] + 2.2, s.palace[1], 3.1] as Circle,
    [s.palace[0], s.palace[1] - 0.6, 3.3] as Circle,
    [s.entrance[0] - 1.85, s.entrance[1], 0.95] as Circle,
    [s.entrance[0] + 1.85, s.entrance[1], 0.95] as Circle,
    ...p.houses.map((h) => [h.x, h.z, 1.2] as Circle),
    ...p.trees.filter((t) => t.kind !== "bush").map((t) => [t.x, t.z, 0.35 * t.scale] as Circle),
  ];
});

export const WORLD_BOUNDS = (() => {
  const pad = 30;
  return {
    minX: Math.min(...ALL_TERRITORY_IDS.map((id) => ISLANDS[id].bbox.minX)) - pad,
    maxX: Math.max(...ALL_TERRITORY_IDS.map((id) => ISLANDS[id].bbox.maxX)) + pad,
    minZ: Math.min(...ALL_TERRITORY_IDS.map((id) => ISLANDS[id].bbox.minZ)) - pad,
    maxZ: Math.max(...ALL_TERRITORY_IDS.map((id) => ISLANDS[id].bbox.maxZ)) + pad,
  };
})();

/** Sea lanes between neighbouring islands, dock to dock — used by merchant boats */
export const SEA_ROUTES: Array<[TerritoryId, TerritoryId]> = (() => {
  const out: Array<[TerritoryId, TerritoryId]> = [];
  for (const id of ALL_TERRITORY_IDS) {
    for (const n of TERRITORY_META[id].neighbors) if (n > id) out.push([id, n]);
  }
  return out;
})();

/* ------------------------------------------------------------------ */
/* Coastline (marching squares) — for shore foam                       */
/* ------------------------------------------------------------------ */

export interface CoastSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  /** Outward (seaward) normals at each end */
  nax: number;
  naz: number;
  nbx: number;
  nbz: number;
}

const coastCache = new Map<TerritoryId, CoastSegment[]>();

export function coastSegments(id: TerritoryId): CoastSegment[] {
  const hit = coastCache.get(id);
  if (hit) return hit;
  const s = ISLANDS[id];
  const step = 1.1;
  const nx = Math.ceil((s.bbox.maxX - s.bbox.minX) / step);
  const nz = Math.ceil((s.bbox.maxZ - s.bbox.minZ) / step);
  const field: number[] = [];
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) field.push(islandHeight(s, s.bbox.minX + i * step, s.bbox.minZ + j * step) - SEA_LEVEL);
  }
  const at = (i: number, j: number) => field[j * (nx + 1) + i];
  const segs: CoastSegment[] = [];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x0 = s.bbox.minX + i * step;
      const z0 = s.bbox.minZ + j * step;
      const v = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const corners: Array<[number, number]> = [
        [x0, z0],
        [x0 + step, z0],
        [x0 + step, z0 + step],
        [x0, z0 + step],
      ];
      const pts: Array<[number, number]> = [];
      for (let e = 0; e < 4; e++) {
        const a = e;
        const c = (e + 1) % 4;
        if (v[a] > 0 !== v[c] > 0) {
          const t = v[a] / (v[a] - v[c]);
          pts.push([corners[a][0] + (corners[c][0] - corners[a][0]) * t, corners[a][1] + (corners[c][1] - corners[a][1]) * t]);
        }
      }
      for (let k = 0; k + 1 < pts.length; k += 2) {
        const [ax, az] = pts[k];
        const [bx, bz] = pts[k + 1];
        // the height gradient points inland; foam spreads the other way.
        // Normals are taken at each endpoint so neighbouring pieces share an edge exactly.
        const seaward = (x: number, z: number): [number, number] => {
          const gx = islandHeight(s, x + 0.3, z) - islandHeight(s, x - 0.3, z);
          const gz = islandHeight(s, x, z + 0.3) - islandHeight(s, x, z - 0.3);
          const gl = Math.hypot(gx, gz) || 1;
          return [-gx / gl, -gz / gl];
        };
        const [nax, naz] = seaward(ax, az);
        const [nbx, nbz] = seaward(bx, bz);
        segs.push({ ax, az, bx, bz, nax, naz, nbx, nbz });
      }
    }
  }
  coastCache.set(id, segs);
  return segs;
}
