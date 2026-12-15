import { CHARACTERS, type HeadwearStyle, type TerritoryId } from "@13k/engine";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

/** Stylized low-poly Nusantara Palm Tree */
export function LowPolyPalm({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]} rotation={[0, 0, 0.08]} castShadow>
        <cylinderGeometry args={[0.055, 0.09, 0.52, 6]} />
        <meshStandardMaterial color="#8b5a2b" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.03, 0.62, 0]} rotation={[0, 0, -0.06]} castShadow>
        <cylinderGeometry args={[0.04, 0.055, 0.35, 6]} />
        <meshStandardMaterial color="#9c6633" roughness={0.9} flatShading />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const angle = (i * Math.PI * 2) / 5;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.22, 0.82, Math.sin(angle) * 0.22]}
            rotation={[0.45 * Math.sin(angle), -angle, -0.45 * Math.cos(angle)]}
            castShadow
          >
            <coneGeometry args={[0.14, 0.48, 4]} />
            <meshStandardMaterial color="#4f9d3a" roughness={0.75} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

/** Low-poly faceted rocks */
export function LowPolyRock({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.18, 0]} />
      <meshStandardMaterial color="#8d99ae" roughness={0.9} flatShading />
    </mesh>
  );
}

/** Distinct Nusantara 3D Kingdom Architecture per territory */
export function KingdomArchitecture({
  territoryId,
  color,
  wallLevel,
  marketLevel,
  barracksLevel,
}: {
  territoryId: TerritoryId;
  color: string;
  wallLevel: number;
  marketLevel: number;
  barracksLevel: number;
}) {
  const isMinang = territoryId === "minang" || territoryId === "batak";
  const isBali = territoryId === "bali" || territoryId === "lombok";
  const isCandi = territoryId === "nusa" || territoryId === "merapi" || territoryId === "sunda";

  return (
    <group>
      {/* Main Palace / Landmark */}
      <group position={[-0.38, 0.28, -0.35]}>
        {isMinang ? (
          // Rumah Gadang with curved horn roofs!
          <group>
            <mesh position={[0, 0.16, 0]} castShadow>
              <boxGeometry args={[0.92, 0.32, 0.56]} />
              <meshStandardMaterial color="#7f4f24" roughness={0.8} flatShading />
            </mesh>
            <mesh position={[-0.32, 0.48, 0]} rotation={[0, 0, 0.28]} castShadow>
              <coneGeometry args={[0.3, 0.52, 4]} />
              <meshStandardMaterial color="#2b2d42" roughness={0.7} flatShading />
            </mesh>
            <mesh position={[0, 0.46, 0]} castShadow>
              <coneGeometry args={[0.32, 0.46, 4]} />
              <meshStandardMaterial color={color} roughness={0.6} flatShading />
            </mesh>
            <mesh position={[0.32, 0.48, 0]} rotation={[0, 0, -0.28]} castShadow>
              <coneGeometry args={[0.3, 0.52, 4]} />
              <meshStandardMaterial color="#2b2d42" roughness={0.7} flatShading />
            </mesh>
          </group>
        ) : isBali ? (
          // Pura Meru multi-tiered pagoda!
          <group>
            <mesh position={[0, 0.12, 0]} castShadow>
              <boxGeometry args={[0.84, 0.24, 0.84]} />
              <meshStandardMaterial color="#adb5bd" roughness={0.85} flatShading />
            </mesh>
            <mesh position={[0, 0.34, 0]} castShadow>
              <coneGeometry args={[0.58, 0.26, 4]} />
              <meshStandardMaterial color="#212529" roughness={0.75} flatShading />
            </mesh>
            <mesh position={[0, 0.56, 0]} castShadow>
              <coneGeometry args={[0.45, 0.24, 4]} />
              <meshStandardMaterial color="#2b2d42" roughness={0.75} flatShading />
            </mesh>
            <mesh position={[0, 0.78, 0]} castShadow>
              <coneGeometry args={[0.3, 0.28, 4]} />
              <meshStandardMaterial color="#f5b700" metalness={0.35} roughness={0.4} flatShading />
            </mesh>
          </group>
        ) : isCandi ? (
          // White Stone Majapahit Candi / Palace!
          <group>
            <mesh position={[0, 0.14, 0]} castShadow>
              <boxGeometry args={[0.9, 0.28, 0.9]} />
              <meshStandardMaterial color="#ece8df" roughness={0.8} flatShading />
            </mesh>
            <mesh position={[0, 0.38, 0]} castShadow>
              <boxGeometry args={[0.64, 0.24, 0.64]} />
              <meshStandardMaterial color="#e2dcd0" roughness={0.8} flatShading />
            </mesh>
            <mesh position={[0, 0.62, 0]} castShadow>
              <coneGeometry args={[0.44, 0.36, 4]} />
              <meshStandardMaterial color="#f4b942" metalness={0.3} roughness={0.45} flatShading />
            </mesh>
            {/* Red/Team Banner Flag */}
            <mesh position={[0.48, 0.42, 0.32]} castShadow>
              <cylinderGeometry args={[0.02, 0.02, 0.55, 5]} />
              <meshStandardMaterial color="#6e472b" />
            </mesh>
            <mesh position={[0.56, 0.58, 0.32]} castShadow>
              <boxGeometry args={[0.16, 0.22, 0.03]} />
              <meshStandardMaterial color={color} flatShading />
            </mesh>
          </group>
        ) : (
          // Traditional Nusantara Joglo & Royal Hall
          <group>
            <mesh position={[0, 0.18, 0]} castShadow>
              <boxGeometry args={[0.78, 0.34, 0.72]} />
              <meshStandardMaterial color="#9c6644" roughness={0.85} flatShading />
            </mesh>
            <mesh position={[0, 0.48, 0]} castShadow>
              <coneGeometry args={[0.64, 0.32, 4]} />
              <meshStandardMaterial color={color} roughness={0.6} flatShading />
            </mesh>
            <mesh position={[0, 0.72, 0]} castShadow>
              <coneGeometry args={[0.3, 0.24, 4]} />
              <meshStandardMaterial color="#f4b942" roughness={0.45} flatShading />
            </mesh>
          </group>
        )}
      </group>

      {/* Market Stall (striped red-white awning like Style 2!) */}
      {marketLevel > 0 && (
        <group position={[0.78, 0.28, -0.45]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.46, 0.28, 0.36]} />
            <meshStandardMaterial color="#b07d4f" roughness={0.85} flatShading />
          </mesh>
          <mesh position={[0, 0.34, 0]} rotation={[0.15, 0, 0]} castShadow>
            <boxGeometry args={[0.54, 0.09, 0.44]} />
            <meshStandardMaterial color="#e63946" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[0, 0.35, 0]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.2, 0.1, 0.45]} />
            <meshStandardMaterial color="#f8f9fa" roughness={0.7} flatShading />
          </mesh>
        </group>
      )}

      {/* Barracks Watchtower */}
      {barracksLevel > 0 && (
        <group position={[-0.95, 0.28, 0.32]}>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[0.26, 0.56, 0.26]} />
            <meshStandardMaterial color="#7f4f24" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <coneGeometry args={[0.26, 0.22, 4]} />
            <meshStandardMaterial color="#582f0e" roughness={0.85} flatShading />
          </mesh>
        </group>
      )}

      {/* Stone Fort Wall Ring */}
      {wallLevel > 0 && (
        <mesh position={[0, 0.36, 0]} castShadow>
          <cylinderGeometry args={[1.45, 1.48, 0.18 + wallLevel * 0.07, 6, 1, true]} />
          <meshStandardMaterial color="#a8a49c" roughness={0.9} flatShading side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

/** 3D Low-Poly Chibi Headwear */
function ChibiHeadwear({ style, color, accent }: { style: HeadwearStyle; color: string; accent: string }) {
  switch (style) {
    case "crown":
      return (
        <group position={[0, 0.22, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.2, 0.17, 0.14, 6]} />
            <meshStandardMaterial color={accent} metalness={0.45} roughness={0.3} flatShading />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <octahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial color="#e63946" flatShading />
          </mesh>
        </group>
      );
    case "suntiang":
      return (
        <mesh position={[0, 0.24, 0]} castShadow>
          <torusGeometry args={[0.2, 0.06, 5, 8, Math.PI]} />
          <meshStandardMaterial color={accent} metalness={0.4} roughness={0.3} flatShading />
        </mesh>
      );
    case "dayak":
    case "cendrawasih":
      return (
        <group position={[0, 0.22, 0]}>
          <mesh position={[-0.12, 0.08, 0]} rotation={[0, 0, 0.35]} castShadow>
            <coneGeometry args={[0.06, 0.26, 4]} />
            <meshStandardMaterial color={accent} flatShading />
          </mesh>
          <mesh position={[0, 0.12, 0]} castShadow>
            <coneGeometry args={[0.06, 0.3, 4]} />
            <meshStandardMaterial color="#fb8500" flatShading />
          </mesh>
          <mesh position={[0.12, 0.08, 0]} rotation={[0, 0, -0.35]} castShadow>
            <coneGeometry args={[0.06, 0.26, 4]} />
            <meshStandardMaterial color={accent} flatShading />
          </mesh>
        </group>
      );
    case "udeng":
    case "sorban":
      return (
        <mesh position={[0, 0.18, 0]} castShadow>
          <torusGeometry args={[0.19, 0.07, 5, 8]} />
          <meshStandardMaterial color="#f8f9fa" roughness={0.7} flatShading />
        </mesh>
      );
    default:
      return (
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.21, 0.13, 6]} />
          <meshStandardMaterial color={color} roughness={0.6} flatShading />
        </mesh>
      );
  }
}

