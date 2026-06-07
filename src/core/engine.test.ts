import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { createInitialState } from "./initialState"
import { createSnapshot, stepBattle } from "./engine"

describe("battle engine", () => {
  it("deals collision damage once during cooldown", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)
    state.heroes[0].config.combat.attack = 10
    state.heroes[1].config.combat.attack = 7
    state.heroes[0].config.combat.damageCooldownMs = 400
    state.heroes[1].config.combat.damageCooldownMs = 400
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)
    stepBattle(state, 1 / 120, 2)

    expect(state.heroes[0].currentHp).toBe(93)
    expect(state.heroes[1].currentHp).toBe(90)
  })

  it("returns a winner when one hero reaches zero hp", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)
    state.heroes[0].config.combat.attack = 100
    state.heroes[1].currentHp = 20
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.status).toBe("complete")
    expect(state.result).toEqual({
      type: "winner",
      winnerId: "player-a",
      loserId: "player-b",
      reason: "hp"
    })
  })

  it("returns a draw on timeout", () => {
    const config = createDefaultBattleConfig()
    config.maxDurationSeconds = 0.01
    const state = createInitialState(config)

    stepBattle(state, 1 / 60, 1)

    expect(state.status).toBe("complete")
    expect(state.result).toEqual({ type: "draw", reason: "timeout" })
  })

  it("does not deal base collision damage when both heroes disable it", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "vampire" }, { presetId: "laser" }]
    const state = createInitialState(config)
    state.heroes[0].config.combat.attack = 99
    state.heroes[1].config.combat.attack = 99
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.heroes[0].currentHp).toBe(state.heroes[0].config.combat.maxHp)
    expect(state.heroes[1].currentHp).toBe(state.heroes[1].config.combat.maxHp)
  })

  it("records applied damage events from damage intents", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.events.some((event) => event.type === "damageApplied")).toBe(true)
  })

  it("creates a render snapshot", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)

    const snapshot = createSnapshot(state)

    expect(snapshot.heroes).toHaveLength(2)
    expect(snapshot.result).toBeNull()
    expect(snapshot.arena).toEqual(config.arena)
  })

  it("special hero damage is represented by damageApplied events", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "wdc" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.worldObjects.push({
      id: "domain-1",
      type: "domainGrid",
      ownerId: "player-a",
      remainingMs: 1000,
      cells: [9, 9, 9, 9, 9, 9, 9, 9, 9]
    })
    state.heroes[0].position = { x: 340, y: 340 }
    state.heroes[1].position = { x: 380, y: 340 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.events.some((event) => event.type === "damageApplied" && event.amount === 9)).toBe(true)
  })
})
