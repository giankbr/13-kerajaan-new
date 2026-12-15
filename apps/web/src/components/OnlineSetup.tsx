import { useState } from "react";
import { useGameStore } from "../store/gameStore";
import { NetClient } from "../transport/net";

export function OnlineSetup() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setNet = useGameStore((s) => s.setNet);
  const setLobby = useGameStore((s) => s.setLobby);
  const applyRemoteState = useGameStore((s) => s.applyRemoteState);
  const [name, setName] = useState("Raja Online");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function withClient(run: (client: NetClient) => void) {
    setBusy(true);
    setError(null);
    const client = new NetClient({
      onMessage: (msg) => {
        if (msg.type === "joined") {
          setLobby(msg.roomCode, msg.seats, msg.playerId);
        } else if (msg.type === "lobby") {
          useGameStore.setState({ lobbySeats: msg.seats });
        } else if (msg.type === "started") {
          applyRemoteState(msg.state, msg.state.log.slice(-5));
        } else if (msg.type === "state") {
          applyRemoteState(msg.state, msg.events);
        } else if (msg.type === "error") {
          setError(msg.message);
          useGameStore.setState({ lastError: msg.message });
        }
      },
      onClose: () => {
        setError("Koneksi terputus");
      },
    });
    try {
      await client.connect();
      setNet(client);
      run(client);
    } catch {
      setError("Gagal connect ke server. Jalankan `pnpm dev:server`.");
      client.disconnect();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="bg-atmosphere flex min-h-full flex-col items-center px-6 py-12">
      <div className="anim-fade-up w-full max-w-md">
        <button
          type="button"
          onClick={() => setScreen("home")}
          className="mb-6 text-sm text-parchment-dim hover:text-parchment"
        >
          ← Beranda
        </button>
        <h1 className="font-display text-4xl font-bold text-parchment">Online</h1>
        <p className="mt-2 text-parchment-dim">Buat atau gabung room.</p>

        <label className="mt-8 block text-xs font-semibold tracking-wider text-gold uppercase">
          Nama
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-2 w-full rounded-sm border border-sea-mid/60 bg-ink-soft px-3 py-2.5 text-parchment outline-none focus:border-gold"
        />

        {error && <p className="mt-3 text-sm text-ember">{error}</p>}

        <button
          type="button"
          disabled={busy || !name.trim()}
          onClick={() => withClient((c) => c.createRoom(name.trim()))}
          className="mt-6 w-full rounded-sm bg-gold py-3.5 text-sm font-bold text-ink hover:bg-gold-bright disabled:opacity-40"
        >
          Buat room
        </button>

        <div className="my-6 flex items-center gap-3 text-xs text-parchment-dim">
          <span className="h-px flex-1 bg-sea-mid/50" />
          atau
          <span className="h-px flex-1 bg-sea-mid/50" />
        </div>

        <label className="block text-xs font-semibold tracking-wider text-gold uppercase">
          Kode room
        </label>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={6}
          placeholder="ABC123"
          className="mt-2 w-full rounded-sm border border-sea-mid/60 bg-ink-soft px-3 py-2.5 tracking-[0.3em] text-parchment outline-none focus:border-gold"
        />
        <button
          type="button"
          disabled={busy || !name.trim() || code.length < 4}
          onClick={() => withClient((c) => c.joinRoom(code.trim(), name.trim()))}
          className="mt-4 w-full rounded-sm border border-gold/40 py-3.5 text-sm font-bold text-parchment hover:border-gold disabled:opacity-40"
        >
          Gabung
        </button>
      </div>
    </main>
  );
}