/** Cute 3D Low-Poly Chibi King (Style 2!) */
export function ChibiKing3D({
  characterId,
  position,
}: {
  characterId: TerritoryId;
  position: [number, number, number];
}) {
  const c = CHARACTERS[characterId];
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = position[1] + Math.abs(Math.sin(clock.elapsedTime * 2.6 + position[0])) * 0.08;
      ref.current.rotation.y = Math.sin(clock.elapsedTime * 1.1) * 0.25;
    }
  });

  return (
    <group ref={ref} position={position}>
      {/* Gold base ring */}
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.31, 0.06, 8]} />
        <meshStandardMaterial color={c.accent} metalness={0.4} roughness={0.35} flatShading />
      </mesh>
      {/* Stubby royal robe */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.25, 0.38, 7]} />
        <meshStandardMaterial color={c.color} roughness={0.6} flatShading />
      </mesh>
      {/* Gold belt */}
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.21, 0.22, 0.07, 7]} />
        <meshStandardMaterial color={c.accent} metalness={0.4} roughness={0.3} flatShading />
      </mesh>
      {/* Big cute Chibi Head */}
      <group position={[0, 0.62, 0]}>
        <mesh castShadow>
          <icosahedronGeometry args={[0.22, 1]} />
          <meshStandardMaterial color={c.skin} roughness={0.7} flatShading />
        </mesh>
        {/* Cute eyes */}
        <mesh position={[-0.08, 0.02, 0.19]}>
          <sphereGeometry args={[0.032, 6, 6]} />
          <meshBasicMaterial color="#1a1a1a" />
        </mesh>
        <mesh position={[0.08, 0.02, 0.19]}>
          <sphereGeometry args={[0.032, 6, 6]} />
          <meshBasicMaterial color="#1a1a1a" />
        </mesh>
        {/* Rosy cheeks */}
        <mesh position={[-0.13, -0.04, 0.16]}>
          <sphereGeometry args={[0.025, 5, 5]} />
          <meshBasicMaterial color="#ff8fa3" />
        </mesh>
        <mesh position={[0.13, -0.04, 0.16]}>
          <sphereGeometry args={[0.025, 5, 5]} />
          <meshBasicMaterial color="#ff8fa3" />
        </mesh>
        <ChibiHeadwear style={c.headwear} color={c.color} accent={c.accent} />
      </group>
    </group>
  );
}

