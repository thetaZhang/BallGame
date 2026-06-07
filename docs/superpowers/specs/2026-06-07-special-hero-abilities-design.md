# Special Hero Abilities Design

**Date:** 2026-06-07
**Status:** draft for user review

## Goal

Add the first special hero pack to Ball Battle while establishing an extensible ability foundation. The first version includes four code-defined hero presets:

- Vampire
- Laser
- WDC
- Poison Sting

The design must support future heroes without turning the battle loop into hero-specific branching. The implementation should keep physics custom, move rendering to PixiJS, and keep battle logic deterministic for replay.

## Confirmed Decisions

- Use the hybrid approach: shared ability infrastructure plus hero-specific first-version modules.
- Keep physics custom. Do not introduce Matter.js or Planck.js for this version.
- Move arena rendering from Canvas 2D drawing code to PixiJS.
- Keep the battle event model custom and deterministic. Do not use `mitt` or a generic event emitter in the simulation core.
- All damage is mechanically identical. Do not add damage types.
- All damage must flow through `DamageIntent -> DamageAppliedEvent`.
- Invulnerability, shield, reduction, cancellation, and future defensive mechanics intercept all damage equally.
- Hero presets are defined in code.
- JSON references hero presets by `presetId` and may include safe overrides.
- Ability internals are not user-editable through JSON in the first version.
- First-version UI only needs to show preset names in the hero preset selector.
- Each special hero can disable base collision damage while preserving physical collision and bounce.

## Architecture

The app remains split into UI, simulation, and rendering layers.

### Simulation Core

The simulation core stays framework-independent and deterministic. It owns:

- Fixed timestep battle execution.
- Seeded random number generation.
- Circle movement and wall/circle collision.
- Ability hook dispatch.
- World object lifecycle.
- Hero status lifecycle.
- Damage intent collection and application.
- Event log and render snapshot generation.

The battle loop becomes staged:

1. `onBattleStart` runs once when runtime state is created.
2. `beforePhysics`
3. Movement integration.
4. Wall collision detection and resolution.
5. Hero collision detection and resolution.
6. World object contact detection.
7. Ability reactions to wall hits, hero collisions, and world object contacts.
8. Damage intent interception and application.
9. Status ticks.
10. `afterPhysics`
11. Result check.
12. Render snapshot creation.

The exact implementation can split these into smaller helper functions, but the processing order must stay deterministic.

### Ability Runtime

Ability modules are internal code modules registered by type. They do not subscribe to a free-form event bus. They are called through a deterministic dispatcher with a fixed hook order.

Proposed hook surface:

```ts
type AbilityModule = {
  type: string
  onBattleStart?(ctx: BattleContext, self: HeroRuntimeState): void
  beforePhysics?(ctx: BattleContext, self: HeroRuntimeState, dt: number): void
  afterWallHit?(ctx: BattleContext, self: HeroRuntimeState, event: WallHitEvent): void
  afterHeroCollision?(ctx: BattleContext, self: HeroRuntimeState, event: HeroCollisionEvent): void
  afterWorldObjectContact?(
    ctx: BattleContext,
    self: HeroRuntimeState,
    event: WorldObjectContactEvent
  ): void
  beforeDamageApplied?(ctx: BattleContext, intent: DamageIntent): DamageIntentResolution
  afterDamageApplied?(ctx: BattleContext, event: DamageAppliedEvent): void
  onStatusTick?(ctx: BattleContext, self: HeroRuntimeState, status: StatusInstance, dt: number): void
  getRenderEffects?(ctx: BattleContext, self: HeroRuntimeState): RenderEffect[]
}
```

First-version heroes can be implemented as dedicated modules, but they must use shared helpers for:

- Creating `DamageIntent`.
- Applying healing.
- Applying, refreshing, and expiring statuses.
- Creating, updating, and pruning world objects.
- Adding render effects.

