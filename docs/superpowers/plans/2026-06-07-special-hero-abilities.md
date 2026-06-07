# Special Hero Abilities Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a code-defined special hero preset system with Vampire, Laser, WDC, and Poison Sting, backed by deterministic ability/runtime infrastructure and PixiJS rendering.

**Architecture:** Keep simulation and physics custom. Add a deterministic ability dispatcher, unified damage intent pipeline, status system, world object system, and preset registry. Move rendering to PixiJS after the simulation data model can expose structured render snapshots.

**Tech Stack:** TypeScript, React, Vite, Vitest, Zod, PixiJS v8.

**Execution rule:** The user requested one implementation task per conversation. Do not start the next task in the same conversation after finishing one task.

---

## File Structure

Create or modify these files across the plan:

- `src/core/types.ts`: Shared config, runtime, event, damage, status, world object, and render snapshot types.
- `src/core/heroPresets.ts`: Code-defined hero preset registry and safe override resolution.
- `src/core/schema.ts`: Zod validation for `HeroSlotConfig`, safe overrides, preset IDs, and default config.
- `src/core/initialState.ts`: Resolve hero slots into runtime configs and initialize new runtime fields.
- `src/core/damage.ts`: Unified `DamageIntent -> DamageAppliedEvent` pipeline helpers.
- `src/core/abilities.ts`: Ability registry, deterministic hook dispatcher, and shared ability context.
- `src/core/statuses.ts`: Status apply, refresh, tick, expiry, and lookup helpers.
- `src/core/worldObjects.ts`: World object creation, pruning, cooldown, and contact helper functions.
- `src/core/geometry.ts`: Small deterministic geometry helpers for distance, line contact, wall hit points, collision point, and grid lookup.
- `src/core/abilityModules/vampire.ts`: Vampire-specific ability module.
- `src/core/abilityModules/laser.ts`: Laser-specific ability module.
- `src/core/abilityModules/wdc.ts`: WDC-specific ability module.
- `src/core/abilityModules/poisonSting.ts`: Poison Sting-specific ability module.
- `src/core/abilityModules/index.ts`: Ability module registry exports.
- `src/core/*.test.ts`: Focused Vitest coverage for each core slice.
- `src/ui/HeroEditor.tsx`: Preset selector bound to `presetId`, with existing safe fields preserved.
- `src/ui/AppShell.tsx`: Adapt state updates to `HeroSlotConfig` and resolved snapshots.
- `src/ui/BattleCanvas.tsx`: Replace Canvas 2D drawing implementation with PixiJS-backed renderer.
- `src/ui/BattleCanvas.test.tsx`: PixiJS-friendly mount tests.
- `src/ui/AppShell.test.tsx`: Preset selector and JSON import/export tests.
- `package.json` and `package-lock.json`: Add `pixi.js` dependency in the renderer task.

---

## Task 1: Hero Preset Slots and Safe Overrides

**Purpose:** Replace full hero configs in saved config with `presetId` slots while preserving base editable fields through safe overrides.

**Files:**
- Create: `src/core/heroPresets.ts`
- Modify: `src/core/types.ts`
- Modify: `src/core/schema.ts`
- Modify: `src/core/initialState.ts`
- Modify: `src/ui/HeroEditor.tsx`
- Modify: `src/ui/AppShell.tsx`
- Modify: `src/ui/AppShell.test.tsx`
- Modify: `src/core/schema.test.ts`

- [ ] **Step 1: Write failing preset schema tests**

Add tests to `src/core/schema.test.ts`:

```ts
it("accepts default hero preset slots", () => {
  const config = createDefaultBattleConfig()

  expect(config.heroes[0].presetId).toBe("base-blue")
  expect(config.heroes[1].presetId).toBe("base-red")
  expect(battleConfigSchema.parse(config)).toEqual(config)
})

it("rejects unknown hero preset ids", () => {
  const config = createDefaultBattleConfig()
  config.heroes[0].presetId = "missing-hero"

  const result = parseBattleConfig(config)

  expect(result.success).toBe(false)
  if (!result.success) {
    expect(result.errors).toContain(
      'heroes.0.presetId: Invalid option: expected one of "base-blue" | "base-red" | "vampire" | "laser" | "wdc" | "poison-sting"'
    )
  }
})

it("rejects unsafe hero override keys", () => {
  const config = createDefaultBattleConfig() as ReturnType<typeof createDefaultBattleConfig> & {
    heroes: Array<ReturnType<typeof createDefaultBattleConfig>["heroes"][number] & {
      overrides?: { combat?: { attack?: number } }
    }>
  }
  config.heroes[0].overrides = { combat: { attack: 999 } }

  const result = parseBattleConfig(config)

  expect(result.success).toBe(false)
  if (!result.success) {
    expect(result.errors).toContain('heroes.0.overrides.combat: Unrecognized key: "attack"')
  }
})
```

- [ ] **Step 2: Run schema tests and verify failure**

Run: `npm test -- src/core/schema.test.ts`

Expected: FAIL because `presetId` and override schemas do not exist.

- [ ] **Step 3: Update core types**

In `src/core/types.ts`, replace the current `BattleConfig.heroes` element type with slots and add resolved config types:

```ts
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

export type BattleConfig = {
  seed: string
  arena: ArenaConfig
  maxDurationSeconds: number
  heroes: [HeroSlotConfig, HeroSlotConfig]
  rules: RuleConfig
}
```

Keep `HeroConfig` for resolved hero data and add:

```ts
export type ResolvedHeroConfig = HeroConfig & {
  presetId: HeroPresetId
  baseCollisionDamage: boolean
}
```

Change `HeroRuntimeState.config` to `ResolvedHeroConfig`.

- [ ] **Step 4: Create preset registry**

Create `src/core/heroPresets.ts`:

```ts
import type { HeroConfig, HeroOverrides, HeroPresetId, ResolvedHeroConfig } from "./types"

type HeroPreset = {
  id: HeroPresetId
  hero: HeroConfig
  baseCollisionDamage: boolean
}

export const HERO_PRESETS: Record<HeroPresetId, HeroPreset> = {
  "base-blue": {
    id: "base-blue",
    baseCollisionDamage: true,
    hero: {
      id: "player-a",
      displayName: "Player A",
      body: { radius: 28, mass: 1, color: "#2563eb", initialSpeed: 260, restitution: 1 },
      combat: { maxHp: 100, attack: 10, damageCooldownMs: 400 },
      abilities: []
    }
  },
  "base-red": {
    id: "base-red",
    baseCollisionDamage: true,
    hero: {
      id: "player-b",
      displayName: "Player B",
      body: { radius: 28, mass: 1, color: "#dc2626", initialSpeed: 260, restitution: 1 },
      combat: { maxHp: 100, attack: 10, damageCooldownMs: 400 },
      abilities: []
    }
  },
  vampire: {
    id: "vampire",
    baseCollisionDamage: false,
    hero: {
      id: "vampire",
      displayName: "Vampire",
      body: { radius: 28, mass: 1, color: "#7f1d1d", initialSpeed: 245, restitution: 1 },
      combat: { maxHp: 110, attack: 0, damageCooldownMs: 400 },
      abilities: []
    }
  },
  laser: {
    id: "laser",
    baseCollisionDamage: false,
    hero: {
      id: "laser",
      displayName: "Laser",
      body: { radius: 26, mass: 1, color: "#0891b2", initialSpeed: 300, restitution: 1 },
      combat: { maxHp: 95, attack: 0, damageCooldownMs: 400 },
      abilities: []
    }
  },
  wdc: {
    id: "wdc",
    baseCollisionDamage: false,
    hero: {
      id: "wdc",
      displayName: "WDC",
      body: { radius: 30, mass: 1.2, color: "#4f46e5", initialSpeed: 240, restitution: 1 },
      combat: { maxHp: 120, attack: 0, damageCooldownMs: 400 },
      abilities: []
    }
  },
  "poison-sting": {
    id: "poison-sting",
    baseCollisionDamage: false,
    hero: {
      id: "poison-sting",
      displayName: "Poison Sting",
      body: { radius: 27, mass: 1, color: "#16a34a", initialSpeed: 275, restitution: 1 },
      combat: { maxHp: 105, attack: 0, damageCooldownMs: 400 },
      abilities: []
    }
  }
}

export const HERO_PRESET_OPTIONS = Object.values(HERO_PRESETS).map((preset) => ({
  id: preset.id,
  displayName: preset.hero.displayName
}))

export function resolveHeroPreset(presetId: HeroPresetId, overrides: HeroOverrides = {}): ResolvedHeroConfig {
  const preset = HERO_PRESETS[presetId]
  return {
    ...structuredClone(preset.hero),
    presetId,
    displayName: overrides.displayName ?? preset.hero.displayName,
    body: { ...preset.hero.body, ...overrides.body },
    combat: { ...preset.hero.combat, ...overrides.combat },
    baseCollisionDamage: preset.baseCollisionDamage
  }
}
```

- [ ] **Step 5: Update schema default config and validation**

In `src/core/schema.ts`, define `heroPresetIdSchema`, `heroOverridesSchema`, and `heroSlotConfigSchema`. `createDefaultBattleConfig()` should return:

```ts
heroes: [{ presetId: "base-blue" }, { presetId: "base-red" }]
```

Use a tuple of two `heroSlotConfigSchema` entries.

- [ ] **Step 6: Update runtime initialization**

In `src/core/initialState.ts`, resolve slots before creating each hero:

```ts
const heroConfig = resolveHeroPreset(slot.presetId, slot.overrides)
```

Keep `id` as `"player-a"` for index 0 and `"player-b"` for index 1 by overriding the resolved runtime ID after resolution:

```ts
id: heroIndex === 0 ? "player-a" : "player-b"
```

This preserves existing winner/result IDs.

- [ ] **Step 7: Update hero editor to edit slots**

Change `HeroEditorProps.hero` to `HeroSlotConfig` plus a resolved display config passed from `AppShell`. Add a preset `<select>` using `HERO_PRESET_OPTIONS`. Keep existing labels for safe fields by writing overrides.

- [ ] **Step 8: Update AppShell tests for slot JSON**

In `src/ui/AppShell.test.tsx`, change imported JSON to slot shape:

```ts
heroes: [
  {
    presetId: "base-blue",
    overrides: {
      displayName: "Imported A",
      combat: { maxHp: 123 }
    }
  },
  {
    presetId: "base-red",
    overrides: {
      displayName: "Imported B"
    }
  }
]
```

- [ ] **Step 9: Run focused tests**

Run:

```bash
npm test -- src/core/schema.test.ts src/core/initialState.test.ts src/ui/AppShell.test.tsx
```

Expected: PASS.

- [ ] **Step 10: Commit Task 1**

```bash
git add src/core/types.ts src/core/heroPresets.ts src/core/schema.ts src/core/initialState.ts src/ui/HeroEditor.tsx src/ui/AppShell.tsx src/ui/AppShell.test.tsx src/core/schema.test.ts
git commit -m "feat: add hero preset slots"
```

Stop after this commit and report Task 1 complete.

---

## Task 2: Unified Damage Intent Pipeline

**Purpose:** Route all damage through `DamageIntent -> DamageAppliedEvent`, and support per-hero `baseCollisionDamage`.

**Files:**
- Create: `src/core/damage.ts`
- Modify: `src/core/types.ts`
- Modify: `src/core/engine.ts`
- Modify: `src/core/engine.test.ts`

- [ ] **Step 1: Write failing damage pipeline tests**

Add to `src/core/engine.test.ts`:

```ts
it("does not deal base collision damage when both heroes disable it", () => {
  const config = createDefaultBattleConfig()
  config.heroes = [{ presetId: "vampire" }, { presetId: "laser" }]
  const state = createInitialState(config)
  state.heroes[0].position = { x: 100, y: 100 }
  state.heroes[1].position = { x: 150, y: 100 }
  state.heroes[0].velocity = { x: 0, y: 0 }
  state.heroes[1].velocity = { x: 0, y: 0 }

  stepBattle(state, 1 / 120, 1)

  expect(state.heroes[0].currentHp).toBe(state.heroes[0].config.combat.maxHp)
  expect(state.heroes[1].currentHp).toBe(state.heroes[1].config.combat.maxHp)
})

it("records applied damage events from damage intents", () => {
  const config = createDefaultBattleConfig()
  const state = createInitialState(config)
  state.heroes[0].position = { x: 100, y: 100 }
  state.heroes[1].position = { x: 150, y: 100 }
  state.heroes[0].velocity = { x: 0, y: 0 }
  state.heroes[1].velocity = { x: 0, y: 0 }

  stepBattle(state, 1 / 120, 1)

  expect(state.events.some((event) => event.type === "damageApplied")).toBe(true)
})
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/core/engine.test.ts`

