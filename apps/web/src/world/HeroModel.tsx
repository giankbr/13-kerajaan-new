import { CHARACTERS, type HeadwearStyle, type TerritoryId } from "@13k/engine";
import { Outlines } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { createContext, useContext, useRef, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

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
/** Cap-like headwear, built as a shell around the skull */
const DOME_HATS = new Set<string>(["blangkon", "odheng", "sortali", "sorban", "helmet"]);

/** Per-figure render budget: crowds skip shadows and outlines */
const DetailCtx = createContext({ shadows: true, outline: true });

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
  const detail = useContext(DetailCtx);
  return (
    <mesh castShadow={detail.shadows} {...props}>
      {children}
      <Toon color={color} />
      {outline && detail.outline && <Outlines thickness={0.045} color={INK} />}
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
  eyes?: EyeStyle;
  facialHair?: FacialHair;
  hairStyle?: HairStyle;
  build?: Build;
  brows?: BrowStyle;
  mouth?: MouthStyle;
  eyeColor?: string;
  blush?: boolean;
}

export type BrowStyle = "lengkung" | "tegas" | "tipis";
export type MouthStyle = "senyum" | "kalem" | "lebar";
export const EYE_COLORS = ["#3a2414", "#7a5230", "#15100c", "#3d5a4a"];

export type EyeStyle = "bulat" | "tajam" | "sayu";
export type FacialHair = "none" | "kumis" | "janggut" | "brewok";
export type HairStyle = "pendek" | "gelung" | "panjang" | "plontos";
export type Build = "ramping" | "gagah";

export const SKIN_TONES = ["#f0c9a0", "#dca87e", "#c98b5b", "#a86b40", "#7d4a25"];
export const HAIR_COLORS = ["#1a120c", "#4a2e1c", "#d8d4cc"];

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
    eyes: (["bulat", "tajam", "sayu"] as const)[id.length % 3],
    facialHair: c.gender === "f" ? "none" : (["kumis", "brewok", "janggut", "kumis"] as const)[id.charCodeAt(0) % 4],
    hairStyle: c.gender === "f" ? "gelung" : "pendek",
    build: id.charCodeAt(1) % 2 ? "gagah" : "ramping",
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

/**
 * Cap-style headwear, modelled in head space as a shell concentric with the
 * skull so it hugs the head: blangkon, odheng, sortali, sorban, helmet.
 */
function DomeHat({ look }: { look: HeroLook }) {
  const style = look.headwear;
  const R = 0.292; // just outside the hair shell
  const shell = (color: string, theta: number) => (
    <Part color={color} outline>
      <sphereGeometry args={[R, 28, 12, 0, Math.PI * 2, 0, theta]} />
    </Part>
  );
  const rim = (theta: number, color: string, tube = 0.02) => (
    <Part color={color} position={[0, R * Math.cos(theta), 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[R * Math.sin(theta), tube, 6, 28]} />
    </Part>
  );
  let body: ReactNode = null;
  switch (style) {
    case "blangkon": {
      const t = 0.98;
      body = (
        <>
          {shell("#5b3722", t)}
          {rim(t, "#3a2214", 0.022)}
          {/* wiron fold at the front, mondolan knot at the back */}
          <Part color="#7a4a2c" position={[0, R * 0.62, R * 0.74]} rotation={[0.95, 0, 0]}>
            <coneGeometry args={[0.07, 0.1, 3]} />
          </Part>
          <Part color="#3a2214" outline position={[0, R * Math.cos(t) + 0.01, -R * Math.sin(t) - 0.035]}>
            <sphereGeometry args={[0.075, 10, 8]} />
          </Part>
        </>
      );
      break;
    }
    case "odheng": {
      const t = 0.96;
      body = (
        <>
          {shell(look.outfit, t)}
          {rim(t, shade(look.outfit, -0.4), 0.024)}
          <Part color={look.outfit} outline position={[0, R * 0.92, R * 0.3]} rotation={[0.5, 0, 0]}>
            <coneGeometry args={[0.07, 0.16, 4]} />
          </Part>
        </>
      );
      break;
    }
    case "sortali": {
      const t = 0.94;
      body = (
        <>
          {shell(shade(look.outfit, -0.25), t)}
          {rim(t, look.accent, 0.028)}
          {[-0.45, 0, 0.45].map((a) => (
            <Part key={a} color={look.accent} position={[Math.sin(a) * R * 0.9, R * Math.cos(t) + 0.045, Math.cos(a) * R * 0.9]}>
              <octahedronGeometry args={[0.035, 0]} />
            </Part>
          ))}
        </>
      );
      break;
    }
    case "sorban": {
      const t = 0.98;
      body = (
        <>
          {shell("#f4efe2", t)}
          <Part color="#f4efe2" outline position={[0, R * Math.cos(t) + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[R * Math.sin(t) - 0.005, 0.05, 8, 24]} />
          </Part>
          <Part color="#e9e2cf" position={[0, R * Math.cos(t) + 0.105, 0]} rotation={[Math.PI / 2, 0.25, 0]}>
            <torusGeometry args={[R * Math.sin(t) - 0.06, 0.045, 8, 20]} />
          </Part>
          <Part color={look.outfit} position={[0, R * Math.cos(t) + 0.07, R * Math.sin(t) + 0.035]}>
            <octahedronGeometry args={[0.04, 0]} />
          </Part>
        </>
      );
      break;
    }
    case "helmet": {
      const t = 1.02;
      body = (
        <>
          {shell("#9aa1a8", t)}
          {rim(t, "#7d858c", 0.02)}
          <Part color={look.outfit} position={[0, R + 0.06, 0]}>
            <coneGeometry args={[0.04, 0.16, 5]} />
          </Part>
        </>
      );
      break;
    }
    default:
      return null;
  }
  return <group scale={[1, 1.04, 0.97]}>{body}</group>;
}

function Headwear({ look }: { look: HeroLook }) {
  const { headwear: style, outfit, accent } = look;
  if (DOME_HATS.has(style)) return null;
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
          <Part color={outfit} outline rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1.25]}>
            <torusGeometry args={[0.195, 0.04, 6, 16]} />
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
  /** Yaw rate in rad/s: banks the body and swings the cape */
  turn?: number;
  /** Standing on a boat: wide stance, counter-sway */
  boat?: boolean;
  /** Airborne: tuck the legs, lift the arms */
  air?: boolean;
  /** Vertical speed while airborne, stretches the body */
  vy?: number;
  /** 0..1 landing impact, squashes the body and decays */
  squash?: number;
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

/** Distant figure: five meshes, same silhouette and colours */
function FarHero({ look, scale }: { look: HeroLook; scale: number }) {
  const isF = look.gender === "f";
  return (
    <group scale={scale}>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.17, 0.2, 0.74, 6]} />
        <Toon color={look.pants ?? look.sarong} />
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.24, isF ? 0.3 : 0.275, 0.42, 8]} />
        <Toon color={look.sarong} />
      </mesh>
      <mesh position={[0, 1.08, 0]}>
        <capsuleGeometry args={[0.22, 0.2, 2, 8]} />
        <Toon color={look.bareChest ? look.skin : look.outfit} />
      </mesh>
      <mesh position={[0, 1.68, 0]}>
        <sphereGeometry args={[0.26, 10, 8]} />
        <Toon color={look.skin} />
      </mesh>
      {look.headwear !== "none" && (
        <mesh position={[0, 1.92, 0]}>
          <cylinderGeometry args={[0.2, 0.27, 0.16, 8]} />
          <Toon color={look.headwear === "caping" ? "#d9b36b" : look.headwear === "helmet" ? "#9aa1a8" : look.outfit} />
        </mesh>
      )}
    </group>
  );
}

