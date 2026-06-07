import type { HeroRuntimeState, StatusInstance, StatusType } from "./types"

export function hasStatus(hero: HeroRuntimeState, type: StatusType): boolean {
  return hero.statuses.some((status) => status.type === type && status.remainingMs > 0)
}

export function applyStatus(hero: HeroRuntimeState, status: StatusInstance): void {
  const existing = hero.statuses.find((item) => item.id === status.id || item.type === status.type)
  if (existing) {
    existing.remainingMs = Math.max(existing.remainingMs, status.remainingMs)
    existing.params = { ...existing.params, ...status.params }
    return
  }
  hero.statuses.push({ ...status })
}

export function tickStatuses(hero: HeroRuntimeState, dt: number): void {
  const elapsedMs = dt * 1000
  for (const status of hero.statuses) {
    status.remainingMs -= elapsedMs
  }
  hero.statuses = hero.statuses.filter((status) => status.remainingMs > 0)
}
