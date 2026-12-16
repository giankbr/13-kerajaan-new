import { describe, expect, it } from "vitest";
import { bestStagingFor, chooseAiAction, previewAttack } from "./ai.js";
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

describe("2 AP & AI rival", () => {
  it("allows 2 actions per turn and AI chooses valid action", () => {
    const g = twoPlayer();
    expect(g.ap).toBe(2);
    const r1 = applyAction(g, {
      type: "hunt",
      playerId: "p1",
      territoryId: "nusa",
    });
    expect(r1.state.ap).toBe(1);
    const r2 = applyAction(r1.state, {
      type: "recruit",
      playerId: "p1",
      territoryId: "nusa",
      unit: "infantry",
      amount: 3,
    });
    expect(r2.state.ap).toBe(0);
    const preview = previewAttack(r2.state, "nusa", "sunda");
    expect(preview.atkStrength).toBeGreaterThan(0);

    const next = applyAction(r2.state, { type: "endTurn", playerId: "p1" }).state;
    const aiAction = chooseAiAction(next, "p2");
    const aiRes = applyAction(next, aiAction);
    expect(aiRes.error).toBeUndefined();
  });
});

describe("quick mode win", () => {
  it("wins at 7 territories in quick session", () => {
    const g = createGame({
      sessionMode: "quick",
      players: [
        { id: "p1", name: "A", color: "#c9a227", characterId: "nusa" },
        { id: "p2", name: "B", color: "#d9534f", characterId: "merapi", isAi: true },
      ],
    });
    expect(g.winTarget).toBe(7);
    const territories = { ...g.territories } as GameState["territories"];
    const take: TerritoryId[] = [
      "nusa",
      "sunda",
      "madura",
      "bali",
      "lombok",
      "sumba",
      "merapi",
    ];
    for (const id of ALL_TERRITORY_IDS) {
      territories[id] = {
        ...territories[id],
        ownerId: take.includes(id) ? "p1" : id === "bugis" ? "p2" : null,
        army: emptyArmy(),
      };
    }
    // Leave merapi as p2 empty so p1 can capture for 7th
    territories.merapi = { ...territories.merapi, ownerId: "p2", army: emptyArmy() };
    territories.nusa = {
      ...territories.nusa,
      ownerId: "p1",
      army: { ...emptyArmy(), infantry: 40 },
    };
    // p1 already has 6, capturing merapi = 7
    for (const id of ["nusa", "sunda", "madura", "bali", "lombok", "sumba"] as TerritoryId[]) {
      territories[id] = { ...territories[id], ownerId: "p1" };
    }

    const state: GameState = {
      ...g,
      territories,
      activePlayerId: "p1",
      actionTaken: false,
      ap: 2,
    };
    const result = applyAction(state, {
      type: "attack",
      playerId: "p1",
      fromId: "nusa",
      toId: "merapi",
    });
    expect(result.error).toBeUndefined();
    expect(result.state.winnerId).toBe("p1");
  });
});

