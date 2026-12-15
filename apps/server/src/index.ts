import type { GameAction } from "@13k/engine";
import { createServer } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import {
  applyRoomAction,
  broadcast,
  createRoom,
  findSeatByWs,
  handleDisconnect,
  joinRoom,
  seatPublic,
  setReady,
  startRoom,
} from "./rooms.js";

type ClientMsg =
  | { type: "create"; name: string }
  | { type: "join"; code: string; name: string }
  | { type: "ready"; ready: boolean }
  | { type: "start" }
  | { type: "action"; action: GameAction };

function send(ws: WebSocket, payload: unknown) {
  if (ws.readyState === 1) ws.send(JSON.stringify(payload));
}

const server = createServer((req, res) => {
  if (req.url === "/api/health") {
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(JSON.stringify({ ok: true, name: "13-kerajaan" }));
    return;
  }
  res.writeHead(404);
  res.end("Not found");
});

const wss = new WebSocketServer({ server, path: "/ws" });

wss.on("connection", (ws) => {
  ws.on("message", (data) => {
    let msg: ClientMsg;
    try {
      msg = JSON.parse(String(data)) as ClientMsg;
    } catch {
      send(ws, { type: "error", message: "Invalid JSON" });
      return;
    }

    if (msg.type === "create") {
      const { room, seat } = createRoom(ws, msg.name);
      send(ws, {
        type: "joined",
        roomCode: room.code,
        playerId: seat.id,
        seats: seatPublic(room),
      });
      return;
    }

    if (msg.type === "join") {
      const result = joinRoom(msg.code, ws, msg.name);
      if ("error" in result) {
        send(ws, { type: "error", message: result.error });
        return;
      }
      const { room, seat } = result;
      send(ws, {
        type: "joined",
        roomCode: room.code,
        playerId: seat.id,
        seats: seatPublic(room),
      });
      broadcast(room, { type: "lobby", seats: seatPublic(room) }, ws);
      return;
    }

    const found = findSeatByWs(ws);
    if (!found) {
      send(ws, { type: "error", message: "Belum join room" });
      return;
    }
    const { room, seat } = found;

    if (msg.type === "ready") {
      setReady(room, seat.id, msg.ready);
      broadcast(room, { type: "lobby", seats: seatPublic(room) });
      return;
    }

    if (msg.type === "start") {
      if (seat.id !== room.hostId) {
        send(ws, { type: "error", message: "Hanya host" });
        return;
      }
      const result = startRoom(room);
      if (result.error) {
        send(ws, { type: "error", message: result.error });
        return;
      }
      broadcast(room, { type: "started", state: room.state });
      return;
    }

    if (msg.type === "action") {
      if (msg.action.playerId !== seat.id) {
        send(ws, { type: "error", message: "Bukan action-mu" });
        return;
      }
      const result = applyRoomAction(room, msg.action);
      if (result.error) {
        send(ws, { type: "error", message: result.error });
      }
    }
  });

  ws.on("close", () => handleDisconnect(ws));
});

const port = Number(process.env.PORT || 8787);
server.listen(port, () => {
  console.log(`13 Kerajaan server :${port}`);
});