export type HeroDetail = "hero" | "crowd" | "far";

/* Shared merged geometries: one draw call each instead of a dozen */
const geoCache = new Map<string, THREE.BufferGeometry>();

function tinted(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  ng.deleteAttribute("uv");
  ng.deleteAttribute("normal");
  const c = new THREE.Color(hex);
  const arr = new Float32Array(ng.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) arr.set([c.r, c.g, c.b], i);
  ng.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return ng;
}

/** Ring of little batik diamonds around the kain */
function motifGeometry(radius: number): THREE.BufferGeometry {
  const key = `motif-${radius}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const parts = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    const p = new THREE.PlaneGeometry(0.05, 0.05);
    p.rotateZ(Math.PI / 4);
    p.rotateY(a);
    p.translate(Math.sin(a) * radius, 0, Math.cos(a) * radius);
    p.deleteAttribute("uv");
    return p;
  });
  const g = mergeGeometries(parts)!;
  geoCache.set(key, g);
  return g;
}

const HEAD_R = 0.26;

/** Front surface of the head at (x, y), so flat features can hug the skull */
function headZ(x: number, y: number): number {
  const yy = y / 1.04;
  return Math.sqrt(Math.max(0.0004, HEAD_R * HEAD_R - x * x - yy * yy)) * 0.97;
}

/** Bend a thin piece (built around z = 0) onto the face */
function wrap(g: THREE.BufferGeometry, lift: number): THREE.BufferGeometry {
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + headZ(pos.getX(i), pos.getY(i)) + lift);
  return g;
}

/** Closed eyelids, shown for a few frames at a time to blink */
function blinkGeometry(tajam: boolean): THREE.BufferGeometry {
  const key = `blink-${tajam}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const parts = [-1, 1].map((sx) => {
    const lid = new THREE.SphereGeometry(0.0625, 14, 10);
    lid.scale(1, tajam ? 1.0 : 1.22, 0.48);
    lid.translate(sx * 0.098, 0.03, 0.224);
    lid.deleteAttribute("uv");
    return lid;
  });
  const g = mergeGeometries(parts)!;
  geoCache.set(key, g);
  return g;
}