/** Cute 3D Low-Poly Hopping Pocong (straight out of Style 2 mockup!) */
export function ChibiPocong3D({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (ref.current) {
      const hop = Math.abs(Math.sin(clock.elapsedTime * 5.2 + position[0] * 2));
      ref.current.position.y = position[1] + hop * 0.38;
      // Cute squash and stretch!
      const stretch = 1 + (hop - 0.3) * 0.18;
      ref.current.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    }
  });

  return (
    <group ref={ref} position={position}>
      {/* White shrouded body */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <capsuleGeometry args={[0.16, 0.24, 4, 7]} />
        <meshStandardMaterial color="#f5f3ee" roughness={0.75} flatShading />
      </mesh>
      {/* Top knot bun */}
      <mesh position={[0, 0.58, 0]} castShadow>
        <coneGeometry args={[0.11, 0.18, 5]} />
        <meshStandardMaterial color="#e8e4dc" roughness={0.75} flatShading />
      </mesh>
      {/* Tie band */}
      <mesh position={[0, 0.49, 0]}>
        <torusGeometry args={[0.1, 0.025, 4, 7]} />
        <meshStandardMaterial color="#9e9788" flatShading />
      </mesh>
      {/* Cute eyes */}
      <mesh position={[-0.06, 0.35, 0.15]}>
        <sphereGeometry args={[0.028, 6, 6]} />
        <meshBasicMaterial color="#1a1a1a" />
      </mesh>
      <mesh position={[0.06, 0.35, 0.15]}>
        <sphereGeometry args={[0.028, 6, 6]} />
        <meshBasicMaterial color="#1a1a1a" />
      </mesh>
    </group>
  );
}

