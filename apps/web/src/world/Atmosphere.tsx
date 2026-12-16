import { ALL_TERRITORY_IDS, type GameState } from "@13k/engine";
import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, HueSaturation, Vignette } from "@react-three/postprocessing";
import { memo, useMemo, useRef } from "react";
import * as THREE from "three";
import { Jukung } from "./Landmarks";
import { coastSegments, groundHeight, SEA_FLOOR, islandProps, SEA_LEVEL, SEA_ROUTES, WORLD_BOUNDS } from "./worldLayout";
import { player } from "./worldStore";

const time = { value: 0 };

/* ------------------------------------------------------------------ */
/* Ocean — waves on the GPU, flat-shaded facets                        */
/* ------------------------------------------------------------------ */

export const Ocean = memo(function Ocean() {
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: "#1aa6c0",
      transparent: true,
      opacity: 0.86,
      roughness: 0.18,
      metalness: 0.05,
      flatShading: true,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;\nvarying float vWave;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float w = sin(wp.x * 0.16 + uTime * 0.9) * 0.16
                  + cos(wp.z * 0.19 + uTime * 0.75) * 0.14
                  + sin((wp.x + wp.z) * 0.42 + uTime * 1.6) * 0.05;
          transformed.y += w;
          vWave = w;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vWave;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.92, 0.95), smoothstep(0.2, 0.34, vWave) * 0.55);`,
        );
    };
    return m;
  }, []);
  const geo = useMemo(() => {
    const w = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX + 260;
    const h = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ + 260;
    const g = new THREE.PlaneGeometry(w, h, 150, 110);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const cx = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) / 2;
  const cz = (WORLD_BOUNDS.minZ + WORLD_BOUNDS.maxZ) / 2;

  useFrame(({ clock }) => {
    time.value = clock.elapsedTime;
  });

  return (
    <>
      <mesh geometry={geo} material={mat} position={[cx, SEA_LEVEL, cz]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, -3.2, cz]}>
        <planeGeometry args={[900, 900]} />
        <meshStandardMaterial color={SEA_FLOOR} roughness={1} />
      </mesh>
    </>
  );
});

/* ------------------------------------------------------------------ */
/* Shore foam — a ribbon tracing each coastline                         */
/* ------------------------------------------------------------------ */

export const ShoreFoam = memo(function ShoreFoam() {
  const { geo, mat } = useMemo(() => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const y = SEA_LEVEL + 0.22;
    for (const id of ALL_TERRITORY_IDS) {
      for (const seg of coastSegments(id)) {
        const { ax, az, bx, bz, nax, naz, nbx, nbz } = seg;
        // quad from just inland (v=0) out to sea (v=1)
        const ia = [ax - nax * 0.6, az - naz * 0.6];
        const ib = [bx - nbx * 0.6, bz - nbz * 0.6];
        const oa = [ax + nax * 1.9, az + naz * 1.9];
        const ob = [bx + nbx * 1.9, bz + nbz * 1.9];
        const u0 = (ax + az) * 0.05;
        const u1 = (bx + bz) * 0.05;
        positions.push(ia[0], y, ia[1], oa[0], y, oa[1], ib[0], y, ib[1], ib[0], y, ib[1], oa[0], y, oa[1], ob[0], y, ob[1]);
        uvs.push(u0, 0, u0, 1, u1, 0, u1, 0, u0, 1, u1, 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide,
      uniforms: { uTime: time },
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y += sin(position.x * 0.16 + uTime * 0.9) * 0.16 + cos(position.z * 0.19 + uTime * 0.75) * 0.14;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          float band = fract(vUv.y * 2.2 - uTime * 0.45 + sin(vUv.x * 9.0) * 0.06);
          float ripple = smoothstep(0.0, 0.08, band) * smoothstep(0.32, 0.12, band) * (1.0 - vUv.y);
          float lap = 1.0 - smoothstep(0.12 + sin(uTime * 1.3 + vUv.x * 4.0) * 0.06, 0.42, vUv.y);
          float a = clamp(lap * 0.9 + ripple * 0.7, 0.0, 0.95) * smoothstep(0.0, 0.06, vUv.y);
          gl_FragColor = vec4(vec3(1.0), a);
        }`,
    });
    return { geo: g, mat: m };
  }, []);
  return <mesh geometry={geo} material={mat} renderOrder={2} />;
});

