import { describe, expect, it } from "vitest"
import { applyPendingDamageIntents, queueDamageIntent } from "./damage"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { applyStatus } from "./statuses"

describe("ability and status infrastructure", () => {
  it("invulnerable status cancels all incoming damage intents", () => {
    const state = createInitialState(createDefaultBattleConfig())
    applyStatus(state.heroes[1], {
      id: "test-invulnerable",
      type: "invulnerable",
      sourceId: state.heroes[1].id,
      remainingMs: 1000,
      params: {}
    })

    queueDamageIntent(state, {
      sourceId: state.heroes[0].id,
      targetId: state.heroes[1].id,
      amount: 25
    })

    const applied = applyPendingDamageIntents(state, 1)

    expect(applied).toEqual([])
    expect(state.heroes[1].currentHp).toBe(state.heroes[1].config.combat.maxHp)
  })
})
