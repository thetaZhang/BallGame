import { describe, expect, it } from "vitest"
import { battleConfigSchema, createDefaultBattleConfig, parseBattleConfig } from "./schema"

describe("battle config schema", () => {
  it("accepts default hero preset slots", () => {
    const config = createDefaultBattleConfig()

    expect(config.heroes[0].presetId).toBe("base-blue")
    expect(config.heroes[1].presetId).toBe("base-red")
    expect(battleConfigSchema.parse(config)).toEqual(config)
  })

  it("rejects unknown hero preset ids", () => {
    const config = createDefaultBattleConfig()
    const invalidHero = config.heroes[0] as typeof config.heroes[0] & {
      presetId: string
    }
    invalidHero.presetId = "missing-hero"

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain(
        'heroes.0.presetId: Invalid option: expected one of "base-blue" | "base-red" | "vampire" | "laser" | "wdc" | "poison-sting"'
      )
    }
  })

  it("rejects unsafe hero override keys", () => {
    const config = createDefaultBattleConfig() as ReturnType<typeof createDefaultBattleConfig> & {
      heroes: Array<
        ReturnType<typeof createDefaultBattleConfig>["heroes"][number] & {
          overrides?: { combat?: { attack?: number } }
        }
      >
    }
    config.heroes[0].overrides = { combat: { attack: 999 } }

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain('heroes.0.overrides.combat: Unrecognized key: "attack"')
    }
  })

  it("accepts the default battle config", () => {
    const config = createDefaultBattleConfig()

    expect(battleConfigSchema.parse(config)).toEqual(config)
  })

  it("rejects invalid hero values with field paths", () => {
    const config = createDefaultBattleConfig() as ReturnType<typeof createDefaultBattleConfig> & {
      heroes: Array<
        ReturnType<typeof createDefaultBattleConfig>["heroes"][number] & {
          overrides?: {
            body?: { radius?: number }
            combat?: { maxHp?: number }
          }
        }
      >
    }
    config.heroes[0].overrides = { combat: { maxHp: 0 } }
    config.heroes[1].overrides = { body: { radius: 5000 } }

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain("heroes.0.overrides.combat.maxHp: Too small: expected number to be >0")
      expect(result.errors).toContain("heroes.1.overrides.body.radius: Too big: expected number to be <=200")
    }
  })

  it("formats string validation errors without calling them number errors", () => {
    const config = createDefaultBattleConfig() as ReturnType<typeof createDefaultBattleConfig> & {
      heroes: Array<
        ReturnType<typeof createDefaultBattleConfig>["heroes"][number] & {
          overrides?: { displayName?: string }
        }
      >
    }
    config.heroes[0].overrides = { displayName: "" }
    config.heroes[1].overrides = {
      displayName: "A name that is deliberately longer than forty characters"
    }

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain("heroes.0.overrides.displayName: Too small: expected string to have >=1 characters")
      expect(result.errors).toContain(
        "heroes.1.overrides.displayName: Too big: expected string to have <=40 characters"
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
        { presetId: "vampire" }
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

  it("rejects legacy full hero configs", () => {
    const config = {
      ...createDefaultBattleConfig(),
      heroes: [
        {
          id: "player-a",
          displayName: "Legacy A",
          body: { radius: 28, mass: 1, color: "#2563eb", initialSpeed: 260, restitution: 1 },
          combat: { maxHp: 100, attack: 10, damageCooldownMs: 400 },
          abilities: [{ type: "laserEmitter", enabled: true, params: { damage: 10 } }]
        },
        createDefaultBattleConfig().heroes[1]
      ]
    }

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain("heroes.0.presetId: Invalid option: expected one of \"base-blue\" | \"base-red\" | \"vampire\" | \"laser\" | \"wdc\" | \"poison-sting\"")
      expect(result.errors).toContain('heroes.0: Unrecognized keys: "id", "displayName", "body", "combat", "abilities"')
    }
  })

  it("rejects unknown config keys instead of silently stripping them", () => {
    const config = createDefaultBattleConfig() as ReturnType<
      typeof createDefaultBattleConfig
    > & {
      extraTopLevel?: boolean
    }
    config.extraTopLevel = true
    const typoOverrides = config.heroes[0] as typeof config.heroes[0] & {
      overrides?: { body?: { raduis?: number } }
    }
    typoOverrides.overrides = { body: { raduis: 42 } }

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain('<root>: Unrecognized key: "extraTopLevel"')
      expect(result.errors).toContain('heroes.0.overrides.body: Unrecognized key: "raduis"')
    }
  })
})
