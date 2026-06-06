# Ball Battle Framework Design

Date: 2026-06-06

## Goal

Build a browser-based single-page ball battle tool. Version one focuses on an automatic two-ball battle simulator with a configurable base hero template. The design must leave clean extension points for later hero abilities, parameter editing, replay, batch simulation, and video generation.

The first playable loop is intentionally small: two circular heroes collide in a square arena, deal damage on collision, and fight until one side loses all HP or the match times out.

## Confirmed Decisions

- Platform: browser/web app.
- Tech direction: Vite + TypeScript + React for the app shell, with the simulation core kept independent from React.
- Physics: idealized 2D circle physics, not a full rigid-body engine.
- Determinism: same battle config and same seed should reproduce the same battle.
- Hero extension: hybrid model. Common behavior is configured through data; advanced behavior is added through internal code modules.
- First hero scope: one configurable base collision ball template.
- First save/replay scope: localStorage draft save, JSON import/export, and replay from the same seed and config.
- First version does not include batch simulation, video export, user-authored code plugins, a hero library, or complex physical simulation.

## Recommended Libraries

Use libraries for app infrastructure, validation, rendering, and future recording. Keep the combat simulation itself custom and deterministic.

- Vite + TypeScript: project tooling and dev server.
- React: parameter panels, controls, import/export UI, and replay controls.
- Zod: runtime validation for imported `BattleConfig` JSON and inferred TypeScript types.
- Canvas 2D for version one rendering. PixiJS can be introduced later if visual effects such as particles, glow, laser trails, and camera polish become important.
- Browser APIs for future video support: `canvas.captureStream()` and `MediaRecorder`.

Do not use Matter.js, Phaser, or Rapier for version one. Those are useful engines/frameworks, but the first version only needs circle-wall and circle-circle collisions plus game-specific damage rules. A small custom core is easier to test, reproduce, and extend with hero abilities.

## Architecture

The app is split into three major layers.

### UI App

The UI owns editing, display, and file operations:

- Player A parameter panel.
- Player B parameter panel.
- Canvas battle view.
- Start, pause, reset, random seed, replay, import, and export controls.
- localStorage draft persistence.
- User-facing validation and error messages.

The UI does not directly mutate simulation internals. It builds a `BattleConfig`, validates it, and passes it to the simulation core.

### Simulation Core

The simulation core owns deterministic battle execution:

- Fixed timestep update loop.
- Seeded random number generation.
- Initial state generation.
- Idealized wall and circle collision.
- Damage and cooldown handling.
- Win, loss, timeout, and draw detection.
- Event log generation.
- Render snapshot generation.

The core must not depend on React or browser UI state. This keeps it reusable for future batch simulation, headless testing, replay, and video rendering.

### Hero System

Version one ships with a configurable base collision ball. The hero model still includes an ability list from the start, even though it is empty in the first implementation.

Later heroes such as lifesteal balls, tail balls, laser balls, shield balls, or speed burst balls should be modeled as ability modules attached to the base runtime lifecycle.

## Data Model

The saved configuration is separate from runtime state.

```ts
type BattleConfig = {
  seed: string
  arena: {
    width: number
    height: number
    wallRestitution: number
  }
  maxDurationSeconds: number
  heroes: [HeroConfig, HeroConfig]
  rules: RuleConfig
}

type HeroConfig = {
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

type RuleConfig = {
  collisionDamage: "both"
  doubleKoResult: "draw"
  timeoutResult: "draw"
}

type AbilityConfig = {
  type: string
  enabled: boolean
  params: Record<string, unknown>
}
```

Version one only needs the fixed rule values shown above. The object exists so later versions can add alternate win conditions without changing the top-level config shape.

At battle start, `BattleConfig` is compiled into runtime state:

- Position and velocity.
- Current HP.
- Collision and damage cooldown timers.
- Ability-specific runtime data.
- Match clock and result state.

Runtime state is disposable. Saved files should contain config and seed, not mutable runtime objects.

## Simulation Flow

Use a fixed simulation timestep, such as `1 / 120` seconds. Rendering can run at browser frame rate, but simulation should not depend on `requestAnimationFrame` timing.

Each simulation step:

1. Run ability `beforePhysics` hooks.
2. Integrate velocity into position.
3. Resolve wall collisions.
4. Resolve circle-circle collisions.
5. Convert collision events into damage events.
6. Run ability damage and collision hooks.
7. Apply HP changes.
8. Run ability `afterPhysics` hooks.
9. Check win, draw, timeout, and match completion.
10. Emit a render snapshot and event log entries.

Collision is idealized:

- Circles are separated along their collision normal.
- Velocity response uses mass and restitution.
- Wall collisions reflect velocity with wall restitution.
- No complex continuous collision detection in version one.

Damage is game-rule based:

