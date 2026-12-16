import type { TerritoryId } from "@13k/engine";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { KingdomArchitecture } from "../scene/ChibiModels";
import { Toon } from "./HeroModel";
import { BIOMES, groundHeight, ISLANDS, SEA_LEVEL, type Dock, type PropSpot } from "./worldLayout";

/** Shared flame/lantern glow, brightened at night by the day cycle */
export const flameMaterial = new THREE.MeshStandardMaterial({
  color: "#ffd27a",
  emissive: "#ff9a2a",
  emissiveIntensity: 0.6,
  flatShading: true,
});

function Obor({ x, z }: { x: number; z: number }) {
  const flame = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flame.current) {
      const t = clock.elapsedTime * 9 + x * 3;
      flame.current.scale.set(1 + Math.sin(t) * 0.12, 1 + Math.sin(t * 1.7) * 0.22, 1 + Math.cos(t) * 0.12);
    }
  });
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 1.8, 5]} />
        <meshStandardMaterial color="#9a7a3c" flatShading />
      </mesh>
      <mesh position={[0, 1.85, 0]}>
        <cylinderGeometry args={[0.12, 0.08, 0.16, 6]} />
        <meshStandardMaterial color="#3a2a1a" flatShading />
      </mesh>
      <mesh ref={flame} position={[0, 2.08, 0]} material={flameMaterial}>
        <coneGeometry args={[0.12, 0.36, 5]} />
      </mesh>
    </group>
  );
}

const BRICK = "#a5492e";
const BRICK_DARK = "#7e3520";
const STONE = "#d6c6a4";
const WOOD = "#7b5232";

function Std({ color, rough = 0.85 }: { color: string; rough?: number }) {
  return <meshStandardMaterial color={color} flatShading roughness={rough} />;
}

/* ------------------------------------------------------------------ */
/* Palace complex                                                      */
/* ------------------------------------------------------------------ */

/** Split temple gate — the iconic Nusantara entrance */
export function CandiBentar({ x, z, y }: { x: number; z: number; y: number }) {
  const tiers = [
    [1.6, 0.9, 1.3],
    [1.35, 0.75, 1.1],
    [1.1, 0.7, 0.9],
    [0.85, 0.6, 0.7],
    [0.6, 0.55, 0.5],
  ];
  return (
    <group position={[x, y, z]}>
      {[-1, 1].map((side) => {
        let yy = 0;
        return (
          <group key={side}>
            {tiers.map(([w, h, d], i) => {
              const cy = yy + h / 2;
              yy += h;
              return (
                <group key={i}>
                  <mesh position={[side * (1.05 + w / 2), cy, 0]} castShadow receiveShadow>
                    <boxGeometry args={[w, h, d]} />
                    <Std color={i % 2 ? BRICK_DARK : BRICK} />
                  </mesh>
                  <mesh position={[side * (1.05 + w / 2), yy - 0.04, 0]}>
                    <boxGeometry args={[w + 0.08, 0.08, d + 0.08]} />
                    <Std color={STONE} />
                  </mesh>
                </group>
              );
            })}
            <mesh position={[side * 1.35, yy + 0.3, 0]} castShadow>
              <coneGeometry args={[0.28, 0.6, 4]} />
              <Std color={STONE} />
            </mesh>
          </group>
        );
      })}
      <Obor x={-3.4} z={1.1} />
      <Obor x={3.4} z={1.1} />
      {/* steps through the gate */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.06 + i * 0.12, 0.6 - i * 0.35]} receiveShadow>
          <boxGeometry args={[2.1, 0.12, 0.6]} />
          <Std color={STONE} />
        </mesh>
      ))}
    </group>
  );
}