This keeps the first hero pack readable while preserving extension points for future composable ability primitives.

### PixiJS Renderer

Rendering moves to PixiJS. React still owns the app shell, controls, preset selector, JSON text, localStorage, and match lifecycle.

The PixiJS renderer consumes `RenderSnapshot`. It must not inspect hero-specific rules. It only renders structured hero state, world objects, status visuals, and render effects.

Suggested render layers:

1. `backgroundLayer`: arena background, border, WDC domain grid and numbers.
2. `worldObjectLayer`: laser lines, laser emitters, wall poison stings.
3. `heroLayer`: balls, HP text, vampire fangs, poison color shift and bubbles.
4. `effectLayer`: floating damage text, flashes, optional drain pulse effects.

PixiJS v8 is sufficient for the first version through `Application`, `Container`, `Graphics`, and `Text`. The first version does not need PixiJS particle containers; poison bubbles can be simple generated circles.

## Data Model

The saved battle config changes from storing two full heroes to storing two hero slots:

```ts
type BattleConfig = {
  seed: string
  arena: ArenaConfig
  maxDurationSeconds: number
  heroes: [HeroSlotConfig, HeroSlotConfig]
  rules: RuleConfig
}

type HeroSlotConfig = {
  presetId: HeroPresetId
  overrides?: HeroOverrides
}
```

At runtime, each slot is resolved through the code-defined preset registry:

```ts
type ResolvedHeroConfig = {
  id: string
  presetId: HeroPresetId
  displayName: string
  body: BodyConfig
  combat: CombatConfig
  baseCollisionDamage: boolean
  abilities: AbilityConfig[]
}
```

`HeroOverrides` is limited to safe fields:

- `displayName`
- `body.color`
- `body.initialSpeed`
- `body.radius`
- `body.mass`
- `combat.maxHp`

All override fields must still pass schema validation. Ability internals are not exposed in JSON.

Runtime state gains:

```ts
type HeroRuntimeState = {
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

type BattleRuntimeState = {
  config: BattleConfig
  heroes: [HeroRuntimeState, HeroRuntimeState]
  worldObjects: WorldObject[]
  pendingDamageIntents: DamageIntent[]
  elapsedSeconds: number
  status: MatchStatus
  result: MatchResult | null
  events: BattleEvent[]
}
```

`previousPosition` is needed for line crossing and world object contact detection.

## Damage Model

There are no damage types in the first version. All damage is mechanically identical.

Damage-producing logic creates:

```ts
type DamageIntent = {
  sourceId: string
  targetId: string
  amount: number
  origin?: {
    position?: Vec2
    worldObjectId?: string
    abilityId?: string
  }
}
```

`origin` is only for rendering, logging, cooldown bookkeeping, and debugging. It must not be used for immunity, reduction, amplification, or other gameplay branching.

Damage resolution:

1. Collision, ability, status, or world object creates a `DamageIntent`.
2. The engine dispatches `beforeDamageApplied` interceptors in deterministic order.
3. A defensive effect may cancel or modify the intent.
4. If the final amount is positive, HP is reduced.
5. The engine emits `DamageAppliedEvent`.
6. `afterDamageApplied` hooks run.

Invulnerability cancels any incoming damage regardless of source.

Base collision damage is no longer global. It is controlled by each resolved hero config:

```ts
baseCollisionDamage: boolean
```

If both heroes have base collision damage disabled, physical collision still resolves but no automatic attack damage is created. Special collision-based abilities such as WDC still create their own damage intents.

## World Objects

World objects are simulation entities that are not heroes:

```ts
type WorldObject =
  | LaserLineObject
  | PoisonStingObject
  | DomainGridObject
```

They are owned by the simulation core and created by abilities. World objects may:

- Participate in contact/crossing detection.
- Store per-target cooldowns.
- Expire by duration.
- Be pruned by per-owner count limits.
- Produce render data.

