import { UNIT_LABEL, type GameEvent } from "@13k/engine";

function label(e: GameEvent): string {
  switch (e.type) {
    case "turnStart":
      return `Giliran ${e.playerId} — Turn ${e.turn}`;
    case "recruit":
      return `Rekrut ${e.amount} ${UNIT_LABEL[e.unit]} (−${e.cost}g)`;
    case "train":
      return `Latih ${e.amount} ${UNIT_LABEL[e.unit]}`;
    case "trainComplete":
      return `Latihan selesai: +${e.amount} ${UNIT_LABEL[e.unit]}`;
    case "build":
      return e.building === "antiCorruption"
        ? `Berantas koruptor! Korupsi tersisa ${e.level}%`
        : `Bangun ${e.building} Lv${e.level}`;
    case "politics":
      return e.summary;
    case "hunt":
      return e.summary;
    case "move":
      return `Pindah ${e.troops} pasukan: ${e.fromId} → ${e.toId}`;
    case "battle":
      return e.captured
        ? `Taklukkan ${e.toId}! (${e.atkStrength} vs ${e.defStrength})`
        : `Serangan ke ${e.toId} gagal (${e.atkStrength} vs ${e.defStrength})`;
    case "kingdomEvent":
      return e.summary;
    case "income":
      return `Pendapatan +${e.gold}g`;
    case "victory":
      return `${e.playerId} resmi jadi Kaisar Nusantara!`;
    default:
      return "";
  }
}

export function EventLog({ events }: { events: GameEvent[] }) {
  if (!events.length) return null;
  return (
    <ul className="max-h-24 space-y-0.5 overflow-y-auto text-[11px] text-parchment-dim">
      {events.slice(-6).map((e, i) => (
        <li key={i} className="truncate">
          · {label(e)}
        </li>
      ))}
    </ul>
  );
}
