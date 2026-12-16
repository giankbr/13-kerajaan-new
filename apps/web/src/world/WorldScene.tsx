import {
  ALL_TERRITORY_IDS,
  CHARACTERS,
  totalTroops,
  type GameState,
  type TerritoryId,
} from "@13k/engine";
import { Html, Sky, Sparkles, Stars } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { prefersReducedMotion, useQuality } from "../lib/settings";
import { sfx } from "../lib/sfx";
import { Birds, Clouds, Dolphins, MerchantBoats, Ocean, PostFx, Rain, ShoreFoam } from "./Atmosphere";
import { HeroModel, kingLook, npcLook, soldierLook, Toon, type HeroDetail, type MotionState } from "./HeroModel";
import { CandiBentar, DockPier, flameMaterial, House, Jukung, MarketStall, PalaceComplex, VolcanoFx } from "./Landmarks";
import { heroLook, useHeroCustom } from "./heroCustom";
import { IslandVegetation, Vegetation, Wind } from "./Vegetation";
import {
  COLLIDERS,
  groundHeight,
  islandAt,
  islandProps,
  ISLANDS,
  SEA_LEVEL,
  terrainColor,
  WORLD_BOUNDS,
  type NpcSpawn,
} from "./worldLayout";
import { DAY_SECONDS, player, touchInput, useWorldStore, weatherFor, type Interactable, type Weather, type WorldFx } from "./worldStore";

/** Live NPC positions, for interaction checks */
const npcPositions = new Map<string, { x: number; z: number; npc: NpcSpawn }>();

const NEUTRAL = "#8a96a3";

function ownerColor(state: GameState, id: TerritoryId): string {
  const owner = state.players.find((p) => p.id === state.territories[id].ownerId);
  return owner?.color ?? NEUTRAL;
}

function lerpAngle(a: number, b: number, t: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/** Re-renders only when the player crosses `radius` around a point */
function useNear(x: number, z: number, radius: number): boolean {
  const [near, setNear] = useState(() => Math.hypot(player.x - x, player.z - z) < radius);
  const acc = useRef(0);
  useFrame((_, dt) => {
    acc.current += dt;
    if (acc.current < 0.3) return;
    acc.current = 0;
    const n = Math.hypot(player.x - x, player.z - z) < radius;
    if (n !== near) setNear(n);
  });
  return near;
}

/* ------------------------------------------------------------------ */
/* Terrain                                                             */
/* ------------------------------------------------------------------ */

function buildTerrain(id: TerritoryId, cell: number): THREE.BufferGeometry {
  const s = ISLANDS[id];
  const w = s.bbox.maxX - s.bbox.minX;
  const d = s.bbox.maxZ - s.bbox.minZ;
  const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / cell), Math.ceil(d / cell));
  g.rotateX(-Math.PI / 2);
  const ox = (s.bbox.minX + s.bbox.maxX) / 2;
  const oz = (s.bbox.minZ + s.bbox.maxZ) / 2;
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + ox;
    const z = pos.getZ(i) + oz;
    const h = groundHeight(x, z);
    pos.setY(i, h);
    terrainColor(id, x, z, h, c);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  g.translate(ox, 0, oz);
  return g;
}

const terrainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });

/** Full-res terrain near the king, a coarse mesh for distant islands (LOD) */
const IslandTerrain = memo(function IslandTerrain({ id, detailed }: { id: TerritoryId; detailed: boolean }) {
  const coarse = useMemo(() => buildTerrain(id, 2.6), [id]);
  const fine = useMemo(() => (detailed ? buildTerrain(id, 0.85) : null), [id, detailed]);
  return <mesh geometry={fine ?? coarse} material={terrainMaterial} receiveShadow matrixAutoUpdate={false} />;
});

/* ------------------------------------------------------------------ */
/* Chest                                                               */
/* ------------------------------------------------------------------ */

function Chest({ x, z, opened }: { x: number; z: number; opened: boolean }) {
  const lid = useRef<THREE.Group>(null);
  const y = groundHeight(x, z);
  useFrame((_, dt) => {
    if (lid.current) lid.current.rotation.x = THREE.MathUtils.lerp(lid.current.rotation.x, opened ? -1.9 : 0, dt * 6);
  });
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[0.7, 0.44, 0.48]} />
        <Toon color="#8b5a2b" />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.72, 0.08, 0.5]} />
        <Toon color="#e9c46a" />
      </mesh>
      <group ref={lid} position={[0, 0.44, -0.24]}>
        <mesh position={[0, 0.08, 0.24]} castShadow>
          <boxGeometry args={[0.72, 0.16, 0.5]} />
          <Toon color="#a0692f" />
        </mesh>
      </group>
      {!opened && (
        <>
          <Sparkles count={14} scale={[1.2, 1.2, 1.2]} position={[0, 0.8, 0]} size={4} color="#ffe08a" speed={0.6} />
          {/* tall shimmer so chests are spottable from afar */}
          <mesh position={[0, 3, 0]}>
            <cylinderGeometry args={[0.05, 0.25, 6, 6, 1, true]} />
            <meshBasicMaterial color="#ffd166" transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
    </group>
  );
}

function IslandChest({ id, x, z }: { id: string; x: number; z: number }) {
  const opened = useWorldStore((w) => w.rpg.chests.includes(id));
  return <Chest x={x} z={z} opened={opened} />;
}

