import { ALL_TERRITORY_IDS } from "@13k/engine";
import { useFrame } from "@react-three/fiber";
import { memo, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { TerritoryId } from "@13k/engine";
import { BIOMES, islandProps, type PropSpot, type TreeKind, type TreeSpot } from "./worldLayout";

/* ------------------------------------------------------------------ */
/* Geometry builders (merged, vertex-coloured)                          */
/* ------------------------------------------------------------------ */

function colored(geo: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  const c = new THREE.Color(hex);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) {
    arr[i] = c.r;
    arr[i + 1] = c.g;
    arr[i + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts)!;
  g.computeVertexNormals();
  return g;
}

const TRUNK = "#7a4f2c";
const TRUNK_PALM = "#9a6a3c";

function frond(angle: number, droop: number, len: number, top: number, color: string) {
  const f = new THREE.ConeGeometry(0.32, len, 4);
  f.translate(0, len / 2, 0);
  f.scale(1, 1, 0.22);
  f.rotateX(Math.PI / 2 - droop);
  f.rotateY(angle);
  f.translate(0, top, 0);
  return colored(f, color);
}

function buildTree(kind: TreeKind): THREE.BufferGeometry {
  switch (kind) {
    case "palm": {
      const trunk = new THREE.CylinderGeometry(0.09, 0.16, 2.8, 6, 3);
      trunk.translate(0, 1.4, 0);
      trunk.rotateZ(0.12);
      const top = 2.75;
      const parts = [colored(trunk, TRUNK_PALM)];
      for (let i = 0; i < 7; i++) parts.push(frond((i / 7) * Math.PI * 2, 0.35 + (i % 2) * 0.25, 1.7, top, i % 2 ? "#4c9a38" : "#5fb043"));
      for (let i = 0; i < 3; i++) {
        const c = new THREE.SphereGeometry(0.1, 5, 4);
        c.translate(Math.cos(i * 2.1) * 0.14 + 0.33, top - 0.12, Math.sin(i * 2.1) * 0.14);
        parts.push(colored(c, "#6b4a22"));
      }
      return merge(parts);
    }
    case "lontar": {
      const trunk = new THREE.CylinderGeometry(0.13, 0.17, 3.4, 6, 2);
      trunk.translate(0, 1.7, 0);
      const crown = new THREE.IcosahedronGeometry(0.95, 0);
      crown.scale(1, 0.85, 1);
      crown.translate(0, 3.6, 0);
      const parts = [colored(trunk, "#6d5038"), colored(crown, "#6f9a3a")];
      for (let i = 0; i < 9; i++) parts.push(frond((i / 9) * Math.PI * 2, 0.1, 1.05, 3.55, "#82ad45"));
      return merge(parts);
    }
    case "broad": {
      const trunk = new THREE.CylinderGeometry(0.15, 0.24, 1.8, 6);
      trunk.translate(0, 0.9, 0);
      const a = new THREE.IcosahedronGeometry(1.15, 0);
      a.translate(0, 2.3, 0);
      const b = new THREE.IcosahedronGeometry(0.85, 0);
      b.translate(0.75, 1.9, 0.2);
      const c = new THREE.IcosahedronGeometry(0.8, 0);
      c.translate(-0.6, 2.0, -0.35);
      return merge([colored(trunk, TRUNK), colored(a, "#3f8f3a"), colored(b, "#4ea443"), colored(c, "#378034")]);
    }
    case "pine": {
      const trunk = new THREE.CylinderGeometry(0.1, 0.16, 1.2, 5);
      trunk.translate(0, 0.6, 0);
      const parts = [colored(trunk, TRUNK)];
      [
        [1.1, 1.3, 1.3],
        [0.85, 1.1, 2.0],
        [0.55, 0.95, 2.65],
      ].forEach(([r, h, y], i) => {
        const cone = new THREE.ConeGeometry(r, h, 7);
        cone.translate(0, y, 0);
        parts.push(colored(cone, i % 2 ? "#2f6e3c" : "#2a6236"));
      });
      return merge(parts);
    }
    case "bush": {
      const a = new THREE.IcosahedronGeometry(0.55, 0);
      a.scale(1, 0.7, 1);
      a.translate(0, 0.35, 0);
      const b = new THREE.IcosahedronGeometry(0.4, 0);
      b.translate(0.45, 0.3, 0.1);
      return merge([colored(a, "#4d9a3c"), colored(b, "#5aab45")]);
    }
    case "frangipani": {
      const parts: THREE.BufferGeometry[] = [];
      const trunk = new THREE.CylinderGeometry(0.1, 0.16, 1.2, 6);
      trunk.translate(0, 0.6, 0);
      parts.push(colored(trunk, "#8d7360"));
      [-0.5, 0.5].forEach((tilt, i) => {
        const br = new THREE.CylinderGeometry(0.06, 0.09, 1.0, 5);
        br.translate(0, 0.5, 0);
        br.rotateZ(tilt);
        br.translate(0, 1.15, i ? 0.15 : -0.15);
        parts.push(colored(br, "#8d7360"));
        const leaves = new THREE.IcosahedronGeometry(0.6, 0);
        leaves.scale(1, 0.55, 1);
        leaves.translate(-Math.sin(tilt) * 0.8, 1.95, i ? 0.15 : -0.15);
        parts.push(colored(leaves, "#4f9b42"));
        for (let k = 0; k < 6; k++) {
          const fl = new THREE.OctahedronGeometry(0.11, 0);
          const a = (k / 6) * Math.PI * 2;
          fl.translate(-Math.sin(tilt) * 0.8 + Math.cos(a) * 0.45, 2.18, (i ? 0.15 : -0.15) + Math.sin(a) * 0.45);
          parts.push(colored(fl, k % 2 ? "#fff6e8" : "#ffc6d9"));
        }
      });
      return merge(parts);
    }
    case "clove": {
      const trunk = new THREE.CylinderGeometry(0.1, 0.15, 1.4, 6);
      trunk.translate(0, 0.7, 0);
      const crown = new THREE.IcosahedronGeometry(0.85, 1);
      crown.scale(0.85, 1.65, 0.85);
      crown.translate(0, 2.5, 0);
      const parts = [colored(trunk, TRUNK), colored(crown, "#2f7a3a")];
      for (let k = 0; k < 10; k++) {
        const bud = new THREE.OctahedronGeometry(0.08, 0);
        const a = k * 1.7;
        bud.translate(Math.cos(a) * 0.72, 1.9 + (k % 5) * 0.3, Math.sin(a) * 0.72);
        parts.push(colored(bud, "#d6452c"));
      }
      return merge(parts);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Wind                                                                */
/* ------------------------------------------------------------------ */

export const windUniform = { value: 0 };

function swayMaterial(strength: number, near = 3): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec4 wOrigin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float sway = max(0.0, position.y - 0.6) * ${strength.toFixed(3)};
          transformed.x += sin(uTime * 1.5 + wOrigin.x * 0.35 + wOrigin.z * 0.2) * sway;
          transformed.z += cos(uTime * 1.2 + wOrigin.z * 0.3) * sway * 0.6;
          // plants right next to the lens sink away smoothly instead of blocking the view
          float camD = distance(wOrigin.xz, cameraPosition.xz);
          transformed *= smoothstep(${near.toFixed(1)}, ${(near + 4.5).toFixed(1)}, camD);
        #endif`,
      );
  };
  return m;
}

/* ------------------------------------------------------------------ */
/* Instanced layers                                                    */
/* ------------------------------------------------------------------ */

const dummy = new THREE.Object3D();
const col = new THREE.Color();

function Instanced({
  geometry,
  material,
  spots,
  scale = 1,
  color,
  castShadow = true,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  spots: Array<PropSpot & { tint?: number }>;
  scale?: number;
  color: (s: PropSpot & { tint?: number }, i: number) => THREE.Color;
  castShadow?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    spots.forEach((s, i) => {
      dummy.position.set(s.x, s.y - 0.08, s.z);
      dummy.rotation.set(0, s.rot, 0);
      dummy.scale.setScalar(s.scale * scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color(s, i));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots, scale, color]);
  if (spots.length === 0) return null;
  return <instancedMesh ref={ref} args={[geometry, material, spots.length]} castShadow={castShadow} receiveShadow />;
}

const KINDS: TreeKind[] = ["palm", "lontar", "broad", "pine", "bush", "frangipani", "clove"];
const FLOWER_COLORS = ["#ff6b8b", "#ffd166", "#ffffff", "#c77dff", "#ff8c42"];

/* Shared GPU resources: built once, reused by every island */
let shared: {
  geos: Record<TreeKind, THREE.BufferGeometry>;
  treeMat: THREE.Material;
  grassMat: THREE.Material;
  rockMat: THREE.Material;
  rockGeo: THREE.BufferGeometry;
  tuftGeo: THREE.BufferGeometry;
  flowerGeo: THREE.BufferGeometry;
} | null = null;

function resources() {
  if (shared) return shared;
  const rockGeo = new THREE.DodecahedronGeometry(0.5, 0);
  rockGeo.scale(1, 0.7, 1);
  const tuftGeo = merge(
    [0, 1, 2].map((i) => {
      const c = new THREE.ConeGeometry(0.06, 0.45 + i * 0.08, 3);
      c.translate(0, 0.25, 0);
      c.rotateZ((i - 1) * 0.35);
      return colored(c, "#ffffff");
    }),
  );
  const stem = new THREE.CylinderGeometry(0.015, 0.015, 0.3, 3);
  stem.translate(0, 0.15, 0);
  const head = new THREE.OctahedronGeometry(0.08, 0);
  head.translate(0, 0.32, 0);
  shared = {
    geos: Object.fromEntries(KINDS.map((k) => [k, buildTree(k)])) as Record<TreeKind, THREE.BufferGeometry>,
    treeMat: swayMaterial(0.045),
    grassMat: swayMaterial(0.25, 0.5),
    rockMat: new THREE.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness: 0.95 }),
    rockGeo,
    tuftGeo,
    flowerGeo: merge([colored(stem, "#3d7a2e"), colored(head, "#ffffff")]),
  };
  return shared;
}

