import { ALL_TERRITORY_IDS, type GameState } from "@13k/engine";
import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import type { Objective } from "./Objective";
import { coastSegments, ISLANDS, WORLD_BOUNDS, islandProps } from "./worldLayout";
import { player, useWorldStore } from "./worldStore";

const W = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
const H = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;

export function Minimap({
  state,
  meId,
  big = false,
  objective,
}: {
  state: GameState;
  meId: string;
  big?: boolean;
  objective?: Objective | null;
}) {
  const arrow = useRef<SVGGElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const waypoint = useWorldStore((w) => w.waypoint);
  const setWaypoint = useWorldStore((w) => w.setWaypoint);

  /** Click the big map to drop a marker; click the marker again to clear it */
  const onMapClick = (e: MouseEvent<SVGSVGElement>) => {
    const el = svg.current;
    if (!big || !el) return;
    const pt = el.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = el.getScreenCTM();
    if (!ctm) return;
    const p = pt.matrixTransform(ctm.inverse());
    const x = p.x + WORLD_BOUNDS.minX;
    const z = p.y + WORLD_BOUNDS.minZ;
    if (waypoint && Math.hypot(waypoint.x - x, waypoint.z - z) < 14) setWaypoint(null);
    else setWaypoint({ x, z });
  };
  const chests = useWorldStore((w) => w.rpg.chests);
  const shrines = useWorldStore((w) => w.rpg.shrines);
  // Coastline strokes from marching-squares segments; fill from the blob circles
  const coasts = useMemo(
    () =>
      Object.fromEntries(
        ALL_TERRITORY_IDS.map((id) => [
          id,
          coastSegments(id)
            .map((sg) => `M${(sg.ax - WORLD_BOUNDS.minX).toFixed(1)} ${(sg.az - WORLD_BOUNDS.minZ).toFixed(1)}L${(sg.bx - WORLD_BOUNDS.minX).toFixed(1)} ${(sg.bz - WORLD_BOUNDS.minZ).toFixed(1)}`)
            .join(""),
        ]),
      ) as Record<string, string>,
    [],
  );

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
    <svg
      ref={svg}
      viewBox={`0 0 ${W} ${H}`}
      className={`h-full w-full ${big ? "cursor-crosshair" : ""}`}
      aria-label="Peta Nusantara"
      onClick={onMapClick}
    >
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
              strokeDasharray="6 5"
              strokeWidth={2}
            />
          )),
      )}
      {ALL_TERRITORY_IDS.map((id) => {
        const s = ISLANDS[id];
        const t = state.territories[id];
        const owner = state.players.find((p) => p.id === t.ownerId);
        const mine = t.ownerId === meId;
        const props = islandProps(id);
        return (
          <g key={id}>
            {s.blobs.map((bl, i) => (
              <circle key={i} cx={bl.x - WORLD_BOUNDS.minX} cy={bl.z - WORLD_BOUNDS.minZ} r={bl.r * 0.97} fill={mine ? "#8fcf5a" : "#6fae4c"} />
            ))}
            <path d={coasts[id]} stroke={owner?.color ?? "#cbd5e1"} strokeWidth={mine ? 3.2 : 2} strokeLinecap="round" fill="none" />
            <circle cx={s.palace[0] - WORLD_BOUNDS.minX} cy={s.palace[1] - WORLD_BOUNDS.minZ} r={3.5} fill={owner?.color ?? "#64748b"} />
            {big &&
              islandProps(id).villages.map((v, i) => (
                <path
                  key={i}
                  d="M-3 2 L-3 -1 L0 -4 L3 -1 L3 2 Z"
                  transform={`translate(${v.x - WORLD_BOUNDS.minX} ${v.z - WORLD_BOUNDS.minZ})`}
                  fill="#fef3c7"
                  stroke="#0c1220"
                  strokeWidth={0.6}
                />
              ))}
            {big && (
              <circle
                cx={islandProps(id).dock.endX - WORLD_BOUNDS.minX}
                cy={islandProps(id).dock.endZ - WORLD_BOUNDS.minZ}
                r={2.6}
                fill="#7dd3fc"
                stroke="#0c1220"
                strokeWidth={0.8}
              />
            )}
            {big &&
              props.chests
                .filter((c) => !chests.includes(c.key))
                .map((c, k) => <circle key={c.key} cx={c.x - WORLD_BOUNDS.minX} cy={c.z - WORLD_BOUNDS.minZ} r={k === 0 ? 2.2 : 1.5} fill="#facc15" />)}
            {big && (
              <path
                d="M0 -4 L3.5 2.5 L-3.5 2.5 Z"
                transform={`translate(${props.shrine.x - WORLD_BOUNDS.minX} ${props.shrine.z - WORLD_BOUNDS.minZ})`}
                fill={shrines.includes(props.shrine.key) ? "#94a3b8" : "#c4b5fd"}
                stroke="#0c1220"
                strokeWidth={0.7}
              />
            )}
            {big && (
              <text
                x={s.cx - WORLD_BOUNDS.minX}
                y={s.cz - WORLD_BOUNDS.minZ + 4}
                textAnchor="middle"
                fontSize={9}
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
      {objective && (
        <g transform={`translate(${objective.x - WORLD_BOUNDS.minX} ${objective.z - WORLD_BOUNDS.minZ})`}>
          <circle r={big ? 6 : 9} fill="none" stroke="#fde68a" strokeWidth={2.4}>
            <animate attributeName="r" values={big ? "5;12;5" : "7;16;7"} dur="1.6s" repeatCount="indefinite" />
          </circle>
          <circle r={3} fill="#fde68a" />
        </g>
      )}
      {waypoint && (
        <g transform={`translate(${waypoint.x - WORLD_BOUNDS.minX} ${waypoint.z - WORLD_BOUNDS.minZ})`}>
          <path d="M0 0 L-5 -13 A6 6 0 1 1 5 -13 Z" fill="#f97316" stroke="#0c1220" strokeWidth={1} />
          <circle cy={-15} r={2.2} fill="#fff" />
        </g>
      )}
      <g ref={arrow}>
        <circle r={big ? 5 : 7} fill="#fff" stroke="#0c1220" strokeWidth={1.5} />
        <path d={big ? "M0 -10 L4.5 0 L-4.5 0 Z" : "M0 -13 L5.5 0 L-5.5 0 Z"} fill="#ef4444" />
      </g>
    </svg>
  );
}
