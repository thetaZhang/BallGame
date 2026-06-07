export type Vec2 = { x: number; y: number }

export type BattleConfig = {
  seed: string
  arena: ArenaConfig
  maxDurationSeconds: number
  heroes: [HeroSlotConfig, HeroSlotConfig]
  rules: RuleConfig
}

export type ArenaConfig = { width: number; height: number; wallRestitution: number }

export type RuleConfig = {
  collisionDamage: "both"
  doubleKoResult: "draw"
  timeoutResult: "draw"
}

export type HeroConfig = {
  id: string
  displayName: string
  body: {
    radius: number
    mass: number
    color: string
    initialSpeed: number
    restitution: number
  }
  combat: {
    maxHp: number
    attack: number
    damageCooldownMs: number
  }
  abilities: AbilityConfig[]
}

export type HeroPresetId = "base-blue" | "base-red" | "vampire" | "laser" | "wdc" | "poison-sting"

export type HeroOverrides = {
  displayName?: string
  body?: Partial<Pick<HeroConfig["body"], "color" | "initialSpeed" | "radius" | "mass">>
  combat?: Partial<Pick<HeroConfig["combat"], "maxHp">>
}

export type HeroSlotConfig = {
  presetId: HeroPresetId
  overrides?: HeroOverrides
}

export type ResolvedHeroConfig = HeroConfig & {
  presetId: HeroPresetId
  baseCollisionDamage: boolean
}

export type AbilityConfig = {
  type: "baseCollision" | "vampire" | "laser" | "wdc" | "poisonSting"
  enabled: boolean
  params: Record<string, unknown>
}

export type StatusType = "invulnerable" | "draining" | "poisoned"

export type StatusInstance = {
  id: string
  type: StatusType
  sourceId: string
  remainingMs: number
  params: Record<string, unknown>
  tickAccumulatorMs?: number
}

export type BattleContext = {
  state: BattleRuntimeState
  step: number
}

export type RenderExtra =
  | { type: "line"; from: Vec2; to: Vec2; color: string; width: number }
  | { type: "circle"; center: Vec2; radius: number; color: string }

export type AbilityModule = {
  type: string
  onBattleStart?(ctx: BattleContext, self: HeroRuntimeState): void
  beforePhysics?(ctx: BattleContext, self: HeroRuntimeState, dt: number): void
  afterCollision?(ctx: BattleContext, self: HeroRuntimeState, collision: CollisionEvent): void
  afterDamage?(ctx: BattleContext, self: HeroRuntimeState, damage: DamageEvent): void
  afterDamageApplied?(ctx: BattleContext, event: DamageAppliedEvent): void
  afterWallHit?(ctx: BattleContext, self: HeroRuntimeState, event: WallHitEvent): void
  afterPhysics?(ctx: BattleContext, self: HeroRuntimeState, dt: number): void
  getRenderExtras?(ctx: BattleContext, self: HeroRuntimeState): RenderExtra[]
}

export type MatchStatus = "ready" | "running" | "paused" | "complete" | "error"

export type MatchResult =
  | { type: "winner"; winnerId: string; loserId: string; reason: "hp" }
  | { type: "draw"; reason: "doubleKo" | "timeout" }

export type HeroRuntimeState = {
  id: string
  config: ResolvedHeroConfig
  position: Vec2
  previousPosition: Vec2
  velocity: Vec2
  currentHp: number
  damageCooldowns: Record<string, number>
  statuses: StatusInstance[]
  abilityState: Record<string, unknown>
}

export type BattleRuntimeState = {
  config: BattleConfig
  heroes: [HeroRuntimeState, HeroRuntimeState]
  pendingDamageIntents: DamageIntent[]
  worldObjects: WorldObject[]
  nextObjectId: number
  rngState: number
  elapsedSeconds: number
  status: MatchStatus
  result: MatchResult | null
  events: BattleEvent[]
}

export type CollisionEvent = { type: "collision"; step: number; heroIds: [string, string] }

export type DamageIntent = {
  sourceId: string
  targetId: string
  amount: number
  origin?: {
    position?: Vec2
    worldObjectId?: string
    abilityId?: string
  }
}

export type DamageAppliedEvent = {
  type: "damageApplied"
  step: number
  sourceId: string
  targetId: string
  amount: number
  targetHpAfter: number
  origin?: DamageIntent["origin"]
}

export type DamageEvent = DamageAppliedEvent

export type ResultEvent = { type: "result"; step: number; result: MatchResult }

export type BattleEvent = CollisionEvent | DamageAppliedEvent | ResultEvent | WallHitBattleEvent

export type LaserLineObject = {
  id: string
  type: "laserLine"
  ownerId: string
  from: Vec2
  to: Vec2
  cooldowns: Record<string, number>
}

export type PoisonStingObject = {
  id: string
  type: "poisonSting"
  ownerId: string
  position: Vec2
  angle: number
  triggerRadius: number
  cooldowns: Record<string, number>
}

export type DomainGridObject = {
  id: string
  type: "domainGrid"
  ownerId: string
  remainingMs: number
  cells: number[]
}

export type WorldObject = LaserLineObject | PoisonStingObject | DomainGridObject

export type WallHitEvent = {
  type: "wallHit"
  step: number
  heroId: string
  point: Vec2
  angle: number
}

export type WallHitBattleEvent = WallHitEvent

export type RenderDamageEvent = {
  heroId: string
  amount: number
  position: Vec2
  step: number
}

export type RenderEffect =
  | { type: "fangs"; heroId: string; targetId: string }
  | { type: "laserLine"; from: Vec2; to: Vec2; color: string }
  | { type: "laserEmitter"; position: Vec2; angle: number; color: string }
  | { type: "domainGrid"; cells: number[] }
  | { type: "poisonSting"; position: Vec2; angle: number }
  | { type: "poisonBubbles"; heroId: string }

export type RenderSnapshot = {
  elapsedSeconds: number
  arena: ArenaConfig
  heroes: Array<{
    id: string
    displayName: string
    color: string
    radius: number
    position: Vec2
    currentHp: number
    maxHp: number
  }>
  result: MatchResult | null
  damageEvents: RenderDamageEvent[]
  renderEffects: RenderEffect[]
}

export type ParseBattleConfigResult =
  | { success: true; config: BattleConfig }
  | { success: false; errors: string[] }
