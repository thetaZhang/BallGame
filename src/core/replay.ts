import { stepBattle } from "./engine"
import { createInitialState } from "./initialState"
import type { BattleConfig, BattleEvent } from "./types"

export function runBattleForEvents(
  config: BattleConfig,
  maxSteps: number,
  dt = 1 / 120
): BattleEvent[] {
  const state = createInitialState(config)

  for (let step = 1; step <= maxSteps; step += 1) {
    stepBattle(state, dt, step)
    if (state.status === "complete") {
      break
    }
  }

  return state.events
}
