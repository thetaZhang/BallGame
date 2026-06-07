import { abilityModules } from "./abilityModules/index"
import type { BattleContext, DamageAppliedEvent, HeroRuntimeState, WallHitEvent } from "./types"

export type AbilityHookName = "beforePhysics" | "afterPhysics"

export function dispatchHeroHook(
  ctx: BattleContext,
  hero: HeroRuntimeState,
  hook: AbilityHookName,
  dt: number
): void {
  for (const ability of hero.config.abilities) {
    if (!ability.enabled) continue
    const mod = abilityModules[ability.type]
    if (!mod) continue
    mod[hook]?.(ctx, hero, dt)
  }
}

export function dispatchAfterDamageApplied(
  ctx: BattleContext,
  event: DamageAppliedEvent
): void {
  for (const hero of ctx.state.heroes) {
    for (const ability of hero.config.abilities) {
      if (!ability.enabled) continue
      const mod = abilityModules[ability.type]
      if (!mod) continue
      mod.afterDamageApplied?.(ctx, event)
    }
  }
}

export function dispatchAfterWallHit(
  ctx: BattleContext,
  hero: HeroRuntimeState,
  event: WallHitEvent
): void {
  for (const ability of hero.config.abilities) {
    if (!ability.enabled) continue
    const mod = abilityModules[ability.type]
    if (!mod) continue
    mod.afterWallHit?.(ctx, hero, event)
  }
}
