import { CHARACTERS, type HeadwearStyle, type TerritoryId } from "@13k/engine";
import { Outlines } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";

/* ------------------------------------------------------------------ */
/* Toon shading                                                        */
/* ------------------------------------------------------------------ */

let gradientCache: THREE.DataTexture | null = null;
/** 3-band ramp: shadow / mid / lit. Gives the cel-shaded look. */
function toonGradient(): THREE.DataTexture {
  if (gradientCache) return gradientCache;
  const data = new Uint8Array([95, 95, 95, 255, 160, 160, 160, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  gradientCache = tex;
  return tex;
}

export function Toon({ color, emissive }: { color: string; emissive?: string }) {
  return (
    <meshToonMaterial
      color={color}
      gradientMap={toonGradient()}
      emissive={emissive ?? "#000000"}
      emissiveIntensity={emissive ? 0.6 : 0}
    />
  );
}

const INK = "#1d140c";

function Part({
  children,
  color,
  outline = false,
  ...props
}: {
  children: ReactNode;
  color: string;
  outline?: boolean;
} & ThreeElements["mesh"]) {
  return (
    <mesh castShadow {...props}>
      {children}
      <Toon color={color} />
      {outline && <Outlines thickness={0.045} color={INK} />}
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Looks                                                               */
/* ------------------------------------------------------------------ */

export interface HeroLook {
  skin: string;
  /** Baju / top */
  outfit: string;
  /** Gold trims, armbands, belt */
  accent: string;
  /** Kain / sarong */
  sarong: string;
  /** Batik band on the sarong */
  sarongBand: string;
  hair: string;
  headwear: HeadwearStyle | "none" | "caping" | "helmet" | "hijab";
  gender: "m" | "f";
  cape?: string;
  /** Weapon in right hand */
  weapon?: "keris" | "spear" | "bow" | "staff" | "none";
  /** Bare-chested fighter style (shows skin on torso) */
  bareChest?: boolean;
  /** Celana under the kain; defaults to skin (bare shins) */
  pants?: string;
}

export function kingLook(id: TerritoryId): HeroLook {
  const c = CHARACTERS[id];
  return {
    skin: c.skin,
    outfit: c.color,
    accent: "#e8c15a",
    // Dark batik kain with the kingdom colour as its motif band
    sarong: "#2e1f17",
    sarongBand: c.accent === c.color ? "#7a2e1f" : c.accent,
    hair: "#1a120c",
    headwear: c.headwear,
    gender: c.gender,
    cape: shade(c.color, -0.5),
    weapon: "keris",
    pants: "#1f1a24",
  };
}

/** Darken (neg) or lighten (pos) a hex color */
export function shade(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, THREE.MathUtils.clamp(hsl.l + amount * hsl.l, 0.04, 0.95));
  return `#${c.getHexString()}`;
}

/* ------------------------------------------------------------------ */
/* Headwear                                                            */
/* ------------------------------------------------------------------ */

function Headwear({ look }: { look: HeroLook }) {
  const { headwear: style, outfit, accent } = look;
  const gold = accent;
  switch (style) {
    case "crown":
      return (
        <group position={[0, 0.15, 0]}>
          <Part color={gold} outline>
            <cylinderGeometry args={[0.2, 0.19, 0.12, 10, 1, true]} />
          </Part>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2;
            const tall = i % 2 === 0 ? 0.16 : 0.1;
            return (
              <Part key={i} color={gold} position={[Math.sin(a) * 0.19, 0.06 + tall / 2, Math.cos(a) * 0.19]}>
                <coneGeometry args={[0.035, tall, 4]} />
              </Part>
            );
          })}
          <Part color="#d62839" position={[0, 0.02, 0.2]}>
            <octahedronGeometry args={[0.035, 0]} />
          </Part>
        </group>
      );
    case "suntiang":
      return (
        <group position={[0, 0.12, -0.02]}>
          {Array.from({ length: 9 }, (_, i) => {
            const a = -1.1 + (i / 8) * 2.2;
            return (
              <Part
                key={i}
                color={gold}
                position={[Math.sin(a) * 0.2, 0.12 + Math.cos(a) * 0.1, 0.02]}
                rotation={[0, 0, -a]}
              >
                <boxGeometry args={[0.035, 0.28, 0.02]} />
              </Part>
            );
          })}
          <Part color={gold} outline position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.025, 6, 16]} />
          </Part>
        </group>
      );
    case "dayak":
    case "cendrawasih": {
      const plume = style === "cendrawasih" ? "#ffb703" : "#f1faee";
      const tip = style === "cendrawasih" ? "#fb5607" : "#1d3557";
      return (
        <group position={[0, 0.1, 0]}>
          <Part color={outfit} outline rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.04, 6, 14]} />
          </Part>
          {[-0.5, -0.25, 0, 0.25, 0.5].map((a, i) => (
            <group key={i} position={[Math.sin(a) * 0.12, 0.05, -0.08]} rotation={[-0.35, 0, -a * 0.9]}>
              <Part color={plume} position={[0, 0.2, 0]}>
                <coneGeometry args={[0.04, 0.42, 4]} />
              </Part>
              <Part color={tip} position={[0, 0.42, 0]}>
                <coneGeometry args={[0.025, 0.08, 4]} />
              </Part>
            </group>
          ))}
        </group>
      );
    }
    case "sorban":
      return (
        <group position={[0, 0.1, 0]}>
          <Part color="#f4efe2" outline scale={[1, 0.75, 1]}>
            <sphereGeometry args={[0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </Part>
          <Part color={outfit} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.2, 0.035, 6, 14]} />
          </Part>
        </group>
      );
    case "blangkon":
    case "odheng":
    case "sortali":
      return (
        <group position={[0, 0.08, 0]}>
          <Part color={style === "blangkon" ? "#4a2c1a" : outfit} outline scale={[1, 0.62, 1]}>
            <sphereGeometry args={[0.215, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </Part>
          {/* mondolan knot at the back */}
          <Part color={shade(style === "blangkon" ? "#4a2c1a" : outfit, -0.3)} position={[0, 0.02, -0.2]}>
            <sphereGeometry args={[0.07, 8, 6]} />
          </Part>
          <Part color={gold} position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.212, 0.012, 4, 18]} />
          </Part>
        </group>
      );
    case "caping":
      return (
        <Part color="#d9b36b" outline position={[0, 0.16, 0]}>
          <coneGeometry args={[0.42, 0.2, 12]} />
        </Part>
      );
    case "helmet":
      return (
        <group position={[0, 0.08, 0]}>
          <Part color="#9aa1a8" outline scale={[1, 0.8, 1]}>
            <sphereGeometry args={[0.215, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </Part>
          <Part color={outfit} position={[0, 0.2, 0]}>
            <coneGeometry args={[0.04, 0.16, 5]} />
          </Part>
        </group>
      );
    case "hijab":
      return (
        <Part color={outfit} outline position={[0, -0.03, -0.01]} scale={[1.08, 1.15, 1.08]}>
          <sphereGeometry args={[0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.72]} />
        </Part>
      );
    case "none":
      return null;
    default: {
      // iket, udeng, sapuk, siga, passapu: folded cloth headband with a front peak
      return (
        <group position={[0, 0.07, 0]}>
          <Part color={outfit} outline rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1.4]}>
            <torusGeometry args={[0.19, 0.045, 6, 16]} />
          </Part>
          <Part color={outfit} position={[0, 0.08, 0.13]} rotation={[0.35, 0, 0]}>
            <coneGeometry args={[0.07, 0.16, 4]} />
          </Part>
          <Part color={shade(outfit, -0.35)} position={[0, 0.03, -0.01]} scale={[1, 0.5, 1]}>
            <sphereGeometry args={[0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </Part>
        </group>
      );
    }
  }
}

