import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useState, useSyncExternalStore } from "react";
import { HeroModel, type HeroLook } from "./HeroModel";

/**
 * Head-and-shoulders portraits rendered from the real 3D models, so every
 * portrait in the UI matches the characters walking around the world.
 * A tiny hidden <PortraitStudio> canvas works through a queue, one look at a time.
 */

const SIZE = 256;
const cache = new Map<string, string>();
const waiters = new Map<string, Array<(url: string) => void>>();
const queue: Array<{ key: string; look: HeroLook }> = [];
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function requestPortrait(key: string, look: HeroLook): Promise<string> {
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    const list = waiters.get(key);
    if (list) list.push(resolve);
    else {
      waiters.set(key, [resolve]);
      queue.push({ key, look });
      emit();
    }
  });
}

export function usePortrait(key: string, look: HeroLook | null): string | null {
  const [url, setUrl] = useState(() => cache.get(key) ?? null);
  useEffect(() => {
    if (!look) return;
    let alive = true;
    const hit = cache.get(key);
    if (hit) setUrl(hit);
    else void requestPortrait(key, look).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
    // the key is the look's identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return url;
}

function Shot({ job }: { job: { key: string; look: HeroLook } }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    camera.position.set(0.36, 1.78, 1.5);
    camera.lookAt(0, 1.7, 0);
    camera.updateMatrixWorld();
    gl.render(scene, camera);
    // setTimeout, not rAF: background tabs must still finish their portraits
    const id = setTimeout(() => {
      gl.render(scene, camera);
      const url = gl.domElement.toDataURL("image/png");
      cache.set(job.key, url);
      for (const fn of waiters.get(job.key) ?? []) fn(url);
      waiters.delete(job.key);
      queue.shift();
      emit();
    }, 40);
    return () => clearTimeout(id);
  }, [gl, scene, camera, job]);
  return (
    <>
      <hemisphereLight args={["#fff3dc", "#3a4a5c", 1.1]} />
      <directionalLight position={[2, 3, 3]} intensity={2.3} />
      <directionalLight position={[-3, 2, -2]} intensity={1.2} color="#ffd59a" />
      <HeroModel look={job.look} />
    </>
  );
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const snapshot = () => queue[0] ?? null;

/** Mount once near the app root. Renders nothing visible. */
export function PortraitStudio() {
  const job = useSyncExternalStore(subscribe, snapshot);
  if (!job) return null;
  return (
    <div aria-hidden style={{ position: "fixed", left: -9999, top: 0, width: SIZE, height: SIZE, pointerEvents: "none" }}>
      <Canvas
        frameloop="always"
        dpr={1}
        gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }}
        camera={{ fov: 30, near: 0.05, far: 20 }}
        style={{ width: SIZE, height: SIZE }}
      >
        <Shot key={job.key} job={job} />
      </Canvas>
    </div>
  );
}
