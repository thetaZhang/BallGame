import { nextInteger } from "../rng"
import { addWorldObject, createWorldObjectId } from "../worldObjects"
import type { AbilityModule } from "../types"

type WdcState = {
  cooldownMs: number
}

export const wdcAbility: AbilityModule = {
  type: "wdc",
  beforePhysics(ctx, self, dt) {
    const ability = self.config.abilities.find((item) => item.type === "wdc" && item.enabled)
    if (!ability) return

    const state = (self.abilityState.wdc ??= { cooldownMs: 0 }) as WdcState
    state.cooldownMs = Math.max(0, state.cooldownMs - dt * 1000)
    const hasActiveDomain = ctx.state.worldObjects.some(
      (object) => object.type === "domainGrid" && object.ownerId === self.id
    )
    if (state.cooldownMs > 0 || hasActiveDomain) return

    const minDamage = Number(ability.params.minDamage)
    const maxDamage = Number(ability.params.maxDamage)
    const cells: number[] = []
    for (let index = 0; index < 9; index += 1) {
      const next = nextInteger(ctx.state.rngState, minDamage, maxDamage)
      ctx.state.rngState = next.state
      cells.push(next.value)
    }

    addWorldObject(ctx.state, {
      id: createWorldObjectId(ctx.state, "domain"),
      type: "domainGrid",
      ownerId: self.id,
      remainingMs: Number(ability.params.durationMs),
      cells
    })
    state.cooldownMs = Number(ability.params.cooldownMs)
  }
}
