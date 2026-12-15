import { describe, expect, it } from "vitest";
import { applyAction } from "./applyAction.js";
import { createGame, territoriesOwnedBy } from "./createGame.js";
import { ALL_TERRITORY_IDS, emptyArmy } from "./map.js";
import type { GameState, TerritoryId } from "./types.js";

function twoPlayer() {
  return createGame({
    players: [
      { id: "p1", name: "Prabu Suryawisesa", color: "#c9a227", characterId: "nusa" },
      { id: "p2", name: "Panembahan Senopati", color: "#d9534f", characterId: "merapi" },
    ],
  });
}

describe("createGame", () => {
  it("assigns starters by characterId and starts turn 1 for p1", () => {
    const g = twoPlayer();
    expect(g.turn).toBe(1);
    expect(g.activePlayerId).toBe("p1");
    expect(territoriesOwnedBy(g, "p1")).toEqual(["nusa"]);
    expect(territoriesOwnedBy(g, "p2")).toEqual(["merapi"]);
    expect(ALL_TERRITORY_IDS).toHaveLength(13);
  });
});

describe("recruit & special", () => {
  it("spends gold and adds infantry", () => {
    const g = twoPlayer();
    const before = g.territories.nusa.gold;
    const result = applyAction(g, {
      type: "recruit",
      playerId: "p1",
      territoryId: "nusa",
      unit: "infantry",
      amount: 5,
    });
    expect(result.error).toBeUndefined();
    expect(result.state.territories.nusa.gold).toBe(before - 50);
    expect(result.state.territories.nusa.army.infantry).toBe(
      g.territories.nusa.army.infantry + 5,
    );
  });

  it("recruits pocong special unit", () => {
    const g = twoPlayer();
    const result = applyAction(g, {
      type: "special",
      playerId: "p1",
      territoryId: "nusa",
      unit: "pocong",
      amount: 2,
    });
    expect(result.error).toBeUndefined();
    expect(result.state.territories.nusa.army.pocong).toBe(
      g.territories.nusa.army.pocong + 2,
    );
  });
});

describe("politics & hunt", () => {
  it("sabotages enemy gold and hunts for gold", () => {
    const g = twoPlayer();
    const sab = applyAction(g, {
      type: "politics",
      playerId: "p1",
      territoryId: "nusa",
      kind: "sabotage",
      targetId: "merapi",
    });
    expect(sab.error).toBeUndefined();
    expect(sab.state.territories.merapi.gold).toBeLessThan(g.territories.merapi.gold);

    const hunt = applyAction(g, {
      type: "hunt",
      playerId: "p1",
      territoryId: "nusa",
    });
    expect(hunt.error).toBeUndefined();
    expect(hunt.state.territories.nusa.gold).toBeGreaterThan(g.territories.nusa.gold);
  });
});

describe("attack capture & win", () => {
  it("captures neighbor and declares victory at 13 territories", () => {
    const g = twoPlayer();
    const territories = { ...g.territories } as GameState["territories"];
    for (const id of ALL_TERRITORY_IDS) {
      territories[id] = {
        ...territories[id],
        ownerId: "p1",
        army: { ...emptyArmy(), infantry: 5 },
      };
    }
    territories.merapi = {
      ...territories.merapi,
      ownerId: "p2",
      army: emptyArmy(),
    };
    territories.nusa = {
      ...territories.nusa,
      ownerId: "p1",
      army: { ...emptyArmy(), infantry: 30, fireArcher: 5, pocong: 3 },
    };

    const state: GameState = { ...g, territories, activePlayerId: "p1", actionTaken: false };
    const result = applyAction(state, {
      type: "attack",
      playerId: "p1",
      fromId: "nusa",
      toId: "merapi",
    });
    expect(result.error).toBeUndefined();
    expect(result.state.winnerId).toBe("p1");
    expect(result.events.some((e) => e.type === "victory")).toBe(true);
    expect(
      ALL_TERRITORY_IDS.every((id: TerritoryId) => result.state.territories[id].ownerId === "p1"),
    ).toBe(true);
  });
});
