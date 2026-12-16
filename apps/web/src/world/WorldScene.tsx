import {
  ALL_TERRITORY_IDS,
  CHARACTERS,
  totalTroops,
  type GameState,
  type TerritoryId,
} from "@13k/engine";
import { Html, Sky, Sparkles } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { KingdomArchitecture, LowPolyPalm, LowPolyRock } from "../scene/ChibiModels";
import { HeroModel, kingLook, npcLook, shade, soldierLook, Toon, type MotionState } from "./HeroModel";
import {
  COLLIDERS,
  groundHeight,
  islandAt,
  islandProps,
  ISLANDS,
  SEA_LEVEL,
  WORLD_BOUNDS,
  type NpcSpawn,
} from "./worldLayout";
import { DAY_SECONDS, player, useWorldStore, type Interactable } from "./worldStore";

/** Live NPC positions, for interaction checks */
const npcPositions = new Map<string, { x: number; z: number; npc: NpcSpawn }>();

const NEUTRAL = "#7d8a96";

function ownerColor(state: GameState, id: TerritoryId): string {
  const owner = state.players.find((p) => p.id === state.territories[id].ownerId);
  return owner?.color ?? NEUTRAL;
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
/* Terrain & sea                                                       */
/* ------------------------------------------------------------------ */

const SAND = new THREE.Color("#e9cf94");
const GRASS = new THREE.Color("#7cbf4f");
const HILL = new THREE.Color("#4f9a3c");
const PLAZA = new THREE.Color("#d8c3a0");

function IslandTerrain({ id }: { id: TerritoryId }) {
  const geo = useMemo(() => {
    const s = ISLANDS[id];
    const size = s.radius * 2.7;
    const g = new THREE.PlaneGeometry(size, size, 64, 64);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colors: number[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + s.cx;
      const z = pos.getZ(i) + s.cz;
      const h = groundHeight(x, z);
      pos.setY(i, h);
      const pd = Math.hypot(x - s.palace[0], z - (s.palace[1] + 1.2));
      if (h < 0.45) c.copy(SAND);
      else if (pd < 4) c.copy(PLAZA);
      else c.copy(GRASS).lerp(HILL, THREE.MathUtils.clamp((h - 0.9) / 1.2, 0, 1));
      // subtle per-vertex jitter so faces read as facets
      const j = (Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1;
      c.offsetHSL(0, 0, j * 0.03);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [id]);

  const s = ISLANDS[id];
  return (
    <mesh geometry={geo} position={[s.cx, 0, s.cz]} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.95} />
    </mesh>
  );
}

function Ocean() {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(520, 520, 90, 90);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const acc = useRef(0);

  useFrame(({ clock }, dt) => {
    acc.current += dt;
    if (!ref.current || acc.current < 1 / 20) return;
    acc.current = 0;
    const t = clock.elapsedTime;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const z = base[i * 3 + 2];
      pos.setY(i, Math.sin(x * 0.18 + t * 0.9) * 0.12 + Math.cos(z * 0.21 + t * 0.7) * 0.12);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <>
      <mesh ref={ref} geometry={geo} position={[10, SEA_LEVEL, 6]} receiveShadow>
        <meshStandardMaterial color="#1fa3bd" transparent opacity={0.84} roughness={0.25} metalness={0.1} flatShading />
      </mesh>
      {/* deep sea floor so shallows read lighter */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, -2.3, 6]}>
        <planeGeometry args={[520, 520]} />
        <meshBasicMaterial color="#0d4c6b" />
      </mesh>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

function House({ x, y, z, rot, roof }: { x: number; y: number; z: number; rot: number; roof: string }) {
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      {/* stilts */}
      {[-0.7, 0.7].flatMap((sx) =>
        [-0.5, 0.5].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx, 0.25, sz]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.5, 5]} />
            <meshStandardMaterial color="#5a3a22" flatShading />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.8, 1.4]} />
        <meshStandardMaterial color="#b98b5a" flatShading roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0.71]}>
        <planeGeometry args={[0.4, 0.55]} />
        <meshStandardMaterial color="#4a2e1a" />
      </mesh>
      <mesh position={[0, 1.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.55, 0.95, 4]} />
        <meshStandardMaterial color={roof} flatShading roughness={0.8} />
      </mesh>
    </group>
  );
}

