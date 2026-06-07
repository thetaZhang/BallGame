import { createRng, hashSeedRng } from "./rng"
import type { BattleConfig, BattleRuntimeState, HeroRuntimeState } from "./types"
import { resolveHeroPreset } from "./heroPresets"
import { fromAngle } from "./vector"

function createHeroState(
  config: BattleConfig,
  heroIndex: 0 | 1,
  angle: number
): HeroRuntimeState {
  const slot = config.heroes[heroIndex]
  const heroConfig = {
    ...resolveHeroPreset(slot.presetId, slot.overrides),
    id: heroIndex === 0 ? "player-a" : "player-b"
  }
  const radius = heroConfig.body.radius
  const centerY = config.arena.height / 2
  const x =
    heroIndex === 0
      ? Math.max(radius, config.arena.width * 0.25)
      : Math.min(config.arena.width - radius, config.arena.width * 0.75)

  return {
    id: heroConfig.id,
    config: heroConfig,
    position: { x, y: centerY },
    previousPosition: { x, y: centerY },
    velocity: fromAngle(angle, heroConfig.body.initialSpeed),
    currentHp: heroConfig.combat.maxHp,
    damageCooldowns: {},
    statuses: [],
    abilityState: {}
  }
}

export function createInitialState(config: BattleConfig): BattleRuntimeState {
  const rng = createRng(config.seed)
  const baseAngle = rng.range(-Math.PI / 5, Math.PI / 5)
  const playerAAngle = baseAngle
  const playerBAngle = Math.PI - baseAngle

  return {
    config,
    heroes: [
      createHeroState(config, 0, playerAAngle),
      createHeroState(config, 1, playerBAngle)
    ],
    pendingDamageIntents: [],
    worldObjects: [],
    nextObjectId: 1,
    rngState: hashSeedRng(config.seed),
    elapsedSeconds: 0,
    status: "ready",
    result: null,
    events: []
  }
}
