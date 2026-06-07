import { describe, expect, it } from "vitest"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { stepBattle } from "./engine"
import { hasStatus } from "./statuses"

describe("Poison Sting", () => {
  it("creates non-expiring wall stings and prunes oldest by max count", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "poison-sting" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    const hero = state.heroes[0]

    for (let step = 1; step <= 35; step += 1) {
      hero.position = step % 2 === 0 ? { x: 700, y: 360 } : { x: 20, y: 360 }
      hero.velocity = step % 2 === 0 ? { x: 500, y: 0 } : { x: -500, y: 0 }
      stepBattle(state, 1 / 120, step)
    }

    expect(state.worldObjects.filter((object) => object.type === "poisonSting").length).toBeLessThanOrEqual(30)
  })

  it("touching a sting damages and applies poison without consuming it", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "poison-sting" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.worldObjects.push({
      id: "sting-1",
      type: "poisonSting",
      ownerId: "player-a",
      position: { x: 100, y: 100 },
      angle: 0,
      triggerRadius: 18,
      cooldowns: {}
    })
    state.heroes[1].position = { x: 110, y: 100 }
    state.heroes[1].previousPosition = { x: 110, y: 100 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.worldObjects.some((object) => object.id === "sting-1")).toBe(true)
    expect(hasStatus(state.heroes[1], "poisoned")).toBe(true)
    expect(state.heroes[1].currentHp).toBeLessThan(state.heroes[1].config.combat.maxHp)
  })
})
