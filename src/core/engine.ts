import { resolveCircleCollision, resolveWallCollision } from "./collision"
import { applyPendingDamageIntents, queueDamageIntent } from "./damage"
import { applyStatus, tickStatuses } from "./statuses"
import { dispatchHeroHook, dispatchAfterDamageApplied, dispatchAfterWallHit } from "./abilities"
import { pointToSegmentDistance, segmentsIntersect } from "./geometry"
import { tickDomainGrids, tickWorldObjectCooldowns } from "./worldObjects"
import { getGridCellIndex, midpoint } from "./geometry"
import type {
  BattleRuntimeState,
  DamageEvent,
  HeroRuntimeState,
  LaserLineObject,
  MatchResult,
  RenderDamageEvent,
  RenderEffect,
  RenderSnapshot
} from "./types"

function moveHero(hero: HeroRuntimeState, dt: number) {
  hero.position.x += hero.velocity.x * dt
  hero.position.y += hero.velocity.y * dt
}

function tickCooldowns(hero: HeroRuntimeState, dt: number) {
  for (const [targetId, remaining] of Object.entries(hero.damageCooldowns)) {
    const next = remaining - dt * 1000
    if (next <= 0) {
      delete hero.damageCooldowns[targetId]
    } else {
      hero.damageCooldowns[targetId] = next
    }
  }
}

function canDamage(source: HeroRuntimeState, target: HeroRuntimeState): boolean {
  return (source.damageCooldowns[target.id] ?? 0) <= 0
}

function dealDamage(
  state: BattleRuntimeState,
  source: HeroRuntimeState,
  target: HeroRuntimeState
): void {
  if (!source.config.baseCollisionDamage) {
    return
  }

  if (!canDamage(source, target)) {
    return
  }

  const amount = source.config.combat.attack
  if (amount <= 0) {
    return
  }

  source.damageCooldowns[target.id] = source.config.combat.damageCooldownMs
  queueDamageIntent(state, {
    sourceId: source.id,
    targetId: target.id,
    amount
  })
}

function determineResult(state: BattleRuntimeState): MatchResult | null {
  const [first, second] = state.heroes
  const firstDefeated = first.currentHp <= 0
  const secondDefeated = second.currentHp <= 0

  if (firstDefeated && secondDefeated) {
    return { type: "draw", reason: "doubleKo" }
  }

  if (firstDefeated) {
    return {
      type: "winner",
      winnerId: second.id,
      loserId: first.id,
      reason: "hp"
    }
  }

  if (secondDefeated) {
    return {
      type: "winner",
      winnerId: first.id,
      loserId: second.id,
      reason: "hp"
    }
  }

  if (state.elapsedSeconds >= state.config.maxDurationSeconds) {
    return { type: "draw", reason: "timeout" }
  }

  return null
}

function completeIfNeeded(state: BattleRuntimeState, step: number) {
  const result = determineResult(state)
  if (!result) {
    return
  }

  state.status = "complete"
  state.result = result
  state.events.push({ type: "result", step, result })
}

