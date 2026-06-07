import { queueDamageIntent } from "../damage"
import { applyStatus, hasStatus } from "../statuses"
import type { AbilityModule } from "../types"

export const vampireAbility: AbilityModule = {
  type: "vampire",
  beforePhysics(ctx, self, dt) {
    const target = ctx.state.heroes.find((hero) => hero.id !== self.id)
    if (!target) return

    const state = (self.abilityState.vampire ??= { cooldownMs: 0, tickMs: 0 }) as {
      cooldownMs: number
      tickMs: number
    }
    state.cooldownMs = Math.max(0, state.cooldownMs - dt * 1000)

    const ability = self.config.abilities.find((item) => item.type === "vampire" && item.enabled)
    if (!ability) return
    const attachRange = Number(ability.params.attachRange)
    const durationMs = Number(ability.params.durationMs)
    const cooldownMs = Number(ability.params.cooldownMs)
    const tickMs = Number(ability.params.tickMs)
    const damagePerTick = Number(ability.params.damagePerTick)
    const steerStrength = Number(ability.params.steerStrength)
    const distance = Math.hypot(target.position.x - self.position.x, target.position.y - self.position.y)

    if (!hasStatus(self, "draining") && state.cooldownMs === 0 && distance <= attachRange) {
      applyStatus(self, { id: `${self.id}:draining`, type: "draining", sourceId: self.id, remainingMs: durationMs, params: { targetId: target.id, cooldownMs } })
      applyStatus(self, { id: `${self.id}:invulnerable`, type: "invulnerable", sourceId: self.id, remainingMs: durationMs, params: {} })
      state.tickMs = 0
    }

    if (!hasStatus(self, "draining")) return

    const dx = target.position.x - self.position.x
    const dy = target.position.y - self.position.y
    const length = Math.hypot(dx, dy) || 1
    self.velocity.x += (dx / length) * self.config.body.initialSpeed * steerStrength
    self.velocity.y += (dy / length) * self.config.body.initialSpeed * steerStrength

    state.tickMs += dt * 1000
    if (state.tickMs >= tickMs) {
      state.tickMs -= tickMs
      queueDamageIntent(ctx.state, {
        sourceId: self.id,
        targetId: target.id,
        amount: damagePerTick,
        origin: { position: { ...target.position }, abilityId: "vampire" }
      })
    }
  },
  afterDamageApplied(ctx, event) {
    const source = ctx.state.heroes.find((hero) => hero.id === event.sourceId)
    if (!source || !hasStatus(source, "draining")) return
    const ability = source.config.abilities.find((item) => item.type === "vampire" && item.enabled)
    if (!ability) return
    const heal = Number(ability.params.healPerAppliedDamage)
    source.currentHp = Math.min(source.config.combat.maxHp, source.currentHp + heal)
  }
}
