import type { ArenaConfig, HeroRuntimeState } from "./types"
import { dot, scale, subtract } from "./vector"

export function resolveWallCollision(hero: HeroRuntimeState, arena: ArenaConfig): boolean {
  let collided = false
  const radius = hero.config.body.radius
  const restitution = arena.wallRestitution

  if (hero.position.x - radius < 0) {
    hero.position.x = radius
    hero.velocity.x = Math.abs(hero.velocity.x) * restitution
    collided = true
  }

  if (hero.position.x + radius > arena.width) {
    hero.position.x = arena.width - radius
    hero.velocity.x = -Math.abs(hero.velocity.x) * restitution
    collided = true
  }

  if (hero.position.y - radius < 0) {
    hero.position.y = radius
    hero.velocity.y = Math.abs(hero.velocity.y) * restitution
    collided = true
  }

  if (hero.position.y + radius > arena.height) {
    hero.position.y = arena.height - radius
    hero.velocity.y = -Math.abs(hero.velocity.y) * restitution
    collided = true
  }

  return collided
}

export function resolveCircleCollision(
  first: HeroRuntimeState,
  second: HeroRuntimeState
): boolean {
  const delta = subtract(second.position, first.position)
  const distance = Math.hypot(delta.x, delta.y)
  const minDistance = first.config.body.radius + second.config.body.radius

  if (distance >= minDistance) {
    return false
  }

  const normal = distance === 0 ? { x: 1, y: 0 } : scale(delta, 1 / distance)
  const overlap = minDistance - distance
  const firstMass = first.config.body.mass
  const secondMass = second.config.body.mass
  const totalMass = firstMass + secondMass

  first.position.x -= normal.x * overlap * (secondMass / totalMass)
  first.position.y -= normal.y * overlap * (secondMass / totalMass)
  second.position.x += normal.x * overlap * (firstMass / totalMass)
  second.position.y += normal.y * overlap * (firstMass / totalMass)

  const relativeVelocity = subtract(first.velocity, second.velocity)
  const velocityAlongNormal = dot(relativeVelocity, normal)

  if (velocityAlongNormal <= 0) {
    return true
  }

  const restitution = Math.min(first.config.body.restitution, second.config.body.restitution)
  const impulseMagnitude =
    -((1 + restitution) * velocityAlongNormal) / (1 / firstMass + 1 / secondMass)
  const impulse = scale(normal, impulseMagnitude)

  first.velocity.x += impulse.x / firstMass
  first.velocity.y += impulse.y / firstMass
  second.velocity.x -= impulse.x / secondMass
  second.velocity.y -= impulse.y / secondMass

  return true
}