function Chest({ x, z, opened }: { x: number; z: number; opened: boolean }) {
  const lid = useRef<THREE.Group>(null);
  const y = groundHeight(x, z);
  useFrame((_, dt) => {
    if (lid.current) {
      lid.current.rotation.x = THREE.MathUtils.lerp(lid.current.rotation.x, opened ? -1.9 : 0, dt * 6);
    }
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
          <pointLight position={[0, 0.9, 0]} color="#ffd166" intensity={4} distance={4} />
          <Sparkles count={14} scale={[1.2, 1.2, 1.2]} position={[0, 0.8, 0]} size={4} color="#ffe08a" speed={0.6} />
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */

function Npc({ spawn, teamColor }: { spawn: NpcSpawn; teamColor: string }) {
  const group = useRef<THREE.Group>(null);
  const motion = useRef<MotionState>({ speed: 0 });
  const look = useMemo(() => npcLook(spawn.role, spawn.seed, teamColor), [spawn, teamColor]);
  const brain = useRef({ x: spawn.x, z: spawn.z, tx: spawn.x, tz: spawn.z, wait: 1 + (spawn.seed % 3), rot: 0 });

  useEffect(() => {
    npcPositions.set(spawn.key, { x: spawn.x, z: spawn.z, npc: spawn });
    return () => {
      npcPositions.delete(spawn.key);
    };
  }, [spawn]);

  useFrame((_, dt) => {
    const b = brain.current;
    const dPlayer = Math.hypot(player.x - b.x, player.z - b.z);
    let speed = 0;
    if (dPlayer < 3) {
      // stop and face the king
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

  return (
    <group ref={group} position={[spawn.x, groundHeight(spawn.x, spawn.z), spawn.z]}>
      <HeroModel look={look} motion={motion} phaseOffset={spawn.seed} scale={0.95} />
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
  const gy = groundHeight(s.gate[0], s.gate[1]);

  return (
    <group>
      {/* Gate guards */}
      {[-1.4, 1.4].map((dx) => (
        <group key={dx} position={[s.gate[0] + dx, gy, s.gate[1] + 0.4]}>
          <HeroModel look={spearLook} phaseOffset={dx} />
        </group>
      ))}
      {/* Drilling troops on the plaza, one figure per ~6 soldiers */}
      {Array.from({ length: count }, (_, i) => {
        const row = Math.floor(i / 3);
        const col = (i % 3) - 1;
        const x = s.palace[0] + 3.6 + row * 0.9;
        const z = s.palace[1] + 1.2 + col * 0.9;
        return (
          <group key={i} position={[x, groundHeight(x, z), z]} rotation={[0, -Math.PI / 2, 0]} scale={0.85}>
            <HeroModel look={i % 2 ? archerLook : spearLook} phaseOffset={i * 1.7} />
          </group>
        );
      })}
      {/* Rival king holds court at the gate */}
      {kingHere && look && (
        <group position={[s.gate[0], gy, s.gate[1] - 0.3]}>
          <HeroModel look={look} scale={1.12} />
          <Html position={[0, 2.5, 0]} center distanceFactor={14} style={{ pointerEvents: "none" }}>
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
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 3.2, 6]} />
        <meshStandardMaterial color="#5b3a22" flatShading />
      </mesh>
      <mesh ref={flag} position={[0.45, 2.75, 0]} castShadow>
        <boxGeometry args={[0.9, 0.6, 0.03]} />
        <meshStandardMaterial color={color} flatShading side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Island({ id, state }: { id: TerritoryId; state: GameState }) {
  const s = ISLANDS[id];
  const props = islandProps(id);
  const t = state.territories[id];
  const color = ownerColor(state, id);
  const near = useNear(s.cx, s.cz, s.radius + 55);
  const close = useNear(s.cx, s.cz, s.radius + 30);
  const opened = useWorldStore((w) => w.rpg.chests.includes(props.chest.key));

  return (
    <group>
      <IslandTerrain id={id} />
      {/* Palace — scaled up landmark */}
      <group position={[s.palace[0] + 1.2, -0.12, s.palace[1] + 1.1]} scale={3.1}>
        <KingdomArchitecture
          territoryId={id}
          color={color}
          wallLevel={0}
          marketLevel={t.buildings.market}
          barracksLevel={t.buildings.barracks}
        />
      </group>
      {t.buildings.wall > 0 && (
        <mesh position={[s.palace[0], 0.75, s.palace[1] + 0.6]}>
          <torusGeometry args={[4.8, 0.18 + t.buildings.wall * 0.08, 4, 24]} />
          <meshStandardMaterial color="#a8a49c" flatShading />
        </mesh>
      )}
      <Banner x={s.gate[0] - 2.4} z={s.gate[1] + 0.6} color={color} />
      <Banner x={s.gate[0] + 2.4} z={s.gate[1] + 0.6} color={color} />

      {near && (
        <>
          {props.palms.map((p, i) => (
            <group key={i} rotation={[0, p.rot, 0]} position={[p.x, p.y - 0.25, p.z]}>
              <LowPolyPalm position={[0, 0, 0]} scale={2.3 * p.scale} />
            </group>
          ))}
          {props.rocks.map((p, i) => (
            <LowPolyRock key={i} position={[p.x, p.y, p.z]} scale={2.2 * p.scale} />
          ))}
          {props.houses.map((h, i) => (
            <House key={i} x={h.x} y={h.y} z={h.z} rot={h.rot} roof={shade(color, -0.2)} />
          ))}
          <Chest x={props.chest.x} z={props.chest.z} opened={opened} />
        </>
      )}
      {close && (
        <>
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
/* Player + camera                                                     */
/* ------------------------------------------------------------------ */

function lerpAngle(a: number, b: number, t: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

const keys = new Set<string>();

function Boat({ color }: { color: string }) {
  return (
    <group position={[0, -0.15, 0]}>
      {/* jukung hull */}
      <mesh position={[0, 0.15, 0]} scale={[0.55, 0.4, 2.2]} castShadow>
        <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <Toon color="#8a4b24" />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[1.0, 0.06, 3.6]} />
        <Toon color={color} />
      </mesh>
      {/* outriggers */}
      {[-1.4, 1.4].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 3.2, 6]} />
            <Toon color="#d9c8a0" />
          </mesh>
        </group>
      ))}
      {[-0.8, 0.8].map((z) => (
        <mesh key={z} position={[0, 0.3, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 2.9, 5]} />
          <Toon color="#6b4423" />
        </mesh>
      ))}
      {/* sail */}
      <mesh position={[0, 1.7, -0.5]}>
        <cylinderGeometry args={[0.04, 0.05, 3, 5]} />
        <Toon color="#6b4423" />
      </mesh>
      <mesh position={[0, 1.9, -0.15]} rotation={[0, Math.PI / 2, 0]}>
        <shapeGeometry
          args={[
            (() => {
              const sh = new THREE.Shape();
              sh.moveTo(0, -1.1);
              sh.lineTo(1.3, -1.0);
              sh.lineTo(0, 1.2);
              sh.closePath();
              return sh;
            })(),
          ]}
        />
        <meshToonMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function PlayerRig({ heroId, color, blocked }: { heroId: TerritoryId; color: string; blocked: boolean }) {
  const group = useRef<THREE.Group>(null);
  const motion = useRef<MotionState>({ speed: 0 });
  const look = useMemo(() => kingLook(heroId), [heroId]);
  const { camera, gl } = useThree();
  const cam = useRef({ yaw: 0, pitch: 0.34, dist: 8.5 });
  const target = useRef<{ x: number; z: number } | null>(null);
  const [onBoat, setOnBoat] = useState(false);
  const marker = useRef<THREE.Mesh>(null);
  // null so the first frame announces the starting island
  const islandRef = useRef<TerritoryId | null>(null);

  // Mouse orbit + click-to-move
  useEffect(() => {
    const el = gl.domElement;
    let down: { x: number; y: number; moved: number } | null = null;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();

    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, moved: 0 };
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      cam.current.yaw -= e.movementX * 0.0055;
      cam.current.pitch = THREE.MathUtils.clamp(cam.current.pitch + e.movementY * 0.004, 0.12, 1.15);
      down.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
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
      cam.current.dist = THREE.MathUtils.clamp(cam.current.dist + e.deltaY * 0.01, 5, 24);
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
  const lookAt = useRef(new THREE.Vector3());

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const { yaw, pitch, dist } = cam.current;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);

    let ix = 0;
    let iy = 0;
    if (!blocked) {
      if (keys.has("KeyW") || keys.has("ArrowUp")) iy += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) iy -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
      if (keys.has("KeyQ")) cam.current.yaw += dt * 1.8;
    }
    let mx = fx * iy + rx * ix;
    let mz = fz * iy + rz * ix;
    if (ix || iy) target.current = null;
    else if (target.current && !blocked) {
      mx = target.current.x - player.x;
      mz = target.current.z - player.z;
      if (Math.hypot(mx, mz) < 0.25) {
        target.current = null;
        mx = mz = 0;
      }
    }
    const len = Math.hypot(mx, mz);
    const water = groundHeight(player.x, player.z) < SEA_LEVEL + 0.12;
    const run = keys.has("ShiftLeft") || keys.has("ShiftRight");
    if (len > 0.001) {
      const speed = (water ? 13 : run ? 9 : 5.2) * dt;
      let nx = player.x + (mx / len) * speed;
      let nz = player.z + (mz / len) * speed;
      for (const [cx, cz, r] of COLLIDERS) {
        const dx = nx - cx;
        const dz = nz - cz;
        const d = Math.hypot(dx, dz);
        if (d < r && d > 0.0001) {
          nx = cx + (dx / d) * r;
          nz = cz + (dz / d) * r;
        }
      }
      player.x = THREE.MathUtils.clamp(nx, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
      player.z = THREE.MathUtils.clamp(nz, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
      player.rot = lerpAngle(player.rot, Math.atan2(mx, mz), Math.min(1, dt * 12));
    }
    const ground = groundHeight(player.x, player.z);
    const boat = ground < SEA_LEVEL + 0.12;
    if (boat !== onBoat) setOnBoat(boat);
    player.onBoat = boat;
    const bob = boat ? Math.sin(performance.now() / 400) * 0.06 : 0;
    player.y = boat ? SEA_LEVEL + 0.15 + bob : ground;
    motion.current.speed = boat ? 0 : len > 0.001 ? (run ? 1.8 : 1) : 0;

    if (group.current) {
      group.current.position.set(player.x, player.y, player.z);
      group.current.rotation.y = player.rot;
      group.current.rotation.z = boat ? Math.sin(performance.now() / 600) * 0.05 : 0;
    }

    // Island arrival
    const isl = boat ? null : islandAt(player.x, player.z);
    if (isl !== islandRef.current) {
      islandRef.current = isl;
      useWorldStore.getState().enterIsland(isl);
    }

    // Nearest interactable
    let best: Interactable | null = null;
    let bestD = 2.9;
    const { state } = useWorldStateRef.current;
    if (state && !boat) {
      for (const id of ALL_TERRITORY_IDS) {
        const s = ISLANDS[id];
        const d = Math.hypot(player.x - s.gate[0], player.z - s.gate[1]);
        if (d < bestD + 0.6) {
          bestD = d - 0.6;
          best = { kind: "palace", key: `${id}-palace`, territoryId: id, x: s.gate[0], z: s.gate[1] };
        }
        const ch = islandProps(id).chest;
        const dc = Math.hypot(player.x - ch.x, player.z - ch.z);
        if (dc < bestD && !useWorldStore.getState().rpg.chests.includes(ch.key)) {
          bestD = dc;
          best = { kind: "chest", key: ch.key, territoryId: id, x: ch.x, z: ch.z, gold: ch.gold };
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
        const y = groundHeight(best.x, best.z) + (best.kind === "chest" ? 1.6 : 2.7);
        marker.current.position.set(best.x, y + Math.sin(performance.now() / 250) * 0.12, best.z);
        marker.current.rotation.y += dt * 2;
      }
    }

    // Third-person camera
    const h = Math.sin(pitch) * dist;
    const back = Math.cos(pitch) * dist;
    camPos.current.set(player.x - fx * back, player.y + 1.6 + h, player.z - fz * back);
    const camGround = groundHeight(camPos.current.x, camPos.current.z);
    camPos.current.y = Math.max(camPos.current.y, camGround + 1.2, SEA_LEVEL + 1);
    camera.position.lerp(camPos.current, Math.min(1, dt * 7));
    lookAt.current.lerp(new THREE.Vector3(player.x, player.y + 1.5, player.z), Math.min(1, dt * 10));
    camera.lookAt(lookAt.current);
  });

  return (
    <>
      <group ref={group}>
        {onBoat && <Boat color={color} />}
        <group position={[0, onBoat ? 0.05 : 0, 0]}>
          <HeroModel look={look} motion={motion} scale={1.1} />
        </group>
      </group>
      <mesh ref={marker} visible={false}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshBasicMaterial color="#ffd166" />
      </mesh>
    </>
  );
}

/** Fires once a few frames have actually rendered (shaders compiled) */
function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3) onReady?.();
  });
  return null;
}

/** Lets the frame loop read the latest game state without re-subscribing */
const useWorldStateRef = { current: { state: null as GameState | null } };

/* ------------------------------------------------------------------ */
/* Lighting with day cycle                                             */
/* ------------------------------------------------------------------ */

function DayLight() {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const { scene } = useThree();
  const sunPos = useRef(new THREE.Vector3());
  const [skySun, setSkySun] = useState<[number, number, number]>([60, 40, 20]);
  const acc = useRef(0);

  useFrame((_, dt) => {
    const { dayElapsed, night } = useWorldStore.getState();
    const f = night ? 1 : dayElapsed / DAY_SECONDS; // 0 dawn → 1 dusk
    const ang = 0.25 + f * (Math.PI - 0.5);
    sunPos.current.set(Math.cos(ang) * 80, Math.sin(ang) * 70 + 6, 30);
    const dim = night ? 0.25 : 0.55 + Math.sin(ang) * 0.6;
    if (sun.current) {
      sun.current.position.set(player.x + sunPos.current.x * 0.4, sunPos.current.y * 0.5, player.z + 12);
      sun.current.target.position.set(player.x, 0, player.z);
      sun.current.target.updateMatrixWorld();
      sun.current.intensity = THREE.MathUtils.lerp(sun.current.intensity, 1.9 * dim, dt * 2);
      sun.current.color.setHSL(0.1, 0.8, f > 0.8 || f < 0.1 ? 0.68 : 0.9);
    }
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(hemi.current.intensity, night ? 0.35 : 0.9, dt * 2);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) fog.color.lerp(new THREE.Color(night ? "#16243d" : "#9fd8e6"), dt * 1.5);
    acc.current += dt;
    if (acc.current > 0.5) {
      acc.current = 0;
      setSkySun([sunPos.current.x, night ? -10 : sunPos.current.y, sunPos.current.z]);
    }
  });

  return (
    <>
      <Sky sunPosition={skySun} turbidity={6} rayleigh={1.4} mieCoefficient={0.006} mieDirectionalG={0.85} />
      <hemisphereLight ref={hemi} args={["#fff6dc", "#2f7d8f", 0.9]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={1.9}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
      />
    </>
  );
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
  useWorldStateRef.current.state = state;
  const color = CHARACTERS[heroId].color;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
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

  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 50, near: 0.1, far: 400, position: [player.x, 10, player.z + 12] }}>
      <fog attach="fog" args={["#9fd8e6", 70, 190]} />
      <DayLight />
      <Ocean />
      {ALL_TERRITORY_IDS.map((id) => (
        <Island key={id} id={id} state={state} />
      ))}
      <PlayerRig heroId={heroId} color={color} blocked={blocked} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
});
