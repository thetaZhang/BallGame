import type { BattleConfig } from "../core/types"
import { parseBattleConfig } from "../core/schema"

const STORAGE_KEY = "ball-battle-config"

export function saveDraft(config: BattleConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

export function loadDraft(): BattleConfig | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw)
    const result = parseBattleConfig(parsed)
    return result.success ? result.config : null
  } catch {
    return null
  }
}