Expected: FAIL because `damageApplied` and `baseCollisionDamage` handling do not exist.

- [ ] **Step 3: Add damage types**

In `src/core/types.ts`, add:

```ts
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
```

Update `BattleEvent` to include `DamageAppliedEvent`.

- [ ] **Step 4: Create damage helper**

Create `src/core/damage.ts`:

```ts
import type { BattleRuntimeState, DamageAppliedEvent, DamageIntent } from "./types"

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
```

- [ ] **Step 5: Update engine collision damage**

In `src/core/engine.ts`, replace direct HP mutation with `queueDamageIntent`. Only queue base damage when `source.config.baseCollisionDamage` is true.

- [ ] **Step 6: Apply pending damage before result check**

Call `applyPendingDamageIntents(state, step)` after collision/ability reactions and before `completeIfNeeded(state, step)`.

- [ ] **Step 7: Update snapshot damage filtering**

In `createSnapshot`, filter `event.type === "damageApplied"` and keep floating damage behavior unchanged.

- [ ] **Step 8: Run focused tests**

Run: `npm test -- src/core/engine.test.ts src/core/replay.test.ts`

Expected: PASS.

- [ ] **Step 9: Commit Task 2**

```bash
git add src/core/types.ts src/core/damage.ts src/core/engine.ts src/core/engine.test.ts
git commit -m "feat: add unified damage intents"
```

Stop after this commit and report Task 2 complete.

---

## Task 3: Ability Dispatcher and Status Infrastructure

**Purpose:** Add deterministic ability hooks, invulnerability interception, status storage, and status ticking without implementing the four hero behaviors yet.

**Files:**
- Create: `src/core/abilities.ts`
- Create: `src/core/statuses.ts`
- Create: `src/core/abilities.test.ts`
- Modify: `src/core/types.ts`
- Modify: `src/core/engine.ts`
- Modify: `src/core/initialState.ts`
- Modify: `src/core/damage.ts`

- [ ] **Step 1: Write failing invulnerability test**

Create `src/core/abilities.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { applyStatus } from "./statuses"
import { queueDamageIntent, applyPendingDamageIntents } from "./damage"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"

describe("ability and status infrastructure", () => {
  it("invulnerable status cancels all incoming damage intents", () => {
    const state = createInitialState(createDefaultBattleConfig())
    applyStatus(state.heroes[1], {
      id: "test-invulnerable",
      type: "invulnerable",
      sourceId: state.heroes[1].id,
      remainingMs: 1000,
      params: {}
    })

    queueDamageIntent(state, {
      sourceId: state.heroes[0].id,
      targetId: state.heroes[1].id,
      amount: 25
    })

    const applied = applyPendingDamageIntents(state, 1)

    expect(applied).toEqual([])
    expect(state.heroes[1].currentHp).toBe(state.heroes[1].config.combat.maxHp)
  })
})
```

- [ ] **Step 2: Run test and verify failure**

Run: `npm test -- src/core/abilities.test.ts`

Expected: FAIL because statuses and interception do not exist.

- [ ] **Step 3: Add status types**

In `src/core/types.ts`, add:

```ts
export type StatusType = "invulnerable" | "draining" | "poisoned"

export type StatusInstance = {
  id: string
  type: StatusType
  sourceId: string
  remainingMs: number
  params: Record<string, unknown>
  tickAccumulatorMs?: number
}
```

Add `statuses: StatusInstance[]` and `abilityState: Record<string, unknown>` to `HeroRuntimeState`.

- [ ] **Step 4: Create status helpers**

Create `src/core/statuses.ts`:

```ts
import type { HeroRuntimeState, StatusInstance, StatusType } from "./types"

export function hasStatus(hero: HeroRuntimeState, type: StatusType): boolean {
  return hero.statuses.some((status) => status.type === type && status.remainingMs > 0)
}

export function applyStatus(hero: HeroRuntimeState, status: StatusInstance): void {
  const existing = hero.statuses.find((item) => item.id === status.id || item.type === status.type)
  if (existing) {
    existing.remainingMs = Math.max(existing.remainingMs, status.remainingMs)
    existing.params = { ...existing.params, ...status.params }
    return
  }
  hero.statuses.push({ ...status })
}

export function tickStatuses(hero: HeroRuntimeState, dt: number): void {
  const elapsedMs = dt * 1000
  for (const status of hero.statuses) {
    status.remainingMs -= elapsedMs
  }
  hero.statuses = hero.statuses.filter((status) => status.remainingMs > 0)
}
```

- [ ] **Step 5: Initialize new runtime fields**

In `src/core/initialState.ts`, add:

```ts
statuses: [],
abilityState: {}
```

to each `HeroRuntimeState`.

- [ ] **Step 6: Add damage interception**

In `src/core/damage.ts`, before applying an intent:

```ts
if (hasStatus(target, "invulnerable")) {
  continue
}
```

- [ ] **Step 7: Tick statuses in engine**

In `src/core/engine.ts`, call `tickStatuses(hero, dt)` once per hero per step after damage application.

- [ ] **Step 8: Add ability dispatcher skeleton**

Create `src/core/abilities.ts` with no-op dispatcher functions:

```ts
import type { BattleRuntimeState, HeroRuntimeState } from "./types"

export type BattleContext = {
  state: BattleRuntimeState
  step: number
}

export type AbilityHookName = "beforePhysics" | "afterPhysics"

export function dispatchHeroHook(
  _ctx: BattleContext,
  _hero: HeroRuntimeState,
  _hook: AbilityHookName,
  _dt: number
): void {}
```

- [ ] **Step 9: Run focused tests**

Run: `npm test -- src/core/abilities.test.ts src/core/engine.test.ts`

Expected: PASS.

- [ ] **Step 10: Commit Task 3**

```bash
git add src/core/types.ts src/core/abilities.ts src/core/statuses.ts src/core/abilities.test.ts src/core/engine.ts src/core/initialState.ts src/core/damage.ts
git commit -m "feat: add ability status infrastructure"
```

Stop after this commit and report Task 3 complete.

---

## Task 4: World Objects, Geometry, and Interaction Events

**Purpose:** Add the shared spatial and world-object foundation required by Laser, WDC, and Poison Sting.

