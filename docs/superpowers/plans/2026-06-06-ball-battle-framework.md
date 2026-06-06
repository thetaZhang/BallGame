# Ball Battle Framework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the version-one browser ball battle tool: two configurable collision balls, deterministic simulation, Canvas rendering, JSON import/export, localStorage drafts, and replay by seed.

**Architecture:** Keep the deterministic simulation core independent from React and browser APIs. React owns forms, controls, persistence, and canvas mounting; the core owns config validation, seeded initialization, fixed-step simulation, collision, damage, and result calculation.

**Tech Stack:** Vite, TypeScript, React, Vitest, React Testing Library, Zod, Canvas 2D.

---

## File Structure

- `package.json`: npm scripts and dependencies.
- `index.html`: Vite entry point.
- `src/main.tsx`: React bootstrap.
- `src/App.tsx`: top-level app composition.
- `src/styles.css`: responsive tool layout and control styling.
- `src/core/types.ts`: shared domain types for config, runtime state, events, results, and render snapshots.
- `src/core/schema.ts`: Zod schemas and default battle config.
- `src/core/rng.ts`: deterministic seeded random number generator.
- `src/core/vector.ts`: small vector math helpers.
- `src/core/initialState.ts`: compile `BattleConfig` into runtime state.
- `src/core/collision.ts`: wall and circle collision helpers.
- `src/core/engine.ts`: fixed-step battle engine with damage, cooldowns, result handling, snapshots, and events.
- `src/core/replay.ts`: deterministic event-sequence runner for replay verification.
- `src/core/*.test.ts`: unit tests for schema, RNG, initialization, collision, engine, and replay.
- `src/ui/storage.ts`: localStorage helpers.
- `src/ui/jsonFiles.ts`: JSON import/export helpers.
- `src/ui/BattleCanvas.tsx`: Canvas 2D renderer.
- `src/ui/HeroEditor.tsx`: controlled editor for one hero config.
- `src/ui/Controls.tsx`: match controls and import/export buttons.
- `src/ui/AppShell.tsx`: app state orchestration.
- `src/ui/*.test.tsx`: focused UI tests.

---

### Task 1: Project Scaffold And Test Harness

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `vitest.setup.ts`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/styles.css`
- Create: `src/App.test.tsx`

- [ ] **Step 1: Create the npm project files**

Create `package.json`:

```json
{
  "name": "ball-battle-framework",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "test": "vitest run",
    "test:watch": "vitest",
    "preview": "vite preview"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^5.0.0",
    "vite": "^7.0.0",
    "typescript": "^5.8.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "zod": "^4.0.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/user-event": "^14.6.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "jsdom": "^25.0.0",
    "vitest": "^3.0.0"
  }
}
```

Create `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Ball Battle Framework</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `tsconfig.json`:

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.node.json" }
  ],
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx"
  }
}
```

Create `tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts", "vitest.setup.ts", "src"]
}
```

Create `vite.config.ts`:

```ts
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./vitest.setup.ts"
  }
})
```

Create `vitest.setup.ts`:

```ts
import "@testing-library/jest-dom/vitest"
```

- [ ] **Step 2: Create the first failing smoke test**

Create `src/App.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import App from "./App"

describe("App", () => {
  it("renders the ball battle tool heading", () => {
    render(<App />)

    expect(screen.getByRole("heading", { name: "Ball Battle" })).toBeInTheDocument()
  })
})
```

- [ ] **Step 3: Run the test to verify it fails before the app exists**

Run: `npm install`

Expected: dependencies install successfully and `package-lock.json` is created.

Run: `npm test -- src/App.test.tsx`

Expected: FAIL because `src/App.tsx` does not exist.

- [ ] **Step 4: Add the minimal React app**

Create `src/main.tsx`:

```tsx
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./styles.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

Create `src/App.tsx`:

```tsx
export default function App() {
  return (
    <main className="app-shell">
      <h1>Ball Battle</h1>
    </main>
  )
}
```

Create `src/styles.css`:

```css
:root {
  color: #1b1f24;
  background: #f6f7f9;
  font-family:
    Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
    sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

button,
input,
select {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
  padding: 24px;
}
```

- [ ] **Step 5: Run the smoke test and build**

Run: `npm test -- src/App.test.tsx`

Expected: PASS.

Run: `npm run build`

Expected: PASS and Vite creates `dist/`.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json index.html tsconfig.json tsconfig.node.json vite.config.ts vitest.setup.ts src
git commit -m "chore: scaffold React ball battle app"
```

---

### Task 2: Config Types, Zod Schema, And Defaults

**Files:**
- Create: `src/core/types.ts`
- Create: `src/core/schema.ts`
- Create: `src/core/schema.test.ts`

- [ ] **Step 1: Write failing schema tests**

Create `src/core/schema.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { battleConfigSchema, createDefaultBattleConfig, parseBattleConfig } from "./schema"

describe("battle config schema", () => {
  it("accepts the default battle config", () => {
    const config = createDefaultBattleConfig()

    expect(battleConfigSchema.parse(config)).toEqual(config)
  })

  it("rejects invalid hero values with field paths", () => {
    const config = createDefaultBattleConfig()
    config.heroes[0].combat.maxHp = 0
    config.heroes[1].body.radius = 5000

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain("heroes.0.combat.maxHp: Too small: expected number to be >0")
      expect(result.errors).toContain("heroes.1.body.radius: Too big: expected number to be <=200")
    }
  })

  it("rejects unknown ability types in version one", () => {
    const config = createDefaultBattleConfig()
    config.heroes[0].abilities = [
      { type: "laserEmitter", enabled: true, params: { damage: 10 } }
    ]

    const result = parseBattleConfig(config)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContain(
        "heroes.0.abilities.0.type: Invalid option: expected one of \"baseCollision\""
      )
    }
  })
})
```

- [ ] **Step 2: Run the schema tests to verify they fail**

Run: `npm test -- src/core/schema.test.ts`

Expected: FAIL because `src/core/schema.ts` does not exist.

- [ ] **Step 3: Add domain types**

Create `src/core/types.ts`:

```ts
export type Vec2 = {
  x: number
  y: number
}