/* ------------------------------------------------------------------ */
/* Weapons                                                             */
/* ------------------------------------------------------------------ */

function Weapon({ kind, accent }: { kind: HeroLook["weapon"]; accent: string }) {
  switch (kind) {
    case "spear":
      return (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Part color="#6b4423" position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 1.5, 6]} />
          </Part>
          <Part color="#cfd6dc" position={[0, 0.9, 0]}>
            <coneGeometry args={[0.045, 0.2, 4]} />
          </Part>
        </group>
      );
    case "bow":
      return (
        <Part color="#7a4b25" rotation={[0, Math.PI / 2, 0]} position={[0, 0, 0.02]}>
          <torusGeometry args={[0.36, 0.018, 4, 16, Math.PI]} />
        </Part>
      );
    case "staff":
      return (
        <group rotation={[Math.PI / 2.4, 0, 0]}>
          <Part color="#4b2e83" position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.02, 0.025, 1.3, 6]} />
          </Part>
          <mesh position={[0, 0.88, 0]}>
            <octahedronGeometry args={[0.08, 0]} />
            <meshBasicMaterial color="#c77dff" />
          </mesh>
        </group>
      );
    case "keris":
      return (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Part color={accent} position={[0, 0.02, 0]}>
            <boxGeometry args={[0.05, 0.1, 0.04]} />
          </Part>
          {/* wavy blade: 3 offset segments */}
          {[0, 1, 2].map((i) => (
            <Part
              key={i}
              color="#c9ced4"
              position={[(i % 2 === 0 ? 1 : -1) * 0.012, 0.13 + i * 0.09, 0]}
              rotation={[0, 0, (i % 2 === 0 ? -1 : 1) * 0.18]}
            >
              <boxGeometry args={[0.035, 0.1, 0.012]} />
            </Part>
          ))}
        </group>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Rig                                                                 */
/* ------------------------------------------------------------------ */

export interface MotionState {
  /** 0 idle · 1 walk · ~1.8 run */
  speed: number;
  /** >0 while swinging a weapon / waving */
  action?: number;
}

function Limb({
  color,
  length,
  radius,
  outline,
}: {
  color: string;
  length: number;
  radius: number;
  outline?: boolean;
}) {
  return (
    <Part color={color} outline={outline} position={[0, -length / 2, 0]}>
      <capsuleGeometry args={[radius, length - radius * 2, 4, 8]} />
    </Part>
  );
}

export function HeroModel({
  look,
  motion,
  phaseOffset = 0,
  scale = 1,
}: {
  look: HeroLook;
  motion?: MutableRefObject<MotionState>;
  phaseOffset?: number;
  scale?: number;
}) {
  const body = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const kneeL = useRef<THREE.Group>(null);
  const kneeR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const elbowL = useRef<THREE.Group>(null);
  const elbowR = useRef<THREE.Group>(null);
  const cape = useRef<THREE.Group>(null);
  const phase = useRef(phaseOffset);
  const smoothSpeed = useRef(0);

  useFrame(({ clock }, dt) => {
    const target = motion?.current.speed ?? 0;
    smoothSpeed.current = THREE.MathUtils.lerp(smoothSpeed.current, target, Math.min(1, dt * 10));
    const s = smoothSpeed.current;
    const t = clock.elapsedTime + phaseOffset;
    phase.current += dt * (5.5 + s * 3.2) * Math.min(1, s * 3);
    const p = phase.current;
    const swing = Math.min(1, s) * (0.55 + Math.max(0, s - 1) * 0.35);

    if (legL.current && legR.current) {
      legL.current.rotation.x = Math.sin(p) * swing;
      legR.current.rotation.x = -Math.sin(p) * swing;
    }
    if (kneeL.current && kneeR.current) {
      kneeL.current.rotation.x = Math.max(0, -Math.cos(p)) * swing * 1.2;
      kneeR.current.rotation.x = Math.max(0, Math.cos(p)) * swing * 1.2;
    }
    const idleArm = Math.sin(t * 1.6) * 0.04;
    const act = motion?.current.action ?? 0;
    if (armL.current && armR.current) {
      armL.current.rotation.x = -Math.sin(p) * swing * 0.9 + idleArm;
      armR.current.rotation.x = act > 0 ? -2.2 * Math.sin(act * Math.PI) : Math.sin(p) * swing * 0.9 - idleArm;
      armL.current.rotation.z = 0.12 + s * 0.04;
      armR.current.rotation.z = -0.12 - s * 0.04;
    }
    if (elbowL.current && elbowR.current) {
      elbowL.current.rotation.x = -0.25 - swing * 0.5;
      elbowR.current.rotation.x = -0.25 - swing * 0.5;
    }
    if (body.current) {
      body.current.position.y = Math.abs(Math.sin(p)) * 0.06 * Math.min(1, s) + (s < 0.05 ? Math.sin(t * 2) * 0.008 : 0);
    }
    if (torso.current) {
      torso.current.rotation.x = s * 0.1;
      torso.current.rotation.y = Math.sin(p) * 0.12 * Math.min(1, s);
      torso.current.scale.y = 1 + (s < 0.05 ? Math.sin(t * 2) * 0.012 : 0);
    }
    if (head.current) {
      head.current.rotation.y = s < 0.05 ? Math.sin(t * 0.5) * 0.25 : 0;
      head.current.rotation.x = -s * 0.08;
    }
    if (cape.current) {
      cape.current.rotation.x = 0.08 + s * 0.35 + Math.sin(t * 3) * 0.04;
    }
  });

  const isF = look.gender === "f";
  const topColor = look.bareChest ? look.skin : look.outfit;
  const shoulderW = isF ? 0.22 : 0.27;

  // Batik band motif positions (little diamonds around the sarong)
  const motifs = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2), []);

  return (
    <group scale={scale}>
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.34, 16]} />
        <meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      <group ref={body}>
        {/* ---------- Hips & legs ---------- */}
        <group position={[0, 0.88, 0]}>
          {[
            { ref: legL, knee: kneeL, x: -0.1 },
            { ref: legR, knee: kneeR, x: 0.1 },
          ].map(({ ref, knee, x }) => (
            <group key={x} ref={ref} position={[x, 0, 0]}>
              <Limb color={look.pants ?? look.sarong} length={0.44} radius={0.088} />
              <group ref={knee} position={[0, -0.42, 0]}>
                <Limb color={look.pants ?? look.skin} length={0.42} radius={0.074} outline />
                <Part color="#3b2516" outline position={[0, -0.43, 0.05]} scale={[1, 0.6, 1.5]}>
                  <sphereGeometry args={[0.085, 10, 6]} />
                </Part>
              </group>
            </group>
          ))}

          {/* Kain sarong: wraps hips, flares slightly */}
          <Part color={look.sarong} outline position={[0, -0.16, 0]}>
            <cylinderGeometry args={[0.24, isF ? 0.3 : 0.27, isF ? 0.62 : 0.42, 14]} />
          </Part>
          <Part color={look.sarongBand} position={[0, isF ? -0.4 : -0.3, 0]}>
            <cylinderGeometry args={[isF ? 0.297 : 0.268, isF ? 0.302 : 0.272, 0.07, 14, 1, true]} />
          </Part>
          {motifs.map((a, i) => (
            <mesh
              key={i}
              position={[Math.sin(a) * (isF ? 0.27 : 0.252), -0.16, Math.cos(a) * (isF ? 0.27 : 0.252)]}
              rotation={[0, a, Math.PI / 4]}
            >
              <planeGeometry args={[0.05, 0.05]} />
              <meshBasicMaterial color={look.sarongBand} side={THREE.DoubleSide} />
            </mesh>
          ))}
          {/* Belt + keris tucked at the front */}
          <Part color={look.accent} position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.245, 0.245, 0.07, 14]} />
          </Part>
          {look.weapon === "keris" && (
            <group position={[0.12, 0.08, 0.22]} rotation={[0, 0, -0.5]}>
              <Part color={look.accent}>
                <boxGeometry args={[0.05, 0.12, 0.05]} />
              </Part>
              <Part color="#5a3820" position={[0, -0.14, 0]}>
                <boxGeometry args={[0.07, 0.2, 0.04]} />
              </Part>
            </group>
          )}

          {/* ---------- Torso ---------- */}
          <group ref={torso} position={[0, 0.06, 0]}>
            <Part color={topColor} outline position={[0, 0.27, 0]} scale={[isF ? 0.95 : 1.12, 1, 0.8]}>
              <capsuleGeometry args={[0.22, 0.22, 6, 14]} />
            </Part>
            {/* Collar / lapel */}
            <Part color={look.accent} position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.13, isF ? 0.2 : 0.24, 0.05, 12]} />
            </Part>
            {/* Selendang sash across the chest */}
            {!look.bareChest && (
              <>
                <Part color={shade(look.outfit, -0.55)} position={[0, 0.27, 0.2]} rotation={[-0.12, 0, 0.72]}>
                  <boxGeometry args={[0.08, 0.6, 0.025]} />
                </Part>
                <Part color={shade(look.outfit, -0.55)} position={[0, 0.27, -0.2]} rotation={[0.12, 0, -0.72]}>
                  <boxGeometry args={[0.08, 0.6, 0.025]} />
                </Part>
              </>
            )}
            {/* Cape for royals */}
            {look.cape && (
              <group ref={cape} position={[0, 0.5, 0.02]}>
                <mesh castShadow position={[0, -0.38, 0]} rotation={[0, Math.PI, 0]}>
                  <cylinderGeometry args={[0.27, 0.36, 0.78, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.84]} />
                  <meshToonMaterial color={look.cape} gradientMap={toonGradient()} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, -0.76, 0]} rotation={[0, Math.PI, 0]}>
                  <cylinderGeometry args={[0.362, 0.362, 0.05, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.84]} />
                  <meshToonMaterial color={look.accent} gradientMap={toonGradient()} side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}

            {/* Neck */}
            <Part color={look.skin} position={[0, 0.56, 0]}>
              <cylinderGeometry args={[0.07, 0.08, 0.1, 8]} />
            </Part>

            {/* ---------- Head ---------- */}
            <group ref={head} position={[0, 0.78, 0]}>
              <Part color={look.skin} outline scale={[1.06, 1.12, 1.04]}>
                <sphereGeometry args={[0.2, 18, 14]} />
              </Part>
              {/* Hair: cap behind + long hair for women */}
              <Part color={look.hair} position={[0, 0.03, -0.03]} scale={[1.04, 1.05, 1.04]}>
                <sphereGeometry args={[0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
              </Part>
              {isF && look.headwear !== "hijab" && (
                <Part color={look.hair} position={[0, -0.14, -0.12]}>
                  <capsuleGeometry args={[0.13, 0.22, 4, 8]} />
                </Part>
              )}
              {/* Ears */}
              {[-1, 1].map((sx) => (
                <Part key={sx} color={look.skin} position={[sx * 0.195, -0.01, 0]} scale={[0.5, 1, 0.8]}>
                  <sphereGeometry args={[0.045, 8, 6]} />
                </Part>
              ))}
              {/* Eyes: white + iris + highlight */}
              {[-1, 1].map((sx) => (
                <group key={sx} position={[sx * 0.075, 0.0, 0.17]}>
                  <mesh scale={[1, 1.15, 0.5]}>
                    <sphereGeometry args={[0.042, 12, 10]} />
                    <meshBasicMaterial color="#fbf8f0" />
                  </mesh>
                  <mesh position={[0, -0.004, 0.018]} scale={[1, 1.15, 0.5]}>
                    <sphereGeometry args={[0.027, 10, 8]} />
                    <meshBasicMaterial color="#2a1a10" />
                  </mesh>
                  <mesh position={[0.01, 0.012, 0.032]}>
                    <sphereGeometry args={[0.008, 6, 4]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  {/* Brow */}
                  <mesh position={[0, 0.06, 0.012]} rotation={[0, 0, sx * -0.12]}>
                    <boxGeometry args={[0.07, 0.016, 0.02]} />
                    <meshBasicMaterial color={look.hair} />
                  </mesh>
                </group>
              ))}
              {/* Nose & mouth */}
              <Part color={shade(look.skin, -0.12)} position={[0, -0.04, 0.2]}>
                <sphereGeometry args={[0.025, 8, 6]} />
              </Part>
              <mesh position={[0, -0.1, 0.178]} rotation={[0, 0, 0]}>
                <boxGeometry args={[0.06, 0.012, 0.01]} />
                <meshBasicMaterial color="#5c2a20" />
              </mesh>
              {/* Moustache for older men */}
              {!isF && look.cape && (
                <mesh position={[0, -0.075, 0.185]}>
                  <boxGeometry args={[0.09, 0.018, 0.015]} />
                  <meshBasicMaterial color={look.hair} />
                </mesh>
              )}
              <Headwear look={look} />
            </group>

            {/* ---------- Arms ---------- */}
            {[
              { ref: armL, elbow: elbowL, x: -shoulderW, right: false },
              { ref: armR, elbow: elbowR, x: shoulderW, right: true },
            ].map(({ ref, elbow, x, right }) => (
              <group key={x} ref={ref} position={[x, 0.46, 0]}>
                <Part color={look.skin}>
                  <sphereGeometry args={[0.075, 10, 8]} />
                </Part>
                <Limb color={look.bareChest ? look.skin : look.outfit} length={0.3} radius={0.072} outline />
                {/* Kelat bahu armband */}
                <Part color={look.accent} position={[0, -0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.076, 0.018, 6, 14]} />
                </Part>
                <group ref={elbow} position={[0, -0.3, 0]}>
                  <Limb color={look.skin} length={0.28} radius={0.062} outline />
                  <Part color={look.skin} outline position={[0, -0.3, 0]}>
                    <sphereGeometry args={[0.072, 10, 8]} />
                  </Part>
                  {right && look.weapon && look.weapon !== "keris" && (
                    <group position={[0, -0.3, 0.02]}>
                      <Weapon kind={look.weapon} accent={look.accent} />
                    </group>
                  )}
                </group>
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* NPC presets                                                         */
/* ------------------------------------------------------------------ */

export type NpcRole = "elder" | "farmer" | "merchant" | "guard" | "villager" | "sage";

const NPC_SKINS = ["#c98b5b", "#d6a072", "#b57647", "#c68652", "#a86b40"];
const NPC_CLOTH = ["#3d5a80", "#8d5a97", "#588157", "#bc6c25", "#9d0208", "#264653"];

export function npcLook(role: NpcRole, seed: number, teamColor: string): HeroLook {
  const pick = <T,>(arr: T[], k: number) => arr[Math.abs(Math.floor(seed * 7 + k)) % arr.length];
  const female = seed % 3 === 0 && role !== "guard";
  const cloth = pick(NPC_CLOTH, 1);
  const base: HeroLook = {
    skin: pick(NPC_SKINS, 0),
    outfit: cloth,
    accent: "#c8a24a",
    sarong: pick(["#5b3a29", "#3b3b58", "#4a5d23", "#6d2e46"], 2),
    sarongBand: pick(["#e9c46a", "#f4a261", "#e5e5e5", "#8ecae6"], 3),
    hair: role === "elder" || role === "sage" ? "#d8d4cc" : "#1a120c",
    headwear: female ? "hijab" : "iket",
    gender: female ? "f" : "m",
    weapon: "none",
  };
  switch (role) {
    case "farmer":
      return { ...base, headwear: "caping", outfit: "#8a6a3a", bareChest: !female };
    case "merchant":
      return { ...base, outfit: "#b5651d", headwear: female ? "hijab" : "sorban" };
    case "guard":
      return {
        ...base,
        outfit: teamColor,
        sarong: shade(teamColor, -0.5),
        headwear: "helmet",
        gender: "m",
        weapon: "spear",
      };
    case "elder":
      return { ...base, outfit: "#e9e2cf", headwear: female ? "hijab" : "blangkon", weapon: "staff" };
    case "sage":
      return { ...base, outfit: "#4b2e83", headwear: "sorban", weapon: "staff", gender: "m", hair: "#e8e4da" };
    default:
      return base;
  }
}

export function soldierLook(teamColor: string, kind: "infantry" | "archer"): HeroLook {
  return {
    skin: "#c08552",
    outfit: teamColor,
    accent: "#d4b15a",
    sarong: shade(teamColor, -0.55),
    sarongBand: "#e9c46a",
    hair: "#1a120c",
    headwear: "helmet",
    gender: "m",
    weapon: kind === "archer" ? "bow" : "spear",
  };
}