**Files:**
- Create: `src/core/geometry.ts`
- Create: `src/core/worldObjects.ts`
- Create: `src/core/worldObjects.test.ts`
- Modify: `src/core/types.ts`
- Modify: `src/core/collision.ts`
- Modify: `src/core/engine.ts`
- Modify: `src/core/initialState.ts`

- [ ] **Step 1: Write failing geometry/world object tests**

Create `src/core/worldObjects.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { getGridCellIndex, pointToSegmentDistance, segmentsIntersect } from "./geometry"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { addWorldObject, pruneOldestWorldObjects } from "./worldObjects"

describe("world objects and geometry", () => {
  it("detects segment crossing for movement across a laser line", () => {
    expect(
      segmentsIntersect(
        { x: 0, y: 5 },
        { x: 10, y: 5 },
        { x: 5, y: 0 },
        { x: 5, y: 10 }
      )
    ).toBe(true)
  })

  it("computes point to segment distance", () => {
    expect(pointToSegmentDistance({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3)
  })

  it("maps arena points to WDC grid cells", () => {
    expect(getGridCellIndex({ x: 10, y: 10 }, { width: 90, height: 90, wallRestitution: 1 })).toBe(0)
    expect(getGridCellIndex({ x: 45, y: 45 }, { width: 90, height: 90, wallRestitution: 1 })).toBe(4)
    expect(getGridCellIndex({ x: 89, y: 89 }, { width: 90, height: 90, wallRestitution: 1 })).toBe(8)
  })

  it("prunes oldest world objects by owner and type", () => {
    const state = createInitialState(createDefaultBattleConfig())
    addWorldObject(state, { id: "a", type: "laserLine", ownerId: "player-a", from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, cooldowns: {} })
    addWorldObject(state, { id: "b", type: "laserLine", ownerId: "player-a", from: { x: 1, y: 1 }, to: { x: 2, y: 2 }, cooldowns: {} })
    addWorldObject(state, { id: "c", type: "laserLine", ownerId: "player-a", from: { x: 2, y: 2 }, to: { x: 3, y: 3 }, cooldowns: {} })

    pruneOldestWorldObjects(state, "player-a", "laserLine", 2)

    expect(state.worldObjects.map((object) => object.id)).toEqual(["b", "c"])
  })
})
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/core/worldObjects.test.ts`

Expected: FAIL because helpers and `worldObjects` do not exist.

- [ ] **Step 3: Add world object types**

In `src/core/types.ts`, add `WorldObject` union:

```ts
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
```

Add `worldObjects: WorldObject[]` and `nextObjectId: number` to `BattleRuntimeState`.

- [ ] **Step 4: Initialize world object state**

In `src/core/initialState.ts`, set:

```ts
worldObjects: [],
nextObjectId: 1,
pendingDamageIntents: []
```

- [ ] **Step 5: Create geometry helpers**

Create `src/core/geometry.ts` with deterministic helpers:

```ts
import type { ArenaConfig, Vec2 } from "./types"

export function pointToSegmentDistance(point: Vec2, start: Vec2, end: Vec2): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) return Math.hypot(point.x - start.x, point.y - start.y)
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq))
  const projected = { x: start.x + t * dx, y: start.y + t * dy }
  return Math.hypot(point.x - projected.x, point.y - projected.y)
}

function orientation(a: Vec2, b: Vec2, c: Vec2): number {
  return (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y)
}

export function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const o1 = orientation(a, b, c)
  const o2 = orientation(a, b, d)
  const o3 = orientation(c, d, a)
  const o4 = orientation(c, d, b)
  return o1 * o2 < 0 && o3 * o4 < 0
}

export function getGridCellIndex(point: Vec2, arena: ArenaConfig): number {
  const col = Math.max(0, Math.min(2, Math.floor((point.x / arena.width) * 3)))
  const row = Math.max(0, Math.min(2, Math.floor((point.y / arena.height) * 3)))
  return row * 3 + col
}

export function midpoint(a: Vec2, b: Vec2): Vec2 {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}
```

- [ ] **Step 6: Create world object helpers**

Create `src/core/worldObjects.ts`:

```ts
import type { BattleRuntimeState, WorldObject } from "./types"

export function createWorldObjectId(state: BattleRuntimeState, prefix: string): string {
  const id = `${prefix}-${state.nextObjectId}`
  state.nextObjectId += 1
  return id
}

export function addWorldObject(state: BattleRuntimeState, object: WorldObject): void {
  state.worldObjects.push(object)
}

export function pruneOldestWorldObjects(
  state: BattleRuntimeState,
  ownerId: string,
  type: WorldObject["type"],
  maxCount: number
): void {
  const owned = state.worldObjects.filter((object) => object.ownerId === ownerId && object.type === type)
  const removeCount = Math.max(0, owned.length - maxCount)
  if (removeCount === 0) return
  const removeIds = new Set(owned.slice(0, removeCount).map((object) => object.id))
  state.worldObjects = state.worldObjects.filter((object) => !removeIds.has(object.id))
}
```

- [ ] **Step 7: Preserve previous positions**

In `src/core/engine.ts`, before moving each hero:

```ts
hero.previousPosition = { ...hero.position }
```

- [ ] **Step 8: Run focused tests**

Run: `npm test -- src/core/worldObjects.test.ts src/core/engine.test.ts`

Expected: PASS.

- [ ] **Step 9: Commit Task 4**

```bash
git add src/core/types.ts src/core/geometry.ts src/core/worldObjects.ts src/core/worldObjects.test.ts src/core/collision.ts src/core/engine.ts src/core/initialState.ts
git commit -m "feat: add world object geometry foundation"
```

Stop after this commit and report Task 4 complete.

---

## Task 5: Vampire Hero Ability

**Purpose:** Implement Vampire proximity soft attach, invulnerability, periodic drain damage, and heal-after-applied-damage.

**Files:**
- Create: `src/core/abilityModules/vampire.ts`
- Create: `src/core/abilityModules/index.ts`
- Create: `src/core/vampire.test.ts`
- Modify: `src/core/heroPresets.ts`
- Modify: `src/core/abilities.ts`
- Modify: `src/core/engine.ts`
- Modify: `src/core/types.ts`

- [ ] **Step 1: Write failing Vampire tests**

