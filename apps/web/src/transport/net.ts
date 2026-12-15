import type { GameAction, GameEvent, GameState } from "@13k/engine";

export type ServerMessage =
  | {
      type: "joined";
      roomCode: string;
      playerId: string;
      seats: Array<{ id: string; name: string; ready: boolean; color: string }>;
    }
  | {
      type: "lobby";
      seats: Array<{ id: string; name: string; ready: boolean; color: string }>;
    }
  | { type: "started"; state: GameState }
  | { type: "state"; state: GameState; events: GameEvent[] }
  | { type: "error"; message: string };

type Handlers = {
  onMessage: (msg: ServerMessage) => void;
  onClose?: () => void;
};

function wsUrl(): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = import.meta.env.VITE_WS_HOST || window.location.host;
  return `${proto}//${host}/ws`;
}

export class NetClient {
  private ws: WebSocket | null = null;
  private handlers: Handlers;

  constructor(handlers: Handlers) {
    this.handlers = handlers;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl());
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = () => reject(new Error("WebSocket gagal connect"));
      ws.onclose = () => this.handlers.onClose?.();
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as ServerMessage;
          this.handlers.onMessage(msg);
        } catch {
          /* ignore */
        }
      };
    });
  }

  private send(payload: unknown) {
    this.ws?.send(JSON.stringify(payload));
  }

  createRoom(name: string) {
    this.send({ type: "create", name });
  }

  joinRoom(code: string, name: string) {
    this.send({ type: "join", code, name });
  }

  setReady(ready: boolean) {
    this.send({ type: "ready", ready });
  }

  startGame() {
    this.send({ type: "start" });
  }

  sendAction(action: GameAction) {
    this.send({ type: "action", action });
  }

  disconnect() {
    this.ws?.close();
    this.ws = null;
  }
}
