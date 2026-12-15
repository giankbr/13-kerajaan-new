import { useGameStore } from "../store/gameStore";

export function Lobby() {
  const roomCode = useGameStore((s) => s.roomCode);
  const lobbySeats = useGameStore((s) => s.lobbySeats);
  const localPlayerId = useGameStore((s) => s.localPlayerId);
  const net = useGameStore((s) => s.net);
  const reset = useGameStore((s) => s.reset);
  const me = lobbySeats.find((s) => s.id === localPlayerId);
  const allReady = lobbySeats.length >= 2 && lobbySeats.every((s) => s.ready);
  const isHost = lobbySeats[0]?.id === localPlayerId;

  return (
    <main className="bg-atmosphere flex min-h-full flex-col items-center px-6 py-12">
      <div className="anim-fade-up w-full max-w-md">
        <p className="text-xs font-semibold tracking-[0.3em] text-gold uppercase">
          Lobby
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold text-parchment">
          {roomCode}
        </h1>
        <p className="mt-2 text-parchment-dim">
          Bagikan kode. Min. 2 pemain, semua ready.
        </p>

        <ul className="mt-8 space-y-2">
          {lobbySeats.map((s, i) => (
            <li
              key={s.id}
              className="flex items-center justify-between rounded-sm border border-sea-mid/40 bg-ink-soft px-3 py-2.5"
            >
              <span className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: s.color }}
                />
                <span className="text-parchment">
                  {s.name}
                  {i === 0 ? " · host" : ""}
                  {s.id === localPlayerId ? " · kamu" : ""}
                </span>
              </span>
              <span
                className={`text-xs font-semibold ${s.ready ? "text-gold" : "text-parchment-dim"}`}
              >
                {s.ready ? "Ready" : "Waiting"}
              </span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => net?.setReady(!me?.ready)}
          className="mt-6 w-full rounded-sm border border-gold/40 py-3 text-sm font-bold text-parchment hover:border-gold"
        >
          {me?.ready ? "Batal ready" : "Ready"}
        </button>

        {isHost && (
          <button
            type="button"
            disabled={!allReady}
            onClick={() => net?.startGame()}
            className="mt-3 w-full rounded-sm bg-gold py-3.5 text-sm font-bold text-ink hover:bg-gold-bright disabled:opacity-40"
          >
            Mulai perang
          </button>
        )}

        <button
          type="button"
          onClick={reset}
          className="mt-6 text-sm text-parchment-dim hover:text-parchment"
        >
          Keluar lobby
        </button>
      </div>
    </main>
  );
}
