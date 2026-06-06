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

  it("formats string validation errors without calling them number errors", () => {
    const config = createDefaultBattleConfig()
    config.heroes[0].id = ""
    config.heroes[1].displayName = "A name that is deliberately longer than forty characters"

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain("heroes.0.id: Too small: expected string to have >=1 characters")
      expect(result.errors).toContain(
        "heroes.1.displayName: Too big: expected string to have <=40 characters"
      )
    }
  })

  it("formats hero tuple length errors as array errors", () => {
    const oneHeroConfig = {
      ...createDefaultBattleConfig(),
      heroes: [createDefaultBattleConfig().heroes[0]]
    }
    const threeHeroConfig = {
      ...createDefaultBattleConfig(),
      heroes: [
        ...createDefaultBattleConfig().heroes,
        {
          ...createDefaultBattleConfig().heroes[0],
          id: "player-c",
          displayName: "Player C"
        }
      ]
    }

    const oneHeroResult = parseBattleConfig(oneHeroConfig)
    const threeHeroResult = parseBattleConfig(threeHeroConfig)

    expect(oneHeroResult.success).toBe(false)
    if (!oneHeroResult.success) {
      expect(oneHeroResult.errors).toContain("heroes: Too small: expected array to have >=2 items")
    }
    expect(threeHeroResult.success).toBe(false)
    if (!threeHeroResult.success) {
      expect(threeHeroResult.errors).toContain("heroes: Too big: expected array to have <=2 items")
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

  it("rejects unknown config keys instead of silently stripping them", () => {
    const config = createDefaultBattleConfig() as ReturnType<
      typeof createDefaultBattleConfig
    > & {
      extraTopLevel?: boolean
    }
    config.extraTopLevel = true
    const typoBody = config.heroes[0].body as typeof config.heroes[0]["body"] & {
      raduis?: number
    }
    typoBody.raduis = 42

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain('<root>: Unrecognized key: "extraTopLevel"')
      expect(result.errors).toContain('heroes.0.body: Unrecognized key: "raduis"')
    }
  })
})