- On valid collision, both heroes can deal their configured `attack` damage.
- `damageCooldownMs` prevents repeated damage every timestep while two balls remain in contact.
- HP at or below zero means defeat.
- If both heroes reach zero HP in the same step, the result is a draw.
- If the match reaches `maxDurationSeconds`, the result is a draw.

## Ability Module Interface

Ability modules are internal code modules registered by type. Version one does not allow users to write arbitrary code in the browser.

```ts
type AbilityModule = {
  type: string
  onBattleStart?(ctx: BattleContext, self: HeroRuntimeState): void
  beforePhysics?(ctx: BattleContext, self: HeroRuntimeState, dt: number): void
  afterCollision?(
    ctx: BattleContext,
    self: HeroRuntimeState,
    collision: CollisionEvent
  ): void
  afterDamage?(
    ctx: BattleContext,
    self: HeroRuntimeState,
    damage: DamageEvent
  ): void
  afterPhysics?(ctx: BattleContext, self: HeroRuntimeState, dt: number): void
  getRenderExtras?(
    ctx: BattleContext,
    self: HeroRuntimeState
  ): RenderExtra[]
}
```

Example future abilities:

- `lifestealOnHit`: after damage is dealt, heal the attacker by a configured ratio.
- `tailTrail`: record past positions and render a tail; collision behavior can be added later.
- `laserEmitter`: fire a ray on cooldown, generate damage and visual effects.
- `shield`: modify incoming damage or periodically block hits.

## UI Design

The first screen is the tool itself, not a landing page.

Layout:

- Left panel: Player A parameters.
- Center: square arena canvas with balls, HP bars, and match status.
- Right panel: Player B parameters.
- Top or bottom controls: Start, Pause, Reset, Random Seed, Replay, Import JSON, Export JSON.

Editable base parameters:

- Display name.
- Color.
- Max HP.
- Attack.
- Radius.
- Mass.
- Initial speed.
- Restitution.
- Damage cooldown.

The UI should validate ranges before starting a match. Examples: HP must be positive, radius must fit inside the arena, speed should have a practical upper bound, and damage cooldown cannot be negative.

## Save, Load, and Replay

Persistence:

- Save the current draft `BattleConfig` to localStorage.
- Export a complete `BattleConfig` JSON file.
- Import JSON through the Zod schema before accepting it.

Replay:

- Replay uses the same `BattleConfig` and seed.
- Version one does not need to store every frame.
- If a replay result differs for the same config and seed, that is a core bug.

Future video generation:

- The deterministic replay model supports recreating a match before recording.
- Browser recording can later use `canvas.captureStream()` and `MediaRecorder`.
- A later offline renderer can be added if browser recording quality is insufficient.

## Error Handling

- Invalid JSON import: reject and show field-level validation errors.
- Out-of-range form values: prevent match start and show the invalid field.
- Unknown ability type: reject imported config in version one.
- Simulation exception: stop the match, show an error state, and preserve the current config.
- Replay mismatch in tests: fail the deterministic replay test.

## Testing Strategy

Prioritize simulation core tests:

- Same seed and same config produce the same initial runtime state.
- Two equal-mass balls in a head-on collision exchange velocities.
- Different mass and restitution produce expected velocity changes.
- Wall collision reflects velocity and keeps the ball inside the arena.
- Damage cooldown prevents continuous per-step damage while balls overlap.
- HP reaches zero and produces the correct winner.
- Same-step double KO produces a draw.
- Timeout produces a draw.
- Legal config passes schema validation.
- Invalid JSON config reports specific field errors.
- Running the same `BattleConfig` twice produces the same key event sequence.

UI tests can be lighter in version one:

- Editing parameters updates config.
- Import rejects invalid config.
- Export contains seed, arena, rules, and both heroes.
- Replay restarts the match with the same config and seed.

## Version One Scope

Included:

- Browser single-page tool.
- Two configurable base collision balls.
- Square arena.
- Canvas 2D rendering.
- HP bars and match result display.
- Parameter panels for both players.
- localStorage draft save.
- JSON import/export.
- Seeded replay.
- Core tests for determinism, collision, damage, result rules, and schema validation.
- Ability module interfaces and registry shape, with no non-empty ability implemented yet.

Excluded:

- Batch simulation and win-rate reporting.
- Video file export.
- User-authored code plugins.
- Multiple built-in heroes.
- Hero gallery or preset library.
- Multiplayer or manual player controls.
- Full rigid-body physics engine.
- Complex continuous collision detection.

## Later Roadmap

1. Add preset hero library using the same `HeroConfig` schema.
2. Add first ability modules: lifesteal, shield, laser, and visual trail.
3. Add batch simulation and win-rate reports using the headless simulation core.
4. Add replay event logs if frame-by-frame inspection becomes useful.
5. Add canvas recording for video export.
6. Consider PixiJS if visual effects outgrow Canvas 2D.
7. Consider a constrained plugin API only after internal ability modules prove stable.
