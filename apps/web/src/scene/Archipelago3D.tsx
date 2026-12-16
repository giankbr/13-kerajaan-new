import {
  ALL_TERRITORY_IDS,
  totalTroops,
  type GameState,
  type TerritoryId,
} from "@13k/engine";
import { Html, Line, OrbitControls, Sparkles } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  ChibiKing3D,
  ChibiPocong3D,
  ChibiTroop3D,
  KingdomArchitecture,
  LowPolyPalm,
  LowPolyRock,
} from "./ChibiModels";

export const ISLAND_POSITIONS: Record<TerritoryId, [number, number, number]> = {
  batak: [-9.2, 0, -4.8],
  minang: [-9.6, 0, -0.8],
  merapi: [-5.0, 0, -1.4],
  nusa: [-4.8, 0, 2.5],
  sunda: [-2.0, 0, 5.2],
  madura: [0.6, 0, 2.2],
  bali: [1.6, 0, 5.6],
  lombok: [4.8, 0, 4.0],
  sumba: [5.2, 0, 7.4],
  dayak: [-0.8, 0, -4.4],
  bugis: [4.2, 0, -1.5],
  maluku: [8.4, 0, 1.8],
  papua: [12.0, 0, 0.8],
};

interface AttackFx {
  fromId: TerritoryId;
  toId: TerritoryId;
  id: number;
}

import type { IslandPopup } from "../store/gameStore";

interface Props {
  state: GameState;
  selected: TerritoryId | null;
  attackFrom: TerritoryId | null;
  capturedFlash: TerritoryId | null;
  attackFx: AttackFx | null;
  islandPopup: IslandPopup | null;
  onSelect: (id: TerritoryId) => void;
}

/** Bright Low-Poly Faceted Turquoise Ocean (Style 2!) */
function FacetedOcean() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(110, 110, 38, 38);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = Math.sin(x * 0.45) * 0.16 + Math.cos(z * 0.5) * 0.16;
      pos.setY(i, y);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = -0.52 + Math.sin(clock.elapsedTime * 1.1) * 0.06;
    }
  });

  return (
    <mesh ref={ref} geometry={geo} position={[0, -0.52, 0]} receiveShadow>
      <meshStandardMaterial
        color="#2ab7ca"
        roughness={0.35}
        metalness={0.12}
        flatShading
      />
    </mesh>
  );
}

function AttackProjectile({ fx }: { fx: AttackFx }) {
  const from = ISLAND_POSITIONS[fx.fromId];
  const to = ISLAND_POSITIONS[fx.toId];
  const ref = useRef<THREE.Group>(null);
  const progress = useRef(0);

  useFrame((_, delta) => {
    progress.current = Math.min(1, progress.current + delta * 1.35);
    const t = progress.current;
    if (ref.current) {
      const x = THREE.MathUtils.lerp(from[0], to[0], t);
      const z = THREE.MathUtils.lerp(from[2], to[2], t);
      const y = 1.1 + Math.sin(t * Math.PI) * 3.8;
      ref.current.position.set(x, y, z);
      ref.current.scale.setScalar(t < 0.92 ? 1.1 : 2.6);
    }
  });

  return (
    <group ref={ref} position={[from[0], 1.1, from[2]]}>
      <mesh>
        <dodecahedronGeometry args={[0.26, 0]} />
        <meshBasicMaterial color="#ff6d00" />
      </mesh>
      <pointLight color="#ff5400" intensity={7} distance={7} />
    </group>
  );
}

