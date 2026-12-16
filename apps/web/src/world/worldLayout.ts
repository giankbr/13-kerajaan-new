import { ALL_TERRITORY_IDS, type TerritoryId } from "@13k/engine";
import { ISLAND_POSITIONS } from "../scene/Archipelago3D";
import type { NpcRole } from "./HeroModel";

/** World units per old map unit — spreads the archipelago into an explorable sea */
const SPREAD = 7;
export const SEA_LEVEL = -0.35;

export interface IslandSpec {
  id: TerritoryId;
  cx: number;
  cz: number;
  radius: number;
  /** Shape wobble phases */
  k1: number;
  k2: number;
  palace: [number, number];
  /** Front-gate of the palace, where you interact */
  gate: [number, number];
}

const BIG: Partial<Record<TerritoryId, number>> = { papua: 11.5, dayak: 11, bugis: 10.5, minang: 10.5 };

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
    const h = hash(id);
    const spec: IslandSpec = {
      id,
      cx,
      cz,
      radius: BIG[id] ?? 9.2 + h * 1.2,
      k1: h * 6.28,
      k2: hash(id + "b") * 6.28,
      palace: [cx, cz - 1.6],
      gate: [cx, cz + 1.3],
    };
    return [id, spec];
  }),
) as Record<TerritoryId, IslandSpec>;

