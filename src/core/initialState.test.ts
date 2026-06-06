import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { createInitialState } from "./initialState"

describe("createInitialState", () => {
  it("creates the same initial state for the same seed", () => {
    const config = createDefaultBattleConfig()
    config.seed = "same-seed"

    const first = createInitialState(config)
    const second = createInitialState(config)

    expect(first.heroes.map((hero) => hero.position)).toEqual(
      second.heroes.map((hero) => hero.position)
    )
    expect(first.heroes.map((hero) => hero.velocity)).toEqual(
      second.heroes.map((hero) => hero.velocity)
    )
  })

  it("keeps initial heroes inside the arena", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)

    for (const hero of state.heroes) {
      expect(hero.position.x).toBeGreaterThanOrEqual(hero.config.body.radius)
      expect(hero.position.x).toBeLessThanOrEqual(
        config.arena.width - hero.config.body.radius
      )
      expect(hero.position.y).toBeGreaterThanOrEqual(hero.config.body.radius)
      expect(hero.position.y).toBeLessThanOrEqual(
        config.arena.height - hero.config.body.radius
      )
      expect(Math.hypot(hero.velocity.x, hero.velocity.y)).toBeCloseTo(
        hero.config.body.initialSpeed,
        8
      )
    }
  })
})
