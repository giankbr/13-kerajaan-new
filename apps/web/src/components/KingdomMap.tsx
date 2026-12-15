import { ALL_TERRITORY_IDS, type GameState, type TerritoryId } from "@13k/engine";
import { MAP_VIEWBOX, TERRITORY_PATHS } from "../lib/mapLayout";

interface Props {
  state: GameState;
  selected: TerritoryId | null;
  attackFrom: TerritoryId | null;
  capturedFlash: TerritoryId | null;
  onSelect: (id: TerritoryId) => void;
}

function fillFor(state: GameState, id: TerritoryId): string {
  const owner = state.territories[id].ownerId;
  if (!owner) return "#2a3548";
  const player = state.players.find((p) => p.id === owner);
  return player?.color ?? "#2a3548";
}

export function KingdomMap({
  state,
  selected,
  attackFrom,
  capturedFlash,
  onSelect,
}: Props) {
  const neighbors =
    attackFrom != null ? state.territories[attackFrom].neighbors : [];

  return (
    <div className="map-texture relative w-full overflow-hidden rounded-sm border border-sea-mid/40 bg-ink-soft/60">
      <svg
        viewBox={MAP_VIEWBOX}
        className="h-auto w-full"
        role="img"
        aria-label="Peta 13 kerajaan"
      >
        <defs>
          <filter id="soft">
            <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodOpacity="0.35" />
          </filter>
        </defs>
        {ALL_TERRITORY_IDS.map((id) => {
          const { d, label } = TERRITORY_PATHS[id];
          const isSelected = selected === id;
          const isFrom = attackFrom === id;
          const isTarget = attackFrom != null && neighbors.includes(id);
          const flash = capturedFlash === id;
          return (
            <g
              key={id}
              className={flash ? "anim-pulse" : undefined}
              onClick={() => onSelect(id)}
              style={{ cursor: "pointer" }}
            >
              <path
                d={d}
                fill={fillFor(state, id)}
                fillOpacity={isSelected || isFrom ? 0.95 : 0.78}
                stroke={
                  isFrom
                    ? "#e4c56a"
                    : isTarget
                      ? "#e76f51"
                      : isSelected
                        ? "#e8dcc4"
                        : "#0c1220"
                }
                strokeWidth={isSelected || isFrom || isTarget ? 3 : 1.5}
                filter="url(#soft)"
              />
              <text
                x={label[0]}
                y={label[1]}
                textAnchor="middle"
                className="pointer-events-none"
                fill="#e8dcc4"
                fontSize="11"
                fontFamily="Source Sans 3, sans-serif"
                fontWeight="600"
                opacity={0.95}
              >
                {state.territories[id].name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