Create `src/core/vampire.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { stepBattle } from "./engine"
import { hasStatus } from "./statuses"

describe("Vampire", () => {
  it("enters draining when close and becomes invulnerable", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "vampire" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(hasStatus(state.heroes[0], "draining")).toBe(true)
    expect(hasStatus(state.heroes[0], "invulnerable")).toBe(true)
  })

  it("damages target over time and heals only after applied damage", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "vampire" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.heroes[0].currentHp = 70
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    for (let step = 1; step <= 40; step += 1) {
      stepBattle(state, 1 / 120, step)
    }

    expect(state.heroes[1].currentHp).toBeLessThan(state.heroes[1].config.combat.maxHp)
    expect(state.heroes[0].currentHp).toBeGreaterThan(70)
  })
})
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/core/vampire.test.ts`

Expected: FAIL because Vampire ability does not exist.

- [ ] **Step 3: Add ability module registry**

In `src/core/abilityModules/index.ts`:

```ts
import { vampireAbility } from "./vampire"

export const abilityModules = {
  vampire: vampireAbility
}
```

- [ ] **Step 4: Add Vampire ability config to preset**

In `src/core/heroPresets.ts`, set Vampire abilities:

```ts
abilities: [
  {
    type: "vampire",
    enabled: true,
    params: {
      attachRange: 90,
      durationMs: 1600,
      cooldownMs: 1800,
      tickMs: 300,
      damagePerTick: 6,
      healPerAppliedDamage: 6,
      steerStrength: 0.08
    }
  }
]
```

Update `AbilityConfig.type` union in `src/core/types.ts` to include `"vampire"`.

- [ ] **Step 5: Implement Vampire module**

Create `src/core/abilityModules/vampire.ts`:

```ts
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
```

- [ ] **Step 6: Dispatch ability hooks**

Update `src/core/abilities.ts` so `dispatchHeroHook` finds enabled ability modules by type and invokes the hook if present. Update `engine.ts` to call `beforePhysics` before movement and `afterDamageApplied` after damage application.

- [ ] **Step 7: Run focused tests**

Run: `npm test -- src/core/vampire.test.ts src/core/abilities.test.ts src/core/engine.test.ts`

Expected: PASS.

- [ ] **Step 8: Commit Task 5**

```bash
git add src/core/abilityModules src/core/heroPresets.ts src/core/abilities.ts src/core/engine.ts src/core/types.ts src/core/vampire.test.ts
git commit -m "feat: add vampire hero ability"
```

Stop after this commit and report Task 5 complete.

---

## Task 6: Laser Hero Ability

**Purpose:** Implement paired wall-hit laser line generation and per-line per-target damage cooldown.

**Files:**
- Create: `src/core/abilityModules/laser.ts`
- Create: `src/core/laser.test.ts`
- Modify: `src/core/abilityModules/index.ts`
- Modify: `src/core/heroPresets.ts`
- Modify: `src/core/types.ts`
- Modify: `src/core/engine.ts`
- Modify: `src/core/abilities.ts`

- [ ] **Step 1: Write failing Laser tests**

Create `src/core/laser.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { stepBattle } from "./engine"

describe("Laser", () => {
  it("creates laser lines from paired wall hits only", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "laser" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    const laser = state.heroes[0]
    state.heroes[1].position = { x: 360, y: 360 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    laser.position = { x: 700, y: 360 }
    laser.velocity = { x: 500, y: 0 }
    stepBattle(state, 1 / 120, 1)
    expect(state.worldObjects.filter((object) => object.type === "laserLine")).toHaveLength(0)

    laser.position = { x: 20, y: 360 }
    laser.velocity = { x: -500, y: 0 }
    stepBattle(state, 1 / 120, 2)
    expect(state.worldObjects.filter((object) => object.type === "laserLine")).toHaveLength(1)
  })

  it("damages a target crossing a line and scopes cooldown per line", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "laser" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.worldObjects.push(
      { id: "laser-1", type: "laserLine", ownerId: "player-a", from: { x: 100, y: 100 }, to: { x: 100, y: 300 }, cooldowns: {} },
      { id: "laser-2", type: "laserLine", ownerId: "player-a", from: { x: 150, y: 100 }, to: { x: 150, y: 300 }, cooldowns: {} }
    )
    state.heroes[1].previousPosition = { x: 50, y: 200 }
    state.heroes[1].position = { x: 200, y: 200 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.heroes[1].currentHp).toBeLessThan(state.heroes[1].config.combat.maxHp - 1)
  })
})
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/core/laser.test.ts`

Expected: FAIL because Laser ability and laser contact detection do not exist.

- [ ] **Step 3: Add Laser preset ability**

In `src/core/heroPresets.ts`, set Laser abilities:

```ts
abilities: [
  {
    type: "laser",
    enabled: true,
    params: {
      damage: 12,
      cooldownMs: 300,
      maxLines: 16,
      contactRadius: 4
    }
  }
]
```

Update `AbilityConfig.type` union to include `"laser"`.

- [ ] **Step 4: Emit wall hit events**

Modify `resolveWallCollision` or wrap it in `engine.ts` to return enough data for wall hit point events:

```ts
type WallHitEvent = {
  type: "wallHit"
  step: number
  heroId: string
  point: Vec2
}
```

Dispatch `afterWallHit` hooks after wall resolution.

- [ ] **Step 5: Implement Laser module**

Create `src/core/abilityModules/laser.ts`:

```ts
import { addWorldObject, createWorldObjectId, pruneOldestWorldObjects } from "../worldObjects"
import type { AbilityModule, Vec2 } from "../types"

type LaserState = {
  pendingPoint?: Vec2
}

export const laserAbility: AbilityModule = {
  type: "laser",
  afterWallHit(ctx, self, event) {
    const ability = self.config.abilities.find((item) => item.type === "laser" && item.enabled)
    if (!ability || event.heroId !== self.id) return

    const state = (self.abilityState.laser ??= {}) as LaserState
    const maxLines = Number(ability.params.maxLines)

    if (!state.pendingPoint) {
      state.pendingPoint = { ...event.point }
      return
    }

    addWorldObject(ctx.state, {
      id: createWorldObjectId(ctx.state, "laser"),
      type: "laserLine",
      ownerId: self.id,
      from: { ...state.pendingPoint },
      to: { ...event.point },
      cooldowns: {}
    })
    delete state.pendingPoint
    pruneOldestWorldObjects(ctx.state, self.id, "laserLine", maxLines)
  }
}
```

- [ ] **Step 6: Detect laser contacts**

In `engine.ts`, after hero movement/collision and before damage application, detect enemy crossing/contact for each `laserLine`:

