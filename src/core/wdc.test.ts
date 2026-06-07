import { describe, expect, it } from "vitest"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { stepBattle } from "./engine"

describe("WDC", () => {
  it("opens a seeded domain with nine cells", () => {
    const config = createDefaultBattleConfig()
    config.seed = "wdc-seed"
    config.heroes = [{ presetId: "wdc" }, { presetId: "base-red" }]
    const state = createInitialState(config)

    for (let step = 1; step <= 10; step += 1) {
      stepBattle(state, 1 / 120, step)
    }

    const domain = state.worldObjects.find((object) => object.type === "domainGrid")
    expect(domain?.cells).toHaveLength(9)
  })

  it("damages by active grid cell number only while domain is active", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "wdc" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.worldObjects.push({
      id: "domain-1",
      type: "domainGrid",
      ownerId: "player-a",
      remainingMs: 1000,
      cells: [1, 2, 3, 4, 5, 6, 7, 8, 9]
    })
    state.heroes[0].position = { x: 340, y: 340 }
    state.heroes[1].position = { x: 380, y: 340 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.heroes[1].currentHp).toBe(state.heroes[1].config.combat.maxHp - 5)
  })
})