export function PalaceComplex({
  id,
  color,
  market,
  barracks,
  wall,
}: {
  id: TerritoryId;
  color: string;
  market: number;
  barracks: number;
  wall: number;
}) {
  const s = ISLANDS[id];
  const [px, pz] = s.palace;
  const base = 0.85;
  const S = 3.6;
  return (
    <group>
      {/* Stepped batur platform */}
      <mesh position={[px, base + 0.25, pz]} castShadow receiveShadow>
        <boxGeometry args={[8.4, 0.5, 6.6]} />
        <Std color={STONE} />
      </mesh>
      <mesh position={[px, base + 0.7, pz - 0.2]} castShadow receiveShadow>
        <boxGeometry args={[6.8, 0.4, 5.2]} />
        <Std color="#c4b18c" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[px, base + 0.15 + i * 0.3, pz + 3.6 - i * 0.35]} receiveShadow>
          <boxGeometry args={[2.6, 0.3, 0.6]} />
          <Std color={STONE} />
        </mesh>
      ))}
      {/* Main hall (regional style) */}
      <group position={[px + 0.38 * S, base + 0.9 - 0.28 * S, pz + 0.35 * S - 0.4]} scale={S}>
        <KingdomArchitecture territoryId={id} color={color} wallLevel={0} marketLevel={0} barracksLevel={0} />
      </group>
      {/* Side pavilions (bale) */}
      {[-1, 1].map((side) => (
        <group key={side} position={[px + side * 3.6, base + 0.5, pz + 1.6]}>
          {[-0.5, 0.5].flatMap((dx) =>
            [-0.5, 0.5].map((dz) => (
              <mesh key={`${dx}${dz}`} position={[dx, 0.55, dz]} castShadow>
                <cylinderGeometry args={[0.06, 0.06, 1.1, 5]} />
                <Std color={WOOD} />
              </mesh>
            )),
          )}
          <mesh position={[0, 1.35, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[1.05, 0.7, 4]} />
            <Std color="#3a2a22" />
          </mesh>
          <mesh position={[0, 1.75, 0]}>
            <octahedronGeometry args={[0.12, 0]} />
            <Std color={color} />
          </mesh>
        </group>
      ))}
      {/* Market & barracks grow with upgrades */}
      {market > 0 && (
        <group position={[px + 5.4, base, pz + 3.4]}>
          <MarketStall color={color} />
          {market > 1 && (
            <group position={[1.6, 0, 0.8]}>
              <MarketStall color="#e9c46a" />
            </group>
          )}
        </group>
      )}
      {barracks > 0 && (
        <group position={[px - 5.6, base, pz + 2.6]}>
          <mesh position={[0, 1.1, 0]} castShadow>
            <boxGeometry args={[0.9, 2.2, 0.9]} />
            <Std color={WOOD} />
          </mesh>
          <mesh position={[0, 2.55, 0]} castShadow>
            <coneGeometry args={[0.95, 0.8, 4]} />
            <Std color="#4a2e1c" />
          </mesh>
          <mesh position={[0.1, 2.9 + barracks * 0.1, 0]}>
            <boxGeometry args={[0.5, 0.35, 0.03]} />
            <Std color={color} />
          </mesh>
        </group>
      )}
      {/* Fortification ring */}
      {wall > 0 && (
        <mesh position={[px, base + 0.3, pz + 1]}>
          <torusGeometry args={[7.4, 0.2 + wall * 0.1, 4, 28, Math.PI * 1.65]} />
          <Std color="#9d968c" />
        </mesh>
      )}
    </group>
  );
}

export function MarketStall({ color }: { color: string }) {
  return (
    <group>
      {[-0.55, 0.55].flatMap((dx) =>
        [-0.4, 0.4].map((dz) => (
          <mesh key={`${dx}${dz}`} position={[dx, 0.5, dz]}>
            <cylinderGeometry args={[0.04, 0.04, 1, 4]} />
            <Std color={WOOD} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.45, 0.1]} castShadow>
        <boxGeometry args={[1.2, 0.12, 0.8]} />
        <Std color="#b07d4f" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.35 + i * 0.35, 0.58, 0.1]}>
          <sphereGeometry args={[0.12, 6, 4]} />
          <Std color={["#e76f51", "#e9c46a", "#8ab17d"][i]} />
        </mesh>
      ))}
      <mesh position={[0, 1.05, 0]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[1.35, 0.06, 1.0]} />
        <Std color={color} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Houses by region                                                    */