export type BattleConfig = {
  seed: string
  arena: ArenaConfig
  maxDurationSeconds: number
  heroes: [HeroConfig, HeroConfig]
  rules: RuleConfig
}

export type ArenaConfig = {
  width: number
  height: number
  wallRestitution: number
}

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

export type AbilityConfig = {
  type: "baseCollision"
  enabled: boolean
  params: Record<string, unknown>
}

export type BattleContext = {
  state: BattleRuntimeState
  step: number
}

export type RenderExtra =
  | {
      type: "line"
      from: Vec2
      to: Vec2
      color: string
      width: number
    }
  | {
      type: "circle"
      center: Vec2
      radius: number
      color: string
    }

export type AbilityModule = {
  type: string
  onBattleStart?(ctx: BattleContext, self: HeroRuntimeState): void
  beforePhysics?(ctx: BattleContext, self: HeroRuntimeState, dt: number): void
  afterCollision?(ctx: BattleContext, self: HeroRuntimeState, collision: CollisionEvent): void
  afterDamage?(ctx: BattleContext, self: HeroRuntimeState, damage: DamageEvent): void
  afterPhysics?(ctx: BattleContext, self: HeroRuntimeState, dt: number): void
  getRenderExtras?(ctx: BattleContext, self: HeroRuntimeState): RenderExtra[]
}

export type MatchStatus = "ready" | "running" | "paused" | "complete" | "error"

export type MatchResult =
  | { type: "winner"; winnerId: string; loserId: string; reason: "hp" }
  | { type: "draw"; reason: "doubleKo" | "timeout" }

export type HeroRuntimeState = {
  id: string
  config: HeroConfig
  position: Vec2
  velocity: Vec2
  currentHp: number
  damageCooldowns: Record<string, number>
}

export type BattleRuntimeState = {
  config: BattleConfig
  heroes: [HeroRuntimeState, HeroRuntimeState]
  elapsedSeconds: number
  status: MatchStatus
  result: MatchResult | null
  events: BattleEvent[]
}

export type CollisionEvent = {
  type: "collision"
  step: number
  heroIds: [string, string]
}

export type DamageEvent = {
  type: "damage"
  step: number
  sourceId: string
  targetId: string
  amount: number
  targetHpAfter: number
}

export type ResultEvent = {
  type: "result"
  step: number
  result: MatchResult
}

export type BattleEvent = CollisionEvent | DamageEvent | ResultEvent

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
}

export type ParseBattleConfigResult =
  | { success: true; config: BattleConfig }
  | { success: false; errors: string[] }
```

- [ ] **Step 4: Add schema and default config**

Create `src/core/schema.ts`:

```ts
import { z } from "zod"
import type { BattleConfig, ParseBattleConfigResult } from "./types"

const abilityConfigSchema = z.object({
  type: z.literal("baseCollision"),
  enabled: z.boolean(),
  params: z.record(z.string(), z.unknown())
})

const heroConfigSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1).max(40),
  body: z.object({
    radius: z.number().positive().max(200),
    mass: z.number().positive().max(1000),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    initialSpeed: z.number().min(0).max(2000),
    restitution: z.number().min(0).max(1.5)
  }),
  combat: z.object({
    maxHp: z.number().positive().max(100000),
    attack: z.number().min(0).max(100000),
    damageCooldownMs: z.number().min(0).max(10000)
  }),
  abilities: z.array(abilityConfigSchema)
})

export const battleConfigSchema = z.object({
  seed: z.string().min(1).max(80),
  arena: z.object({
    width: z.number().min(240).max(4000),
    height: z.number().min(240).max(4000),
    wallRestitution: z.number().min(0).max(1.5)
  }),
  maxDurationSeconds: z.number().positive().max(3600),
  heroes: z.tuple([heroConfigSchema, heroConfigSchema]),
  rules: z.object({
    collisionDamage: z.literal("both"),
    doubleKoResult: z.literal("draw"),
    timeoutResult: z.literal("draw")
  })
}) satisfies z.ZodType<BattleConfig>

export function createDefaultBattleConfig(): BattleConfig {
  return {
    seed: "default-seed",
    arena: {
      width: 720,
      height: 720,
      wallRestitution: 1
    },
    maxDurationSeconds: 60,
    heroes: [
      {
        id: "player-a",
        displayName: "Player A",
        body: {
          radius: 28,
          mass: 1,
          color: "#2563eb",
          initialSpeed: 260,
          restitution: 1
        },
        combat: {
          maxHp: 100,
          attack: 10,
          damageCooldownMs: 400
        },
        abilities: []
      },
      {
        id: "player-b",
        displayName: "Player B",
        body: {
          radius: 28,
          mass: 1,
          color: "#dc2626",
          initialSpeed: 260,
          restitution: 1
        },
        combat: {
          maxHp: 100,
          attack: 10,
          damageCooldownMs: 400
        },
        abilities: []
      }
    ],
    rules: {
      collisionDamage: "both",
      doubleKoResult: "draw",
      timeoutResult: "draw"
    }
  }
}

