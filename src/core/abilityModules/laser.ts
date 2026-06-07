import { addWorldObject, createWorldObjectId, pruneOldestWorldObjects } from "../worldObjects"
import type { AbilityModule, Vec2 } from "../types"

type LaserState = {
  pendingPoint?: Vec2
}

export const laserAbility: AbilityModule = {
  type: "laser",
  afterWallHit(ctx, self, event) {
    const ability = self.config.abilities.find((item) => item.type === "laser" && item.enabled)
    if (!ability || event.heroId !== self.id) return

    const state = (self.abilityState.laser ??= {}) as LaserState
    const maxLines = Number(ability.params.maxLines)

    if (!state.pendingPoint) {
      state.pendingPoint = { ...event.point }
      return
    }

    addWorldObject(ctx.state, {
      id: createWorldObjectId(ctx.state, "laser"),
      type: "laserLine",
      ownerId: self.id,
      from: { ...state.pendingPoint },
      to: { ...event.point },
      cooldowns: {}
    })
    delete state.pendingPoint
    pruneOldestWorldObjects(ctx.state, self.id, "laserLine", maxLines)
  }
}