/** Petilasan: a weathered stone shrine; glows until you've paid your respects */
function Shrine({ x, z, id }: { x: number; z: number; id: string }) {
  const visited = useWorldStore((w) => w.rpg.shrines.includes(id));
  const y = groundHeight(x, z);
  const flame = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flame.current) flame.current.scale.y = 1 + Math.sin(clock.elapsedTime * 7 + x) * 0.2;
  });
  return (
    <group position={[x, y - 0.1, z]}>
      {[
        [1.5, 0.3, 0],
        [1.15, 0.3, 0.3],
        [0.8, 0.55, 0.6],
        [0.55, 0.35, 1.15],
      ].map(([w, h, yy], i) => (
        <mesh key={i} position={[0, yy + h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, w]} />
          <meshStandardMaterial color={i % 2 ? "#8d8579" : "#a39a8c"} flatShading roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 1.75, 0]} castShadow>
        <coneGeometry args={[0.3, 0.5, 4]} />
        <meshStandardMaterial color="#7c746a" flatShading />
      </mesh>
      {/* offering bowl */}
      <mesh position={[0, 0.36, 0.95]}>
        <cylinderGeometry args={[0.18, 0.12, 0.1, 8]} />
        <meshStandardMaterial color="#6b5a3e" flatShading />
      </mesh>
      {!visited ? (
        <>
          <mesh ref={flame} position={[0, 0.5, 0.95]}>
            <coneGeometry args={[0.07, 0.22, 5]} />
            <meshStandardMaterial color="#d8b4fe" emissive="#a855f7" emissiveIntensity={2.5} />
          </mesh>
          <Sparkles count={12} scale={[1.6, 2.2, 1.6]} position={[0, 1.4, 0]} size={3} color="#d8b4fe" speed={0.4} />
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[0.05, 0.3, 6, 6, 1, true]} />
            <meshBasicMaterial color="#c4b5fd" transparent opacity={0.16} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0.44, 0.95]}>
          <sphereGeometry args={[0.09, 6, 5]} />
          <meshStandardMaterial color="#f5d76e" flatShading />
        </mesh>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Village animals                                                     */
/* ------------------------------------------------------------------ */

/** A hen that pecks around the village green and scatters when the king strides in */
function Chicken({ hx, hz, seed }: { hx: number; hz: number; seed: number }) {
  const g = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const st = useRef({ x: hx, z: hz, tx: hx, tz: hz, wait: seed % 3, rot: seed, hop: 0 });
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const b = st.current;
    const dp = Math.hypot(player.x - b.x, player.z - b.z);
    let moving = false;
    let speed = 0.9;
    if (dp < 2.4) {
      // flee directly away, flapping
      const ax = (b.x - player.x) / (dp || 1);
      const az = (b.z - player.z) / (dp || 1);
      b.tx = b.x + ax * 3;
      b.tz = b.z + az * 3;
      b.wait = 0;
      speed = 5;
    }
    if (b.wait > 0) b.wait -= dt;
    else {
      const dx = b.tx - b.x;
      const dz = b.tz - b.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.12) {
        b.wait = 1 + ((seed * 7.3 + clock.elapsedTime) % 3);
        const a = (clock.elapsedTime * 1.7 + seed * 2.1) % (Math.PI * 2);
        const r = 1 + ((seed * 3.1 + clock.elapsedTime) % 2.5);
        b.tx = hx + Math.cos(a) * r;
        b.tz = hz + Math.sin(a) * r;
      } else {
        const step = Math.min(d, speed * dt);
        b.x += (dx / d) * step;
        b.z += (dz / d) * step;
        b.rot = Math.atan2(dx, dz);
        moving = true;
      }
    }
    b.hop = moving ? Math.abs(Math.sin(clock.elapsedTime * (speed > 2 ? 22 : 12) + seed)) * (speed > 2 ? 0.16 : 0.04) : 0;
    if (g.current) {
      g.current.position.set(b.x, groundHeight(b.x, b.z) + b.hop, b.z);
      g.current.rotation.y = lerpAngle(g.current.rotation.y, b.rot, Math.min(1, dt * 10));
    }
    // peck while idle
    if (head.current) head.current.rotation.x = moving ? 0 : Math.max(0, Math.sin(clock.elapsedTime * 5 + seed)) * 0.9;
  });
  const white = seed % 2 === 0;
  return (
    <group ref={g}>
      <mesh position={[0, 0.2, 0]} scale={[0.85, 0.9, 1.15]} castShadow>
        <sphereGeometry args={[0.16, 8, 6]} />
        <Toon color={white ? "#f4efe2" : "#a0522d"} />
      </mesh>
      <mesh position={[0, 0.26, -0.18]} rotation={[0.7, 0, 0]}>
        <coneGeometry args={[0.09, 0.2, 4]} />
        <Toon color={white ? "#e3dccb" : "#5a3a22"} />
      </mesh>
      <group ref={head} position={[0, 0.3, 0.12]}>
        <mesh position={[0, 0.08, 0.04]}>
          <sphereGeometry args={[0.085, 8, 6]} />
          <Toon color={white ? "#f4efe2" : "#a0522d"} />
        </mesh>
        <mesh position={[0, 0.07, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.03, 0.07, 4]} />
          <Toon color="#f4a261" />
        </mesh>
        <mesh position={[0, 0.17, 0.04]}>
          <boxGeometry args={[0.025, 0.06, 0.09]} />
          <Toon color="#d62839" />
        </mesh>
      </group>
    </group>
  );
}

/** Water buffalo grazing near the first village: slow head bob, tail flick */
function Buffalo({ x, z, rot }: { x: number; z: number; rot: number }) {
  const head = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + x;
    if (head.current) head.current.rotation.x = 0.45 + Math.sin(t * 0.9) * 0.18;
    if (tail.current) tail.current.rotation.z = Math.sin(t * 3) * 0.5;
  });
  return (
    <group position={[x, groundHeight(x, z), z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.78, 0]} scale={[1, 0.95, 1.55]} castShadow>
        <sphereGeometry args={[0.5, 10, 8]} />
        <Toon color="#4b4a50" />
      </mesh>
      {[-0.28, 0.28].flatMap((lx) =>
        [-0.45, 0.45].map((lz) => (
          <mesh key={`${lx}${lz}`} position={[lx, 0.25, lz]} castShadow>
            <cylinderGeometry args={[0.09, 0.08, 0.5, 6]} />
            <Toon color="#3c3b40" />
          </mesh>
        )),
      )}
      <group ref={head} position={[0, 0.95, 0.72]}>
        <mesh position={[0, 0, 0.22]} scale={[0.85, 0.8, 1.2]}>
          <sphereGeometry args={[0.26, 10, 8]} />
          <Toon color="#55545a" />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 0.3, 0.16, 0.1]} rotation={[0, 0, sx * -1.0]}>
            <coneGeometry args={[0.055, 0.5, 5]} />
            <Toon color="#e8dcc0" />
          </mesh>
        ))}
      </group>
      <mesh ref={tail} position={[0, 0.85, -0.78]}>
        <cylinderGeometry args={[0.02, 0.03, 0.5, 4]} />
        <Toon color="#3c3b40" />
      </mesh>
    </group>
  );
}