export function parseBattleConfig(input: unknown): ParseBattleConfigResult {
  const result = battleConfigSchema.safeParse(input)
  if (result.success) {
    return { success: true, config: result.data }
  }

  return {
    success: false,
    errors: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
  }
}
```

- [ ] **Step 5: Run schema tests**

Run: `npm test -- src/core/schema.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/core/types.ts src/core/schema.ts src/core/schema.test.ts
git commit -m "feat: add battle config schema"
```

---

### Task 3: Deterministic RNG And Initial State

**Files:**
- Create: `src/core/rng.ts`
- Create: `src/core/vector.ts`
- Create: `src/core/initialState.ts`
- Create: `src/core/initialState.test.ts`

- [ ] **Step 1: Write failing determinism tests**

Create `src/core/initialState.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { createInitialState } from "./initialState"

describe("createInitialState", () => {
  it("creates the same initial state for the same seed", () => {
    const config = createDefaultBattleConfig()
    config.seed = "same-seed"

    const first = createInitialState(config)
    const second = createInitialState(config)

    expect(first.heroes.map((hero) => hero.position)).toEqual(
      second.heroes.map((hero) => hero.position)
    )
    expect(first.heroes.map((hero) => hero.velocity)).toEqual(
      second.heroes.map((hero) => hero.velocity)
    )
  })

  it("keeps initial heroes inside the arena", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)

    for (const hero of state.heroes) {
      expect(hero.position.x).toBeGreaterThanOrEqual(hero.config.body.radius)
      expect(hero.position.x).toBeLessThanOrEqual(
        config.arena.width - hero.config.body.radius
      )
      expect(hero.position.y).toBeGreaterThanOrEqual(hero.config.body.radius)
      expect(hero.position.y).toBeLessThanOrEqual(
        config.arena.height - hero.config.body.radius
      )
      expect(Math.hypot(hero.velocity.x, hero.velocity.y)).toBeCloseTo(
        hero.config.body.initialSpeed,
        8
      )
    }
  })
})
```

- [ ] **Step 2: Run the initial state tests to verify they fail**

Run: `npm test -- src/core/initialState.test.ts`

Expected: FAIL because `src/core/initialState.ts` does not exist.

- [ ] **Step 3: Add vector helpers**

Create `src/core/vector.ts`:

```ts
import type { Vec2 } from "./types"

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y }
}

export function subtract(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y }
}

export function scale(v: Vec2, factor: number): Vec2 {
  return { x: v.x * factor, y: v.y * factor }
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y
}

export function magnitude(v: Vec2): number {
  return Math.hypot(v.x, v.y)
}

export function normalize(v: Vec2): Vec2 {
  const length = magnitude(v)
  if (length === 0) {
    return { x: 1, y: 0 }
  }
  return { x: v.x / length, y: v.y / length }
}

export function fromAngle(angleRadians: number, length: number): Vec2 {
  return {
    x: Math.cos(angleRadians) * length,
    y: Math.sin(angleRadians) * length
  }
}
```

- [ ] **Step 4: Add seeded RNG**

Create `src/core/rng.ts`:

```ts
export type Rng = {
  next(): number
  range(min: number, max: number): number
}

function hashSeed(seed: string): number {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function createRng(seed: string): Rng {
  let state = hashSeed(seed) || 1

  return {
    next() {
      state += 0x6d2b79f5
      let value = state
      value = Math.imul(value ^ (value >>> 15), value | 1)
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296
    },
    range(min: number, max: number) {
      return min + (max - min) * this.next()
    }
  }
}
```

- [ ] **Step 5: Add initial state creation**

Create `src/core/initialState.ts`:

```ts
import { createRng } from "./rng"
import type { BattleConfig, BattleRuntimeState, HeroRuntimeState } from "./types"
import { fromAngle } from "./vector"

function createHeroState(
  config: BattleConfig,
  heroIndex: 0 | 1,
  angle: number
): HeroRuntimeState {
  const heroConfig = config.heroes[heroIndex]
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
    velocity: fromAngle(angle, heroConfig.body.initialSpeed),
    currentHp: heroConfig.combat.maxHp,
    damageCooldowns: {}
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
    elapsedSeconds: 0,
    status: "ready",
    result: null,
    events: []
  }
}
```

- [ ] **Step 6: Run tests**

Run: `npm test -- src/core/initialState.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/core/rng.ts src/core/vector.ts src/core/initialState.ts src/core/initialState.test.ts
git commit -m "feat: add deterministic initial state"
```

---

### Task 4: Collision Physics

**Files:**
- Create: `src/core/collision.ts`
- Create: `src/core/collision.test.ts`

- [ ] **Step 1: Write failing collision tests**

Create `src/core/collision.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { createInitialState } from "./initialState"
import { resolveCircleCollision, resolveWallCollision } from "./collision"

