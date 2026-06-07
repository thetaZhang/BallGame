import { describe, expect, it } from "vitest"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { stepBattle } from "./engine"

describe("Laser", () => {
  it("creates laser lines from paired wall hits only", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "laser" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    const laser = state.heroes[0]
    state.heroes[1].position = { x: 360, y: 360 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    laser.position = { x: 700, y: 360 }
    laser.velocity = { x: 500, y: 0 }
    stepBattle(state, 1 / 120, 1)
    expect(state.worldObjects.filter((object) => object.type === "laserLine")).toHaveLength(0)

    laser.position = { x: 20, y: 360 }
    laser.velocity = { x: -500, y: 0 }
    stepBattle(state, 1 / 120, 2)
    expect(state.worldObjects.filter((object) => object.type === "laserLine")).toHaveLength(1)
  })

  it("damages a target crossing a line and scopes cooldown per line", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "laser" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.worldObjects.push(
      { id: "laser-1", type: "laserLine", ownerId: "player-a", from: { x: 100, y: 100 }, to: { x: 100, y: 300 }, cooldowns: {} },
      { id: "laser-2", type: "laserLine", ownerId: "player-a", from: { x: 150, y: 100 }, to: { x: 150, y: 300 }, cooldowns: {} }
    )
    state.heroes[1].position = { x: 50, y: 200 }
    state.heroes[1].velocity = { x: 18000, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.heroes[1].currentHp).toBeLessThan(state.heroes[1].config.combat.maxHp - 1)
  })
})
