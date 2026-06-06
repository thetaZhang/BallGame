import { describe, expect, it } from "vitest"
import { battleConfigSchema, createDefaultBattleConfig, parseBattleConfig } from "./schema"

describe("battle config schema", () => {
  it("accepts the default battle config", () => {
    const config = createDefaultBattleConfig()

    expect(battleConfigSchema.parse(config)).toEqual(config)
  })

  it("rejects invalid hero values with field paths", () => {
    const config = createDefaultBattleConfig()
    config.heroes[0].combat.maxHp = 0
    config.heroes[1].body.radius = 5000

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain("heroes.0.combat.maxHp: Too small: expected number to be >0")
      expect(result.errors).toContain("heroes.1.body.radius: Too big: expected number to be <=200")
    }
  })

  it("rejects unknown ability types in version one", () => {
    const config = createDefaultBattleConfig()
    config.heroes[0].abilities = [
      { type: "laserEmitter", enabled: true, params: { damage: 10 } }
    ]

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain(
        "heroes.0.abilities.0.type: Invalid option: expected one of \"baseCollision\""
      )
    }
  })
})
