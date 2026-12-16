import { CHARACTERS, territoriesOwnedBy } from "@13k/engine";
import { ChevronRight, X } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSettings } from "../lib/settings";
import { sfx } from "../lib/sfx";
import { loadSavedGame, savedMode, useGameStore } from "../store/gameStore";
import { useWorldStore } from "../world/worldStore";
import { BrandMark } from "./BrandMark";
import { KingPortrait } from "./KingPortrait";
import { SettingsControls } from "./SettingsControls";

// The 3D flyover is heavy; load it after the menu is on screen
const Backdrop = lazy(() => import("../world/WorldScene").then((m) => ({ default: m.ArchipelagoBackdrop })));

interface MenuItem {
  key: string;
  label: string;
  sub: string;
  action: () => void;
  primary?: boolean;
}

/** Thin batik-style divider: line, diamond, line */
function Ornament() {
  return (
    <svg viewBox="0 0 240 12" className="h-3 w-60 text-gold/70" aria-hidden fill="none">
      <path d="M0 6 H104" stroke="currentColor" strokeWidth="1" />
      <path d="M136 6 H240" stroke="currentColor" strokeWidth="1" />
      <path d="M120 0 L126 6 L120 12 L114 6 Z" fill="currentColor" />
      <path d="M108 6 L111 3 L114 6 L111 9 Z M126 6 L129 3 L132 6 L129 9 Z" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

export function Home() {
  const setScreen = useGameStore((s) => s.setScreen);
  const resumeSaved = useGameStore((s) => s.resumeSaved);
  const quality = useSettings((s) => s.quality);
  const level = useWorldStore((w) => w.rpg.level);
  const saved = useMemo(() => loadSavedGame(), []);
  const adventure = savedMode() === "adventure";
  const [settingsOpen, setSettingsOpen] = useState(false);

  const human = saved?.players.find((p) => !p.isAi) ?? null;
  const ownedCount = saved && human ? territoriesOwnedBy(saved, human.id).length : 0;

  const items: MenuItem[] = [
    ...(saved
      ? [
          {
            key: "continue",
            label: "Lanjutkan",
            sub: `${human?.name ?? "Raja"} · Hari ${saved.turn}`,
            action: resumeSaved,
            primary: true,
          },
        ]
      : []),
    {
      key: "new",
      label: "Petualangan Baru",
      sub: "Pilih raja, jelajahi 13 pulau",
      action: () => setScreen("king-select"),
      primary: !saved,
    },
    { key: "classic", label: "Mode Klasik", sub: "Peta strategi bergiliran · hot-seat", action: () => setScreen("setup-hotseat") },
    { key: "settings", label: "Pengaturan", sub: "Suara & grafis", action: () => setSettingsOpen(true) },
    { key: "about", label: "Tentang", sub: "Kisah di balik Dwipantara", action: () => setScreen("about") },
  ];

  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  // Arrow keys move through the menu like a console title screen
  useEffect(() => {
    if (settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "ArrowDown" || e.code === "ArrowUp") {
        e.preventDefault();
        setActive((i) => {
          const next = (i + (e.code === "ArrowDown" ? 1 : -1) + items.length) % items.length;
          refs.current[next]?.focus();
          return next;
        });
        sfx.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items.length, settingsOpen]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => e.code === "Escape" && setSettingsOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settingsOpen]);

  return (
    <main className="relative h-full min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_70%_40%,#1d6f86_0%,#0e3a4d_45%,#0a1726_100%)]">
      {quality !== "low" && (
        <div className="anim-backdrop pointer-events-none absolute inset-0" aria-hidden>
          <Suspense fallback={null}>
            <Backdrop />
          </Suspense>
        </div>
      )}

      {/* Scrims: dark on the menu side, clear over the islands */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0f1b] via-[#0a0f1b]/75 to-[#0a0f1b]/20 md:bg-gradient-to-r md:from-[#0a0f1b]/95 md:via-[#0a0f1b]/65 md:to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0a0f1b]/80 to-transparent" />

      <div className="relative z-10 flex h-full min-h-screen flex-col justify-end px-6 pt-10 pb-24 sm:px-10 md:justify-center md:px-16 md:pb-10">
        <header className="anim-fade-up">
          <div className="flex items-center gap-3">
            <BrandMark className="h-9 w-9 text-gold" />
            <span className="eyebrow text-gold">Satukan Nusantara</span>
          </div>
          <h1 className="font-display mt-4 text-[clamp(3.6rem,9vw,7.5rem)] leading-[0.85] font-black tracking-tight text-parchment">
            Dwipantara
          </h1>
          <p className="font-display mt-3 text-lg text-parchment-dim italic md:text-xl">Kepulauan di antara samudra.</p>
          <div className="mt-6">
            <Ornament />
          </div>
        </header>

        <nav aria-label="Menu utama" className="mt-6 max-w-md">
          <ul className="flex flex-col">
            {items.map((item, i) => {
              const on = i === active;
              return (
                <li key={item.key} className="anim-fade-up" style={{ animationDelay: `${120 + i * 70}ms` }}>
                  <button
                    ref={(el) => {
                      refs.current[i] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => {
                      sfx.click();
                      item.action();
                    }}
                    className="group relative flex w-full items-center gap-4 py-2.5 pl-5 text-left outline-none"
                  >
                    <span
                      className={`absolute top-1/2 left-0 h-[70%] w-[3px] -translate-y-1/2 rounded-full bg-gold transition-all duration-200 ${
                        on ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
                      }`}
                    />
                    <span className={`min-w-0 flex-1 transition-transform duration-200 ${on ? "translate-x-1.5" : ""}`}>
                      <span
                        className={`font-display block text-[1.7rem] leading-tight font-extrabold transition-colors md:text-3xl ${
                          on ? "text-gold-bright" : item.primary ? "text-parchment" : "text-parchment/80"
                        }`}
                      >
                        {item.label}
                      </span>
                      <span className={`block text-sm transition-colors ${on ? "text-parchment" : "text-parchment-dim/80"}`}>{item.sub}</span>
                    </span>
                    <ChevronRight className={`h-5 w-5 shrink-0 text-gold transition-all duration-200 ${on ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"}`} />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Saved realm card */}
      {saved && human && (
        <button
          type="button"
          onClick={resumeSaved}
          className="panel anim-fade-up absolute right-10 bottom-10 z-10 hidden w-80 items-center gap-4 rounded-2xl p-4 text-left transition hover:border-gold/70 md:flex"
          style={{ animationDelay: "500ms" }}
          aria-label={`Lanjutkan petualangan ${human.name}, hari ${saved.turn}`}
        >
          <KingPortrait characterId={human.characterId} size={68} custom={adventure} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-gold">{adventure ? "Petualangan tersimpan" : "Permainan klasik"}</p>
            <p className="font-display truncate text-xl leading-tight font-extrabold">{human.name}</p>
            <p className="truncate text-xs text-parchment-dim">{CHARACTERS[human.characterId].title}</p>
            <p className="tabular mt-1.5 flex gap-3 text-sm text-parchment">
              <span>Hari {saved.turn}</span>
              <span>
                🏝 {ownedCount}/{saved.winTarget}
              </span>
              {adventure && <span>Lv {level}</span>}
            </p>
          </div>
        </button>
      )}

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden items-center px-16 pb-5 text-xs text-parchment-dim/80 md:flex">
        <span className="flex items-center gap-2">
          <kbd className="key">↑</kbd>
          <kbd className="key">↓</kbd> pilih
          <kbd className="key ml-2">Enter</kbd> buka
        </span>
      </footer>

      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/70 p-6 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            className="panel anim-banner w-full max-w-sm rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="settings-title" className="font-display text-2xl font-black">
                Pengaturan
              </h2>
              <button type="button" autoFocus onClick={() => setSettingsOpen(false)} aria-label="Tutup pengaturan" className="rounded-lg p-1.5 text-parchment-dim hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <SettingsControls />
          </div>
        </div>
      )}
    </main>
  );
}