function HexIsland({
  id,
  state,
  isSelected,
  isFrom,
  isTarget,
  isFlashing,
  onSelect,
}: {
  id: TerritoryId;
  state: GameState;
  isSelected: boolean;
  isFrom: boolean;
  isTarget: boolean;
  isFlashing: boolean;
  onSelect: (id: TerritoryId) => void;
}) {
  const t = state.territories[id];
  const owner = t.ownerId ? state.players.find((p) => p.id === t.ownerId) : null;
  const pos = ISLAND_POSITIONS[id];
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      const targetY = isSelected || isFrom ? 0.34 : hovered ? 0.18 : 0;
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY,
        0.14,
      );
    }
  });

  const teamColor = owner?.color ?? "#5c6f7e";
  const troops = totalTroops(t.army);

  return (
    <group
      ref={groupRef}
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "default";
      }}
    >
      {/* Thick Sandy Hex Base (Style 2!) */}
      <mesh position={[0, -0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.76, 1.9, 0.72, 6]} />
        <meshStandardMaterial color="#d9b97e" roughness={0.85} flatShading />
      </mesh>

      {/* Vibrant Tropical Grass Hex Top */}
      <mesh position={[0, 0.22, 0]} receiveShadow>
        <cylinderGeometry args={[1.56, 1.66, 0.14, 6]} />
        <meshStandardMaterial
          color={isFlashing ? "#ffe066" : owner ? "#76c043" : "#6ea862"}
          roughness={0.8}
          flatShading
        />
      </mesh>

      {/* Selection / Attack Target Glow Ring */}
      {(isSelected || isFrom || isTarget || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.31, 0]}>
          <ringGeometry args={[1.64, 1.92, 6]} />
          <meshBasicMaterial
            color={isTarget ? "#ef4444" : isFrom ? "#ff9f1c" : "#ffe066"}
            transparent
            opacity={0.95}
          />
        </mesh>
      )}

      {/* Distinct Nusantara Kingdom Architecture */}
      <KingdomArchitecture
        territoryId={id}
        color={teamColor}
        wallLevel={t.buildings.wall}
        marketLevel={t.buildings.market}
        barracksLevel={t.buildings.barracks}
      />

      {/* Low-Poly Palms & Rocks */}
      <LowPolyPalm position={[-1.08, 0.28, 0.45]} scale={0.92} />
      <LowPolyPalm position={[1.05, 0.28, 0.52]} scale={0.8} />
      <LowPolyRock position={[0.92, 0.32, 0.15]} scale={0.75} />

      {/* 3D Low-Poly Chibi King */}
      {owner && (
        <ChibiKing3D characterId={owner.characterId} position={[0.42, 0.29, 0.38]} />
      )}

      {/* Cute 3D Hopping Pocong! */}
      {t.army.pocong > 0 && <ChibiPocong3D position={[-0.65, 0.3, 0.78]} />}

      {/* 3D Chibi Illusionist */}
      {t.army.illusionist > 0 && (
        <ChibiTroop3D position={[0.9, 0.29, -0.05]} variant="illusionist" />
      )}

      {/* 3D Chibi Fire Archer or Guard */}
      {t.army.fireArcher > 0 ? (
        <ChibiTroop3D position={[-0.1, 0.29, 0.85]} variant="fireArcher" color={teamColor} />
      ) : troops > 0 ? (
        <ChibiTroop3D position={[-0.1, 0.29, 0.85]} variant="infantry" color={teamColor} />
      ) : null}

      {/* Crisp Style-2 Shield Nameplate */}
      <Html
        position={[0, 1.7, 0]}
        center
        distanceFactor={16}
        zIndexRange={[1, 10]}
        style={{ pointerEvents: "none" }}
      >
        <div
          className="flex items-center gap-1.5 rounded-sm border-2 px-2 py-0.5 text-[11px] font-bold tracking-wide whitespace-nowrap uppercase shadow-lg"
          style={{
            background: "rgba(13, 33, 46, 0.92)",
            borderColor: isSelected ? "#ffe066" : teamColor,
            color: "#f8f4e6",
          }}
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs"
            style={{ background: teamColor }}
          />
          <span>{t.name}</span>
          <span className="rounded-xs bg-gold/25 px-1 text-gold-bright">{troops}</span>
        </div>
      </Html>
    </group>
  );
}

function SeaRoutes({ state }: { state: GameState }) {
  const pairs = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<[TerritoryId, TerritoryId]> = [];
    for (const id of ALL_TERRITORY_IDS) {
      for (const n of state.territories[id].neighbors) {
        const key = [id, n].sort().join("-");
        if (!seen.has(key)) {
          seen.add(key);
          out.push([id, n]);
        }
      }
    }
    return out;
  }, [state.territories]);

  return (
    <>
      {pairs.map(([a, b]) => {
        const pa = ISLAND_POSITIONS[a];
        const pb = ISLAND_POSITIONS[b];
        return (
          <Line
            key={`${a}-${b}`}
            points={[
              [pa[0], -0.25, pa[2]],
              [(pa[0] + pb[0]) / 2, -0.15, (pa[2] + pb[2]) / 2],
              [pb[0], -0.25, pb[2]],
            ]}
            color="#fff3b0"
            lineWidth={1.6}
            dashed
            dashSize={0.4}
            gapSize={0.28}
            transparent
            opacity={0.65}
          />
        );
      })}
    </>
  );
}

export function Archipelago3D({
  state,
  selected,
  attackFrom,
  capturedFlash,
  attackFx,
  islandPopup,
  onSelect,
}: Props) {
  const neighbors =
    attackFrom != null ? state.territories[attackFrom].neighbors : [];

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        camera={{ position: [0, 13.5, 15.5], fov: 40 }}
        dpr={[1, 2]}
      >
        {/* Bright tropical sky & sea horizon (Style 2!) */}
        <color attach="background" args={["#1f8fa8"]} />
        <fog attach="fog" args={["#1f8fa8", 24, 56]} />

        <ambientLight intensity={0.7} color="#ffffff" />
        <hemisphereLight args={["#fff8d6", "#1a759f", 0.75]} />
        <directionalLight
          position={[14, 22, 12]}
          intensity={1.55}
          color="#fff4d2"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
        />

        <Sparkles
          count={30}
          scale={[26, 3, 16]}
          position={[0, 1.4, 0]}
          size={2}
          speed={0.25}
          color="#fff3b0"
          opacity={0.45}
        />

        <FacetedOcean />
        <SeaRoutes state={state} />

        {ALL_TERRITORY_IDS.map((id) => (
          <HexIsland
            key={id}
            id={id}
            state={state}
            isSelected={selected === id}
            isFrom={attackFrom === id}
            isTarget={attackFrom != null && neighbors.includes(id)}
            isFlashing={capturedFlash === id}
            onSelect={onSelect}
          />
        ))}

        {attackFx && <AttackProjectile key={attackFx.id} fx={attackFx} />}

        {islandPopup && (
          <Html
            position={[
              ISLAND_POSITIONS[islandPopup.territoryId][0],
              2.6,
              ISLAND_POSITIONS[islandPopup.territoryId][2],
            ]}
            center
            zIndexRange={[12, 18]}
            style={{ pointerEvents: "none" }}
          >
            <div className="anim-fade-up rounded-sm border border-gold bg-ink/95 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-gold-bright shadow-xl">
              {islandPopup.text}
            </div>
          </Html>
        )}

        <OrbitControls
          enableDamping
          dampingFactor={0.08}
          minDistance={8}
          maxDistance={32}
          maxPolarAngle={Math.PI / 2.35}
          minPolarAngle={0.38}
          target={[0.4, 0, 2.4]}
        />
      </Canvas>
    </div>
  );
}