export function stepBattle(state: BattleRuntimeState, dt: number, step: number): void {
  if (state.status === "complete" || state.status === "error") {
    return
  }

  state.status = "running"
  state.elapsedSeconds += dt

  const ctx = { state, step }
  for (const hero of state.heroes) {
    tickCooldowns(hero, dt)

    // Apply poison slow
    const poisoned = hero.statuses.find((s) => s.type === "poisoned" && s.remainingMs > 0)
    if (poisoned) {
      const multiplier = Number(poisoned.params.speedMultiplier ?? 1)
      const slowVelocity = { x: hero.velocity.x * multiplier, y: hero.velocity.y * multiplier }
      const original = { x: hero.velocity.x, y: hero.velocity.y }
      hero.velocity = slowVelocity
      dispatchHeroHook(ctx, hero, "beforePhysics", dt)
      hero.previousPosition = { ...hero.position }
      moveHero(hero, dt)
      hero.velocity = original
    } else {
      dispatchHeroHook(ctx, hero, "beforePhysics", dt)
      hero.previousPosition = { ...hero.position }
      moveHero(hero, dt)
    }
    const arena = state.config.arena
    const radius = hero.config.body.radius
    const hitLeft = hero.position.x - radius < 0
    const hitRight = hero.position.x + radius > arena.width
    const hitTop = hero.position.y - radius < 0
    const hitBottom = hero.position.y + radius > arena.height
    const hitWall = resolveWallCollision(hero, arena)
    if (hitWall) {
      let point = { ...hero.position }
      let angle = 0
      if (hitLeft) { point = { x: 0, y: hero.position.y }; angle = Math.PI }
      else if (hitRight) { point = { x: arena.width, y: hero.position.y }; angle = 0 }
      else if (hitTop) { point = { x: hero.position.x, y: 0 }; angle = Math.PI / 2 }
      else if (hitBottom) { point = { x: hero.position.x, y: arena.height }; angle = -Math.PI / 2 }
      const wallHitEvent = {
        type: "wallHit" as const,
        step,
        heroId: hero.id,
        point,
        angle
      }
      state.events.push(wallHitEvent)
      dispatchAfterWallHit(ctx, hero, wallHitEvent)
    }
  }

  // Laser line contact detection
  for (const hero of state.heroes) {
    for (const object of state.worldObjects) {
      if (object.type !== "laserLine") continue
      if (object.ownerId === hero.id) continue
      const line = object as LaserLineObject
      const cooldownKey = hero.id
      if ((line.cooldowns[cooldownKey] ?? 0) > 0) continue

      const laserAbility = state.heroes.find((h) => h.id === line.ownerId)?.config.abilities.find(
        (a) => a.type === "laser" && a.enabled
      )
      if (!laserAbility) continue
      const contactRadius = Number(laserAbility.params.contactRadius)
      const cooldownMs = Number(laserAbility.params.cooldownMs)
      const damage = Number(laserAbility.params.damage)

      const crossed = segmentsIntersect(hero.previousPosition, hero.position, line.from, line.to)
      const touching = pointToSegmentDistance(hero.position, line.from, line.to) <= hero.config.body.radius + contactRadius

      if (crossed || touching) {
        line.cooldowns[cooldownKey] = cooldownMs
        queueDamageIntent(state, {
          sourceId: line.ownerId,
          targetId: hero.id,
          amount: damage,
          origin: { worldObjectId: line.id, abilityId: "laser" }
        })
      }
    }
  }

  // Poison sting contact detection
  for (const hero of state.heroes) {
    for (const object of state.worldObjects) {
      if (object.type !== "poisonSting") continue
      if (object.ownerId === hero.id) continue
      const sting = object
      const cooldownKey = hero.id
      if ((sting.cooldowns[cooldownKey] ?? 0) > 0) continue

      const distance = Math.hypot(hero.position.x - sting.position.x, hero.position.y - sting.position.y)
      if (distance <= hero.config.body.radius + sting.triggerRadius) {
        const owner = state.heroes.find((h) => h.id === sting.ownerId)
        if (!owner) continue
        const ability = owner.config.abilities.find((a) => a.type === "poisonSting" && a.enabled)
        if (!ability) continue
        const stCooldownMs = Number(ability.params.cooldownMs)
        const immediateDamage = Number(ability.params.immediateDamage)
        const poisonDurationMs = Number(ability.params.poisonDurationMs)

        sting.cooldowns[cooldownKey] = stCooldownMs
        queueDamageIntent(state, {
          sourceId: sting.ownerId,
          targetId: hero.id,
          amount: immediateDamage,
          origin: { worldObjectId: sting.id, abilityId: "poisonSting" }
        })
        // Apply poison status
        applyStatus(hero, {
          id: `${hero.id}:poisoned`,
          type: "poisoned",
          sourceId: sting.ownerId,
          remainingMs: poisonDurationMs,
          params: { speedMultiplier: Number(ability.params.speedMultiplier), tickMs: Number(ability.params.poisonTickMs), damage: Number(ability.params.poisonDamage) },
          tickAccumulatorMs: 0
        })
      }
    }
  }

  // Tick world object cooldowns
  for (const object of state.worldObjects) {
    if ("cooldowns" in object) {
      tickWorldObjectCooldowns([object as { cooldowns: Record<string, number> }], dt)
    }
  }

  const [first, second] = state.heroes
  const collided = resolveCircleCollision(first, second)
  if (collided) {
    state.events.push({
      type: "collision",
      step,
      heroIds: [first.id, second.id]
    })
    dealDamage(state, first, second)
    dealDamage(state, second, first)

    // WDC domain grid collision damage
    for (const domain of state.worldObjects) {
      if (domain.type !== "domainGrid") continue
      if (domain.remainingMs <= 0) continue
      const collisionPoint = midpoint(first.position, second.position)
      const cellIndex = getGridCellIndex(collisionPoint, state.config.arena)
      const cellValue = domain.cells[cellIndex]
      if (cellValue && cellValue > 0) {
        // Damage goes from WDC owner to the enemy
        const enemy = state.heroes.find((h) => h.id !== domain.ownerId)
        if (enemy) {
          queueDamageIntent(state, {
            sourceId: domain.ownerId,
            targetId: enemy.id,
            amount: cellValue,
            origin: { worldObjectId: domain.id, abilityId: "wdc" }
          })
        }
      }
    }
  }

  // Tick domain grid expiration
  tickDomainGrids(state, dt)

  // Status ticks and poison damage
  for (const hero of state.heroes) {
    tickStatuses(hero, dt)
    // Poison tick damage
    for (const status of hero.statuses) {
      if (status.type !== "poisoned") continue
      status.tickAccumulatorMs = (status.tickAccumulatorMs ?? 0) + dt * 1000
      const tickMs = Number(status.params.tickMs ?? 400)
      while ((status.tickAccumulatorMs ?? 0) >= tickMs) {
        status.tickAccumulatorMs = (status.tickAccumulatorMs ?? 0) - tickMs
        queueDamageIntent(state, {
          sourceId: status.sourceId,
          targetId: hero.id,
          amount: Number(status.params.damage ?? 3),
          origin: { abilityId: "poisonSting" }
        })
      }
    }
  }

  const damageEvents = applyPendingDamageIntents(state, step)
  for (const damageEvent of damageEvents) {
    dispatchAfterDamageApplied(ctx, damageEvent)
  }
  completeIfNeeded(state, step)
}

