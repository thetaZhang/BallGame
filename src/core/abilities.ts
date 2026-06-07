import type { BattleContext, HeroRuntimeState } from "./types"

export type AbilityHookName = "beforePhysics" | "afterPhysics"

export function dispatchHeroHook(
  _ctx: BattleContext,
  _hero: HeroRuntimeState,
  _hook: AbilityHookName,
  _dt: number
): void {}