```ts
segmentsIntersect(hero.previousPosition, hero.position, line.from, line.to) ||
pointToSegmentDistance(hero.position, line.from, line.to) <= hero.config.body.radius + contactRadius
```

When hit and cooldown allows, queue a `DamageIntent` and set `line.cooldowns[targetId] = cooldownMs`.

- [ ] **Step 7: Tick world object cooldowns**

In `worldObjects.ts`, add a helper to reduce cooldown values each step and delete expired entries. Call it in `engine.ts`.

- [ ] **Step 8: Run focused tests**

Run: `npm test -- src/core/laser.test.ts src/core/worldObjects.test.ts src/core/engine.test.ts`

Expected: PASS.

- [ ] **Step 9: Commit Task 6**

```bash
git add src/core/abilityModules/laser.ts src/core/abilityModules/index.ts src/core/heroPresets.ts src/core/types.ts src/core/engine.ts src/core/abilities.ts src/core/worldObjects.ts src/core/laser.test.ts
git commit -m "feat: add laser hero ability"
```

Stop after this commit and report Task 6 complete.

---

## Task 7: WDC Hero Ability

**Purpose:** Implement periodic seeded 3x3 domain generation, domain rendering data, and collision damage by grid cell value.

**Files:**
- Create: `src/core/abilityModules/wdc.ts`
- Create: `src/core/wdc.test.ts`
- Modify: `src/core/abilityModules/index.ts`
- Modify: `src/core/heroPresets.ts`
- Modify: `src/core/types.ts`
- Modify: `src/core/engine.ts`
- Modify: `src/core/rng.ts` if a reusable integer helper is needed.

- [ ] **Step 1: Write failing WDC tests**

Create `src/core/wdc.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { stepBattle } from "./engine"

describe("WDC", () => {
  it("opens a seeded domain with nine cells", () => {
    const config = createDefaultBattleConfig()
    config.seed = "wdc-seed"
    config.heroes = [{ presetId: "wdc" }, { presetId: "base-red" }]
    const state = createInitialState(config)

    for (let step = 1; step <= 10; step += 1) {
      stepBattle(state, 1 / 120, step)
    }

    const domain = state.worldObjects.find((object) => object.type === "domainGrid")
    expect(domain?.cells).toHaveLength(9)
  })

  it("damages by active grid cell number only while domain is active", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "wdc" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.worldObjects.push({
      id: "domain-1",
      type: "domainGrid",
      ownerId: "player-a",
      remainingMs: 1000,
      cells: [1, 2, 3, 4, 5, 6, 7, 8, 9]
    })
    state.heroes[0].position = { x: 340, y: 340 }
    state.heroes[1].position = { x: 380, y: 340 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.heroes[1].currentHp).toBe(state.heroes[1].config.combat.maxHp - 5)
  })
})
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/core/wdc.test.ts`

Expected: FAIL because WDC ability and domain collision damage do not exist.

- [ ] **Step 3: Add WDC preset ability**

In `src/core/heroPresets.ts`, set WDC abilities:

```ts
abilities: [
  {
    type: "wdc",
    enabled: true,
    params: {
      cooldownMs: 3000,
      durationMs: 1600,
      minDamage: 1,
      maxDamage: 99
    }
  }
]
```

Update `AbilityConfig.type` union to include `"wdc"`.

- [ ] **Step 4: Store seeded RNG in runtime**

In `BattleRuntimeState`, add a serializable RNG field:

```ts
rngState: number
```

In `src/core/rng.ts`, add deterministic helpers that operate on a numeric state:

```ts
export function nextRngState(state: number): number {
  return (state * 1664525 + 1013904223) >>> 0
}

export function hashSeed(seed: string): number {
  let hash = 2166136261
  for (const char of seed) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function nextInteger(state: number, min: number, max: number): { state: number; value: number } {
  const next = nextRngState(state)
  const ratio = next / 0xffffffff
  return { state: next, value: Math.floor(min + ratio * (max - min + 1)) }
}
```

Initialize `runtime.rngState = hashSeed(config.seed)` in `createInitialState`. WDC grid numbers must use `nextInteger` and update `ctx.state.rngState`.

- [ ] **Step 5: Implement WDC module**

Create `src/core/abilityModules/wdc.ts`:

```ts
import { nextInteger } from "../rng"
import { addWorldObject, createWorldObjectId } from "../worldObjects"
import type { AbilityModule } from "../types"

type WdcState = {
  cooldownMs: number
}

export const wdcAbility: AbilityModule = {
  type: "wdc",
  beforePhysics(ctx, self, dt) {
    const ability = self.config.abilities.find((item) => item.type === "wdc" && item.enabled)
    if (!ability) return

    const state = (self.abilityState.wdc ??= { cooldownMs: 0 }) as WdcState
    state.cooldownMs = Math.max(0, state.cooldownMs - dt * 1000)
    const hasActiveDomain = ctx.state.worldObjects.some(
      (object) => object.type === "domainGrid" && object.ownerId === self.id
    )
    if (state.cooldownMs > 0 || hasActiveDomain) return

    const minDamage = Number(ability.params.minDamage)
    const maxDamage = Number(ability.params.maxDamage)
    const cells: number[] = []
    for (let index = 0; index < 9; index += 1) {
      const next = nextInteger(ctx.state.rngState, minDamage, maxDamage)
      ctx.state.rngState = next.state
      cells.push(next.value)
    }

    addWorldObject(ctx.state, {
      id: createWorldObjectId(ctx.state, "domain"),
      type: "domainGrid",
      ownerId: self.id,
      remainingMs: Number(ability.params.durationMs),
      cells
    })
    state.cooldownMs = Number(ability.params.cooldownMs)
  }
}
```

- [ ] **Step 6: Expire domain grids**

In `worldObjects.ts`, add `tickWorldObjects(state, dt)` to reduce `remainingMs` for `domainGrid` objects and remove expired grids.

- [ ] **Step 7: Queue WDC collision damage**

After hero collision events, if WDC owner has an active `domainGrid`, use the collision point midpoint and `getGridCellIndex` to find the cell. Queue a `DamageIntent` with amount equal to the cell number.

- [ ] **Step 8: Run focused tests**

Run: `npm test -- src/core/wdc.test.ts src/core/replay.test.ts src/core/engine.test.ts`

Expected: PASS.

- [ ] **Step 9: Commit Task 7**

