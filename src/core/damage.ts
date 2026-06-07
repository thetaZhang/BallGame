import type { BattleRuntimeState, DamageAppliedEvent, DamageIntent } from "./types"
import { hasStatus } from "./statuses"

export function queueDamageIntent(state: BattleRuntimeState, intent: DamageIntent): void {
  if (intent.amount <= 0) {
    return
  }
  state.pendingDamageIntents.push(intent)
}

export function applyPendingDamageIntents(
  state: BattleRuntimeState,
  step: number
): DamageAppliedEvent[] {
  const applied: DamageAppliedEvent[] = []
  const intents = state.pendingDamageIntents
  state.pendingDamageIntents = []

  for (const intent of intents) {
    const target = state.heroes.find((hero) => hero.id === intent.targetId)
    if (!target || intent.amount <= 0) {
      continue
    }

    if (hasStatus(target, "invulnerable")) {
      continue
    }

    target.currentHp = Math.max(0, target.currentHp - intent.amount)
    const event: DamageAppliedEvent = {
      type: "damageApplied",
      step,
      sourceId: intent.sourceId,
      targetId: intent.targetId,
      amount: intent.amount,
      targetHpAfter: target.currentHp,
      origin: intent.origin
    }
    state.events.push(event)
    applied.push(event)
  }

  return applied
}
