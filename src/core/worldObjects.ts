import type { BattleRuntimeState, WorldObject } from "./types"

export function createWorldObjectId(state: BattleRuntimeState, prefix: string): string {
  const id = `${prefix}-${state.nextObjectId}`
  state.nextObjectId += 1
  return id
}

export function addWorldObject(state: BattleRuntimeState, object: WorldObject): void {
  state.worldObjects.push(object)
}

export function pruneOldestWorldObjects(
  state: BattleRuntimeState,
  ownerId: string,
  type: WorldObject["type"],
  maxCount: number
): void {
  const owned = state.worldObjects.filter((object) => object.ownerId === ownerId && object.type === type)
  const removeCount = Math.max(0, owned.length - maxCount)
  if (removeCount === 0) return
  const removeIds = new Set(owned.slice(0, removeCount).map((object) => object.id))
  state.worldObjects = state.worldObjects.filter((object) => !removeIds.has(object.id))
}

export function tickDomainGrids(state: BattleRuntimeState, dt: number): void {
  const elapsedMs = dt * 1000
  state.worldObjects = state.worldObjects.filter((object) => {
    if (object.type !== "domainGrid") return true
    object.remainingMs -= elapsedMs
    return object.remainingMs > 0
  })
}

export function tickWorldObjectCooldowns(
  objects: Array<{ cooldowns: Record<string, number> }>,
  dt: number
): void {
  const elapsedMs = dt * 1000
  for (const object of objects) {
    for (const [key, value] of Object.entries(object.cooldowns)) {
      const next = value - elapsedMs
      if (next <= 0) {
        delete object.cooldowns[key]
      } else {
        object.cooldowns[key] = next
      }
    }
  }
}
