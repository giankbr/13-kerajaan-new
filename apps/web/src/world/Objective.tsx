import { ALL_TERRITORY_IDS, bestStagingFor, type GameState } from "@13k/engine";
import { Navigation } from "lucide-react";
import { useEffect, useRef } from "react";
import { islandProps, ISLANDS } from "./worldLayout";
import { capitalOf, player, QUESTS, type RpgState } from "./worldStore";

export interface Objective {
  label: string;
  x: number;
  z: number;
}

function nearest<T extends { x: number; z: number }>(items: T[]): T | null {
  let best: T | null = null;
  let bestD = Infinity;
  for (const it of items) {
    const d = Math.hypot(it.x - player.x, it.z - player.z);
    if (d < bestD) {
      bestD = d;
      best = it;
    }
  }
  return best;
}

/** Where the first unfinished quest wants you to go */
export function currentObjective(rpg: RpgState, state: GameState, meId: string): Objective | null {
  const quest = QUESTS.find((q) => !rpg.claimed.includes(q.id));
  const id = quest?.id ?? "conquer";

  if (id === "visit") {
    const t = nearest(
      ALL_TERRITORY_IDS.filter((i) => !rpg.visited.includes(i)).map((i) => ({ id: i, x: ISLANDS[i].cx, z: ISLANDS[i].cz })),
    );
    return t && { label: `Jelajahi ${state.territories[t.id].name}`, x: t.x, z: t.z };
  }
  if (id === "talk") {
    const npc = nearest(ALL_TERRITORY_IDS.flatMap((i) => islandProps(i).npcs).filter((n) => !rpg.talked.includes(n.key)));
    return npc && { label: `Bicara dengan ${npc.name}`, x: npc.x, z: npc.z };
  }
  if (id === "chest") {
    const c = nearest(ALL_TERRITORY_IDS.map((i) => islandProps(i).chests[0]).filter((c) => !rpg.chests.includes(c.key)));
    return c && { label: `Peti harta di ${state.territories[c.territoryId].name}`, x: c.x, z: c.z };
  }
  if (id === "shrine") {
    const sh = nearest(ALL_TERRITORY_IDS.map((i) => islandProps(i).shrine).filter((x) => !rpg.shrines.includes(x.key)));
    return sh && { label: `Petilasan ${state.territories[sh.territoryId].name}`, x: sh.x, z: sh.z };
  }
  if (id === "build") {
    const cap = capitalOf(state, meId);
    if (!cap) return null;
    const s = ISLANDS[cap];
    return { label: `Balairung ${state.territories[cap].name}`, x: s.gate[0], z: s.gate[1] };
  }
  // conquer / realm: the closest island you can actually strike from your lands
  const targets = ALL_TERRITORY_IDS.filter((i) => state.territories[i].ownerId !== meId && bestStagingFor(state, meId, i));
  const t = nearest(targets.map((i) => ({ id: i, x: ISLANDS[i].gate[0], z: ISLANDS[i].gate[1] })));
  return t && { label: `Serbu ${state.territories[t.id].name}`, x: t.x, z: t.z };
}

/** Top-centre compass pointing at the current objective, relative to the camera */
export function ObjectiveCompass({ objective }: { objective: Objective | null }) {
  const arrow = useRef<HTMLSpanElement>(null);
  const dist = useRef<HTMLSpanElement>(null);
  const obj = useRef(objective);
  obj.current = objective;

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const o = obj.current;
      if (o && arrow.current && dist.current) {
        const dx = o.x - player.x;
        const dz = o.z - player.z;
        const fx = -Math.sin(player.camYaw);
        const fz = -Math.cos(player.camYaw);
        const rx = Math.cos(player.camYaw);
        const rz = -Math.sin(player.camYaw);
        const sx = dx * rx + dz * rz;
        const sy = dx * fx + dz * fz;
        arrow.current.style.transform = `rotate(${(Math.atan2(sx, sy) * 180) / Math.PI}deg)`;
        const d = Math.hypot(dx, dz);
        dist.current.textContent = d < 4 ? "di sini" : `${Math.round(d)} m`;
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!objective) return null;
  return (
    <div className="panel pointer-events-none flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 text-sm whitespace-nowrap">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-gold/20">
        <span ref={arrow} className="inline-block transition-transform duration-100">
          <Navigation className="h-4 w-4 fill-gold-bright text-gold-bright" style={{ transform: "rotate(-45deg)" }} />
        </span>
      </span>
      <span className="font-semibold">{objective.label}</span>
      <span ref={dist} className="tabular text-xs text-parchment-dim" />
    </div>
  );
}