const treeColor = (s: PropSpot & { tint?: number }) => col.setHSL(0, 0, 0.88 + (s.tint ?? 0) * 0.22);
const rockColor = (_: PropSpot, i: number) => col.set(i % 3 ? "#9a948c" : "#7f7a73");
const flowerColor = (_: PropSpot, i: number) => col.set(FLOWER_COLORS[i % FLOWER_COLORS.length]);

/** Drives the wind uniform; mount once per scene */
export function Wind() {
  useFrame(({ clock }) => {
    windUniform.value = clock.elapsedTime;
  });
  return null;
}

/**
 * One island's plants. Per-island instancing keeps frustum culling useful:
 * an InstancedMesh is culled by one sphere around all its instances.
 */
export const IslandVegetation = memo(function IslandVegetation({ id, groundCover = true }: { id: TerritoryId; groundCover?: boolean }) {
  const res = resources();
  const p = islandProps(id);
  const byKind = useMemo(() => {
    const m = Object.fromEntries(KINDS.map((k) => [k, [] as TreeSpot[]])) as Record<TreeKind, TreeSpot[]>;
    for (const t of p.trees) m[t.kind].push(t);
    return m;
  }, [p]);
  const grass = BIOMES[id].grassDark;
  const tuftColor = useMemo(() => () => col.set(grass), [grass]);

  return (
    <group>
      {KINDS.map((k) => (
        <Instanced key={k} geometry={res.geos[k]} material={res.treeMat} spots={byKind[k]} scale={k === "bush" ? 1 : 1.15} color={treeColor} />
      ))}
      <Instanced geometry={res.rockGeo} material={res.rockMat} spots={p.rocks} scale={1.6} color={rockColor} />
      {groundCover && (
        <>
          <Instanced geometry={res.tuftGeo} material={res.grassMat} spots={p.tufts} castShadow={false} color={tuftColor} />
          <Instanced geometry={res.flowerGeo} material={res.grassMat} spots={p.flowers} castShadow={false} color={flowerColor} />
        </>
      )}
    </group>
  );
});

/** Every island's plants at once (menu flyover) */
export const Vegetation = memo(function Vegetation({ groundCover = true }: { groundCover?: boolean }) {
  return (
    <group>
      <Wind />
      {ALL_TERRITORY_IDS.map((id) => (
        <IslandVegetation key={id} id={id} groundCover={groundCover} />
      ))}
    </group>
  );
});
