import { ALL_TERRITORY_IDS, CHARACTERS, type TerritoryId } from "@13k/engine";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { ArrowLeft } from "lucide-react";
import { useRef, useState } from "react";
import * as THREE from "three";
import { useGameStore } from "../store/gameStore";
import { HeroModel, kingLook, type MotionState } from "./HeroModel";
import { useWorldStore } from "./worldStore";

function Showcase({ id }: { id: TerritoryId }) {
  const spin = useRef<THREE.Group>(null);
  const motion = useRef<MotionState>({ speed: 0 });
  useFrame(() => {
    if (spin.current) spin.current.rotation.y = Math.sin(performance.now() / 2600) * 0.7;
  });
  return (
    <group ref={spin}>
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <cylinderGeometry args={[1.1, 1.25, 0.16, 8]} />
        <meshStandardMaterial color="#3b2f22" flatShading />
      </mesh>
      <mesh position={[0, 0.005, 0]}>
        <cylinderGeometry args={[1.0, 1.0, 0.02, 8]} />
        <meshStandardMaterial color={CHARACTERS[id].color} flatShading />
      </mesh>
      <HeroModel key={id} look={kingLook(id)} motion={motion} />
    </group>
  );
}

export function KingSelect() {
  const setScreen = useGameStore((s) => s.setScreen);
  const startAdventure = useGameStore((s) => s.startAdventure);
  const sessionMode = useGameStore((s) => s.sessionMode);
  const setSessionMode = useGameStore((s) => s.setSessionMode);
  const resetRpg = useWorldStore((s) => s.resetRpg);
  const [hero, setHero] = useState<TerritoryId>("nusa");
  const [rivals, setRivals] = useState(4);
  const c = CHARACTERS[hero];

  return (
    <main className="bg-atmosphere relative grid min-h-full grid-rows-[auto_1fr] md:h-screen md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:grid-rows-1">
      {/* Left: 3D showcase */}
      <section className="relative h-[46vh] min-w-0 overflow-hidden md:h-full">
        <button
          type="button"
          onClick={() => setScreen("home")}
          className="absolute top-5 left-5 z-10 flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 text-sm text-parchment-dim backdrop-blur hover:text-parchment"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali
        </button>
        <Canvas shadows camera={{ position: [0, 1.2, 5.6], fov: 34 }} dpr={[1, 2]}>
          <color attach="background" args={["#121a2b"]} />
          <hemisphereLight args={["#ffe9c4", "#1b3a4b", 0.9]} />
          <directionalLight position={[3, 5, 4]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-4, 3, -3]} intensity={1.1} color={c.color} />
          <group position={[0, -1.15, 0]}>
            <Showcase id={hero} />
            <ContactShadows position={[0, -0.15, 0]} opacity={0.5} scale={6} blur={2.4} />
          </group>
          <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={1.1} maxPolarAngle={1.65} target={[0, 0.0, 0]} />
        </Canvas>
        <div className="pointer-events-none absolute right-0 bottom-6 left-0 px-8">
          <p className="eyebrow" style={{ color: c.accent }}>
            {c.title} · {c.region}
          </p>
          <h1 className="font-display text-5xl leading-[0.95] font-black text-parchment md:text-6xl">{c.kingName}</h1>
          <p className="font-display mt-2 max-w-md text-lg text-parchment-dim italic">“{c.quote}”</p>
        </div>
      </section>

      {/* Right: choices */}
      <section className="flex min-w-0 flex-col gap-6 overflow-y-auto border-white/10 p-6 md:border-l md:p-10">
        <div>
          <p className="eyebrow text-gold">Langkah 1</p>
          <h2 className="font-display text-3xl font-black">Pilih rajamu</h2>
          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-5 xl:grid-cols-7">
            {ALL_TERRITORY_IDS.map((id) => {
              const k = CHARACTERS[id];
              const active = id === hero;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setHero(id)}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition ${
                    active ? "border-gold bg-gold/15" : "border-white/10 bg-white/[0.03] hover:border-white/30"
                  }`}
                >
                  <span className="h-7 w-7 rounded-full border-2 border-white/30" style={{ background: k.color }} />
                  <span className="text-[11px] leading-tight font-semibold">{k.region}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="eyebrow text-gold-bright">{c.traitName}</p>
            <p className="mt-1 text-sm text-parchment">{c.traitDesc}</p>
          </div>
        </div>

        <div>
          <p className="eyebrow text-gold">Langkah 2</p>
          <h2 className="font-display text-3xl font-black">Atur petualangan</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(
              [
                { k: "quick", t: "Cepat", d: "Kuasai 7 pulau untuk menang" },
                { k: "epic", t: "Epik", d: "Satukan seluruh 13 kerajaan" },
              ] as const
            ).map((m) => (
              <button
                key={m.k}
                type="button"
                onClick={() => setSessionMode(m.k)}
                aria-pressed={sessionMode === m.k}
                className={`rounded-xl border p-3 text-left transition ${
                  sessionMode === m.k ? "border-gold bg-gold/15" : "border-white/10 hover:border-white/30"
                }`}
              >
                <p className="font-display text-xl font-extrabold">{m.t}</p>
                <p className="text-xs text-parchment-dim">{m.d}</p>
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 p-3">
            <div>
              <p className="font-semibold">Raja rival</p>
              <p className="text-xs text-parchment-dim">Dikendalikan AI, bergerak tiap malam</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setRivals(Math.max(1, rivals - 1))} className="h-8 w-8 rounded-lg bg-white/10 font-bold hover:bg-white/20" aria-label="Kurangi rival">
                −
              </button>
              <span className="font-display tabular w-6 text-center text-2xl font-black">{rivals}</span>
              <button type="button" onClick={() => setRivals(Math.min(8, rivals + 1))} className="h-8 w-8 rounded-lg bg-white/10 font-bold hover:bg-white/20" aria-label="Tambah rival">
                +
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            resetRpg();
            startAdventure(hero, rivals);
          }}
          className="mt-auto rounded-2xl bg-gold py-4 text-lg font-extrabold text-ink shadow-[0_10px_30px_rgba(201,162,39,0.35)] transition hover:bg-gold-bright"
        >
          Mulai Petualangan
        </button>
      </section>
    </main>
  );
}