describe("collision physics", () => {
  it("exchanges velocity for equal-mass head-on collision", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)
    const left = state.heroes[0]
    const right = state.heroes[1]
    left.position = { x: 100, y: 100 }
    right.position = { x: 150, y: 100 }
    left.velocity = { x: 10, y: 0 }
    right.velocity = { x: -20, y: 0 }

    const collided = resolveCircleCollision(left, right)

    expect(collided).toBe(true)
    expect(left.velocity.x).toBeCloseTo(-20, 8)
    expect(right.velocity.x).toBeCloseTo(10, 8)
  })

  it("reflects wall velocity and keeps the hero inside the arena", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)
    const hero = state.heroes[0]
    hero.position = { x: 10, y: 100 }
    hero.velocity = { x: -50, y: 0 }

    resolveWallCollision(hero, config.arena)

    expect(hero.position.x).toBe(hero.config.body.radius)
    expect(hero.velocity.x).toBe(50)
  })
})
```

- [ ] **Step 2: Run the collision tests to verify they fail**

Run: `npm test -- src/core/collision.test.ts`

Expected: FAIL because `src/core/collision.ts` does not exist.

- [ ] **Step 3: Add collision implementation**

Create `src/core/collision.ts`:

```ts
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
```

- [ ] **Step 4: Run collision tests**

Run: `npm test -- src/core/collision.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/collision.ts src/core/collision.test.ts
git commit -m "feat: add ideal circle collision"
```

---

### Task 5: Battle Engine, Damage, Results, And Replay

**Files:**
- Create: `src/core/engine.ts`
- Create: `src/core/replay.ts`
- Create: `src/core/engine.test.ts`
- Create: `src/core/replay.test.ts`

- [ ] **Step 1: Write failing engine tests**

Create `src/core/engine.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { createInitialState } from "./initialState"
import { createSnapshot, stepBattle } from "./engine"

describe("battle engine", () => {
  it("deals collision damage once during cooldown", () => {
    const config = createDefaultBattleConfig()
    config.heroes[0].combat.attack = 10
    config.heroes[1].combat.attack = 7
    config.heroes[0].combat.damageCooldownMs = 400
    config.heroes[1].combat.damageCooldownMs = 400
    const state = createInitialState(config)
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)
    stepBattle(state, 1 / 120, 2)

    expect(state.heroes[0].currentHp).toBe(93)
    expect(state.heroes[1].currentHp).toBe(90)
  })

  it("returns a winner when one hero reaches zero hp", () => {
    const config = createDefaultBattleConfig()
    config.heroes[0].combat.attack = 100
    config.heroes[1].combat.maxHp = 20
    const state = createInitialState(config)
    state.heroes[0].position = { x: 100, y: 100 }
    state.heroes[1].position = { x: 150, y: 100 }
    state.heroes[0].velocity = { x: 0, y: 0 }
    state.heroes[1].velocity = { x: 0, y: 0 }

    stepBattle(state, 1 / 120, 1)

    expect(state.status).toBe("complete")
    expect(state.result).toEqual({
      type: "winner",
      winnerId: "player-a",
      loserId: "player-b",
      reason: "hp"
    })
  })

  it("returns a draw on timeout", () => {
    const config = createDefaultBattleConfig()
    config.maxDurationSeconds = 0.01
    const state = createInitialState(config)

    stepBattle(state, 1 / 60, 1)

    expect(state.status).toBe("complete")
    expect(state.result).toEqual({ type: "draw", reason: "timeout" })
  })

  it("creates a render snapshot", () => {
    const config = createDefaultBattleConfig()
    const state = createInitialState(config)

    const snapshot = createSnapshot(state)

    expect(snapshot.heroes).toHaveLength(2)
    expect(snapshot.result).toBeNull()
    expect(snapshot.arena).toEqual(config.arena)
  })
})
```

Create `src/core/replay.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createDefaultBattleConfig } from "./schema"
import { runBattleForEvents } from "./replay"

describe("replay determinism", () => {
  it("produces the same key events for the same config and seed", () => {
    const config = createDefaultBattleConfig()
    config.seed = "repeatable"

    const first = runBattleForEvents(config, 120)
    const second = runBattleForEvents(config, 120)

    expect(second).toEqual(first)
  })
})
```

- [ ] **Step 2: Run engine tests to verify they fail**

Run: `npm test -- src/core/engine.test.ts src/core/replay.test.ts`

Expected: FAIL because `src/core/engine.ts` and `src/core/replay.ts` do not exist.

- [ ] **Step 3: Add engine implementation**

Create `src/core/engine.ts`:

```ts
import { resolveCircleCollision, resolveWallCollision } from "./collision"
import type {
  BattleRuntimeState,
  DamageEvent,
  HeroRuntimeState,
  MatchResult,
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
  target: HeroRuntimeState,
  step: number
): DamageEvent | null {
  if (!canDamage(source, target)) {
    return null
  }

  const amount = source.config.combat.attack
  if (amount <= 0) {
    return null
  }

  target.currentHp = Math.max(0, target.currentHp - amount)
  source.damageCooldowns[target.id] = source.config.combat.damageCooldownMs

  const event: DamageEvent = {
    type: "damage",
    step,
    sourceId: source.id,
    targetId: target.id,
    amount,
    targetHpAfter: target.currentHp
  }
  state.events.push(event)
  return event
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

  for (const hero of state.heroes) {
    tickCooldowns(hero, dt)
    moveHero(hero, dt)
    resolveWallCollision(hero, state.config.arena)
  }

  const [first, second] = state.heroes
  const collided = resolveCircleCollision(first, second)
  if (collided) {
    state.events.push({
      type: "collision",
      step,
      heroIds: [first.id, second.id]
    })
    dealDamage(state, first, second, step)
    dealDamage(state, second, first, step)
  }

  completeIfNeeded(state, step)
}

export function createSnapshot(state: BattleRuntimeState): RenderSnapshot {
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
    result: state.result
  }
}
```

- [ ] **Step 4: Add replay runner**

Create `src/core/replay.ts`:

```ts
import { stepBattle } from "./engine"
import { createInitialState } from "./initialState"
import type { BattleConfig, BattleEvent } from "./types"

