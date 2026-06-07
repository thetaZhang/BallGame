import { addWorldObject, createWorldObjectId, pruneOldestWorldObjects } from "../worldObjects"
import type { AbilityModule } from "../types"

export const poisonStingAbility: AbilityModule = {
  type: "poisonSting",
  afterWallHit(ctx, self, event) {
    const ability = self.config.abilities.find((item) => item.type === "poisonSting" && item.enabled)
    if (!ability || event.heroId !== self.id) return

    addWorldObject(ctx.state, {
      id: createWorldObjectId(ctx.state, "sting"),
      type: "poisonSting",
      ownerId: self.id,
      position: { ...event.point },
      angle: event.angle,
      triggerRadius: Number(ability.params.triggerRadius),
      cooldowns: {}
    })
    pruneOldestWorldObjects(ctx.state, self.id, "poisonSting", Number(ability.params.maxStings))
  }
}