Laser lines and poison stings do not expire by time. They are pruned when the owning hero exceeds the configured maximum count. WDC domain grids expire by duration.

## Statuses

Statuses are temporary effects attached to heroes:

```ts
type StatusInstance = {
  id: string
  type: "invulnerable" | "draining" | "poisoned"
  sourceId: string
  remainingMs: number
  params: Record<string, unknown>
  tickAccumulatorMs?: number
}
```

Statuses can:

- Intercept damage.
- Modify movement.
- Produce damage intents on ticks.
- Produce render effects.
- Refresh or extend duration.

Repeated poison refreshes or extends duration only. It does not stack intensity.

## Hero Presets

### Vampire

Vampire is a proximity drain hero.

Rules:

- Base collision damage is disabled.
- When the enemy enters `attachRange` and Vampire is not on cooldown, Vampire enters `draining`.
- `draining` lasts `durationMs`.
- During `draining`:
  - Vampire is invulnerable to all damage.
  - Vampire softly steers toward the target.
  - The target receives periodic `DamageIntent`s.
  - Vampire heals only after a corresponding damage intent becomes a `DamageAppliedEvent`.
- When `draining` ends, Vampire enters cooldown.
- The attach behavior is soft. The balls are not hard-bound or locked together.

Visuals:

- Vampire has two small fangs on the ball.
- Fangs always point toward the enemy ball.
- A subtle drain line or pulse is optional for the first implementation.

### Laser

Laser is a wall-hit line hazard hero.

Rules:

- Base collision damage is disabled.
- Wall hits are paired as `(1, 2)`, `(3, 4)`, `(5, 6)`, and so on.
- The first wall hit in a pair records a point.
- The second wall hit in a pair creates a `LaserLineObject` between the two points and clears the pending point.
- Laser lines do not expire by time.
- Each Laser hero has a large `maxLines` limit. When exceeded, delete the oldest owned line.
- If the enemy crosses or contacts a line:
  - If that line is not on cooldown for that target, create a `DamageIntent`.
  - Cooldown is tracked by `lineId + targetId`.
  - Different lines do not share cooldown.

Visuals:

- Each line is a solid colored laser line.
- Each endpoint has a small emitter drawn as a directional device facing along the line.

### WDC

WDC is a periodic domain hero.

Rules:

- Base collision damage is disabled.
- Every `cooldownMs`, WDC opens a domain.
- The domain lasts `durationMs`.
- While active, the arena is divided into a 3x3 grid.
- Each activation uses seeded RNG to generate 9 random numbers.
- Numbers within one grid may repeat.
- Consecutive activations do not need uniqueness checks. If random generation produces the same grid again, keep it.
- Only collisions during active domain time create domain damage.
- On WDC hero collision during an active domain:
  - Determine the collision point.
  - Determine which grid cell contains that point.
  - Use that cell number as the `DamageIntent.amount`.

Visuals:

- During domain time, show the 3x3 grid as an arena background overlay.
- Draw each cell number in the corresponding cell.
- Remove the grid when the domain ends.

### Poison Sting

Poison Sting is a wall trap and poison status hero.

Rules:

- Base collision damage is disabled.
- Every wall hit creates a `PoisonStingObject` fixed on that wall.
- Stings do not expire by time.
- Each Poison Sting hero has a large `maxStings` limit. When exceeded, delete the oldest owned sting.
- Stings are not consumed when triggered.
- If the enemy touches a sting:
  - If that sting is not on cooldown for that target, create an immediate `DamageIntent`.
  - Apply or extend `poisoned`.
- `poisoned`:
  - Reduces movement speed through a velocity multiplier.
  - Produces periodic `DamageIntent`s.
  - Repeated triggers extend duration only.
  - Repeated triggers do not increase slow strength or periodic damage strength.

Visuals:

- Wall stings are triangles attached to the wall.
- Poisoned heroes have a color shift.
- Poisoned heroes emit small bubble effects.

