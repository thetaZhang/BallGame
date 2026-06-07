import { describe, expect, it } from "vitest"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { stepBattle } from "./engine"
import { hasStatus } from "./statuses"

describe("Vampire", () => {
  it("enters draining when close and becomes invulnerable", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "vampire" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(hasStatus(state.heroes[0], "draining")).toBe(true)
    expect(hasStatus(state.heroes[0], "invulnerable")).toBe(true)
  })

  it("damages target over time and heals only after applied damage", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "vampire" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.heroes[0].currentHp = 70
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    for (let step = 1; step <= 40; step += 1) {
      stepBattle(state, 1 / 120, step)
    }

    expect(state.heroes[1].currentHp).toBeLessThan(state.heroes[1].config.combat.maxHp)
    expect(state.heroes[0].currentHp).toBeGreaterThan(70)
  })
})
