import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { runBattleForEvents } from "./replay"
import { createInitialState } from "./initialState"
import { stepBattle } from "./engine"
import type { HeroPresetId } from "./types"

describe("replay determinism", () => {
  it("produces the same key events for the same config and seed", () => {
    const config = createDefaultBattleConfig()
    config.seed = "repeatable"

    const first = runBattleForEvents(config, 120)
    const second = runBattleForEvents(config, 120)

    expect(second).toEqual(first)
  })

  it("produces deterministic matches for special hero pairs", () => {
    const pairs: [HeroPresetId, HeroPresetId][] = [
      ["vampire", "laser"],
      ["wdc", "poison-sting"],
      ["vampire", "poison-sting"],
      ["laser", "wdc"]
    ]

    for (const [firstPreset, secondPreset] of pairs) {
      const config = createDefaultBattleConfig()
      config.seed = `det-${firstPreset}-${secondPreset}`
      config.heroes = [{ presetId: firstPreset }, { presetId: secondPreset }]

      const state1 = createInitialState(config)
      const state2 = createInitialState(config)

      for (let step = 1; step <= 60; step += 1) {
        stepBattle(state1, 1 / 120, step)
        stepBattle(state2, 1 / 120, step)
      }

      expect(state1.heroes[0].currentHp).toBe(state2.heroes[0].currentHp)
      expect(state1.heroes[1].currentHp).toBe(state2.heroes[1].currentHp)
      expect(state1.worldObjects.length).toBe(state2.worldObjects.length)
      expect(state1.events).toEqual(state2.events)
    }
  })
})