function VillageLife({ id }: { id: TerritoryId }) {
  const villages = islandProps(id).villages;
  return (
    <>
      {villages.flatMap((v, vi) =>
        [0, 1, 2].map((k) => <Chicken key={`${vi}-${k}`} hx={v.x + Math.cos(k * 2.1) * 1.6} hz={v.z + Math.sin(k * 2.1) * 1.6} seed={vi * 3 + k + 1} />),
      )}
      {villages[0] && <Buffalo x={villages[0].x + 2.6} z={villages[0].z - 2.4} rot={villages[0].x % 3} />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */

const ROLE_LABEL: Record<NpcSpawn["role"], string> = {
  elder: "Sesepuh",
  farmer: "Petani",
  merchant: "Pedagang",
  guard: "Prajurit",
  villager: "Warga",
  sage: "Pertapa",
};

function Npc({ spawn, teamColor }: { spawn: NpcSpawn; teamColor: string }) {
  const group = useRef<THREE.Group>(null);
  const motion = useRef<MotionState>({ speed: 0 });
  const look = useMemo(() => npcLook(spawn.role, spawn.seed, teamColor), [spawn, teamColor]);
  const brain = useRef({ x: spawn.x, z: spawn.z, tx: spawn.x, tz: spawn.z, wait: 1 + (spawn.seed % 3), rot: 0 });
  const [detail, setDetail] = useState<HeroDetail>("far");
  const lodAcc = useRef(1);

  useEffect(() => {
    npcPositions.set(spawn.key, { x: spawn.x, z: spawn.z, npc: spawn });
    return () => {
      npcPositions.delete(spawn.key);
    };
  }, [spawn]);

  useFrame((_, dt) => {
    const b = brain.current;
    const dPlayer = Math.hypot(player.x - b.x, player.z - b.z);
    lodAcc.current += dt;
    if (lodAcc.current > 0.4) {
      lodAcc.current = 0;
      const want: HeroDetail = dPlayer < 15 ? "crowd" : "far";
      if (want !== detail) setDetail(want);
    }
    let speed = 0;
    if (dPlayer < 3) {
      b.rot = Math.atan2(player.x - b.x, player.z - b.z);
      b.wait = 1.5;
    } else if (b.wait > 0) {
      b.wait -= dt;
      if (b.wait <= 0) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * spawn.wander;
        const tx = spawn.x + Math.cos(a) * r;
        const tz = spawn.z + Math.sin(a) * r;
        if (groundHeight(tx, tz) > 0.3) {
          b.tx = tx;
          b.tz = tz;
        } else b.wait = 1;
      }
    } else {
      const dx = b.tx - b.x;
      const dz = b.tz - b.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.1) b.wait = 2 + Math.random() * 4;
      else {
        const step = Math.min(d, 1.3 * dt);
        b.x += (dx / d) * step;
        b.z += (dz / d) * step;
        b.rot = Math.atan2(dx, dz);
        speed = 0.75;
      }
    }
    motion.current.speed = speed;
    const entry = npcPositions.get(spawn.key);
    if (entry) {
      entry.x = b.x;
      entry.z = b.z;
    }
    if (group.current) {
      group.current.position.set(b.x, groundHeight(b.x, b.z), b.z);
      group.current.rotation.y = lerpAngle(group.current.rotation.y, b.rot, Math.min(1, dt * 6));
    }
  });

  const talked = useWorldStore((w) => w.rpg.talked.includes(spawn.key));
  return (
    <group ref={group} position={[spawn.x, groundHeight(spawn.x, spawn.z), spawn.z]}>
      <HeroModel look={look} motion={motion} phaseOffset={spawn.seed} scale={0.95} detail={detail} />
      {detail === "crowd" && (
        <Html position={[0, 2.35, 0]} center distanceFactor={10} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
          <div className="flex flex-col items-center whitespace-nowrap">
            {!talked && <span className="font-display mb-0.5 text-2xl leading-none font-black text-gold-bright drop-shadow">!</span>}
            <span className="rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-semibold text-parchment">{spawn.name}</span>
            <span className="text-[9px] font-semibold tracking-wider text-parchment-dim uppercase">{ROLE_LABEL[spawn.role]}</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function Garrison({ id, state }: { id: TerritoryId; state: GameState }) {
  const s = ISLANDS[id];
  const t = state.territories[id];
  const color = ownerColor(state, id);
  const troops = totalTroops(t.army);
  const count = Math.min(6, Math.ceil(troops / 6));
  const archerLook = useMemo(() => soldierLook(color, "archer"), [color]);
  const spearLook = useMemo(() => soldierLook(color, "infantry"), [color]);
  const owner = state.players.find((p) => p.id === t.ownerId);
  const kingHere = owner && owner.characterId === id && owner.isAi;
  const look = useMemo(() => (owner ? kingLook(owner.characterId) : null), [owner]);
  const [ex, ez] = s.entrance;
  const gy = groundHeight(s.gate[0], s.gate[1]);
  const near = useNear(s.plaza[0], s.plaza[1], 20);
  const crowd: HeroDetail = near ? "crowd" : "far";

  return (
    <group>
      {/* Guards flanking the candi bentar */}
      {[-3.1, 3.1].map((dx) => (
        <group key={dx} position={[ex + dx, groundHeight(ex + dx, ez + 0.6), ez + 0.6]}>
          <HeroModel look={spearLook} phaseOffset={dx} detail={crowd} />
        </group>
      ))}
      {/* Troops drilling in two files along the plaza */}
      {Array.from({ length: count }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const row = Math.floor(i / 2);
        const x = s.plaza[0] + side * 3.3;
        const z = s.plaza[1] - 1.6 + row * 1.1;
        return (
          <group key={i} position={[x, groundHeight(x, z), z]} rotation={[0, side * -Math.PI / 2, 0]} scale={0.9}>
            <HeroModel look={row % 2 ? archerLook : spearLook} phaseOffset={i * 1.7} detail={crowd} />
          </group>
        );
      })}
      {kingHere && look && (
        <group position={[s.gate[0], gy, s.gate[1] + 0.2]}>
          <HeroModel look={look} scale={1.15} detail={near ? "hero" : "far"} />
          <Html position={[0, 2.6, 0]} center distanceFactor={14} style={{ pointerEvents: "none" }}>
            <div className="font-display whitespace-nowrap rounded-full bg-ink/85 px-2.5 py-0.5 text-xs font-bold text-parchment">
              {owner.name}
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Islands                                                             */
/* ------------------------------------------------------------------ */

function Banner({ x, z, color }: { x: number; z: number; color: string }) {
  const flag = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flag.current) flag.current.rotation.y = Math.sin(clock.elapsedTime * 2.4 + x) * 0.25;
  });
  const y = groundHeight(x, z);
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 2, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 4, 6]} />
        <meshStandardMaterial color="#5b3a22" flatShading />
      </mesh>
      <mesh position={[0, 4.05, 0]}>
        <octahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial color="#e9c46a" flatShading metalness={0.4} />
      </mesh>
      {/* umbul-umbul: tall vertical pennant */}
      <mesh ref={flag} position={[0.22, 2.9, 0]} castShadow>
        <boxGeometry args={[0.42, 1.8, 0.03]} />
        <meshStandardMaterial color={color} flatShading side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Two-mesh stand-in for a palace seen across the sea */
function FarPalace({ id, color }: { id: TerritoryId; color: string }) {
  const [px, pz] = ISLANDS[id].palace;
  return (
    <group position={[px, 0.85, pz]}>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[6.8, 1.8, 5.2]} />
        <meshStandardMaterial color="#d6c6a4" flatShading />
      </mesh>
      <mesh position={[0, 3.2, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[3.4, 2.8, 4]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  );
}

function Island({ id, state }: { id: TerritoryId; state: GameState }) {
  const s = ISLANDS[id];
  const props = islandProps(id);
  const t = state.territories[id];
  const color = ownerColor(state, id);
  const near = useNear(s.cx, s.cz, s.radius + 70);
  const close = useNear(s.cx, s.cz, s.radius + 12);
  const detailed = useNear(s.cx, s.cz, s.radius + 45);
  const q = useQuality();
  const merchant = props.npcs.find((n) => n.role === "merchant");

  return (
    <group>
      <IslandTerrain id={id} detailed={detailed} />
      <IslandVegetation id={id} groundCover={q.groundCover && detailed} />
      <VolcanoFx id={id} />
      {!near && <FarPalace id={id} color={color} />}
      {near && (
        <>
          <PalaceComplex id={id} color={color} market={t.buildings.market} barracks={t.buildings.barracks} wall={t.buildings.wall} />
          <CandiBentar x={s.entrance[0]} z={s.entrance[1]} y={groundHeight(s.entrance[0], s.entrance[1])} />
          <Banner x={s.entrance[0] - 4.4} z={s.entrance[1] + 0.2} color={color} />
          <Banner x={s.entrance[0] + 4.4} z={s.entrance[1] + 0.2} color={color} />
          <DockPier dock={props.dock} color={color} />
          {props.houses.map((h, i) => (
            <House key={i} spot={h} id={id} color={color} />
          ))}
          {merchant && (
            <group position={[merchant.x - 1.2, groundHeight(merchant.x - 1.2, merchant.z), merchant.z]}>
              <MarketStall color={color} />
            </group>
          )}
          {props.chests.map((c) => (
            <IslandChest key={c.key} id={c.key} x={c.x} z={c.z} />
          ))}
          <Shrine x={props.shrine.x} z={props.shrine.z} id={props.shrine.key} />
        </>
      )}
      {close && (
        <>
          <VillageLife id={id} />
          {props.npcs.map((n) => (
            <Npc key={n.key} spawn={n} teamColor={color} />
          ))}
          <Garrison id={id} state={state} />
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Particles & effects                                                 */
/* ------------------------------------------------------------------ */

const keys = new Set<string>();

/** Pooled puffs: dust when running on land, foam wake when sailing */
function Trail({ emit }: { emit: React.MutableRefObject<{ on: boolean; water: boolean }> }) {
  const POOL = 24;
  const group = useRef<THREE.Group>(null);
  const life = useRef(Array.from({ length: POOL }, () => ({ t: 1, water: false })));
  const idx = useRef(0);
  const acc = useRef(0);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    acc.current += dt;
    const every = emit.current.water ? 0.05 : 0.09;
    if (emit.current.on && acc.current > every) {
      acc.current = 0;
      const i = idx.current++ % POOL;
      const m = g.children[i] as THREE.Mesh;
      const back = emit.current.water ? 1.9 : 0.2;
      m.position.set(
        player.x - Math.sin(player.rot) * back + (Math.random() - 0.5) * 0.4,
        emit.current.water ? SEA_LEVEL + 0.12 : player.y + 0.08,
        player.z - Math.cos(player.rot) * back + (Math.random() - 0.5) * 0.4,
      );
      life.current[i] = { t: 0, water: emit.current.water };
    }
    g.children.forEach((c, i) => {
      const L = life.current[i];
      L.t = Math.min(1, L.t + dt * (L.water ? 0.9 : 1.6));
      const m = c as THREE.Mesh;
      const mat = m.material as THREE.MeshBasicMaterial;
      m.visible = L.t < 1;
      if (L.water) {
        m.rotation.set(-Math.PI / 2, 0, 0);
        m.scale.setScalar(0.4 + L.t * 1.6);
        mat.color.set("#ffffff");
        mat.opacity = 0.55 * (1 - L.t);
      } else {
        m.rotation.set(0, 0, 0);
        m.position.y += dt * 0.5;
        m.scale.setScalar(0.25 + L.t * 0.5);
        mat.color.set("#d9c39a");
        mat.opacity = 0.5 * (1 - L.t);
      }
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: POOL }, (_, i) => (
        <mesh key={i} visible={false}>
          <circleGeometry args={[0.5, 8]} />
          <meshBasicMaterial transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function CoinBurst({ fx }: { fx: WorldFx }) {
  const group = useRef<THREE.Group>(null);
  const seeds = useMemo(() => Array.from({ length: 14 }, () => ({ a: Math.random() * Math.PI * 2, v: 2 + Math.random() * 2.5, up: 5 + Math.random() * 3 })), []);
  const t0 = useRef<number | null>(null);
  const y0 = groundHeight(fx.x, fx.z) + 0.6;
  useFrame(({ clock }) => {
    if (t0.current === null) t0.current = clock.elapsedTime;
    const t = clock.elapsedTime - t0.current;
    group.current?.children.forEach((c, i) => {
      const s = seeds[i];
      c.position.set(Math.cos(s.a) * s.v * t, Math.max(0, s.up * t - 9 * t * t), Math.sin(s.a) * s.v * t);
      c.rotation.y = t * 12;
      c.visible = t < 1.6;
    });
  });
  return (
    <group ref={group} position={[fx.x, y0, fx.z]}>
      {seeds.map((_, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.04, 10]} />
          <meshStandardMaterial color="#ffd24a" emissive="#ffb703" emissiveIntensity={0.9} metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function RingBurst({ fx, color }: { fx: WorldFx; color: string }) {
  const ring = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const t0 = useRef<number | null>(null);
  useFrame(({ clock }) => {
    if (t0.current === null) t0.current = clock.elapsedTime;
    const t = (clock.elapsedTime - t0.current) / 1.8;
    const x = fx.kind === "levelup" ? player.x : fx.x;
    const z = fx.kind === "levelup" ? player.z : fx.z;
    const y = fx.kind === "levelup" ? player.y : groundHeight(x, z);
    if (ring.current) {
      ring.current.position.set(x, y + 0.15, z);
      ring.current.scale.setScalar(0.5 + t * 5);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 * (1 - t));
    }
    if (beam.current) {
      beam.current.position.set(x, y + 4, z);
      beam.current.scale.set(1 - t * 0.6, 1, 1 - t * 0.6);
      (beam.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.45 * (1 - t));
    }
  });
  return (
    <>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.8, 1, 40]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} />
      </mesh>
      <mesh ref={beam}>
        <cylinderGeometry args={[0.7, 0.7, 8, 16, 1, true]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

/** Arrows, dust and sparks over a palace gate while a siege resolves */
function BattleBurst({ fx }: { fx: WorldFx }) {
  const arrows = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Group>(null);
  const sparks = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  const seeds = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({ a: -0.6 + (i / 13) * 1.2, d: 0.2 + (i % 5) * 0.18, off: i * 0.13 })),
    [],
  );
  const y0 = groundHeight(fx.x, fx.z);
  useFrame(({ clock }) => {
    if (t0.current === null) t0.current = clock.elapsedTime;
    const t = clock.elapsedTime - t0.current;
    // volleys arc in from the south, the direction the king came from
    arrows.current?.children.forEach((c, i) => {
      const s = seeds[i];
      const k = ((t * 1.1 + s.off) % 1);
      const sx = fx.x + Math.sin(s.a) * 14;
      const sz = fx.z + 14;
      c.position.set(THREE.MathUtils.lerp(sx, fx.x + Math.sin(s.a) * 2, k), y0 + 1 + Math.sin(k * Math.PI) * 6, THREE.MathUtils.lerp(sz, fx.z + s.d * 4, k));
      c.rotation.set(-Math.cos(k * Math.PI) * 1.1 + Math.PI / 2, 0, 0);
      c.visible = t < 2.2;
    });
    dust.current?.children.forEach((c, i) => {
      const k = ((t * 0.7 + i / 8) % 1);
      const a = i * 0.8;
      c.position.set(fx.x + Math.cos(a) * (1 + k * 3), y0 + 0.4 + k * 1.4, fx.z + Math.sin(a) * (1 + k * 3));
      c.scale.setScalar(0.6 + k * 1.8);
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - k) * Math.min(1, (2.4 - t) * 2);
    });
    sparks.current?.children.forEach((c, i) => {
      const k = ((t * 2.3 + i * 0.37) % 1);
      c.position.set(fx.x + Math.sin(i * 2.1) * 2.2, y0 + 1 + k * 1.5, fx.z + Math.cos(i * 1.3) * 2.2);
      c.scale.setScalar(k < 0.3 ? k * 3 : (1 - k) * 1.4);
      c.visible = t < 2.2;
    });
  });
  return (
    <>
      <group ref={arrows}>
        {seeds.map((_, i) => (
          <mesh key={i}>
            <cylinderGeometry args={[0.025, 0.025, 0.9, 4]} />
            <meshBasicMaterial color={i % 4 === 0 ? "#ff8c32" : "#4a3524"} />
          </mesh>
        ))}
      </group>
      <group ref={dust}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i}>
            <icosahedronGeometry args={[0.7, 0]} />
            <meshStandardMaterial color="#cdb48d" transparent depthWrite={false} flatShading />
          </mesh>
        ))}
      </group>
      <group ref={sparks}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i}>
            <octahedronGeometry args={[0.12, 0]} />
            <meshBasicMaterial color="#ffd166" />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Effects({ heroColor }: { heroColor: string }) {
  const fx = useWorldStore((w) => w.fx);
  return (
    <>
      {fx.map((f) =>
        f.kind === "coins" ? (
          <CoinBurst key={f.id} fx={f} />
        ) : f.kind === "battle" ? (
          <BattleBurst key={f.id} fx={f} />
        ) : (
          <RingBurst key={f.id} fx={f} color={f.kind === "levelup" ? "#ffd24a" : heroColor} />
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Player + camera                                                     */
/* ------------------------------------------------------------------ */

function PlayerRig({ heroId, color, blocked }: { heroId: TerritoryId; color: string; blocked: boolean }) {
  const group = useRef<THREE.Group>(null);
  const motion = useRef<MotionState>({ speed: 0 });
  const custom = useHeroCustom((s) => s.custom);
  const look = useMemo(() => heroLook(heroId, custom), [heroId, custom]);
  const { camera, gl } = useThree();
  const cam = useRef({ yaw: 0, pitch: 0.32, dist: 8.5, lastDrag: -10 });
  const target = useRef<{ x: number; z: number } | null>(null);
  const vel = useRef({ x: 0, z: 0 });
  const [onBoat, setOnBoat] = useState(false);
  const marker = useRef<THREE.Mesh>(null);
  const clickMark = useRef<THREE.Mesh>(null);
  const islandRef = useRef<TerritoryId | null>(null);
  const villageRef = useRef<string | null>(null);
  const lastRot = useRef(player.rot);
  const stride = useRef(0);
  const jump = useRef({ y: 0, v: 0, grounded: true, squash: 0, groundY: player.y });
  const trail = useRef({ on: false, water: false });

  useEffect(() => {
    const el = gl.domElement;
    let down: { moved: number } | null = null;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();

    const onDown = (e: PointerEvent) => {
      down = { moved: 0 };
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      cam.current.yaw -= e.movementX * 0.0055;
      cam.current.pitch = THREE.MathUtils.clamp(cam.current.pitch + e.movementY * 0.004, 0.1, 1.15);
      down.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      cam.current.lastDrag = performance.now() / 1000;
    };
    const onUp = (e: PointerEvent) => {
      if (down && down.moved < 6) {
        const rect = el.getBoundingClientRect();
        ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        plane.constant = -player.y;
        if (ray.ray.intersectPlane(plane, hit)) target.current = { x: hit.x, z: hit.z };
      }
      down = null;
    };
    const onWheel = (e: WheelEvent) => {
      cam.current.dist = THREE.MathUtils.clamp(cam.current.dist + e.deltaY * 0.01, 4.5, 22);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [camera, gl]);

  const camPos = useRef(new THREE.Vector3());
  const lookAt = useRef(new THREE.Vector3(player.x, player.y + 1.5, player.z));
  const lookTarget = useRef(new THREE.Vector3());
  const snapped = useRef(false);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const c = cam.current;
    const fx = -Math.sin(c.yaw);
    const fz = -Math.cos(c.yaw);
    const rx = Math.cos(c.yaw);
    const rz = -Math.sin(c.yaw);

    let ix = 0;
    let iy = 0;
    if (!blocked) {
      if (keys.has("KeyW") || keys.has("ArrowUp")) iy += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) iy -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
      if (keys.has("KeyQ")) c.yaw += dt * 1.8;
      if (touchInput.active) {
        ix += touchInput.x;
        iy += touchInput.y;
      }
    }
    let mx = fx * iy + rx * ix;
    let mz = fz * iy + rz * ix;
    if (ix || iy) target.current = null;
    else if (target.current && !blocked) {
      mx = target.current.x - player.x;
      mz = target.current.z - player.z;
      if (Math.hypot(mx, mz) < 0.3) {
        target.current = null;
        mx = mz = 0;
      }
    }
    const len = Math.hypot(mx, mz);
    const water = groundHeight(player.x, player.z) < SEA_LEVEL + 0.12;
    const run = keys.has("ShiftLeft") || keys.has("ShiftRight") || (touchInput.active && Math.hypot(touchInput.x, touchInput.y) > 0.92);
    const maxSpeed = water ? 19 : run ? 10.5 : 6;
    const want = len > 0.001 ? { x: (mx / len) * maxSpeed, z: (mz / len) * maxSpeed } : { x: 0, z: 0 };
    // ease into and out of motion
    const accel = Math.min(1, dt * (len > 0.001 ? (water ? 2.5 : 10) : water ? 1.6 : 14));
    vel.current.x += (want.x - vel.current.x) * accel;
    vel.current.z += (want.z - vel.current.z) * accel;
    const speedNow = Math.hypot(vel.current.x, vel.current.z);

    if (speedNow > 0.02) {
      let nx = player.x + vel.current.x * dt;
      let nz = player.z + vel.current.z * dt;
      for (const [cx, cz, r] of COLLIDERS) {
        const dx = nx - cx;
        const dz = nz - cz;
        if (Math.abs(dx) > r || Math.abs(dz) > r) continue;
        const d = Math.hypot(dx, dz);
        if (d < r && d > 0.0001) {
          nx = cx + (dx / d) * r;
          nz = cz + (dz / d) * r;
        }
      }
      player.x = THREE.MathUtils.clamp(nx, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
      player.z = THREE.MathUtils.clamp(nz, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
      player.rot = lerpAngle(player.rot, Math.atan2(vel.current.x, vel.current.z), Math.min(1, dt * (water ? 4 : 12)));
    }
    const ground = groundHeight(player.x, player.z);
    const boat = ground < SEA_LEVEL + 0.12;
    if (boat !== onBoat) {
      setOnBoat(boat);
      if (snapped.current) sfx.splash();
    }
    // Footsteps: one per stride length, softer on sand
    if (!boat && jump.current.grounded && speedNow > 1) {
      stride.current += speedNow * dt;
      const strideLen = speedNow > 8 ? 2.1 : 1.35;
      if (stride.current > strideLen) {
        stride.current = 0;
        sfx.step(ground < 0.5);
      }
    }
    player.onBoat = boat;
    const now = performance.now() / 1000;
    const bob = boat ? Math.sin(now * 2.4) * 0.07 : 0;
    // Jump: Space (or the touch button) on dry land
    const j = jump.current;
    const wantJump = keys.has("Space") || touchInput.jump;
    touchInput.jump = false;
    if (wantJump && j.grounded && !boat && !blocked) {
      j.v = 7.4;
      j.grounded = false;
      sfx.jump();
    }
    if (!j.grounded) {
      j.v -= 24 * dt;
      j.y += j.v * dt;
      if (j.y <= 0) {
        // harder landings squash more
        j.squash = Math.min(1, -j.v / 9);
        sfx.land(j.squash);
        j.y = 0;
        j.v = 0;
        j.grounded = true;
      }
    }
    j.squash *= Math.exp(-dt * 9);
    j.groundY = THREE.MathUtils.lerp(j.groundY, boat ? SEA_LEVEL + 0.15 + bob : ground, Math.min(1, dt * 18));
    player.y = j.groundY + j.y;
    motion.current.air = !j.grounded;
    motion.current.vy = j.v;
    motion.current.squash = j.squash;
    motion.current.speed = boat ? 0 : speedNow / 6;
    motion.current.boat = boat;
    let dRot = player.rot - lastRot.current;
    while (dRot > Math.PI) dRot -= Math.PI * 2;
    while (dRot < -Math.PI) dRot += Math.PI * 2;
    lastRot.current = player.rot;
    motion.current.turn = THREE.MathUtils.lerp(motion.current.turn ?? 0, dRot / Math.max(dt, 0.001), Math.min(1, dt * 8));
    trail.current.on = speedNow > (boat ? 3 : 8);
    trail.current.water = boat;

    if (group.current) {
      group.current.position.set(player.x, player.y, player.z);
      group.current.rotation.y = player.rot;
      group.current.rotation.z = boat ? Math.sin(now * 1.6) * 0.05 : 0;
      group.current.rotation.x = boat ? Math.sin(now * 1.2) * 0.03 - speedNow * 0.004 : 0;
    }
    if (clickMark.current) {
      clickMark.current.visible = Boolean(target.current);
      if (target.current) {
        clickMark.current.position.set(target.current.x, Math.max(groundHeight(target.current.x, target.current.z), SEA_LEVEL) + 0.12, target.current.z);
        clickMark.current.scale.setScalar(1 + Math.sin(now * 6) * 0.15);
      }
    }

    // Island arrival
    const isl = boat ? null : islandAt(player.x, player.z);
    if (isl !== islandRef.current) {
      islandRef.current = isl;
      useWorldStore.getState().enterIsland(isl);
    }
    // Village arrival
    let village: string | null = null;
    if (isl) {
      for (const v of islandProps(isl).villages) {
        if (Math.hypot(player.x - v.x, player.z - v.z) < 9) village = `${isl}:${v.name}`;
      }
    }
    if (village !== villageRef.current) {
      villageRef.current = village;
      if (village) useWorldStore.getState().toast(`🏘 ${village.split(":")[1]}`, "info");
    }

    // Nearest interactable
    let best: Interactable | null = null;
    let bestD = 2.9;
    const { state } = worldStateRef.current;
    if (state && !boat) {
      const chests = useWorldStore.getState().rpg.chests;
      for (const id of ALL_TERRITORY_IDS) {
        const s = ISLANDS[id];
        if (Math.abs(player.x - s.cx) > s.radius + 4 || Math.abs(player.z - s.cz) > s.radius + 4) continue;
        const d = Math.hypot(player.x - s.gate[0], player.z - s.gate[1]);
        if (d < bestD + 0.8) {
          bestD = d - 0.8;
          best = { kind: "palace", key: `${id}-palace`, territoryId: id, x: s.gate[0], z: s.gate[1] };
        }
        const dk = islandProps(id).dock;
        // slight priority so the pier wins over the merchant standing beside it
        const dd = Math.hypot(player.x - dk.x, player.z - dk.z) - 0.8;
        if (dd < bestD) {
          bestD = dd;
          best = { kind: "dock", key: `${id}-dock`, territoryId: id, x: dk.x, z: dk.z };
        }
        for (const ch of islandProps(id).chests) {
          const dc = Math.hypot(player.x - ch.x, player.z - ch.z);
          if (dc < bestD && !chests.includes(ch.key)) {
            bestD = dc;
            best = { kind: "chest", key: ch.key, territoryId: id, x: ch.x, z: ch.z, gold: ch.gold };
          }
        }
        const sh = islandProps(id).shrine;
        const ds = Math.hypot(player.x - sh.x, player.z - sh.z) - 0.6;
        if (ds < bestD) {
          bestD = ds;
          best = { kind: "shrine", key: sh.key, territoryId: id, x: sh.x, z: sh.z };
        }
      }
      for (const [key, p] of npcPositions) {
        const d = Math.hypot(player.x - p.x, player.z - p.z);
        if (d < bestD) {
          bestD = d;
          best = { kind: "npc", key, territoryId: p.npc.territoryId, x: p.x, z: p.z, npc: p.npc };
        }
      }
    }
    useWorldStore.getState().setNearby(best);
    if (marker.current) {
      marker.current.visible = Boolean(best);
      if (best) {
        const y = groundHeight(best.x, best.z) + (best.kind === "chest" ? 1.6 : 2.8);
        marker.current.position.set(best.x, y + Math.sin(now * 4) * 0.12, best.z);
        marker.current.rotation.y += dt * 2;
      }
    }

    // Camera: drifts behind the king when moving and the mouse is idle
    if (!prefersReducedMotion && speedNow > 1 && now - c.lastDrag > 1.6 && !target.current) {
      const behind = player.rot + Math.PI;
      c.yaw = lerpAngle(c.yaw, behind, Math.min(1, dt * (boat ? 0.9 : 0.6)));
    }
    player.camYaw = c.yaw;
    const h = Math.sin(c.pitch) * c.dist;
    const back = Math.cos(c.pitch) * c.dist;
    const camY = jump.current.groundY + jump.current.y * 0.35;
    camPos.current.set(player.x - fx * back, camY + 1.6 + h, player.z - fz * back);
    const camGround = groundHeight(camPos.current.x, camPos.current.z);
    camPos.current.y = Math.max(camPos.current.y, camGround + 1.2, SEA_LEVEL + 1);
    // first frame, or after a fast-travel jump: cut instead of flying across the sea
    if (!snapped.current || camera.position.distanceTo(camPos.current) > 60) {
      camera.position.copy(camPos.current);
      lookAt.current.set(player.x, player.y + 1.5, player.z);
      snapped.current = true;
    }
    camera.position.lerp(camPos.current, Math.min(1, dt * 6));
    lookTarget.current.set(player.x + vel.current.x * 0.12, camY + 1.5, player.z + vel.current.z * 0.12);
    lookAt.current.lerp(lookTarget.current, Math.min(1, dt * 8));
    camera.lookAt(lookAt.current);
    const persp = camera as THREE.PerspectiveCamera;
    const fov = prefersReducedMotion ? 50 : boat ? 56 : 50 + Math.max(0, speedNow - 6) * 1.2;
    if (Math.abs(persp.fov - fov) > 0.05) {
      persp.fov = THREE.MathUtils.lerp(persp.fov, fov, Math.min(1, dt * 4));
      persp.updateProjectionMatrix();
    }
  });

  return (
    <>
      <group ref={group}>
        {onBoat && <Jukung color={color} />}
        <group position={[0, onBoat ? 0.05 : 0, 0]}>
          <HeroModel look={look} motion={motion} scale={1.1} />
        </group>
        {/* drawn only where something hides the king, so he's never lost under a canopy */}
        <mesh position={[0, 1.1, 0]} renderOrder={10}>
          <capsuleGeometry args={[0.36, 1.3, 4, 10]} />
          <meshBasicMaterial color="#ffe9a8" transparent opacity={0.4} depthFunc={THREE.GreaterDepth} depthWrite={false} />
        </mesh>
      </group>
      <Trail emit={trail} />
      <mesh ref={marker} visible={false}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#ffd166" emissive="#ffb703" emissiveIntensity={1.2} />
      </mesh>
      <mesh ref={clickMark} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.3, 0.42, 24]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.8} depthWrite={false} />
      </mesh>
    </>
  );
}

/** Lets the frame loop read the latest game state without re-subscribing */
const worldStateRef = { current: { state: null as GameState | null } };

/* ------------------------------------------------------------------ */
/* Lighting with day cycle                                             */
/* ------------------------------------------------------------------ */

const DAY_FOG = new THREE.Color("#a8dbe6");
const DUSK_FOG = new THREE.Color("#f2b98a");
const NIGHT_FOG = new THREE.Color("#132038");
const RAIN_FOG = new THREE.Color("#8796a3");

function DayLight({ weather, shadowMap }: { weather: Weather; shadowMap: number }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const { scene } = useThree();
  const sunPos = useRef(new THREE.Vector3());
  const fogTarget = useRef(new THREE.Color());
  const [skySun, setSkySun] = useState<[number, number, number]>([60, 40, 20]);
  const acc = useRef(0);

  useFrame((_, dt) => {
    const { dayElapsed, night } = useWorldStore.getState();
    const f = night ? 1 : dayElapsed / DAY_SECONDS; // 0 dawn → 1 dusk
    const ang = 0.35 + f * (Math.PI - 0.7);
    sunPos.current.set(Math.cos(ang) * 80, Math.sin(ang) * 70 + 4, 30);
    const dusk = Math.max(0, f - 0.75) * 4;
    const overcast = weather === "hujan" ? 0.45 : weather === "berawan" ? 0.75 : 1;
    const dim = night ? 0.18 : (0.7 + Math.sin(ang) * 0.45) * overcast;
    if (sun.current) {
      // snap the shadow frustum to a coarse grid so shadow edges don't shimmer as the king walks
      const sx = Math.round(player.x / 2) * 2;
      const sz = Math.round(player.z / 2) * 2;
      sun.current.position.set(sx + Math.round(sunPos.current.x * 0.35), 30, sz + 14);
      sun.current.target.position.set(sx, 0, sz);
      sun.current.target.updateMatrixWorld();
      sun.current.intensity = THREE.MathUtils.lerp(sun.current.intensity, 2.1 * dim, dt * 2);
      if (night) sun.current.color.setHSL(0.6, 0.5, 0.78); // moonlight
      else sun.current.color.setHSL(0.09, 0.9, 0.92 - dusk * 0.2);
    }
    flameMaterial.emissiveIntensity = THREE.MathUtils.lerp(flameMaterial.emissiveIntensity, night ? 4 : 0.6 + dusk * 2, dt * 2);
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(hemi.current.intensity, night ? 0.3 : 0.95, dt * 2);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fogTarget.current.copy(night ? NIGHT_FOG : DAY_FOG);
      if (!night && dusk > 0) fogTarget.current.lerp(DUSK_FOG, Math.min(1, dusk));
      if (!night && weather !== "cerah") fogTarget.current.lerp(RAIN_FOG, weather === "hujan" ? 0.75 : 0.35);
      fog.far = THREE.MathUtils.lerp(fog.far, weather === "hujan" ? 200 : 520, dt);
      fog.near = THREE.MathUtils.lerp(fog.near, weather === "hujan" ? 40 : 140, dt);
      fog.color.lerp(fogTarget.current, dt * 1.5);
    }
    acc.current += dt;
    if (acc.current > 0.5) {
      acc.current = 0;
      setSkySun([sunPos.current.x, night ? -12 : sunPos.current.y, sunPos.current.z]);
    }
  });

  const night = useWorldStore((w) => w.night);
  return (
    <>
      {night && <Stars radius={180} depth={60} count={2500} factor={5} saturation={0} fade speed={0.6} />}
      <Sky sunPosition={skySun} turbidity={weather === "cerah" ? 7 : 14} rayleigh={weather === "hujan" ? 0.6 : 1.8} mieCoefficient={0.006} mieDirectionalG={0.86} />
      <hemisphereLight ref={hemi} args={["#fff1d6", "#2f8a9a", 0.95]} />
      <ambientLight intensity={0.22} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={2.1}
        shadow-mapSize={[shadowMap, shadowMap]}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-far={120}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />
    </>
  );
}

/** Fires once a few frames have actually rendered (shaders compiled) */
function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  const { gl, scene } = useThree();
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __gl: gl, __scene: scene });
  }, [gl, scene]);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3) onReady?.();
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Root                                                                */
/* ------------------------------------------------------------------ */

export const WorldScene = memo(function WorldScene({
  state,
  heroId,
  blocked,
  onReady,
}: {
  state: GameState;
  heroId: TerritoryId;
  blocked: boolean;
  onReady?: () => void;
}) {
  worldStateRef.current.state = state;
  const color = CHARACTERS[heroId].color;
  const night = useWorldStore((w) => w.night);
  const myTurn = state.activePlayerId === state.players.find((p) => !p.isAi)?.id;
  const weather = weatherFor(state.turn);
  const q = useQuality();
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      // Space is jump: never let it press a focused HUD button or scroll the page
      if (e.code === "Space" && !blockedRef.current) e.preventDefault();
      keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const blur = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    sfx.setAmbient(night || !myTurn ? "night" : "day");
  }, [night, myTurn]);
  useEffect(() => {
    sfx.setRain(weather === "hujan" && !sfx.muted);
  }, [weather]);
  useEffect(
    () => () => {
      sfx.setAmbient(null);
      sfx.setRain(false);
    },
    [],
  );

  return (
    <Canvas shadows={q.shadows} dpr={q.dpr} gl={{ antialias: false }} camera={{ fov: 50, near: 0.4, far: 900, position: [player.x, 10, player.z + 12] }}>
      <fog attach="fog" args={["#a8dbe6", 140, 520]} />
      <DayLight weather={weather} shadowMap={q.shadowMap} />
      {weather === "hujan" && <Rain />}
      <Ocean />
      <ShoreFoam />
      {ALL_TERRITORY_IDS.map((id) => (
        <Island key={id} id={id} state={state} />
      ))}
      <Wind />
      {q.ambientLife && (
        <>
          <Clouds />
          <Birds />
          <Dolphins />
          <MerchantBoats state={state} />
        </>
      )}
      <PlayerRig heroId={heroId} color={color} blocked={blocked} />
      <Effects heroColor={color} />
      <ReadySignal onReady={onReady} />
      {q.postFx && <PostFx />}
    </Canvas>
  );
});

/* ------------------------------------------------------------------ */
/* Menu backdrop — a slow aerial flyover of the archipelago             */
/* ------------------------------------------------------------------ */

function Flyover() {
  const { camera } = useThree();
  const cx = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) / 2;
  const cz = (WORLD_BOUNDS.minZ + WORLD_BOUNDS.maxZ) / 2;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.035;
    camera.position.set(cx + Math.cos(t) * 240, 120 + Math.sin(t * 1.7) * 12, cz + Math.sin(t) * 175);
    camera.lookAt(cx + Math.cos(t + 0.6) * 60, 0, cz + Math.sin(t + 0.6) * 45);
  });
  return null;
}

export const ArchipelagoBackdrop = memo(function ArchipelagoBackdrop() {
  const q = useQuality();
  return (
    <Canvas dpr={[1, Math.min(1.25, q.dpr[1])]} camera={{ fov: 45, near: 1, far: 1200 }} gl={{ antialias: true }}>
      <fog attach="fog" args={["#a8dbe6", 260, 850]} />
      <Sky sunPosition={[60, 22, 30]} turbidity={7} rayleigh={1.8} mieCoefficient={0.006} mieDirectionalG={0.86} />
      <hemisphereLight args={["#fff1d6", "#2f8a9a", 1]} />
      <directionalLight position={[60, 40, 30]} intensity={2} color="#ffe6bd" />
      <Ocean />
      <ShoreFoam />
      {ALL_TERRITORY_IDS.map((id) => (
        <group key={id}>
          <IslandTerrain id={id} detailed={false} />
          <FarPalace id={id} color={CHARACTERS[id].color} />
          <VolcanoFx id={id} />
        </group>
      ))}
      <Vegetation groundCover={false} />
      <Flyover />
    </Canvas>
  );
});