```bash
git add src/core/abilityModules/wdc.ts src/core/abilityModules/index.ts src/core/heroPresets.ts src/core/types.ts src/core/engine.ts src/core/worldObjects.ts src/core/rng.ts src/core/wdc.test.ts
git commit -m "feat: add wdc domain ability"
```

Stop after this commit and report Task 7 complete.

---

## Task 8: Poison Sting Hero Ability

**Purpose:** Implement wall-created poison stings, non-consuming trap hits, per-sting cooldowns, poison status refresh, slow, and periodic damage.

**Files:**
- Create: `src/core/abilityModules/poisonSting.ts`
- Create: `src/core/poisonSting.test.ts`
- Modify: `src/core/abilityModules/index.ts`
- Modify: `src/core/heroPresets.ts`
- Modify: `src/core/types.ts`
- Modify: `src/core/engine.ts`
- Modify: `src/core/statuses.ts`
- Modify: `src/core/worldObjects.ts`

- [ ] **Step 1: Write failing Poison Sting tests**

Create `src/core/poisonSting.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createInitialState } from "./initialState"
import { createDefaultBattleConfig } from "./schema"
import { stepBattle } from "./engine"
import { hasStatus } from "./statuses"

describe("Poison Sting", () => {
  it("creates non-expiring wall stings and prunes oldest by max count", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "poison-sting" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    const hero = state.heroes[0]

    for (let step = 1; step <= 35; step += 1) {
      hero.position = step % 2 === 0 ? { x: 700, y: 360 } : { x: 20, y: 360 }
      hero.velocity = step % 2 === 0 ? { x: 500, y: 0 } : { x: -500, y: 0 }
      stepBattle(state, 1 / 120, step)
    }

    expect(state.worldObjects.filter((object) => object.type === "poisonSting").length).toBeLessThanOrEqual(30)
  })

  it("touching a sting damages and applies poison without consuming it", () => {
    const config = createDefaultBattleConfig()
    config.heroes = [{ presetId: "poison-sting" }, { presetId: "base-red" }]
    const state = createInitialState(config)
    state.worldObjects.push({
      id: "sting-1",
      type: "poisonSting",
      ownerId: "player-a",
      position: { x: 100, y: 100 },
      angle: 0,
      triggerRadius: 18,
      cooldowns: {}
    })
    state.heroes[1].position = { x: 110, y: 100 }
    state.heroes[1].previousPosition = { x: 110, y: 100 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.worldObjects.some((object) => object.id === "sting-1")).toBe(true)
    expect(hasStatus(state.heroes[1], "poisoned")).toBe(true)
    expect(state.heroes[1].currentHp).toBeLessThan(state.heroes[1].config.combat.maxHp)
  })
})
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/core/poisonSting.test.ts`

Expected: FAIL because Poison Sting ability does not exist.

- [ ] **Step 3: Add Poison Sting preset ability**

In `src/core/heroPresets.ts`, set Poison Sting abilities:

```ts
abilities: [
  {
    type: "poisonSting",
    enabled: true,
    params: {
      maxStings: 30,
      triggerRadius: 18,
      immediateDamage: 8,
      cooldownMs: 400,
      poisonDurationMs: 2200,
      poisonTickMs: 400,
      poisonDamage: 3,
      speedMultiplier: 0.65
    }
  }
]
```

Update `AbilityConfig.type` union to include `"poisonSting"`.

- [ ] **Step 4: Implement Poison Sting module**

Create `src/core/abilityModules/poisonSting.ts`:

```ts
import { addWorldObject, createWorldObjectId, pruneOldestWorldObjects } from "../worldObjects"
import type { AbilityModule } from "../types"

export const poisonStingAbility: AbilityModule = {
  type: "poisonSting",
  afterWallHit(ctx, self, event) {
    const ability = self.config.abilities.find((item) => item.type === "poisonSting" && item.enabled)
    if (!ability || event.heroId !== self.id) return

    addWorldObject(ctx.state, {
      id: createWorldObjectId(ctx.state, "sting"),
      type: "poisonSting",
      ownerId: self.id,
      position: { ...event.point },
      angle: event.angle,
      triggerRadius: Number(ability.params.triggerRadius),
      cooldowns: {}
    })
    pruneOldestWorldObjects(ctx.state, self.id, "poisonSting", Number(ability.params.maxStings))
  }
}
```

- [ ] **Step 5: Detect poison sting contacts**

In `engine.ts`, for each `poisonSting` object and enemy hero:

```ts
Math.hypot(hero.position.x - sting.position.x, hero.position.y - sting.position.y) <= hero.config.body.radius + sting.triggerRadius
```

If cooldown allows, queue immediate damage and apply/refresh `poisoned`.

- [ ] **Step 6: Apply poison slow and tick damage**

In `engine.ts`, before movement, if a hero has `poisoned`, apply its velocity multiplier for this step without permanently shrinking `initialSpeed`. In status tick handling, accumulate `tickAccumulatorMs`; each full tick queues poison damage.

- [ ] **Step 7: Run focused tests**

Run: `npm test -- src/core/poisonSting.test.ts src/core/abilities.test.ts src/core/engine.test.ts`

Expected: PASS.

- [ ] **Step 8: Commit Task 8**

```bash
git add src/core/abilityModules/poisonSting.ts src/core/abilityModules/index.ts src/core/heroPresets.ts src/core/types.ts src/core/engine.ts src/core/statuses.ts src/core/worldObjects.ts src/core/poisonSting.test.ts
git commit -m "feat: add poison sting hero ability"
```

Stop after this commit and report Task 8 complete.

---

## Task 9: PixiJS Arena Renderer

**Purpose:** Replace Canvas 2D rendering internals with PixiJS while keeping the existing React-facing `BattleCanvas` component API.

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `src/core/types.ts`
- Modify: `src/core/engine.ts`
- Modify: `src/ui/BattleCanvas.tsx`
- Modify: `src/ui/BattleCanvas.test.tsx`

- [ ] **Step 1: Install PixiJS**

Run:

```bash
npm install pixi.js
```

Expected: `package.json` and `package-lock.json` include `pixi.js`.

- [ ] **Step 2: Write failing renderer mount test**

Update `src/ui/BattleCanvas.test.tsx`:

```ts
it("renders an accessible Pixi battle arena container and match status", () => {
  const snapshot = createSnapshot(createInitialState(createDefaultBattleConfig()))

  render(<BattleCanvas snapshot={snapshot} />)

  expect(screen.getByLabelText("Battle arena")).toBeInTheDocument()
  expect(screen.getByText("0.00s")).toBeInTheDocument()
})
```

