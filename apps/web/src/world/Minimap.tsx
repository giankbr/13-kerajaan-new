import { ALL_TERRITORY_IDS, type GameState } from "@13k/engine";
import { useEffect, useRef } from "react";
import { ISLANDS, WORLD_BOUNDS, islandProps } from "./worldLayout";
import { player, useWorldStore } from "./worldStore";

const W = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
const H = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;

export function Minimap({
  state,
  meId,
  big = false,
}: {
  state: GameState;
  meId: string;
  big?: boolean;
}) {
  const arrow = useRef<SVGGElement>(null);
  const chests = useWorldStore((w) => w.rpg.chests);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      arrow.current?.setAttribute(
        "transform",
        `translate(${player.x - WORLD_BOUNDS.minX} ${player.z - WORLD_BOUNDS.minZ}) rotate(${(-player.rot * 180) / Math.PI + 180})`,
      );
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" aria-label="Peta Nusantara">
      <rect width={W} height={H} fill="#155e75" rx={big ? 0 : 6} />
      {/* sea routes */}
      {ALL_TERRITORY_IDS.flatMap((id) =>
        state.territories[id].neighbors
          .filter((n) => n > id)
          .map((n) => (
            <line
              key={`${id}-${n}`}
              x1={ISLANDS[id].cx - WORLD_BOUNDS.minX}
              y1={ISLANDS[id].cz - WORLD_BOUNDS.minZ}
              x2={ISLANDS[n].cx - WORLD_BOUNDS.minX}
              y2={ISLANDS[n].cz - WORLD_BOUNDS.minZ}
              stroke="#fef3c7"
              strokeOpacity={0.35}
              strokeDasharray="2 2"
              strokeWidth={0.8}
            />
          )),
      )}
      {ALL_TERRITORY_IDS.map((id) => {
        const s = ISLANDS[id];
        const t = state.territories[id];
        const owner = state.players.find((p) => p.id === t.ownerId);
        const mine = t.ownerId === meId;
        const chest = islandProps(id).chest;
        return (
          <g key={id}>
            <circle
              cx={s.cx - WORLD_BOUNDS.minX}
              cy={s.cz - WORLD_BOUNDS.minZ}
              r={s.radius}
              fill="#7cbf4f"
              stroke={owner?.color ?? "#94a3b8"}
              strokeWidth={mine ? 2.6 : 1.6}
            />
            <circle cx={s.palace[0] - WORLD_BOUNDS.minX} cy={s.palace[1] - WORLD_BOUNDS.minZ} r={1.8} fill={owner?.color ?? "#64748b"} />
            {big && !chests.includes(chest.key) && (
              <circle cx={chest.x - WORLD_BOUNDS.minX} cy={chest.z - WORLD_BOUNDS.minZ} r={0.9} fill="#facc15" />
            )}
            {big && (
              <text
                x={s.cx - WORLD_BOUNDS.minX}
                y={s.cz - WORLD_BOUNDS.minZ + s.radius + 4.5}
                textAnchor="middle"
                fontSize={3.4}
                fontWeight={700}
                fill="#fff"
                style={{ fontFamily: "var(--font-body)" }}
              >
                {t.name}
              </text>
            )}
          </g>
        );
      })}
      <g ref={arrow}>
        <circle r={big ? 2.4 : 3} fill="#fff" />
        <path d={big ? "M0 -4.2 L2 0 L-2 0 Z" : "M0 -5 L2.4 0 L-2.4 0 Z"} fill="#ef4444" />
      </g>
    </svg>
  );
}
