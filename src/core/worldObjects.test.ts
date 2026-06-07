import { describe, expect, it } from "vitest"
import { getGridCellIndex, pointToSegmentDistance, segmentsIntersect } from "./geometry"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { addWorldObject, pruneOldestWorldObjects } from "./worldObjects"

describe("world objects and geometry", () => {
  it("detects segment crossing for movement across a laser line", () => {
    expect(
      segmentsIntersect(
        { x: 0, y: 5 },
        { x: 10, y: 5 },
        { x: 5, y: 0 },
        { x: 5, y: 10 }
      )
    ).toBe(true)
  })

  it("computes point to segment distance", () => {
    expect(pointToSegmentDistance({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3)
  })

  it("maps arena points to WDC grid cells", () => {
    expect(getGridCellIndex({ x: 10, y: 10 }, { width: 90, height: 90, wallRestitution: 1 })).toBe(0)
    expect(getGridCellIndex({ x: 45, y: 45 }, { width: 90, height: 90, wallRestitution: 1 })).toBe(4)
    expect(getGridCellIndex({ x: 89, y: 89 }, { width: 90, height: 90, wallRestitution: 1 })).toBe(8)
  })

  it("prunes oldest world objects by owner and type", () => {
    const state = createInitialState(createDefaultBattleConfig())
    addWorldObject(state, { id: "a", type: "laserLine", ownerId: "player-a", from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, cooldowns: {} })
    addWorldObject(state, { id: "b", type: "laserLine", ownerId: "player-a", from: { x: 1, y: 1 }, to: { x: 2, y: 2 }, cooldowns: {} })
    addWorldObject(state, { id: "c", type: "laserLine", ownerId: "player-a", from: { x: 2, y: 2 }, to: { x: 3, y: 3 }, cooldowns: {} })

    pruneOldestWorldObjects(state, "player-a", "laserLine", 2)

    expect(state.worldObjects.map((object) => object.id)).toEqual(["b", "c"])
  })
})
