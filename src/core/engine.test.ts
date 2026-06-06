import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { createInitialState } from "./initialState"
import { createSnapshot, stepBattle } from "./engine"

describe("battle engine", () => {
  it("deals collision damage once during cooldown", () => {
    const config = createDefaultBattleConfig()
    config.heroes[0].combat.attack = 10
    config.heroes[1].combat.attack = 7
    config.heroes[0].combat.damageCooldownMs = 400
    config.heroes[1].combat.damageCooldownMs = 400
    const state = createInitialState(config)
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
    config.heroes[0].combat.attack = 100
    config.heroes[1].combat.maxHp = 20
    const state = createInitialState(config)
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

  it("creates a render snapshot", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)

    const snapshot = createSnapshot(state)

    expect(snapshot.heroes).toHaveLength(2)
    expect(snapshot.result).toBeNull()
    expect(snapshot.arena).toEqual(config.arena)
  })
})
