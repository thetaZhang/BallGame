import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { createInitialState } from "./initialState"
import { resolveCircleCollision, resolveWallCollision } from "./collision"

describe("collision physics", () => {
  it("exchanges velocity for equal-mass head-on collision", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)
    const left = state.heroes[0]
    const right = state.heroes[1]
    left.position = { x: 100, y: 100 }
    right.position = { x: 150, y: 100 }
    left.velocity = { x: 10, y: 0 }
    right.velocity = { x: -20, y: 0 }

    const collided = resolveCircleCollision(left, right)

    expect(collided).toBe(true)
    expect(left.velocity.x).toBeCloseTo(-20, 8)
    expect(right.velocity.x).toBeCloseTo(10, 8)
  })

  it("reflects wall velocity and keeps the hero inside the arena", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)
    const hero = state.heroes[0]
    hero.position = { x: 10, y: 100 }
    hero.velocity = { x: -50, y: 0 }

    resolveWallCollision(hero, config.arena)

    expect(hero.position.x).toBe(hero.config.body.radius)
    expect(hero.velocity.x).toBe(50)
  })
})
