import { parseBattleConfig } from "../core/schema"
import type { BattleConfig, ParseBattleConfigResult } from "../core/types"

export function serializeConfig(config: BattleConfig): string {
  return JSON.stringify(config, null, 2)
}

export function parseConfigJson(text: string): ParseBattleConfigResult {
  try {
    return parseBattleConfig(JSON.parse(text))
  } catch {
    return { success: false, errors: ["root: Invalid JSON"] }
  }
}
