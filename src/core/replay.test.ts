import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { runBattleForEvents } from "./replay"

describe("replay determinism", () => {
  it("produces the same key events for the same config and seed", () => {
    const config = createDefaultBattleConfig()
    config.seed = "repeatable"

    const first = runBattleForEvents(config, 120)
    const second = runBattleForEvents(config, 120)

    expect(second).toEqual(first)
  })
})