## Collision and Interaction Detection

The custom core needs small geometry helpers:

- Distance between points.
- Point-to-segment distance.
- Segment intersection or crossing test using `previousPosition -> position`.
- Circle-line contact test for laser lines.
- Circle-triangle or simplified circle-point/radius contact for poison stings.
- Wall hit point calculation.
- Collision point approximation for hero collision.
- 3x3 grid cell lookup by point.

For first-version poison stings, the collision area can be a small circular trigger around the sting tip or base center while rendering it as a triangle. This keeps detection simple and stable.

## JSON and UI

The hero editor preset selector uses the code-defined preset registry. It displays only preset names.

Changing the selected preset replaces the hero slot's `presetId` and clears incompatible overrides. Safe overrides can preserve display name or color when appropriate, but the first version may simply reset to preset defaults.

JSON import validates:

- `presetId` exists.
- Overrides contain only allowed keys.
- Override values are within configured ranges.
- The two-slot battle shape remains `[HeroSlotConfig, HeroSlotConfig]`.

JSON export writes slot references and overrides, not expanded internal ability definitions.

Existing legacy configs that store full `HeroConfig` can either be rejected with a validation error or migrated in a small compatibility helper. The first implementation plan should choose one path explicitly.

## Replay and Determinism

Replay determinism remains required.

All randomness must come from the seeded battle RNG, including:

- WDC grid numbers.
- Any visual bubbles that affect snapshot data.
- Any future ability randomness.

Purely visual PixiJS animation may use wall-clock time only if it does not affect simulation state or replay results. Simulation-visible effects must be derived from runtime state and seeded RNG.

## Testing Strategy

Core tests have priority over renderer tests.

Simulation tests:

- Same seed and same config produce the same runtime behavior.
- Base collision damage can be disabled per hero while preserving physical collision.
- No ability directly changes target HP without creating a `DamageIntent`.
- Invulnerability cancels all incoming damage.
- Healing after damage uses `DamageAppliedEvent`, not pre-intercept damage intent.
- Vampire enters draining on proximity, becomes invulnerable, soft-steers toward the target, damages periodically, and heals after applied damage.
- Laser creates lines from paired wall hits: `(1, 2)`, `(3, 4)`, `(5, 6)`.
- Laser does not create sliding-window lines from `(2, 3)` or equivalent.
- Laser line cooldown is scoped to `lineId + targetId`.
- Different laser lines do not share cooldown.
- WDC opens periodically, generates 9 seeded random numbers each activation, and damages only during active domain time.
- WDC collision damage equals the active grid cell number.
- Poison Sting creates stings on wall hit and prunes oldest stings after `maxStings`.
- Poison Sting trigger does not consume the sting.
- Poison Sting immediate damage respects per-sting per-target cooldown.
- Poisoned status refreshes or extends duration without stacking intensity.
- Poisoned status slows movement and produces periodic damage intents.
- Replay remains deterministic for matches using all four presets.

Renderer tests:

- PixiJS arena mounts and unmounts without leaking application instances.
- Renderer accepts snapshots containing fangs, laser lines, laser emitters, WDC grids, poison stings, poison bubbles, and floating damage text without throwing.
- React UI renders preset names in both hero selectors.

Manual visual verification:

- Fangs point toward the opposing hero.
- Laser endpoint emitters align with the laser line.
- WDC grid covers the arena and numbers are readable.
- Poison stings sit on walls and appear triangular.
- Poisoned color shift and bubbles are visible without hiding HP text.
- HP text remains readable on all hero colors.

## Out of Scope

- User-authored ability scripts.
- Runtime ability composition UI.
- User-editable ability parameters.
- More than two heroes in one match.
- Matter.js, Planck.js, or another physics engine.
- PixiJS particle containers or advanced shader effects.
- Video export.
- Full legacy config migration unless selected during implementation planning.
