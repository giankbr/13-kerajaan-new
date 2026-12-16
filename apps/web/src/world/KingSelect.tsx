import { ALL_TERRITORY_IDS, CHARACTERS, type TerritoryId } from "@13k/engine";
import { ContactShadows } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ArrowLeft, ArrowRight, Check, Dices, Footprints, RotateCcw, ScanFace, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { KingPortrait } from "../components/KingPortrait";
import { useGameStore } from "../store/gameStore";
import { heroLook, useHeroCustom } from "./heroCustom";
import { EYE_COLORS, HAIR_COLORS, HeroModel, SKIN_TONES, type HeroLook, type MotionState } from "./HeroModel";
import { BIOMES } from "./worldLayout";
import { useWorldStore } from "./worldStore";

type Focus = "body" | "face";

/** Picking a base face clears individual tweaks so the borrowed face shows as-is */
const CLEAR_FACE = {
  gender: undefined,
  skin: undefined,
  hair: undefined,
  eyes: undefined,
  facialHair: undefined,
  hairStyle: undefined,
  build: undefined,
  brows: undefined,
  mouth: undefined,
  eyeColor: undefined,
  blush: undefined,
} as const;

const STEPS = [
  { k: "kerajaan", label: "Kerajaan" },
  { k: "wajah", label: "Wajah" },
  { k: "busana", label: "Busana" },
  { k: "mulai", label: "Mulai" },
] as const;

const FACE_TABS = [
  { k: "dasar", label: "Dasar" },
  { k: "mata", label: "Mata & mulut" },
  { k: "rambut", label: "Rambut" },
  { k: "badan", label: "Postur" },
] as const;

const HATS: Array<[HeroLook["headwear"], string]> = [
  ["crown", "Mahkota"],
  ["blangkon", "Blangkon"],
  ["iket", "Ikat"],
  ["odheng", "Odheng"],
  ["sortali", "Sortali"],
  ["sorban", "Sorban"],
  ["suntiang", "Suntiang"],
  ["dayak", "Bulu enggang"],
  ["cendrawasih", "Cendrawasih"],
  ["none", "Tanpa"],
];