export function runBattleForEvents(
  config: BattleConfig,
  maxSteps: number,
  dt = 1 / 120
): BattleEvent[] {
  const state = createInitialState(config)

  for (let step = 1; step <= maxSteps; step += 1) {
    stepBattle(state, dt, step)
    if (state.status === "complete") {
      break
    }
  }

  return state.events
}
```

- [ ] **Step 5: Run engine and replay tests**

Run: `npm test -- src/core/engine.test.ts src/core/replay.test.ts`

Expected: PASS.

- [ ] **Step 6: Run all core tests**

Run: `npm test -- src/core`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/core/engine.ts src/core/replay.ts src/core/engine.test.ts src/core/replay.test.ts
git commit -m "feat: add deterministic battle engine"
```

---

### Task 6: Canvas Renderer And App Shell Layout

**Files:**
- Create: `src/ui/BattleCanvas.tsx`
- Create: `src/ui/BattleCanvas.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Write a failing renderer smoke test**

Create `src/ui/BattleCanvas.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { createSnapshot } from "../core/engine"
import { createInitialState } from "../core/initialState"
import { createDefaultBattleConfig } from "../core/schema"
import { BattleCanvas } from "./BattleCanvas"

describe("BattleCanvas", () => {
  it("renders an accessible canvas label and match status", () => {
    const snapshot = createSnapshot(createInitialState(createDefaultBattleConfig()))

    render(<BattleCanvas snapshot={snapshot} />)

    expect(screen.getByLabelText("Battle arena")).toBeInTheDocument()
    expect(screen.getByText("0.00s")).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run renderer test to verify it fails**

Run: `npm test -- src/ui/BattleCanvas.test.tsx`

Expected: FAIL because `src/ui/BattleCanvas.tsx` does not exist.

- [ ] **Step 3: Add Canvas renderer**

Create `src/ui/BattleCanvas.tsx`:

```tsx
import { useEffect, useRef } from "react"
import type { RenderSnapshot } from "../core/types"

type BattleCanvasProps = {
  snapshot: RenderSnapshot
}

export function BattleCanvas({ snapshot }: BattleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) {
      return
    }

    const scaleX = canvas.width / snapshot.arena.width
    const scaleY = canvas.height / snapshot.arena.height
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = "#111827"
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2)

    for (const hero of snapshot.heroes) {
      const x = hero.position.x * scaleX
      const y = hero.position.y * scaleY
      const radius = hero.radius * Math.min(scaleX, scaleY)
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fillStyle = hero.color
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = "#0f172a"
      ctx.stroke()

      const barWidth = radius * 2
      const hpRatio = hero.currentHp / hero.maxHp
      ctx.fillStyle = "#e5e7eb"
      ctx.fillRect(x - radius, y - radius - 14, barWidth, 6)
      ctx.fillStyle = hpRatio > 0.4 ? "#16a34a" : "#dc2626"
      ctx.fillRect(x - radius, y - radius - 14, barWidth * hpRatio, 6)
    }
  }, [snapshot])

  return (
    <section className="arena-panel">
      <div className="arena-header">
        <span>{snapshot.elapsedSeconds.toFixed(2)}s</span>
        <strong>
          {snapshot.result
            ? snapshot.result.type === "winner"
              ? `${snapshot.result.winnerId} wins`
              : "Draw"
            : "Ready"}
        </strong>
      </div>
      <canvas
        ref={canvasRef}
        aria-label="Battle arena"
        className="battle-canvas"
        width={720}
        height={720}
      />
    </section>
  )
}
```

- [ ] **Step 4: Replace the app with initial layout**

Modify `src/App.tsx`:

```tsx
import { createSnapshot } from "./core/engine"
import { createInitialState } from "./core/initialState"
import { createDefaultBattleConfig } from "./core/schema"
import { BattleCanvas } from "./ui/BattleCanvas"

export default function App() {
  const config = createDefaultBattleConfig()
  const snapshot = createSnapshot(createInitialState(config))

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Ball Battle</h1>
      </header>
      <section className="battle-layout">
        <aside className="editor-panel" aria-label="Player A editor">
          <h2>Player A</h2>
        </aside>
        <BattleCanvas snapshot={snapshot} />
        <aside className="editor-panel" aria-label="Player B editor">
          <h2>Player B</h2>
        </aside>
      </section>
    </main>
  )
}
```

Modify `src/styles.css`:

```css
:root {
  color: #1b1f24;
  background: #f6f7f9;
  font-family:
    Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
    sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

button,
input,
select {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
  padding: 20px;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 auto 16px;
  max-width: 1280px;
}

.app-header h1 {
  margin: 0;
  font-size: 28px;
}

.battle-layout {
  display: grid;
  grid-template-columns: minmax(220px, 280px) minmax(360px, 720px) minmax(220px, 280px);
  gap: 16px;
  align-items: start;
  justify-content: center;
}

.editor-panel,
.arena-panel {
  border: 1px solid #d8dde6;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

.editor-panel {
  padding: 16px;
}

.editor-panel h2 {
  margin: 0 0 12px;
  font-size: 18px;
}

.arena-panel {
  padding: 12px;
}

.arena-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.battle-canvas {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 4px;
}

@media (max-width: 980px) {
  .battle-layout {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 5: Run renderer and app tests**

Run: `npm test -- src/ui/BattleCanvas.test.tsx src/App.test.tsx`

Expected: PASS.

Run: `npm run build`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx src/styles.css src/ui/BattleCanvas.tsx src/ui/BattleCanvas.test.tsx
git commit -m "feat: render battle arena canvas"
```

---

### Task 7: Hero Editors, Controls, Persistence, Import, Export, And Replay

**Files:**
- Create: `src/ui/HeroEditor.tsx`
- Create: `src/ui/Controls.tsx`
- Create: `src/ui/storage.ts`
- Create: `src/ui/jsonFiles.ts`
- Create: `src/ui/AppShell.tsx`
- Create: `src/ui/AppShell.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Write failing UI behavior tests**

Create `src/ui/AppShell.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import { AppShell } from "./AppShell"

describe("AppShell", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it("edits player parameters", async () => {
    const user = userEvent.setup()
    render(<AppShell />)

    const hpInput = screen.getByLabelText("Player A max HP")
    await user.clear(hpInput)
    await user.type(hpInput, "150")

    expect(hpInput).toHaveValue(150)
  })

  it("starts and replays a match", async () => {
    const user = userEvent.setup()
    render(<AppShell />)

    await user.click(screen.getByRole("button", { name: "Start" }))
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Replay" }))
    expect(screen.getByText("Ready")).toBeInTheDocument()
  })

  it("exports config JSON into a textarea for copyable output", async () => {
    const user = userEvent.setup()
    render(<AppShell />)

    await user.click(screen.getByRole("button", { name: "Export JSON" }))

    expect(screen.getByLabelText("Exported battle config")).toHaveValue(
      expect.stringContaining("\"seed\"")
    )
  })

  it("imports valid JSON from the textarea", async () => {
    const user = userEvent.setup()
    render(<AppShell />)
    await user.click(screen.getByRole("button", { name: "Export JSON" }))
    const textArea = screen.getByLabelText("Battle config JSON")

    await user.clear(textArea)
    await user.type(
      textArea,
      JSON.stringify({
        seed: "imported-seed",
        arena: { width: 720, height: 720, wallRestitution: 1 },
        maxDurationSeconds: 60,
        heroes: [
          {
            id: "player-a",
            displayName: "Imported A",
            body: {
              radius: 28,
              mass: 1,
              color: "#2563eb",
              initialSpeed: 260,
              restitution: 1
            },
            combat: { maxHp: 123, attack: 10, damageCooldownMs: 400 },
            abilities: []
          },
          {
            id: "player-b",
            displayName: "Imported B",
            body: {
              radius: 28,
              mass: 1,
              color: "#dc2626",
              initialSpeed: 260,
              restitution: 1
            },
            combat: { maxHp: 100, attack: 10, damageCooldownMs: 400 },
            abilities: []
          }
        ],
        rules: {
          collisionDamage: "both",
          doubleKoResult: "draw",
          timeoutResult: "draw"
        }
      })
    )
    await user.click(screen.getByRole("button", { name: "Import JSON" }))

    expect(screen.getByLabelText("Player A name")).toHaveValue("Imported A")
    expect(screen.getByLabelText("Player A max HP")).toHaveValue(123)
  })
})
```

- [ ] **Step 2: Run UI tests to verify they fail**

Run: `npm test -- src/ui/AppShell.test.tsx`

Expected: FAIL because `src/ui/AppShell.tsx` does not exist.

- [ ] **Step 3: Add storage and JSON helpers**

Create `src/ui/storage.ts`:

```ts
import type { BattleConfig } from "../core/types"
import { parseBattleConfig } from "../core/schema"

const STORAGE_KEY = "ball-battle-config"

export function saveDraft(config: BattleConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

export function loadDraft(): BattleConfig | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw)
    const result = parseBattleConfig(parsed)
    return result.success ? result.config : null
  } catch {
    return null
  }
}
```

Create `src/ui/jsonFiles.ts`:

```ts
import { parseBattleConfig } from "../core/schema"
import type { BattleConfig, ParseBattleConfigResult } from "../core/types"

export function serializeConfig(config: BattleConfig): string {
  return JSON.stringify(config, null, 2)
}

export function parseConfigJson(text: string): ParseBattleConfigResult {
  try {
    return parseBattleConfig(JSON.parse(text))
  } catch {
    return { success: false, errors: ["root: Invalid JSON"] }
  }
}
```

- [ ] **Step 4: Add hero editor**

Create `src/ui/HeroEditor.tsx`:

```tsx
import type { HeroConfig } from "../core/types"

type HeroEditorProps = {
  label: "Player A" | "Player B"
  hero: HeroConfig
  onChange(hero: HeroConfig): void
}

function numberValue(value: string): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function HeroEditor({ label, hero, onChange }: HeroEditorProps) {
  const update = (next: HeroConfig) => onChange(next)

  return (
    <aside className="editor-panel" aria-label={`${label} editor`}>
      <h2>{label}</h2>
      <label>
        Name
        <input
          aria-label={`${label} name`}
          value={hero.displayName}
          onChange={(event) => update({ ...hero, displayName: event.target.value })}
        />
      </label>
      <label>
        Color
        <input
          aria-label={`${label} color`}
          type="color"
          value={hero.body.color}
          onChange={(event) =>
            update({ ...hero, body: { ...hero.body, color: event.target.value } })
          }
        />
      </label>
      <label>
        Max HP
        <input
          aria-label={`${label} max HP`}
          type="number"
          min={1}
          value={hero.combat.maxHp}
          onChange={(event) =>
            update({
              ...hero,
              combat: { ...hero.combat, maxHp: numberValue(event.target.value) }
            })
          }
        />
      </label>
      <label>
        Attack
        <input
          aria-label={`${label} attack`}
          type="number"
          min={0}
          value={hero.combat.attack}
          onChange={(event) =>
            update({
              ...hero,
              combat: { ...hero.combat, attack: numberValue(event.target.value) }
            })
          }
        />
      </label>
      <label>
        Radius
        <input
          aria-label={`${label} radius`}
          type="number"
          min={1}
          value={hero.body.radius}
          onChange={(event) =>
            update({ ...hero, body: { ...hero.body, radius: numberValue(event.target.value) } })
          }
        />
      </label>
      <label>
        Mass
        <input
          aria-label={`${label} mass`}
          type="number"
          min={0.1}
          step={0.1}
          value={hero.body.mass}
          onChange={(event) =>
            update({ ...hero, body: { ...hero.body, mass: numberValue(event.target.value) } })
          }
        />
      </label>
      <label>
        Speed
        <input
          aria-label={`${label} initial speed`}
          type="number"
          min={0}
          value={hero.body.initialSpeed}
          onChange={(event) =>
            update({
              ...hero,
              body: { ...hero.body, initialSpeed: numberValue(event.target.value) }
            })
          }
        />
      </label>
      <label>
        Restitution
        <input
          aria-label={`${label} restitution`}
          type="number"
          min={0}
          max={1.5}
          step={0.1}
          value={hero.body.restitution}
          onChange={(event) =>
            update({
              ...hero,
              body: { ...hero.body, restitution: numberValue(event.target.value) }
            })
          }
        />
      </label>
      <label>
        Damage cooldown
        <input
          aria-label={`${label} damage cooldown`}
          type="number"
          min={0}
          value={hero.combat.damageCooldownMs}
          onChange={(event) =>
            update({
              ...hero,
              combat: {
                ...hero.combat,
                damageCooldownMs: numberValue(event.target.value)
              }
            })
          }
        />
      </label>
    </aside>
  )
}
```

- [ ] **Step 5: Add controls**

Create `src/ui/Controls.tsx`:

```tsx
type ControlsProps = {
  running: boolean
  seed: string
  jsonText: string
  error: string | null
  onSeedChange(seed: string): void
  onRandomSeed(): void
  onStart(): void
  onPause(): void
  onReset(): void
  onReplay(): void
  onExport(): void
  onImport(): void
  onJsonChange(text: string): void
}

export function Controls({
  running,
  seed,
  jsonText,
  error,
  onSeedChange,
  onRandomSeed,
  onStart,
  onPause,
  onReset,
  onReplay,
  onExport,
  onImport,
  onJsonChange
}: ControlsProps) {
  return (
    <section className="controls-panel" aria-label="Battle controls">
      <div className="control-row">
        <label>
          Seed
          <input
            aria-label="Battle seed"
            value={seed}
            onChange={(event) => onSeedChange(event.target.value)}
          />
        </label>
        <button type="button" onClick={onRandomSeed}>
          Random Seed
        </button>
        <button type="button" onClick={running ? onPause : onStart}>
          {running ? "Pause" : "Start"}
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
        <button type="button" onClick={onReplay}>
          Replay
        </button>
        <button type="button" onClick={onExport}>
          Export JSON
        </button>
        <button type="button" onClick={onImport}>
          Import JSON
        </button>
      </div>
      {error ? <p className="error-message">{error}</p> : null}
      <label className="json-label">
        Battle config JSON
        <textarea
          aria-label="Battle config JSON"
          value={jsonText}
          onChange={(event) => onJsonChange(event.target.value)}
        />
      </label>
      <textarea
        aria-label="Exported battle config"
        className="export-output"
        readOnly
        value={jsonText}
      />
    </section>
  )
}
```

- [ ] **Step 6: Add AppShell orchestration**

Create `src/ui/AppShell.tsx`:

```tsx
import { useEffect, useMemo, useRef, useState } from "react"
import { createSnapshot, stepBattle } from "../core/engine"
import { createInitialState } from "../core/initialState"
import { createDefaultBattleConfig, parseBattleConfig } from "../core/schema"
import type { BattleConfig, BattleRuntimeState, HeroConfig, RenderSnapshot } from "../core/types"
import { BattleCanvas } from "./BattleCanvas"
import { Controls } from "./Controls"
import { HeroEditor } from "./HeroEditor"
import { parseConfigJson, serializeConfig } from "./jsonFiles"
import { loadDraft, saveDraft } from "./storage"

const STEP_SECONDS = 1 / 120

function cloneConfig(config: BattleConfig): BattleConfig {
  return JSON.parse(JSON.stringify(config)) as BattleConfig
}

function cloneRuntime(runtime: BattleRuntimeState): BattleRuntimeState {
  return JSON.parse(JSON.stringify(runtime)) as BattleRuntimeState
}

function randomSeed(): string {
  return `seed-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function AppShell() {
  const [config, setConfig] = useState<BattleConfig>(() => loadDraft() ?? createDefaultBattleConfig())
  const [runtime, setRuntime] = useState<BattleRuntimeState>(() => createInitialState(config))
  const [running, setRunning] = useState(false)
  const [jsonText, setJsonText] = useState(() => serializeConfig(config))
  const [error, setError] = useState<string | null>(null)
  const stepRef = useRef(0)

  const snapshot: RenderSnapshot = useMemo(() => createSnapshot(runtime), [runtime])

  useEffect(() => {
    saveDraft(config)
  }, [config])

  useEffect(() => {
    if (!running) {
      return
    }

    let frame = 0
    const tick = () => {
      setRuntime((current) => {
        const clonedRuntime = cloneRuntime(current)
        stepRef.current += 1
        stepBattle(clonedRuntime, STEP_SECONDS, stepRef.current)
        if (clonedRuntime.status === "complete") {
          setRunning(false)
        }
        return clonedRuntime
      })
      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [running])

  function updateConfig(next: BattleConfig) {
    setConfig(next)
    setJsonText(serializeConfig(next))
    const parsed = parseBattleConfig(next)
    if (parsed.success) {
      stepRef.current = 0
      setRuntime(createInitialState(parsed.config))
      setError(null)
    } else {
      setError(parsed.errors.join("; "))
    }
  }

  function updateHero(index: 0 | 1, hero: HeroConfig) {
    const next = cloneConfig(config)
    next.heroes[index] = hero
    updateConfig(next)
  }

  function start() {
    const parsed = parseBattleConfig(config)
    if (!parsed.success) {
      setError(parsed.errors.join("; "))
      return
    }
    setRuntime(createInitialState(parsed.config))
    stepRef.current = 0
    setRunning(true)
    setError(null)
  }

  function pause() {
    setRunning(false)
  }

  function reset() {
    setRunning(false)
    stepRef.current = 0
    setRuntime(createInitialState(config))
  }

  function replay() {
    setRunning(false)
    stepRef.current = 0
    setRuntime(createInitialState(config))
  }

  function exportJson() {
    setJsonText(serializeConfig(config))
  }

  function importJson() {
    const parsed = parseConfigJson(jsonText)
    if (!parsed.success) {
      setError(parsed.errors.join("; "))
      return
    }
    updateConfig(parsed.config)
  }

  function setSeed(seed: string) {
    updateConfig({ ...config, seed })
  }

  function setRandomSeed() {
    updateConfig({ ...config, seed: randomSeed() })
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Ball Battle</h1>
      </header>
      <Controls
        running={running}
        seed={config.seed}
        jsonText={jsonText}
        error={error}
        onSeedChange={setSeed}
        onRandomSeed={setRandomSeed}
        onStart={start}
        onPause={pause}
        onReset={reset}
        onReplay={replay}
        onExport={exportJson}
        onImport={importJson}
        onJsonChange={setJsonText}
      />
      <section className="battle-layout">
        <HeroEditor label="Player A" hero={config.heroes[0]} onChange={(hero) => updateHero(0, hero)} />
        <BattleCanvas snapshot={snapshot} />
        <HeroEditor label="Player B" hero={config.heroes[1]} onChange={(hero) => updateHero(1, hero)} />
      </section>
    </main>
  )
}
```

- [ ] **Step 7: Wire App to AppShell and finish styles**

Modify `src/App.tsx`:

```tsx
import { AppShell } from "./ui/AppShell"

export default function App() {
  return <AppShell />
}
```

Append to `src/styles.css`:

```css
.controls-panel {
  display: grid;
  gap: 12px;
  max-width: 1280px;
  margin: 0 auto 16px;
  padding: 12px;
  border: 1px solid #d8dde6;
  border-radius: 8px;
  background: #ffffff;
}

.control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 10px;
}

label {
  display: grid;
  gap: 5px;
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 600;
}

input,
textarea {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 8px;
  color: #111827;
  background: #ffffff;
}

button {
  min-height: 36px;
  border: 1px solid #a7b0bf;
  border-radius: 6px;
  padding: 8px 12px;
  color: #111827;
  background: #f8fafc;
  cursor: pointer;
}

button:hover {
  background: #eef2f7;
}

.json-label textarea,
.export-output {
  min-height: 120px;
  resize: vertical;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.export-output {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
}

.error-message {
  margin: 0;
  color: #b91c1c;
  font-weight: 600;
}
```

- [ ] **Step 8: Run UI tests and build**

Run: `npm test -- src/ui/AppShell.test.tsx src/App.test.tsx`

Expected: PASS.

Run: `npm run build`

Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/App.tsx src/styles.css src/ui
git commit -m "feat: add battle controls and editors"
```

---

### Task 8: Final Verification, Manual Run, And Documentation Update

**Files:**
- Modify: `docs/superpowers/specs/2026-06-06-ball-battle-framework-design.md`
- Create: `README.md`

- [ ] **Step 1: Create README**

Create `README.md`:

```md
# Ball Battle Framework

Browser-based two-ball battle simulator.

## Version One

- Two configurable collision balls.
- Idealized circle-wall and circle-circle collision.
- HP, attack, radius, mass, speed, restitution, and damage cooldown parameters.
- Seeded deterministic initialization and replay.
- localStorage draft save.
- JSON import/export.
- Canvas 2D rendering.

## Commands

```bash
npm install
npm run dev
npm test
npm run build
```
```

- [ ] **Step 2: Run the complete automated checks**

Run: `npm test`

Expected: PASS for all tests.

Run: `npm run build`

Expected: PASS and `dist/` is created.

- [ ] **Step 3: Start the dev server for manual verification**

Run: `npm run dev -- --host 127.0.0.1`

Expected: Vite prints a local URL such as `http://127.0.0.1:5173/`.

- [ ] **Step 4: Manual verification in the browser**

Open the local URL from Step 3 and verify:

- The first screen is the tool, not a landing page.
- Player A and Player B editors are visible around the arena.
- Changing HP, attack, radius, mass, speed, restitution, and damage cooldown updates form values.
- Start begins animation.
- Pause stops animation.
- Reset returns to the initial state.
- Replay returns to the same initial state for the same seed.
- Export JSON writes a complete config.
- Import JSON with a changed Player A name updates the Player A editor.
- Invalid imported JSON shows an error and keeps the current config.

- [ ] **Step 5: Stop the dev server**

Stop the Vite process with `Ctrl-C`.

Expected: terminal returns to shell prompt.

- [ ] **Step 6: Commit final docs**

```bash
git add README.md docs/superpowers/specs/2026-06-06-ball-battle-framework-design.md
git commit -m "docs: add ball battle usage notes"
```

- [ ] **Step 7: Final status check**

Run: `git status --short`

Expected: no tracked source changes remain. Untracked `dist/` may appear if not ignored; add `dist/` to `.gitignore` before committing only if it appears.