/** The whole face as one vertex-coloured mesh: eyes, lids, brows, nose, mouth, blush, facial hair */
function faceGeometry(look: HeroLook): THREE.BufferGeometry {
  const eyes = look.eyes ?? "bulat";
  const fh = look.facialHair ?? "none";
  const brows = look.brows ?? (eyes === "tajam" ? "tegas" : "lengkung");
  const mouthStyle = look.mouth ?? "senyum";
  const iris = look.eyeColor ?? EYE_COLORS[0];
  const blush = look.blush ?? true;
  const key = `face-${look.skin}-${look.hair}-${eyes}-${fh}-${look.gender}-${brows}-${mouthStyle}-${iris}-${blush}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, hex: string) => parts.push(tinted(g, hex));
  const isF = look.gender === "f";
  const EY = 0.03;

  for (const sx of [-1, 1]) {
    const ex = sx * 0.098;
    const tall = eyes === "tajam" ? 1.0 : 1.22;
    const white = new THREE.SphereGeometry(0.058, 16, 12);
    white.scale(1, tall, 0.4);
    white.translate(ex, EY, 0.222);
    add(white, "#fdfaf2");
    const irisG = new THREE.SphereGeometry(0.04, 14, 10);
    irisG.scale(1, tall * 0.98, 0.4);
    irisG.translate(ex - sx * 0.004, EY - 0.006, 0.237);
    add(irisG, iris);
    const pupil = new THREE.SphereGeometry(0.02, 10, 8);
    pupil.scale(1, tall, 0.4);
    pupil.translate(ex - sx * 0.004, EY - 0.006, 0.247);
    add(pupil, "#0d0705");
    const spark = new THREE.SphereGeometry(0.012, 6, 4);
    spark.translate(ex + 0.016, EY + 0.02, 0.253);
    add(spark, "#ffffff");

    // Upper lid: a cap of the same ellipsoid, so it always sits flush on the eye
    if (eyes !== "bulat") {
      const lid = new THREE.SphereGeometry(0.0615, 16, 8, 0, Math.PI * 2, 0, eyes === "sayu" ? 1.28 : 1.0);
      lid.scale(1, tall, 0.46);
      if (eyes === "tajam") lid.rotateZ(sx * 0.3);
      lid.translate(ex, EY, 0.224);
      add(lid, shade(look.skin, -0.07));
    }
    if (isF) {
      const lash = wrap(new THREE.BoxGeometry(0.045, 0.012, 0.01).rotateZ(sx * 0.55).translate(ex + sx * 0.066, EY + 0.045, 0), 0.006);
      add(lash, "#120a06");
    }

    // Brow: an arc that follows the skull instead of floating in front of it
    const tube = brows === "tipis" ? 0.007 : brows === "tegas" ? 0.016 : 0.012;
    const arc = Math.PI * 0.46;
    const brow = new THREE.TorusGeometry(0.088, tube, 5, 10, arc);
    brow.rotateZ(Math.PI / 2 - arc / 2);
    brow.scale(1, 0.62, 0.6);
    if (brows === "tegas") brow.rotateZ(sx * 0.3);
    brow.translate(ex, EY + (brows === "tegas" ? 0.052 : 0.062), 0);
    add(wrap(brow, 0.008), look.hair);

    if (blush) {
      const cheek = new THREE.CircleGeometry(0.036, 12);
      cheek.translate(sx * 0.155, -0.058, 0);
      add(wrap(cheek, 0.004), "#e58f7e");
    }
  }

  const nose = new THREE.SphereGeometry(0.03, 10, 8);
  nose.scale(1, 0.85, 0.8);
  nose.translate(0, -0.03, 0.258);
  add(nose, shade(look.skin, -0.14));

  const lip = isF ? "#b8443c" : "#6b2f24";
  if (mouthStyle === "lebar") {
    // open grin: dark half-disc with a row of teeth
    const open = new THREE.CircleGeometry(0.058, 14, Math.PI, Math.PI);
    open.scale(1, 0.75, 1);
    open.translate(0, -0.082, 0);
    add(wrap(open, 0.005), "#5a1f1a");
    const teeth = new THREE.PlaneGeometry(0.085, 0.016);
    teeth.translate(0, -0.091, 0);
    add(wrap(teeth, 0.0065), "#fdfaf2");
  } else {
    const m = new THREE.TorusGeometry(0.046, 0.011, 5, 12, Math.PI);
    m.rotateZ(Math.PI);
    m.scale(mouthStyle === "kalem" ? 0.7 : 1, mouthStyle === "kalem" ? 0.14 : 0.55, 0.6);
    m.translate(0, mouthStyle === "kalem" ? -0.1 : -0.092, 0);
    add(wrap(m, 0.006), lip);
  }

  if (fh === "kumis" || fh === "brewok") {
    for (const sx of [-1, 1]) {
      const m = new THREE.BoxGeometry(0.085, 0.028, 0.02);
      m.rotateZ(sx * -0.28);
      m.translate(sx * 0.04, -0.068, 0);
      add(wrap(m, 0.012), look.hair);
    }
  }
  if (fh === "janggut" || fh === "brewok") {
    const beard = new THREE.SphereGeometry(0.1, 12, 10);
    beard.scale(fh === "brewok" ? 1.25 : 0.62, fh === "brewok" ? 0.62 : 0.85, 0.55);
    beard.translate(0, fh === "brewok" ? -0.185 : -0.2, 0.16);
    add(beard, look.hair);
  }

  const g = mergeGeometries(parts)!;
  geoCache.set(key, g);
  return g;
}

export function HeroModel({
  look,
  motion,
  phaseOffset = 0,
  scale = 1,
  detail = "hero",
}: {
  look: HeroLook;
  motion?: MutableRefObject<MotionState>;
  phaseOffset?: number;
  scale?: number;
  detail?: HeroDetail;
}) {
  if (detail === "far") return <FarHero look={look} scale={scale} />;
  return (
    <DetailCtx.Provider value={detail === "hero" ? HERO_DETAIL : CROWD_DETAIL}>
      <RiggedHero look={look} motion={motion} phaseOffset={phaseOffset} scale={scale} />
    </DetailCtx.Provider>
  );
}

const HERO_DETAIL = { shadows: true, outline: true };
const CROWD_DETAIL = { shadows: false, outline: false };

const HIP = 0.74;

function RiggedHero({
  look,
  motion,
  phaseOffset,
  scale,
}: {
  look: HeroLook;
  motion?: MutableRefObject<MotionState>;
  phaseOffset: number;
  scale: number;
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

  // Springs carry weight: lean and cape overshoot and settle instead of snapping
  const lean = useRef({ x: 0, v: 0 });
  const capeS = useRef({ x: 0.08, v: 0 });
  const bank = useRef(0);
  const prevSpeed = useRef(0);
  const gaze = useRef(0);
  const blink = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const target = motion?.current.speed ?? 0;
    const turn = THREE.MathUtils.clamp(motion?.current.turn ?? 0, -2.5, 2.5);
    const boat = motion?.current.boat ?? false;
    smoothSpeed.current = THREE.MathUtils.lerp(smoothSpeed.current, target, Math.min(1, dt * 10));
    const s = smoothSpeed.current;
    const t = clock.elapsedTime + phaseOffset;
    const run = THREE.MathUtils.clamp(s - 1, 0, 1); // 0 walk → 1 full run
    phase.current += dt * (5.6 + run * 3.4) * Math.min(1, s * 3);
    const p = phase.current;
    const stride = Math.min(1, s);
    const swing = stride * (0.55 + run * 0.3);
    const idle = s < 0.05;

    // --- Primary: acceleration drives the lean (anticipation on start, recoil + settle on stop)
    const accel = (s - prevSpeed.current) / Math.max(dt, 0.001);
    prevSpeed.current = s;
    const leanTarget = s * 0.09 + run * 0.12 + THREE.MathUtils.clamp(accel * 0.05, -0.22, 0.2);
    lean.current.v += ((leanTarget - lean.current.x) * 90 - lean.current.v * 11) * dt;
    lean.current.x += lean.current.v * dt;
    bank.current = THREE.MathUtils.lerp(bank.current, -turn * 0.07 * Math.min(1, s + 0.2), Math.min(1, dt * 6));

    // --- Legs: contact-heavy stride, higher knees when running
    if (legL.current && legR.current) {
      legL.current.rotation.x = Math.sin(p) * swing;
      legR.current.rotation.x = -Math.sin(p) * swing;
      // sea legs: a wide, slightly bent stance
      legL.current.rotation.z = boat ? -0.16 : 0;
      legR.current.rotation.z = boat ? 0.16 : 0;
    }
    if (kneeL.current && kneeR.current) {
      const lift = 1.15 + run * 0.5;
      kneeL.current.rotation.x = boat ? 0.22 : Math.max(0, -Math.cos(p)) * swing * lift;
      kneeR.current.rotation.x = boat ? 0.22 : Math.max(0, Math.cos(p)) * swing * lift;
    }

    // --- Arms trail the legs a beat (overlap), elbows fold up for the run
    const armPhase = p - 0.35;
    const idleArm = Math.sin(t * 1.6) * 0.05;
    const act = motion?.current.action ?? 0;
    if (armL.current && armR.current) {
      armL.current.rotation.x = -Math.sin(armPhase) * swing * (0.85 + run * 0.25) + idleArm;
      armR.current.rotation.x = act > 0 ? -2.2 * Math.sin(act * Math.PI) : Math.sin(armPhase) * swing * (0.85 + run * 0.25) - idleArm;
      const spread = boat ? 0.42 : 0.2 + s * 0.05;
      armL.current.rotation.z = spread + (idle ? Math.sin(t * 1.6) * 0.015 : 0);
      armR.current.rotation.z = -spread - (idle ? Math.sin(t * 1.6) * 0.015 : 0);
    }
    if (elbowL.current && elbowR.current) {
      const fold = -0.22 - swing * 0.5 - run * 0.75;
      elbowL.current.rotation.x = fold - Math.max(0, -Math.sin(armPhase)) * swing * 0.4;
      elbowR.current.rotation.x = fold - Math.max(0, Math.sin(armPhase)) * swing * 0.4;
    }

    // --- Body: two bounces per stride, hips sway, dip when braking, lean into turns
    if (body.current) {
      const bounce = Math.abs(Math.sin(p)) * (0.055 + run * 0.045) * stride;
      const brakeDip = Math.max(0, -lean.current.v) * 0.012;
      const weightShift = idle ? Math.sin(t * 0.45) * 0.012 : 0;
      body.current.position.y = bounce - brakeDip + (idle ? Math.sin(t * 2) * 0.008 : 0) - (boat ? 0.03 : 0);
      body.current.position.x = weightShift;
      body.current.rotation.z = bank.current + Math.sin(p) * 0.035 * stride + weightShift * 1.5;
    }
    if (torso.current) {
      torso.current.rotation.x = lean.current.x;
      torso.current.rotation.y = Math.sin(p) * (0.12 + run * 0.08) * stride;
      // counter the hips so the shoulders stay level
      torso.current.rotation.z = -Math.sin(p) * 0.03 * stride + (boat ? Math.sin(t * 1.6) * -0.05 : 0);
      torso.current.scale.y = 1 + (idle ? Math.sin(t * 2) * 0.014 : 0);
    }

    // --- Head: looks around in held glances when idle, leads the turn when moving
    if (head.current) {
      const beat = Math.floor(t / 2.8);
      const h = Math.sin(beat * 12.9898 + phaseOffset * 78.233) * 43758.5453;
      const glance = idle && !boat ? (h - Math.floor(h) - 0.5) * 0.7 : 0;
      gaze.current = THREE.MathUtils.lerp(gaze.current, glance + THREE.MathUtils.clamp(turn * 0.12, -0.35, 0.35), Math.min(1, dt * 3.5));
      head.current.rotation.y = gaze.current;
      head.current.rotation.z = idle ? Math.sin(t * 0.37) * 0.035 : -bank.current * 0.5;
      // keep the eyes level while the torso leans
      head.current.rotation.x = -lean.current.x * 0.7;
    }

    // --- Blink: a short close every few seconds, offset per character
    if (blink.current) {
      const cycle = 3.4 + (phaseOffset % 1.7);
      const bt = t % cycle;
      // occasional double blink reads as alive, not metronomic
      blink.current.visible = bt < 0.11 || (Math.floor(t / cycle) % 3 === 0 && bt > 0.26 && bt < 0.36);
    }

    // --- Jump: stretch on the way up, tuck in the air, squash on landing
    const air = motion?.current.air ?? false;
    const squash = motion?.current.squash ?? 0;
    if (body.current) {
      const vy = motion?.current.vy ?? 0;
      const stretch = air ? THREE.MathUtils.clamp(Math.abs(vy) * 0.014, 0, 0.12) : 0;
      const sy = 1 + stretch - squash * 0.2;
      body.current.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    }
    if (air) {
      if (legL.current && legR.current) {
        legL.current.rotation.x = -0.55;
        legR.current.rotation.x = 0.25;
      }
      if (kneeL.current && kneeR.current) {
        kneeL.current.rotation.x = 1.0;
        kneeR.current.rotation.x = 0.7;
      }
      if (armL.current && armR.current) {
        armL.current.rotation.z = 0.95;
        armR.current.rotation.z = -0.95;
        armL.current.rotation.x = -0.4;
        armR.current.rotation.x = -0.4;
      }
    }

    // --- Cape: follow-through. Lags the body, overshoots on stops, swings out on turns
    if (cape.current) {
      const capeTarget = 0.08 + s * 0.3 + run * 0.25 + (boat ? 0.35 : 0) + (air ? 0.7 : 0);
      capeS.current.v += ((capeTarget - capeS.current.x) * 38 - capeS.current.v * 5) * dt;
      capeS.current.x += capeS.current.v * dt;
      cape.current.rotation.x = capeS.current.x + Math.sin(t * (3 + s * 4)) * (0.025 + s * 0.035);
      cape.current.rotation.z = THREE.MathUtils.lerp(cape.current.rotation.z, turn * 0.09, Math.min(1, dt * 3));
    }
  });

  const isF = look.gender === "f";
  const burly = look.build === "gagah";
  const topColor = look.bareChest ? look.skin : look.outfit;
  const chestW = (isF ? 0.9 : 1.06) * (burly ? 1.16 : 1);
  const armRad = burly ? 0.074 : 0.06;
  const shoulderX = 0.2 * chestW + armRad * 0.75;
  const kainBottom = isF ? 0.3 : 0.275;
  const kainH = isF ? 0.6 : 0.4;
  const hairStyle = look.hairStyle ?? "pendek";
  const sleeve = look.bareChest ? look.skin : look.outfit;

  return (
    <group scale={scale}>
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.36, 16]} />
        <meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      <group ref={body}>
        <group position={[0, HIP, 0]}>
          {/* ---------- Legs ---------- */}
          {[
            { ref: legL, knee: kneeL, x: -0.105 },
            { ref: legR, knee: kneeR, x: 0.105 },
          ].map(({ ref, knee, x }) => (
            <group key={x} ref={ref} position={[x, 0, 0]}>
              <Limb color={look.pants ?? look.sarong} length={0.38} radius={0.09} />
              <group ref={knee} position={[0, -0.34, 0]}>
                <Limb color={look.pants ?? look.skin} length={0.38} radius={0.074} outline />
                <Part color="#3b2516" outline position={[0, -0.37, 0.055]} scale={[1, 0.55, 1.6]}>
                  <sphereGeometry args={[0.092, 10, 6]} />
                </Part>
              </group>
            </group>
          ))}

          {/* ---------- Kain with front wiron pleat ---------- */}
          <Part color={look.sarong} outline position={[0, 0.02 - kainH / 2, 0]}>
            <cylinderGeometry args={[0.235, kainBottom, kainH, 14]} />
          </Part>
          <Part color={look.sarongBand} position={[0, 0.02 - kainH / 2, kainBottom - 0.04]} rotation={[-0.09, 0, 0]}>
            <boxGeometry args={[0.1, kainH * 0.96, 0.03]} />
          </Part>
          <Part color={look.sarongBand} position={[0, 0.05 - kainH, 0]}>
            <cylinderGeometry args={[kainBottom - 0.006, kainBottom + 0.002, 0.07, 14, 1, true]} />
          </Part>
          <mesh geometry={motifGeometry(isF ? 0.272 : 0.258)} position={[0, 0.02 - kainH / 2, 0]}>
            <meshBasicMaterial color={look.sarongBand} side={THREE.DoubleSide} />
          </mesh>
          {/* Sabuk + buckle */}
          <Part color={look.accent} position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.09, 14]} />
          </Part>
          <Part color="#d62839" position={[0, 0.05, 0.24]}>
            <octahedronGeometry args={[0.04, 0]} />
          </Part>
          {/* Keris tucked at the back, Javanese style */}
          {look.weapon === "keris" && (
            <group position={[0.08, 0.16, -0.23]} rotation={[0.25, 0, -0.55]}>
              <Part color={look.accent}>
                <boxGeometry args={[0.05, 0.13, 0.05]} />
              </Part>
              <Part color="#5a3820" position={[0, -0.16, 0]}>
                <boxGeometry args={[0.075, 0.24, 0.04]} />
              </Part>
            </group>
          )}

          {/* ---------- Torso ---------- */}
          <group ref={torso} position={[0, 0.08, 0]}>
            <Part color={topColor} outline position={[0, 0.26, 0]} scale={[chestW, 1, 0.82]}>
              <capsuleGeometry args={[0.2, 0.2, 6, 14]} />
            </Part>
            {!look.bareChest && (
              <>
                {/* beskap lapels */}
                {[-1, 1].map((sx) => (
                  <Part key={sx} color={look.accent} position={[sx * 0.05, 0.37, 0.158]} rotation={[-0.12, 0, sx * 0.42]}>
                    <boxGeometry args={[0.028, 0.24, 0.02]} />
                  </Part>
                ))}
                {/* selendang across the chest */}
                <Part color={shade(look.outfit, -0.55)} position={[0, 0.25, 0.168]} rotation={[-0.1, 0, 0.74]}>
                  <boxGeometry args={[0.075, 0.5, 0.022]} />
                </Part>
              </>
            )}
            {/* Royal necklace */}
            {look.cape && (
              <Part color={look.accent} position={[0, 0.47, 0.03]} rotation={[Math.PI / 2.25, 0, 0]}>
                <torusGeometry args={[0.135, 0.02, 5, 16]} />
              </Part>
            )}
            {look.cape && (
              <group ref={cape} position={[0, 0.5, 0.02]}>
                <mesh castShadow position={[0, -0.4, 0]} rotation={[0, Math.PI, 0]}>
                  <cylinderGeometry args={[0.26, 0.38, 0.84, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.84]} />
                  <meshToonMaterial color={look.cape} gradientMap={toonGradient()} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, -0.81, 0]} rotation={[0, Math.PI, 0]}>
                  <cylinderGeometry args={[0.382, 0.382, 0.05, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.84]} />
                  <meshToonMaterial color={look.accent} gradientMap={toonGradient()} side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}

            <Part color={look.skin} position={[0, 0.58, 0]}>
              <cylinderGeometry args={[0.065, 0.075, 0.1, 8]} />
            </Part>

            {/* ---------- Head ---------- */}
            <group ref={head} position={[0, 0.86, 0]}>
              <Part color={look.skin} outline scale={[1, 1.04, 0.97]}>
                <sphereGeometry args={[0.26, 32, 22]} />
              </Part>
              {[-1, 1].map((sx) => (
                <Part key={sx} color={look.skin} position={[sx * 0.255, -0.005, 0]} scale={[0.5, 1, 0.8]}>
                  <sphereGeometry args={[0.055, 8, 6]} />
                </Part>
              ))}
              {/* Hair shell is clearly larger than the skull, so the hairline is the shell's own clean edge */}
              {hairStyle !== "plontos" && (
                <Part color={look.hair} rotation={[-0.78, 0, 0]} scale={[1.075, 1.09, 1.06]}>
                  <sphereGeometry args={[0.26, 32, 14, 0, Math.PI * 2, 0, Math.PI / 1.85]} />
                </Part>
              )}
              {hairStyle === "gelung" && (
                <Part color={look.hair} outline position={[0, 0.2, -0.2]}>
                  <sphereGeometry args={[0.115, 10, 8]} />
                </Part>
              )}
              {hairStyle === "panjang" && look.headwear !== "hijab" && (
                <Part color={look.hair} position={[0, -0.2, -0.15]}>
                  <capsuleGeometry args={[0.16, 0.3, 4, 8]} />
                </Part>
              )}
              <mesh geometry={faceGeometry(look)}>
                <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
              </mesh>
              <mesh ref={blink} geometry={blinkGeometry(look.eyes === "tajam")} visible={false}>
                <meshBasicMaterial color={shade(look.skin, -0.07)} />
              </mesh>
              <DomeHat look={look} />
              <group scale={1.3} position={[0, 0.085, 0]}>
                <Headwear look={look} />
              </group>
            </group>

            {/* ---------- Arms ---------- */}
            {[
              { ref: armL, elbow: elbowL, x: -shoulderX, right: false },
              { ref: armR, elbow: elbowR, x: shoulderX, right: true },
            ].map(({ ref, elbow, x, right }) => (
              <group key={x} ref={ref} position={[x, 0.44, 0]}>
                <Part color={sleeve}>
                  <sphereGeometry args={[armRad + 0.014, 10, 8]} />
                </Part>
                <Limb color={sleeve} length={0.3} radius={armRad} outline />
                <Part color={look.accent} position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[armRad + 0.006, 0.016, 6, 14]} />
                </Part>
                <group ref={elbow} position={[0, -0.27, 0]}>
                  <Limb color={look.skin} length={0.28} radius={armRad - 0.008} outline />
                  <Part color={look.skin} outline position={[0, -0.29, 0]}>
                    <sphereGeometry args={[0.072, 10, 8]} />
                  </Part>
                  {right && look.weapon && look.weapon !== "keris" && (
                    <group position={[0, -0.29, 0.02]}>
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
    eyes: pick(["bulat", "tajam", "sayu"] as EyeStyle[], 4),
    facialHair: female ? "none" : pick(["none", "kumis", "none", "janggut", "brewok"] as FacialHair[], 5),
    hairStyle: female ? pick(["gelung", "panjang"] as HairStyle[], 6) : pick(["pendek", "pendek", "plontos"] as HairStyle[], 6),
    build: pick(["ramping", "gagah"] as Build[], 7),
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