function edgeRadius(s: IslandSpec, angle: number): number {
  return s.radius * (1 + 0.12 * Math.sin(3 * angle + s.k1) + 0.06 * Math.sin(5 * angle + s.k2));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Normalised distance from island centre: <1 is land */
function islandDistance(s: IslandSpec, x: number, z: number): number {
  const dx = x - s.cx;
  const dz = z - s.cz;
  return Math.hypot(dx, dz) / edgeRadius(s, Math.atan2(dz, dx));
}

export function islandAt(x: number, z: number): TerritoryId | null {
  for (const id of ALL_TERRITORY_IDS) {
    if (islandDistance(ISLANDS[id], x, z) < 0.93) return id;
  }
  return null;
}

/** Terrain height. Islands rise from the sea with a sandy rim, rolling hills and a flat palace plaza. */
export function groundHeight(x: number, z: number): number {
  let best = -2.2;
  for (const id of ALL_TERRITORY_IDS) {
    const s = ISLANDS[id];
    const d = islandDistance(s, x, z);
    if (d > 1.25) continue;
    const shore = smoothstep(1.12, 0.86, d); // 0 at sea, 1 inland
    let h = -2.2 + shore * 2.55; // beach ~0.35
    const inland = smoothstep(0.8, 0.45, d);
    const hills =
      (Math.sin(x * 0.55 + s.k1) * Math.cos(z * 0.48 + s.k2) * 0.5 + 0.5) * 1.3 +
      Math.sin(x * 1.3 + z * 0.9) * 0.12;
    h += inland * (0.35 + hills);
    // Flatten the plaza around the palace
    const pd = Math.hypot(x - s.palace[0], z - (s.palace[1] + 1.2));
    const plaza = smoothstep(4.6, 3.2, pd);
    h = h * (1 - plaza) + 0.75 * plaza;
    if (h > best) best = h;
  }
  return best;
}

export function isWater(x: number, z: number): boolean {
  return groundHeight(x, z) < SEA_LEVEL + 0.12;
}

/* ------------------------------------------------------------------ */
/* Props & NPC spawns                                                  */
/* ------------------------------------------------------------------ */

export interface PropSpot {
  x: number;
  z: number;
  y: number;
  scale: number;
  rot: number;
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

export interface IslandProps {
  palms: PropSpot[];
  rocks: PropSpot[];
  houses: PropSpot[];
  npcs: NpcSpawn[];
  chest: ChestSpawn;
}

const NAMES_M = ["Pak Darmo", "Mas Joko", "Bli Wayan", "Daeng Rudi", "Bang Togar", "Kang Asep", "Pak Ruslan", "Om Yance", "Cak Mamat", "Uda Rizal"];
const NAMES_F = ["Mbok Sri", "Bu Ratna", "Ni Luh", "Uni Mega", "Kak Rosa", "Teh Euis", "Bu Lastri", "Nona Ina"];

function landSpot(s: IslandSpec, r: () => number, minD: number, maxD: number, avoid: Array<[number, number, number]>): PropSpot | null {
  for (let tries = 0; tries < 30; tries++) {
    const a = r() * Math.PI * 2;
    const d = minD + r() * (maxD - minD);
    const rad = edgeRadius(s, a) * d;
    const x = s.cx + Math.cos(a) * rad;
    const z = s.cz + Math.sin(a) * rad;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    const y = groundHeight(x, z);
    if (y < 0.2) continue;
    return { x, z, y, scale: 0.8 + r() * 0.6, rot: r() * Math.PI * 2 };
  }
  return null;
}

const cache = new Map<TerritoryId, IslandProps>();

export function islandProps(id: TerritoryId): IslandProps {
  const hit = cache.get(id);
  if (hit) return hit;
  const s = ISLANDS[id];
  const r = rng(hash(id + "props"));
  const plaza: [number, number, number] = [s.palace[0], s.palace[1] + 1.5, 5.8];
  const avoid: Array<[number, number, number]> = [plaza];

  const houses: PropSpot[] = [];
  for (let i = 0; i < 3; i++) {
    const p = landSpot(s, r, 0.55, 0.82, avoid);
    if (p) {
      houses.push(p);
      avoid.push([p.x, p.z, 2.6]);
    }
  }
  const palms: PropSpot[] = [];
  for (let i = 0; i < 16; i++) {
    const p = landSpot(s, r, 0.6, 0.93, avoid);
    if (p) {
      palms.push(p);
      avoid.push([p.x, p.z, 1.1]);
    }
  }
  const rocks: PropSpot[] = [];
  for (let i = 0; i < 6; i++) {
    const p = landSpot(s, r, 0.3, 0.9, avoid);
    if (p) rocks.push(p);
  }

  const npcs: NpcSpawn[] = [];
  const roles: NpcRole[] = ["elder", "farmer", "merchant", "villager"];
  roles.forEach((role, i) => {
    const near = role === "elder";
    const p = near
      ? { x: s.palace[0] + 2.6, z: s.palace[1] + 2.8 }
      : landSpot(s, r, 0.5, 0.8, [plaza]);
    if (!p) return;
    const seed = Math.floor(r() * 1000);
    const female = seed % 3 === 0;
    const names = female ? NAMES_F : NAMES_M;
    npcs.push({
      key: `${id}-${role}-${i}`,
      territoryId: id,
      role,
      name: role === "elder" ? `Sesepuh ${names[seed % names.length].split(" ")[1]}` : names[seed % names.length],
      x: p.x,
      z: p.z,
      seed,
      wander: near ? 0.6 : 2.2,
    });
  });

  // Hidden near the shore; relax constraints step by step so it never lands on the plaza
  const cp =
    landSpot(s, r, 0.6, 0.85, avoid) ??
    landSpot(s, r, 0.5, 0.9, [plaza]) ??
    landSpot(s, r, 0.3, 0.95, [[s.palace[0], s.palace[1], 5]]) ?? { x: s.cx, z: s.cz + s.radius * 0.75, y: 0.5, scale: 1, rot: 0 };
  const chest: ChestSpawn = {
    key: `${id}-chest`,
    territoryId: id,
    x: cp.x,
    z: cp.z,
    gold: 30 + Math.floor(r() * 40),
  };

  const props = { palms, rocks, houses, npcs, chest };
  cache.set(id, props);
  return props;
}

/** Solid circles the king can't walk through: palace + houses */
export const COLLIDERS: Array<[number, number, number]> = ALL_TERRITORY_IDS.flatMap((id) => {
  const s = ISLANDS[id];
  const p = islandProps(id);
  return [
    [s.palace[0], s.palace[1], 2.3] as [number, number, number],
    ...p.houses.map((h) => [h.x, h.z, 1.05] as [number, number, number]),
  ];
});

export const WORLD_BOUNDS = (() => {
  const xs = ALL_TERRITORY_IDS.map((id) => ISLANDS[id].cx);
  const zs = ALL_TERRITORY_IDS.map((id) => ISLANDS[id].cz);
  const pad = 22;
  return {
    minX: Math.min(...xs) - pad,
    maxX: Math.max(...xs) + pad,
    minZ: Math.min(...zs) - pad,
    maxZ: Math.max(...zs) + pad,
  };
})();