/* ------------------------------------------------------------------ */
/* Clouds                                                              */
/* ------------------------------------------------------------------ */

export const Clouds = memo(function Clouds() {
  const group = useRef<THREE.Group>(null);
  const clouds = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: WORLD_BOUNDS.minX + ((i * 37) % 100) / 100 * (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX),
        z: WORLD_BOUNDS.minZ + ((i * 61) % 100) / 100 * (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ),
        y: 24 + (i % 4) * 3,
        s: 1.6 + (i % 3) * 0.7,
        puffs: 3 + (i % 3),
      })),
    [],
  );
  const span = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX + 60;
  useFrame((_, dt) => {
    group.current?.children.forEach((c, i) => {
      c.position.x += dt * (0.8 + (i % 3) * 0.3);
      if (c.position.x > WORLD_BOUNDS.maxX + 30) c.position.x -= span;
    });
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          {Array.from({ length: c.puffs }, (_, k) => (
            <mesh key={k} position={[k * 1.6 - c.puffs * 0.8, Math.sin(k * 2) * 0.4, Math.cos(k * 3) * 0.6]}>
              <icosahedronGeometry args={[1.4 + (k % 2) * 0.5, 0]} />
              <meshStandardMaterial color="#ffffff" flatShading roughness={1} emissive="#ffffff" emissiveIntensity={0.15} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
});

/* ------------------------------------------------------------------ */
/* Birds — a flock circling around the king                            */
/* ------------------------------------------------------------------ */

export function Birds() {
  const group = useRef<THREE.Group>(null);
  const birds = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ off: i * 0.7, r: 9 + (i % 3) * 2.5, h: 9 + (i % 4) })), []);
  const wingGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.25, -0.7, 0, -0.1, 0, 0, -0.2, 0, 0, 0.25, 0.7, 0, -0.1, 0, 0, -0.2], 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const center = useRef(new THREE.Vector3());
  useFrame(({ clock }, dt) => {
    center.current.lerp(new THREE.Vector3(player.x + 6, 0, player.z - 4), Math.min(1, dt * 0.3));
    const t = clock.elapsedTime;
    group.current?.children.forEach((b, i) => {
      const d = birds[i];
      const a = t * 0.35 + d.off;
      b.position.set(center.current.x + Math.cos(a) * d.r, d.h + Math.sin(t * 0.8 + d.off) * 0.6, center.current.z + Math.sin(a) * d.r);
      b.rotation.y = -a;
      b.scale.set(1, 1 + Math.sin(t * 9 + d.off * 3) * 0.6, 1);
      b.rotation.z = Math.sin(t * 9 + d.off * 3) * 0.5;
    });
  });
  return (
    <group ref={group}>
      {birds.map((_, i) => (
        <mesh key={i} geometry={wingGeo}>
          <meshBasicMaterial color="#1f2933" side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Merchant boats sailing between docks                                */
/* ------------------------------------------------------------------ */

export function MerchantBoats({ state }: { state: GameState }) {
  const routes = useMemo(
    () =>
      SEA_ROUTES.filter((_, i) => i % 2 === 0).map(([a, b], i) => {
        const da = islandProps(a).dock;
        const db = islandProps(b).dock;
        return { a, b, from: [da.endX, da.endZ] as const, to: [db.endX, db.endZ] as const, speed: 0.035 + (i % 3) * 0.01, off: i * 0.37 };
      }),
    [],
  );
  const refs = useRef<Array<THREE.Group | null>>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    routes.forEach((r, i) => {
      const g = refs.current[i];
      if (!g) return;
      // ping-pong along the lane with a gentle curve
      const raw = (t * r.speed + r.off) % 2;
      const k = raw < 1 ? raw : 2 - raw;
      const e = k * k * (3 - 2 * k);
      const dx = r.to[0] - r.from[0];
      const dz = r.to[1] - r.from[1];
      const bend = Math.sin(e * Math.PI) * 6;
      const len = Math.hypot(dx, dz) || 1;
      const x = r.from[0] + dx * e + (-dz / len) * bend;
      const z = r.from[1] + dz * e + (dx / len) * bend;
      const dir = raw < 1 ? 1 : -1;
      g.position.set(x, SEA_LEVEL + 0.1 + Math.sin(t * 1.4 + i) * 0.07, z);
      g.rotation.y = Math.atan2(dx * dir, dz * dir);
      g.rotation.z = Math.sin(t + i) * 0.05;
    });
  });
  return (
    <group>
      {routes.map((r, i) => {
        const owner = state.players.find((p) => p.id === state.territories[r.a].ownerId);
        return (
          <group key={`${r.a}-${r.b}`} ref={(el) => (refs.current[i] = el)}>
            <Jukung color={owner?.color ?? "#e9e2cf"} scale={0.9} />
          </group>
        );
      })}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Dolphins leaping near the king when at sea                          */
/* ------------------------------------------------------------------ */

export function Dolphins() {
  const group = useRef<THREE.Group>(null);
  const state = useRef({ t: 0, x: 0, z: 0, dir: 0, next: 4 });
  useFrame((_, dt) => {
    const s = state.current;
    const g = group.current;
    if (!g) return;
    s.t += dt;
    if (s.t > s.next) {
      // pick a fresh spot in open water near the player
      const a = Math.random() * Math.PI * 2;
      s.x = player.x + Math.cos(a) * 9;
      s.z = player.z + Math.sin(a) * 9;
      s.dir = Math.random() * Math.PI * 2;
      s.t = 0;
      s.next = 5 + Math.random() * 6;
      if (groundHeight(s.x, s.z) > SEA_LEVEL - 0.6) s.next = 1;
    }
    const k = s.t / 1.4;
    g.visible = k < 1 && s.next > 1;
    if (g.visible) {
      g.children.forEach((c, i) => {
        const kk = Math.max(0, Math.min(1, k - i * 0.12));
        c.position.set(Math.sin(s.dir) * (kk * 4 - 2) + i * 0.6, SEA_LEVEL - 0.3 + Math.sin(kk * Math.PI) * 1.4, Math.cos(s.dir) * (kk * 4 - 2));
        c.rotation.set(0, s.dir, 0);
        c.rotateX(-Math.cos(kk * Math.PI) * 0.9);
      });
      g.position.set(s.x, 0, s.z);
    }
  });
  return (
    <group ref={group}>
      {[0, 1].map((i) => (
        <group key={i}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.18, 0.7, 4, 8]} />
            <meshStandardMaterial color="#6b7f95" flatShading />
          </mesh>
          <mesh position={[0, 0.2, 0]} rotation={[-0.4, 0, 0]}>
            <coneGeometry args={[0.08, 0.28, 3]} />
            <meshStandardMaterial color="#5a6d82" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Post-processing                                                     */
/* ------------------------------------------------------------------ */

export function PostFx() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom intensity={0.55} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
      <HueSaturation saturation={0.12} />
      <Vignette offset={0.32} darkness={0.55} />
    </EffectComposer>
  );
}

/* ------------------------------------------------------------------ */
/* Rain — streaks wrapped around the king                              */
/* ------------------------------------------------------------------ */

const RAIN = 700;
const RAIN_R = 22;

export function Rain() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(
    () => Array.from({ length: RAIN }, () => ({ x: (Math.random() - 0.5) * 2 * RAIN_R, y: Math.random() * 18, z: (Math.random() - 0.5) * 2 * RAIN_R, v: 16 + Math.random() * 6 })),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ camera }, dt) => {
    const m = ref.current;
    if (!m) return;
    drops.forEach((d, i) => {
      d.y -= d.v * Math.min(dt, 0.05);
      if (d.y < SEA_LEVEL) d.y += 18;
      let x = player.x + d.x;
      let z = player.z + d.z;
      // keep streaks out of the lens so they never read as poles
      const cx = x - camera.position.x;
      const cz = z - camera.position.z;
      const cd = Math.hypot(cx, cz);
      if (cd < 4) {
        x += (cx / (cd || 1)) * (4 - cd);
        z += (cz / (cd || 1)) * (4 - cd);
      }
      dummy.position.set(x, d.y, z);
      dummy.rotation.set(0, 0, 0.12);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, RAIN]} frustumCulled={false}>
      <boxGeometry args={[0.012, 0.55, 0.012]} />
      <meshBasicMaterial color="#d8e8f2" transparent opacity={0.38} depthWrite={false} fog={false} />
    </instancedMesh>
  );
}