/* ------------------------------------------------------------------ */

export function House({ spot, id, color }: { spot: PropSpot; id: TerritoryId; color: string }) {
  const style = id === "minang" ? "gadang" : id === "batak" || id === "bugis" ? "saddle" : "hip";
  const thatch = style === "hip" ? "#a8803f" : "#3b2f2a";
  return (
    <group position={[spot.x, spot.y, spot.z]} rotation={[0, spot.rot, 0]}>
      {[-0.75, 0.75].flatMap((sx) =>
        [-0.55, 0.55].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx, 0.3, sz]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.6, 5]} />
            <Std color="#5a3a22" />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.8, 1.45]} />
        <Std color="#b98b5a" />
      </mesh>
      <mesh position={[0, 0.85, 0.73]}>
        <planeGeometry args={[0.42, 0.6]} />
        <Std color="#4a2e1a" />
      </mesh>
      {/* ladder */}
      <mesh position={[0, 0.3, 0.95]} rotation={[0.5, 0, 0]}>
        <boxGeometry args={[0.4, 0.7, 0.05]} />
        <Std color={WOOD} />
      </mesh>
      {style === "hip" && (
        <mesh position={[0, 1.75, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.8]} castShadow>
          <coneGeometry args={[1.65, 1.0, 4]} />
          <Std color={thatch} />
        </mesh>
      )}
      {style === "saddle" && (
        <group position={[0, 1.4, 0]}>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[0, 0.45, sd * 0.42]} rotation={[sd * 0.85, 0, 0]} castShadow>
              <boxGeometry args={[2.5, 0.08, 1.2]} />
              <Std color={thatch} />
            </mesh>
          ))}
          {[-1, 1].map((sd) => (
            <mesh key={`g${sd}`} position={[sd * 1.15, 0.55, 0]} rotation={[0, 0, sd * -0.35]}>
              <coneGeometry args={[0.35, 0.9, 3]} />
              <Std color={BRICK} />
            </mesh>
          ))}
        </group>
      )}
      {style === "gadang" && (
        <group position={[0, 1.45, 0]}>
          <mesh rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.8]} castShadow>
            <coneGeometry args={[1.5, 0.8, 4]} />
            <Std color={thatch} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 1.05, 0.45, 0]} rotation={[0, 0, sd * -0.55]} castShadow>
              <coneGeometry args={[0.3, 1.4, 4]} />
              <Std color={thatch} />
            </mesh>
          ))}
        </group>
      )}
      {/* kingdom pennant */}
      <mesh position={[0.95, 2.1, 0]}>
        <boxGeometry args={[0.04, 0.9, 0.04]} />
        <Std color={WOOD} />
      </mesh>
      <mesh position={[1.15, 2.4, 0]}>
        <boxGeometry args={[0.4, 0.22, 0.02]} />
        <Std color={color} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Dock & boats                                                        */
/* ------------------------------------------------------------------ */

