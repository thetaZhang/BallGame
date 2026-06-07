import type { ArenaConfig, Vec2 } from "./types"

export function pointToSegmentDistance(point: Vec2, start: Vec2, end: Vec2): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) return Math.hypot(point.x - start.x, point.y - start.y)
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq))
  const projected = { x: start.x + t * dx, y: start.y + t * dy }
  return Math.hypot(point.x - projected.x, point.y - projected.y)
}

function orientation(a: Vec2, b: Vec2, c: Vec2): number {
  return (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y)
}

export function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const o1 = orientation(a, b, c)
  const o2 = orientation(a, b, d)
  const o3 = orientation(c, d, a)
  const o4 = orientation(c, d, b)
  return o1 * o2 < 0 && o3 * o4 < 0
}

export function getGridCellIndex(point: Vec2, arena: ArenaConfig): number {
  const col = Math.max(0, Math.min(2, Math.floor((point.x / arena.width) * 3)))
  const row = Math.max(0, Math.min(2, Math.floor((point.y / arena.height) * 3)))
  return row * 3 + col
}

export function midpoint(a: Vec2, b: Vec2): Vec2 {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}
