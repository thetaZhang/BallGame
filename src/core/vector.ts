import type { Vec2 } from "./types"

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y }
}

export function subtract(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y }
}

export function scale(v: Vec2, factor: number): Vec2 {
  return { x: v.x * factor, y: v.y * factor }
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y
}

export function magnitude(v: Vec2): number {
  return Math.hypot(v.x, v.y)
}

export function normalize(v: Vec2): Vec2 {
  const length = magnitude(v)
  if (length === 0) {
    return { x: 1, y: 0 }
  }
  return { x: v.x / length, y: v.y / length }
}

export function fromAngle(angleRadians: number, length: number): Vec2 {
  return {
    x: Math.cos(angleRadians) * length,
    y: Math.sin(angleRadians) * length
  }
}