describe("kingdom dynamics", () => {
  function seeded(seed: number) {
    return createGame({
      seed,
      players: [
        { id: "p1", name: "A", color: "#c9a227", characterId: "nusa" },
        { id: "p2", name: "B", color: "#d9534f", characterId: "merapi" },
      ],
    });
  }

  it("is deterministic for the same seed", () => {
    const a = applyAction(seeded(42), { type: "endTurn", playerId: "p1" });
    const b = applyAction(seeded(42), { type: "endTurn", playerId: "p1" });
    expect(a.state).toEqual(b.state);
    expect(a.events).toEqual(b.events);
  });

  it("corruption creeps up at turn start", () => {
    const g = seeded(1);
    const before = g.territories.merapi.corruption;
    const r = applyAction(g, { type: "endTurn", playerId: "p1" });
    expect(r.state.territories.merapi.corruption).toBeGreaterThan(before);
  });

  it("very unhappy lands eventually rebel and go neutral", () => {
    let rebelled = false;
    for (let seed = 1; seed <= 40 && !rebelled; seed++) {
      const g = seeded(seed);
      g.territories.sunda.ownerId = "p2";
      g.territories.sunda.loyalty = 0;
      g.territories.sunda.army = { ...emptyArmy(), infantry: 10 };
      const r = applyAction(g, { type: "endTurn", playerId: "p1" });
      const ev = r.events.find((e) => e.type === "kingdomEvent" && e.kind === "rebellion");
      if (ev) {
        rebelled = true;
        expect(r.state.territories.sunda.ownerId).toBeNull();
        expect(r.state.territories.sunda.army.infantry).toBe(11);
      }
    }
    expect(rebelled).toBe(true);
  });

  it("a player's last land riots instead of seceding", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const g = seeded(seed);
      g.territories.merapi.loyalty = 0;
      const r = applyAction(g, { type: "endTurn", playerId: "p1" });
      expect(r.state.territories.merapi.ownerId).toBe("p2");
    }
  });

  it("neutral lands grow garrisons each round", () => {
    const g = seeded(7);
    const before = g.territories.bali.army.infantry;
    const r1 = applyAction(g, { type: "endTurn", playerId: "p1" });
    const r2 = applyAction(r1.state, { type: "endTurn", playerId: "p2" });
    expect(r2.state.territories.bali.army.infantry).toBe(before + 1);
  });

  it("AI calms a land close to revolt", () => {
    const g = seeded(3);
    g.activePlayerId = "p2";
    g.territories.merapi.loyalty = 20;
    g.territories.merapi.gold = 200;
    const action = chooseAiAction(g, "p2");
    expect(action).toMatchObject({ type: "politics", kind: "helpPoor", territoryId: "merapi" });
  });
});

describe("open-world RPG hooks", () => {
  function game() {
    return createGame({
      seed: 5,
      players: [
        { id: "p1", name: "A", color: "#c9a227", characterId: "nusa" },
        { id: "p2", name: "B", color: "#d9534f", characterId: "merapi", isAi: true },
      ],
    });
  }

  it("reward adds capped gold without spending titah", () => {
    const g = game();
    const before = g.territories.nusa.gold;
    const r = applyAction(g, {
      type: "reward",
      playerId: "p1",
      territoryId: "nusa",
      gold: 9999,
      reason: "Peti harta",
    });
    expect(r.error).toBeUndefined();
    expect(r.state.territories.nusa.gold).toBe(before + 200);
    expect(r.state.ap).toBe(g.ap);
  });

  it("reward only lands on your own island", () => {
    const r = applyAction(game(), {
      type: "reward",
      playerId: "p1",
      territoryId: "merapi",
      gold: 10,
      reason: "x",
    });
    expect(r.error).toBeDefined();
  });

  it("boon grants a lasting extra titah, capped at 3", () => {
    let s = game();
    for (let i = 0; i < 3; i++) {
      const r = applyAction(s, { type: "boon", playerId: "p1" });
      expect(r.error).toBeUndefined();
      s = r.state;
    }
    expect(s.ap).toBe(5);
    expect(applyAction(s, { type: "boon", playerId: "p1" }).error).toBeDefined();
    s = applyAction(s, { type: "endTurn", playerId: "p1" }).state;
    expect(s.ap).toBe(2);
    s = applyAction(s, { type: "endTurn", playerId: "p2" }).state;
    expect(s.ap).toBe(5);
  });

  it("bestStagingFor picks the strongest adjacent owned island", () => {
    const g = game();
    g.territories.sunda.ownerId = "p1";
    g.territories.sunda.army = { ...emptyArmy(), infantry: 40 };
    expect(bestStagingFor(g, "p1", "madura")).toBe("sunda");
    expect(bestStagingFor(g, "p1", "papua")).toBeNull();
  });
});