/** Cute 3D Low-Poly Warrior / Fire Archer / Illusionist */
export function ChibiTroop3D({
  position,
  variant,
  color = "#c1121f",
}: {
  position: [number, number, number];
  variant: "archer" | "fireArcher" | "illusionist" | "infantry";
  color?: string;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      if (variant === "illusionist") {
        ref.current.position.y = position[1] + 0.14 + Math.sin(clock.elapsedTime * 3.5) * 0.1;
      } else {
        ref.current.rotation.y = Math.sin(clock.elapsedTime * 1.8 + position[2]) * 0.3;
      }
    }
  });

  const bodyColor =
    variant === "illusionist" ? "#7209b7" : variant === "fireArcher" ? "#d62828" : color;

  return (
    <group ref={ref} position={position} scale={0.75}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 0.32, 6]} />
        <meshStandardMaterial color={bodyColor} roughness={0.65} flatShading />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <icosahedronGeometry args={[0.17, 1]} />
        <meshStandardMaterial color="#d49a6a" roughness={0.75} flatShading />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.06, 0.51, 0.15]}>
        <sphereGeometry args={[0.024, 5, 5]} />
        <meshBasicMaterial color="#111" />
      </mesh>
      <mesh position={[0.06, 0.51, 0.15]}>
        <sphereGeometry args={[0.024, 5, 5]} />
        <meshBasicMaterial color="#111" />
      </mesh>
      {/* Helmet / Hat */}
      <mesh position={[0, 0.64, 0]} castShadow>
        <coneGeometry args={[0.2, 0.18, 6]} />
        <meshStandardMaterial color={variant === "illusionist" ? "#3c096c" : "#f4b942"} flatShading />
      </mesh>
      {/* Fire Arrow / Purple Orb */}
      {variant === "fireArcher" && (
        <mesh position={[0.24, 0.38, 0.12]}>
          <octahedronGeometry args={[0.09, 0]} />
          <meshBasicMaterial color="#ff6d00" />
        </mesh>
      )}
      {variant === "illusionist" && (
        <group position={[0.26, 0.48, 0.1]}>
          <mesh>
            <octahedronGeometry args={[0.11, 0]} />
            <meshBasicMaterial color="#c77dff" />
          </mesh>
          <pointLight color="#9b5de5" intensity={2.2} distance={3} />
        </group>
      )}
    </group>
  );
}
