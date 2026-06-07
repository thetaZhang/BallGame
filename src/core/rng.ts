export type Rng = {
  next(): number
  range(min: number, max: number): number
}

function hashSeed(seed: string): number {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function createRng(seed: string): Rng {
  let state = hashSeed(seed) || 1

  return {
    next() {
      state += 0x6d2b79f5
      let value = state
      value = Math.imul(value ^ (value >>> 15), value | 1)
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296
    },
    range(min: number, max: number) {
      return min + (max - min) * this.next()
    }
  }
}

export function nextRngState(state: number): number {
  return (state * 1664525 + 1013904223) >>> 0
}

export function hashSeedRng(seed: string): number {
  let hash = 2166136261
  for (const char of seed) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function nextInteger(
  state: number,
  min: number,
  max: number
): { state: number; value: number } {
  const next = nextRngState(state)
  const ratio = next / 0xffffffff
  return { state: next, value: Math.floor(min + ratio * (max - min + 1)) }
}
