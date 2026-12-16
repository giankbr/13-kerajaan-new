import {
  PLAYER_COLORS,
  applyAction,
  createGame,
  type GameAction,
  type GameState,
} from "@13k/engine";
import type { WebSocket } from "ws";

export interface Seat {
  id: string;
  name: string;
  color: string;
  ready: boolean;
  ws: WebSocket;
  lastSeen: number;
}

export interface Room {
  code: string;
  seats: Seat[];
  state: GameState | null;
  hostId: string;
  disconnectTimers: Map<string, ReturnType<typeof setTimeout>>;
}

const rooms = new Map<string, Room>();

function code6(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function getRoom(code: string): Room | undefined {
  return rooms.get(code.toUpperCase());
}

export function createRoom(ws: WebSocket, name: string): { room: Room; seat: Seat } {
  let code = code6();
  while (rooms.has(code)) code = code6();

  const seat: Seat = {
    id: `p1`,
    name: name.slice(0, 24) || "Raja",
    color: PLAYER_COLORS[0],
    ready: false,
    ws,
    lastSeen: Date.now(),
  };

  const room: Room = {
    code,
    seats: [seat],
    state: null,
    hostId: seat.id,
    disconnectTimers: new Map(),
  };
  rooms.set(code, room);
  return { room, seat };
}

export function joinRoom(
  code: string,
  ws: WebSocket,
  name: string,
): { room: Room; seat: Seat } | { error: string } {
  const room = getRoom(code);
  if (!room) return { error: "Room tidak ditemukan" };
  if (room.state) return { error: "Game sudah mulai" };
  if (room.seats.length >= 13) return { error: "Room penuh" };

  const idx = room.seats.length;
  const seat: Seat = {
    id: `p${idx + 1}`,
    name: name.slice(0, 24) || `Raja ${idx + 1}`,
    color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
    ready: false,
    ws,
    lastSeen: Date.now(),
  };
  room.seats.push(seat);
  return { room, seat };
}

export function seatPublic(room: Room) {
  return room.seats.map((s) => ({
    id: s.id,
    name: s.name,
    ready: s.ready,
    color: s.color,
  }));
}

export function broadcast(room: Room, payload: unknown, except?: WebSocket) {
  const data = JSON.stringify(payload);
  for (const seat of room.seats) {
    if (except && seat.ws === except) continue;
    if (seat.ws.readyState === 1) seat.ws.send(data);
  }
}

export function findSeatByWs(ws: WebSocket): { room: Room; seat: Seat } | null {
  for (const room of rooms.values()) {
    const seat = room.seats.find((s) => s.ws === ws);
    if (seat) return { room, seat };
  }
  return null;
}

export function setReady(room: Room, seatId: string, ready: boolean) {
  const seat = room.seats.find((s) => s.id === seatId);
  if (seat) seat.ready = ready;
}

export function startRoom(room: Room): { error?: string } {
  if (room.seats[0]?.id !== room.hostId) return { error: "Hanya host" };
  if (room.seats.length < 2) return { error: "Min. 2 pemain" };
  if (!room.seats.every((s) => s.ready)) return { error: "Semua harus ready" };
  room.state = createGame({
    players: room.seats.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
    })),
  });
  return {};
}

export function applyRoomAction(
  room: Room,
  action: GameAction,
): { error?: string } {
  if (!room.state) return { error: "Game belum mulai" };
  // Exploration rewards are single-player only; the server can't verify them
  if (action.type === "reward" || action.type === "boon") {
    return { error: "Aksi ini hanya untuk mode petualangan" };
  }
  const result = applyAction(room.state, action);
  if (result.error) return { error: result.error };
  room.state = result.state;
  broadcast(room, { type: "state", state: result.state, events: result.events });
  return {};
}

export function handleDisconnect(ws: WebSocket) {
  const found = findSeatByWs(ws);
  if (!found) return;
  const { room, seat } = found;

  if (!room.state) {
    room.seats = room.seats.filter((s) => s.id !== seat.id);
    if (room.seats.length === 0) {
      rooms.delete(room.code);
      return;
    }
    room.hostId = room.seats[0].id;
    broadcast(room, { type: "lobby", seats: seatPublic(room) });
    return;
  }

  // In-game: hold seat 60s then auto-skip if still their turn
  const timer = setTimeout(() => {
    room.disconnectTimers.delete(seat.id);
    if (!room.state) return;
    if (room.state.activePlayerId === seat.id && !room.state.winnerId) {
      applyRoomAction(room, { type: "endTurn", playerId: seat.id });
    }
  }, 60_000);
  room.disconnectTimers.set(seat.id, timer);
}

export function reconnectNote(room: Room, seatId: string, ws: WebSocket) {
  const seat = room.seats.find((s) => s.id === seatId);
  if (!seat) return;
  const t = room.disconnectTimers.get(seatId);
  if (t) clearTimeout(t);
  room.disconnectTimers.delete(seatId);
  seat.ws = ws;
  seat.lastSeen = Date.now();
}