function deriveRenderEffects(state: BattleRuntimeState): RenderEffect[] {
  const effects: RenderEffect[] = []

  for (const hero of state.heroes) {
    // Vampire fangs
    const draining = hero.statuses.find((s) => s.type === "draining" && s.remainingMs > 0)
    if (draining) {
      const targetId = String(draining.params.targetId)
      effects.push({ type: "fangs", heroId: hero.id, targetId })
    }
    // Poison bubbles
    const poisoned = hero.statuses.find((s) => s.type === "poisoned" && s.remainingMs > 0)
    if (poisoned) {
      effects.push({ type: "poisonBubbles", heroId: hero.id })
    }
  }

  for (const object of state.worldObjects) {
    if (object.type === "laserLine") {
      const owner = state.heroes.find((h) => h.id === object.ownerId)
      effects.push({
        type: "laserLine",
        from: { ...object.from },
        to: { ...object.to },
        color: owner?.config.body.color ?? "#0891b2"
      })
      // Laser emitters at each end
      effects.push({ type: "laserEmitter", position: { ...object.from }, angle: 0, color: owner?.config.body.color ?? "#0891b2" })
      effects.push({ type: "laserEmitter", position: { ...object.to }, angle: 0, color: owner?.config.body.color ?? "#0891b2" })
    } else if (object.type === "domainGrid") {
      effects.push({ type: "domainGrid", cells: [...object.cells] })
    } else if (object.type === "poisonSting") {
      effects.push({ type: "poisonSting", position: { ...object.position }, angle: object.angle })
    }
  }

  return effects
}

export function createSnapshot(state: BattleRuntimeState): RenderSnapshot {
  const damageEvents: RenderDamageEvent[] = []
  const allDamageEvents = state.events.filter(
    (e): e is DamageEvent => e.type === "damageApplied"
  )
  if (allDamageEvents.length > 0) {
    const maxStep = Math.max(...allDamageEvents.map((e) => e.step))
    for (const event of allDamageEvents) {
      if (event.step === maxStep) {
        const targetHero = state.heroes.find((h) => h.id === event.targetId)
        if (targetHero) {
          damageEvents.push({
            heroId: event.targetId,
            amount: event.amount,
            position: { ...targetHero.position },
            step: event.step
          })
        }
      }
    }
  }

  return {
    elapsedSeconds: state.elapsedSeconds,
    arena: state.config.arena,
    heroes: state.heroes.map((hero) => ({
      id: hero.id,
      displayName: hero.config.displayName,
      color: hero.config.body.color,
      radius: hero.config.body.radius,
      position: { ...hero.position },
      currentHp: hero.currentHp,
      maxHp: hero.config.combat.maxHp
    })),
    result: state.result,
    damageEvents,
    renderEffects: deriveRenderEffects(state)
  }
}