/** Turntable: drag to spin, camera eases between full-body and face framing */
function Stage({ look, color, focus, walking }: { look: HeroLook; color: string; focus: Focus; walking: boolean }) {
  const spin = useRef<THREE.Group>(null);
  const motion = useRef<MotionState>({ speed: 0 });
  const { camera, gl } = useThree();
  const yaw = useRef(0.35);
  const dragging = useRef(false);
  const target = useRef(new THREE.Vector3(0, 1, 0));
  const lookAt = useRef(new THREE.Vector3(0, 1, 0));

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      dragging.current = true;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (dragging.current) yaw.current += e.movementX * 0.012;
    };
    const up = () => (dragging.current = false);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.style.cursor = "grab";
    el.style.touchAction = "none";
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
    };
  }, [gl]);

  useFrame(({ clock }, dt) => {
    motion.current.speed = walking ? 1 : 0;
    if (spin.current) {
      const idle = dragging.current ? 0 : Math.sin(clock.elapsedTime * 0.5) * 0.12;
      spin.current.rotation.y = THREE.MathUtils.lerp(spin.current.rotation.y, yaw.current + idle, Math.min(1, dt * 8));
    }
    if (focus === "face") {
      target.current.set(0.3, 1.82, 2.7);
      lookAt.current.lerp(new THREE.Vector3(0, 1.62, 0), Math.min(1, dt * 5));
    } else {
      target.current.set(0, 1.35, 5.4);
      lookAt.current.lerp(new THREE.Vector3(0, 1.0, 0), Math.min(1, dt * 5));
    }
    camera.position.lerp(target.current, Math.min(1, dt * 4));
    camera.lookAt(lookAt.current);
  });

  return (
    <>
      <hemisphereLight args={["#ffe9c4", "#1b3a4b", 0.95]} />
      <directionalLight position={[3, 5, 4]} intensity={2.3} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4, 3, -3]} intensity={1.4} color={color} />
      <group ref={spin}>
        <mesh position={[0, -0.09, 0]} receiveShadow>
          <cylinderGeometry args={[1.15, 1.3, 0.18, 10]} />
          <meshStandardMaterial color="#2c2620" flatShading />
        </mesh>
        <mesh position={[0, 0.005, 0]} receiveShadow>
          <cylinderGeometry args={[1.02, 1.02, 0.02, 10]} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.8, 0.86, 10]} />
          <meshStandardMaterial color="#e8c15a" metalness={0.5} roughness={0.4} />
        </mesh>
        <HeroModel look={look} motion={motion} />
      </group>
      <ContactShadows position={[0, -0.17, 0]} opacity={0.5} scale={7} blur={2.4} />
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
      <span className="eyebrow w-28 shrink-0 text-parchment-dim">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip<T extends string>({ value, current, onPick, children }: { value: T; current: T; onPick: (v: T) => void; children: ReactNode }) {
  const on = value === current;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onPick(value)}
      className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
        on ? "border-gold bg-gold text-ink" : "border-white/12 text-parchment hover:border-white/35"
      }`}
    >
      {children}
    </button>
  );
}

function Swatch({ color, on, onPick, label }: { color: string; on: boolean; onPick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={onPick}
      className={`h-8 w-8 rounded-full border-2 transition ${on ? "scale-110 border-gold" : "border-white/20 hover:border-white/50"}`}
      style={{ background: color }}
    />
  );
}

export function KingSelect() {
  const setScreen = useGameStore((s) => s.setScreen);
  const startAdventure = useGameStore((s) => s.startAdventure);
  const sessionMode = useGameStore((s) => s.sessionMode);
  const setSessionMode = useGameStore((s) => s.setSessionMode);
  const resetRpg = useWorldStore((s) => s.resetRpg);
  const { custom, patch, reset, randomize } = useHeroCustom();
  const [hero, setHero] = useState<TerritoryId>("nusa");
  const [rivals, setRivals] = useState(4);
  const [focus, setFocus] = useState<Focus>("body");
  const [walking, setWalking] = useState(false);
  const c = CHARACTERS[hero];
  const look = useMemo(() => heroLook(hero, custom), [hero, custom]);
  const displayName = custom.name?.trim() || c.kingName;
  const face = () => setFocus("face");
  const [step, setStep] = useState(0);
  const [faceTab, setFaceTab] = useState<(typeof FACE_TABS)[number]["k"]>("dasar");
  const go = (i: number) => {
    setStep(i);
    // frame the part of the king this step is about
    setFocus(i === 1 ? (faceTab === "badan" ? "body" : "face") : "body");
  };

  return (
    <main className="bg-atmosphere relative grid h-screen grid-rows-[36vh_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:grid-rows-1">
      {/* ---------- Showcase ---------- */}
      <section className="relative min-h-0 min-w-0 overflow-hidden md:h-full">
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse 70% 55% at 50% 45%, ${c.color}33, transparent 70%)` }} />
        <div className="absolute top-4 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-black/30 p-1 backdrop-blur">
          {(
            [
              { k: "body", Icon: User, label: "Badan" },
              { k: "face", Icon: ScanFace, label: "Wajah" },
            ] as const
          ).map(({ k, Icon, label }) => (
            <button
              key={k}
              type="button"
              aria-pressed={focus === k}
              onClick={() => setFocus(k)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${focus === k ? "bg-gold text-ink" : "text-parchment-dim hover:text-parchment"}`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={walking}
            onClick={() => setWalking(!walking)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${walking ? "bg-gold text-ink" : "text-parchment-dim hover:text-parchment"}`}
          >
            <Footprints className="h-4 w-4" /> Jalan
          </button>
        </div>
        <Canvas shadows camera={{ position: [0, 1.35, 5.4], fov: 34 }} dpr={[1, 2]}>
          <group position={[0, -0.1, 0]}>
            <Stage look={look} color={c.color} focus={focus} walking={walking} />
          </group>
        </Canvas>
        <div className="pointer-events-none absolute right-0 bottom-3 left-0 px-6 md:bottom-6 md:px-8">
          <p className="eyebrow" style={{ color: c.accent }}>
            {custom.gender === "f" && c.gender === "m" ? c.title.replace("Raja", "Ratu") : c.title} · {c.region}
          </p>
          <h1 className="font-display text-3xl leading-[0.95] font-black text-parchment md:text-5xl lg:text-6xl">{displayName}</h1>
          <p className="font-display mt-2 hidden max-w-md text-base text-parchment-dim italic md:block md:text-lg">“{c.quote}”</p>
          <p className="mt-2 hidden text-xs text-parchment-dim/80 md:block">Seret untuk memutar</p>
        </div>
      </section>

      {/* ---------- Wizard ---------- */}
      <section className="flex min-h-0 min-w-0 flex-col border-white/10 md:h-full md:border-l">
        {/* Stepper */}
        <ol className="flex items-center gap-1 border-b border-white/10 px-4 py-3 md:px-8" aria-label="Langkah">
          {STEPS.map((st, i) => {
            const on = i === step;
            const done = i < step;
            return (
              <li key={st.k} className="flex min-w-0 flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={on ? "step" : undefined}
                  className={`flex min-w-0 items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-semibold transition ${
                    on ? "bg-gold/15 text-gold-bright" : "text-parchment-dim hover:text-parchment"
                  }`}
                >
                  <span
                    className={`tabular grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                      on ? "bg-gold text-ink" : done ? "bg-emerald-500/80 text-white" : "bg-white/10"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  <span className="truncate max-sm:hidden">{st.label}</span>
                </button>
                {i < STEPS.length - 1 && <span className="h-px flex-1 bg-white/10" />}
              </li>
            );
          })}
        </ol>

        <div key={step} className="anim-fade-up min-h-0 flex-1 overflow-y-auto p-5 md:p-8">
          {/* ---- 1 Kerajaan ---- */}
          {step === 0 && (
            <div>
              <h2 className="font-display text-3xl font-black">Pilih kerajaanmu</h2>
              <p className="mt-1 text-sm text-parchment-dim">Menentukan kemampuan khusus dan pulau tempat kamu memulai.</p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                {ALL_TERRITORY_IDS.map((id) => {
                  const k = CHARACTERS[id];
                  const active = id === hero;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => (setHero(id), setFocus("body"))}
                      aria-pressed={active}
                      className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                        active ? "border-gold bg-gold/15" : "border-white/10 bg-white/[0.03] hover:border-white/30"
                      }`}
                    >
                      <KingPortrait characterId={id} size={44} className="!border-0" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm leading-tight font-bold">{k.region}</span>
                        <span className="block truncate text-[11px] text-parchment-dim">{k.traitName}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="eyebrow" style={{ color: c.accent }}>
                  {c.kingName} · {c.title}
                </p>
                <p className="font-display mt-1 text-xl font-extrabold text-gold-bright">{c.traitName}</p>
                <p className="mt-0.5 text-sm text-parchment">{c.traitDesc}</p>
                <p className="mt-2 text-xs text-parchment-dim">Tanah air: {BIOMES[hero].label}</p>
              </div>
            </div>
          )}

          {/* ---- 2 Wajah ---- */}
          {step === 1 && (
            <div>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl font-black">Wajah & postur</h2>
                  <p className="mt-1 text-sm text-parchment-dim">Mulai dari wajah raja mana pun, lalu ubah sesukamu.</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button type="button" onClick={() => (randomize(), face())} className="flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-sm font-semibold hover:border-gold/60">
                    <Dices className="h-4 w-4" /> Acak
                  </button>
                  <button type="button" onClick={reset} className="flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-sm font-semibold text-parchment-dim hover:border-white/35">
                    <RotateCcw className="h-4 w-4" /> Asli
                  </button>
                </div>
              </div>

              <div className="mt-4 flex gap-1 rounded-xl bg-white/[0.04] p-1">
                {FACE_TABS.map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    aria-pressed={faceTab === t.k}
                    onClick={() => (setFaceTab(t.k), setFocus(t.k === "badan" ? "body" : "face"))}
                    className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition ${faceTab === t.k ? "bg-gold text-ink" : "text-parchment-dim hover:text-parchment"}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-4">
                {faceTab === "dasar" && (
                  <>
                    <Row label="Wajah dari">
                      {ALL_TERRITORY_IDS.map((id) => {
                        const on = (custom.faceFrom ?? hero) === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            title={`Wajah ${CHARACTERS[id].kingName}`}
                            aria-label={`Pakai wajah ${CHARACTERS[id].kingName}`}
                            aria-pressed={on}
                            onClick={() => (patch({ ...CLEAR_FACE, faceFrom: id }), face())}
                            className={`overflow-hidden rounded-lg border-2 transition ${on ? "border-gold" : "border-transparent opacity-70 hover:opacity-100"}`}
                          >
                            <KingPortrait characterId={id} size={42} className="!rounded-md !border-0" />
                          </button>
                        );
                      })}
                    </Row>
                    <Row label="Gelar">
                      <Chip value="m" current={look.gender} onPick={(v) => patch({ gender: v, facialHair: undefined, hairStyle: undefined })}>
                        Raja
                      </Chip>
                      <Chip value="f" current={look.gender} onPick={(v) => patch({ gender: v, facialHair: "none", hairStyle: "gelung" })}>
                        Ratu
                      </Chip>
                    </Row>
                    <Row label="Kulit">
                      {SKIN_TONES.map((sk, i) => (
                        <Swatch key={sk} color={sk} label={`Warna kulit ${i + 1}`} on={look.skin === sk} onPick={() => (patch({ skin: sk }), face())} />
                      ))}
                    </Row>
                  </>
                )}

                {faceTab === "mata" && (
                  <>
                    <Row label="Bentuk mata">
                      {(
                        [
                          ["bulat", "Ramah"],
                          ["tajam", "Tegas"],
                          ["sayu", "Teduh"],
                        ] as const
                      ).map(([v, l]) => (
                        <Chip key={v} value={v} current={look.eyes ?? "bulat"} onPick={(x) => patch({ eyes: x })}>
                          {l}
                        </Chip>
                      ))}
                    </Row>
                    <Row label="Warna mata">
                      {EYE_COLORS.map((e, i) => (
                        <Swatch key={e} color={e} label={["Cokelat tua", "Cokelat madu", "Hitam", "Hijau zaitun"][i]} on={(look.eyeColor ?? EYE_COLORS[0]) === e} onPick={() => patch({ eyeColor: e })} />
                      ))}
                    </Row>
                    <Row label="Alis">
                      {(
                        [
                          ["lengkung", "Lengkung"],
                          ["tegas", "Tegas"],
                          ["tipis", "Tipis"],
                        ] as const
                      ).map(([v, l]) => (
                        <Chip key={v} value={v} current={look.brows ?? (look.eyes === "tajam" ? "tegas" : "lengkung")} onPick={(x) => patch({ brows: x })}>
                          {l}
                        </Chip>
                      ))}
                    </Row>
                    <Row label="Mulut">
                      {(
                        [
                          ["senyum", "Senyum"],
                          ["kalem", "Kalem"],
                          ["lebar", "Tertawa"],
                        ] as const
                      ).map(([v, l]) => (
                        <Chip key={v} value={v} current={look.mouth ?? "senyum"} onPick={(x) => patch({ mouth: x })}>
                          {l}
                        </Chip>
                      ))}
                    </Row>
                    <Row label="Pipi">
                      <Chip value="on" current={(look.blush ?? true) ? "on" : "off"} onPick={() => patch({ blush: true })}>
                        Merona
                      </Chip>
                      <Chip value="off" current={(look.blush ?? true) ? "on" : "off"} onPick={() => patch({ blush: false })}>
                        Polos
                      </Chip>
                    </Row>
                  </>
                )}

                {faceTab === "rambut" && (
                  <>
                    <Row label="Gaya rambut">
                      {(
                        [
                          ["pendek", "Pendek"],
                          ["gelung", "Gelung"],
                          ["panjang", "Panjang"],
                          ["plontos", "Plontos"],
                        ] as const
                      ).map(([v, l]) => (
                        <Chip key={v} value={v} current={look.hairStyle ?? "pendek"} onPick={(x) => patch({ hairStyle: x })}>
                          {l}
                        </Chip>
                      ))}
                    </Row>
                    <Row label="Warna rambut">
                      {HAIR_COLORS.map((h, i) => (
                        <Swatch key={h} color={h} label={["Hitam", "Cokelat", "Uban"][i]} on={look.hair === h} onPick={() => patch({ hair: h })} />
                      ))}
                    </Row>
                    {look.gender === "m" && (
                      <Row label="Kumis & janggut">
                        {(
                          [
                            ["none", "Klimis"],
                            ["kumis", "Kumis"],
                            ["janggut", "Janggut"],
                            ["brewok", "Brewok"],
                          ] as const
                        ).map(([v, l]) => (
                          <Chip key={v} value={v} current={look.facialHair ?? "none"} onPick={(x) => patch({ facialHair: x })}>
                            {l}
                          </Chip>
                        ))}
                      </Row>
                    )}
                  </>
                )}

                {faceTab === "badan" && (
                  <Row label="Postur">
                    {(
                      [
                        ["ramping", "Ramping"],
                        ["gagah", "Gagah"],
                      ] as const
                    ).map(([v, l]) => (
                      <Chip key={v} value={v} current={look.build ?? "ramping"} onPick={(x) => patch({ build: x })}>
                        {l}
                      </Chip>
                    ))}
                  </Row>
                )}
              </div>
            </div>
          )}

          {/* ---- 3 Busana ---- */}
          {step === 2 && (
            <div>
              <h2 className="font-display text-3xl font-black">Busana kerajaan</h2>
              <p className="mt-1 text-sm text-parchment-dim">Bebas dicampur — pakaian dan tutup kepala tidak harus dari kerajaanmu.</p>
              <p className="eyebrow mt-6 text-parchment-dim">Pakaian</p>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
                {ALL_TERRITORY_IDS.map((id) => {
                  const on = (custom.outfitFrom ?? hero) === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => (patch({ outfitFrom: id, headwear: undefined }), setFocus("body"))}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                        on ? "border-gold bg-gold/15" : "border-white/10 bg-white/[0.03] hover:border-white/30"
                      }`}
                    >
                      <span className="h-5 w-5 shrink-0 rounded-full border-2 border-white/30" style={{ background: CHARACTERS[id].color }} />
                      <span className="truncate">{CHARACTERS[id].region}</span>
                    </button>
                  );
                })}
              </div>
              <p className="eyebrow mt-6 text-parchment-dim">Tutup kepala</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {HATS.map(([v, l]) => (
                  <Chip key={v} value={v} current={look.headwear} onPick={(x) => (patch({ headwear: x }), face())}>
                    {l}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          {/* ---- 4 Petualangan ---- */}
          {step === 3 && (
            <div>
              <h2 className="font-display text-3xl font-black">Mulai petualangan</h2>
              <p className="mt-1 text-sm text-parchment-dim">Beri nama rajamu dan tentukan seberapa besar tantangannya.</p>
              <label className="eyebrow mt-6 block text-parchment-dim" htmlFor="king-name">
                Nama
              </label>
              <input
                id="king-name"
                value={custom.name ?? ""}
                onChange={(e) => patch({ name: e.target.value.slice(0, 28) })}
                placeholder={c.kingName}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-ink-soft px-4 py-3 text-base text-parchment placeholder:text-parchment-dim/60 focus:border-gold focus:outline-none"
              />
              <p className="eyebrow mt-6 text-parchment-dim">Tujuan</p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(
                  [
                    { k: "quick", t: "Cepat", d: "Kuasai 7 pulau untuk menang" },
                    { k: "epic", t: "Epik", d: "Satukan seluruh 13 pulau" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.k}
                    type="button"
                    onClick={() => setSessionMode(m.k)}
                    aria-pressed={sessionMode === m.k}
                    className={`rounded-xl border p-3.5 text-left transition ${sessionMode === m.k ? "border-gold bg-gold/15" : "border-white/10 hover:border-white/30"}`}
                  >
                    <p className="font-display text-xl font-extrabold">{m.t}</p>
                    <p className="text-xs text-parchment-dim">{m.d}</p>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 p-3.5">
                <div>
                  <p className="font-semibold">Raja rival</p>
                  <p className="text-xs text-parchment-dim">Dikendalikan AI, bergerak tiap malam</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setRivals(Math.max(1, rivals - 1))} className="h-9 w-9 rounded-lg bg-white/10 font-bold hover:bg-white/20" aria-label="Kurangi rival">
                    −
                  </button>
                  <span className="font-display tabular w-6 text-center text-2xl font-black">{rivals}</span>
                  <button type="button" onClick={() => setRivals(Math.min(8, rivals + 1))} className="h-9 w-9 rounded-lg bg-white/10 font-bold hover:bg-white/20" aria-label="Tambah rival">
                    +
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer nav */}
        <div className="flex items-center gap-3 border-t border-white/10 bg-ink/60 p-4 backdrop-blur md:px-8">
          <button
            type="button"
            onClick={() => (step === 0 ? setScreen("home") : go(step - 1))}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold hover:border-white/40"
          >
            <ArrowLeft className="h-4 w-4" /> {step === 0 ? "Menu" : "Kembali"}
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={() => go(step + 1)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gold py-3 text-base font-extrabold text-ink transition hover:bg-gold-bright">
              Lanjut: {STEPS[step + 1].label} <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                resetRpg();
                startAdventure(hero, rivals);
              }}
              className="flex-1 rounded-xl bg-gold py-3 text-base font-extrabold text-ink shadow-[0_10px_30px_rgba(201,162,39,0.35)] transition hover:bg-gold-bright"
            >
              Mulai sebagai {displayName}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