export function Jukung({ color, scale = 1 }: { color: string; scale?: number }) {
  const sail = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, -1.1);
    sh.lineTo(1.3, -1.0);
    sh.lineTo(0, 1.2);
    sh.closePath();
    return sh;
  }, []);
  return (
    <group scale={scale} position={[0, -0.15, 0]}>
      <mesh position={[0, 0.15, 0]} scale={[0.55, 0.4, 2.2]} castShadow>
        <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <Toon color="#8a4b24" />
      </mesh>
      <mesh position={[0, 0.17, 0]}>
        <boxGeometry args={[1.02, 0.06, 3.7]} />
        <Toon color={color} />
      </mesh>
      {/* curved prow & stern */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0, 0.45, sd * 2.0]} rotation={[sd * -0.6, 0, 0]}>
          <coneGeometry args={[0.12, 0.8, 4]} />
          <Toon color="#f4efe2" />
        </mesh>
      ))}
      {[-1.45, 1.45].map((x) => (
        <mesh key={x} position={[x, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 3.2, 6]} />
          <Toon color="#e8dcc0" />
        </mesh>
      ))}
      {[-0.8, 0.8].map((z) => (
        <mesh key={z} position={[0, 0.32, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 2.95, 5]} />
          <Toon color="#6b4423" />
        </mesh>
      ))}
      <mesh position={[0, 1.7, -0.5]}>
        <cylinderGeometry args={[0.04, 0.05, 3, 5]} />
        <Toon color="#6b4423" />
      </mesh>
      <mesh position={[0, 1.9, -0.15]} rotation={[0, Math.PI / 2, 0]}>
        <shapeGeometry args={[sail]} />
        <meshToonMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function DockPier({ dock, color }: { dock: Dock; color: string }) {
  const len = Math.hypot(dock.endX - dock.x, dock.endZ - dock.z) + 1.5;
  const midX = (dock.x + dock.endX) / 2;
  const midZ = (dock.z + dock.endZ) / 2;
  const boat = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (boat.current) {
      boat.current.position.y = SEA_LEVEL + 0.12 + Math.sin(clock.elapsedTime * 1.3 + dock.x) * 0.06;
      boat.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + dock.z) * 0.04;
    }
  });
  return (
    <group>
      <group position={[midX, 0.18, midZ]} rotation={[0, dock.rot, 0]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[1.7, 0.14, len]} />
          <Std color="#9c7148" />
        </mesh>
        {Array.from({ length: Math.ceil(len / 1.4) + 1 }, (_, i) => -len / 2 + i * 1.4).map((zz) =>
          [-0.75, 0.75].map((xx) => (
            <mesh key={`${zz}${xx}`} position={[xx, -0.6, zz]}>
              <cylinderGeometry args={[0.08, 0.08, 1.4, 5]} />
              <Std color="#5a3a22" />
            </mesh>
          )),
        )}
        {/* lantern post */}
        <mesh position={[0.75, 0.75, len / 2 - 0.3]}>
          <cylinderGeometry args={[0.05, 0.05, 1.5, 5]} />
          <Std color="#5a3a22" />
        </mesh>
        <mesh position={[0.75, 1.55, len / 2 - 0.3]} material={flameMaterial}>
          <boxGeometry args={[0.22, 0.28, 0.22]} />
        </mesh>
      </group>
      <group ref={boat} position={[dock.endX + Math.cos(dock.rot) * 1.8, SEA_LEVEL, dock.endZ - Math.sin(dock.rot) * 1.8]} rotation={[0, dock.rot, 0]}>
        <Jukung color={color} scale={0.8} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Volcano                                                             */
/* ------------------------------------------------------------------ */

export function VolcanoFx({ id }: { id: TerritoryId }) {
  const s = ISLANDS[id];
  const [fx, fz] = s.feature;
  const top = groundHeight(fx, fz);
  const puffs = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = puffs.current;
    if (!g) return;
    g.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.18 + i / g.children.length) % 1;
      c.position.set(Math.sin(i * 2.3) * 0.4 + t * 1.6, t * 7, Math.cos(i * 1.7) * 0.4);
      c.scale.setScalar(0.5 + t * 2.4);
      const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
      m.opacity = 0.8 * (1 - t) * Math.min(1, t * 6);
    });
  });
  if (!BIOMES[id].features.includes("volcano")) return null;
  return (
    <group position={[fx, top, fz]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.25, 0]}>
        <circleGeometry args={[0.9, 10]} />
        <meshStandardMaterial color="#ff6a1a" emissive="#ff4d00" emissiveIntensity={2.2} />
      </mesh>
      <group ref={puffs} position={[0, 1, 0]}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i}>
            <icosahedronGeometry args={[0.6, 0]} />
            <meshStandardMaterial color="#5e5650" transparent depthWrite={false} flatShading roughness={1} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