Keep the accessible label contract.

- [ ] **Step 3: Add render effect types**

In `src/core/types.ts`, add:

```ts
export type RenderEffect =
  | { type: "fangs"; heroId: string; targetId: string }
  | { type: "laserLine"; from: Vec2; to: Vec2; color: string }
  | { type: "laserEmitter"; position: Vec2; angle: number; color: string }
  | { type: "domainGrid"; cells: number[] }
  | { type: "poisonSting"; position: Vec2; angle: number }
  | { type: "poisonBubbles"; heroId: string }
```

Add `renderEffects: RenderEffect[]` to `RenderSnapshot`.

- [ ] **Step 4: Populate render effects**

In `createSnapshot`, derive render effects from current runtime:

```ts
// Vampire fangs for vampire preset heroes.
// Laser line and emitter effects from laserLine world objects.
// Domain grid effects from active domainGrid world objects.
// Poison sting effects from poisonSting world objects.
// Poison bubble effects from heroes with poisoned status.
```

Do not include gameplay logic in render effect derivation.

- [ ] **Step 5: Replace BattleCanvas internals**

In `src/ui/BattleCanvas.tsx`, keep the exported component and markup shell, but use PixiJS:

```tsx
import { Application, Container, Graphics, Text } from "pixi.js"
```

Use `useEffect` to create one `Application`, attach `app.canvas` inside a `div aria-label="Battle arena"`, and destroy it on unmount. Use separate `Container`s for background, world objects, heroes, and effects.

- [ ] **Step 6: Implement snapshot redraw**

On every snapshot change:

```ts
backgroundLayer.removeChildren()
worldObjectLayer.removeChildren()
heroLayer.removeChildren()
effectLayer.removeChildren()
```

Redraw arena, render effects, hero balls, HP text, and floating damage text.

- [ ] **Step 7: Run focused tests and build**

Run:

```bash
npm test -- src/ui/BattleCanvas.test.tsx
npm run build
```

Expected: PASS and build succeeds.

- [ ] **Step 8: Commit Task 9**

```bash
git add package.json package-lock.json src/core/types.ts src/core/engine.ts src/ui/BattleCanvas.tsx src/ui/BattleCanvas.test.tsx
git commit -m "feat: render arena with pixijs"
```

Stop after this commit and report Task 9 complete.

---

## Task 10: End-to-End Integration and Regression Coverage

**Purpose:** Verify all four hero presets work together, UI selects names only, JSON export/import uses preset slots, and deterministic replay still passes.

**Files:**
- Modify: `src/ui/AppShell.test.tsx`
- Modify: `src/core/replay.test.ts`
- Modify: `src/core/engine.test.ts`
- Modify: `README.md`

- [ ] **Step 1: Add UI preset selector test**

In `src/ui/AppShell.test.tsx`, add:

```ts
it("shows hero preset names in the selector", () => {
  render(<AppShell />)

  expect(screen.getByRole("option", { name: "Vampire" })).toBeInTheDocument()
  expect(screen.getByRole("option", { name: "Laser" })).toBeInTheDocument()
  expect(screen.getByRole("option", { name: "WDC" })).toBeInTheDocument()
  expect(screen.getByRole("option", { name: "Poison Sting" })).toBeInTheDocument()
})
```

- [ ] **Step 2: Add all-presets replay test**

In `src/core/replay.test.ts`, add a test that runs deterministic matches for these pairs:

```ts
const pairs = [
  ["vampire", "laser"],
  ["wdc", "poison-sting"],
  ["vampire", "poison-sting"],
  ["laser", "wdc"]
] as const
```

For each pair, create two states with the same config and seed, run the same number of steps, and assert `currentHp`, `position`, `worldObjects.length`, and `events` are equal.

- [ ] **Step 3: Add no direct damage regression**

In `src/core/engine.test.ts`, add:

```ts
it("special hero damage is represented by damageApplied events", () => {
  const config = createDefaultBattleConfig()
  config.heroes = [{ presetId: "wdc" }, { presetId: "base-red" }]
  const state = createInitialState(config)
  state.worldObjects.push({
    id: "domain-1",
    type: "domainGrid",
    ownerId: "player-a",
    remainingMs: 1000,
    cells: [9, 9, 9, 9, 9, 9, 9, 9, 9]
  })
  state.heroes[0].position = { x: 340, y: 340 }
  state.heroes[1].position = { x: 380, y: 340 }
  state.heroes[0].velocity = { x: 0, y: 0 }
  state.heroes[1].velocity = { x: 0, y: 0 }

  stepBattle(state, 1 / 120, 1)

  expect(state.events.some((event) => event.type === "damageApplied" && event.amount === 9)).toBe(true)
})
```

- [ ] **Step 4: Update README**

In `README.md`, update Version One bullets to mention:

```md
- Code-defined hero presets with safe JSON preset references.
- Special hero abilities: Vampire, Laser, WDC, and Poison Sting.
- Unified damage intent pipeline for future defensive mechanics.
- PixiJS arena rendering.
```

- [ ] **Step 5: Run full verification**

Run:

```bash
npm test
npm run build
```

Expected: all tests pass and build succeeds.

- [ ] **Step 6: Commit Task 10**

```bash
git add src/ui/AppShell.test.tsx src/core/replay.test.ts src/core/engine.test.ts README.md
git commit -m "test: cover special hero integration"
```

Stop after this commit and report Task 10 complete.

---

## Self-Review Notes

Spec coverage:

- Hero presets by `presetId` and safe overrides: Task 1.
- Unified no-type damage model and base collision toggle: Task 2.
- Ability dispatcher, statuses, and invulnerability: Task 3.
- World objects and geometry helpers: Task 4.
- Vampire: Task 5.
- Laser paired wall-hit lines and per-line cooldown: Task 6.
- WDC seeded random grid with no uniqueness check: Task 7.
- Poison Sting non-consuming traps and non-stacking poison refresh: Task 8.
- PixiJS renderer: Task 9.
- End-to-end replay/UI/regression coverage: Task 10.

Implementation risks:

- Task 1 is the largest migration because current UI/tests assume full hero configs. Keep it limited to base presets and safe overrides.
- Task 7 must avoid non-serializable RNG state if `AppShell` continues cloning runtime through JSON.
- Task 9 may need small jsdom shims for PixiJS canvas behavior in tests; keep tests focused on mounting and no-throw behavior.
