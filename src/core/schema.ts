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
    arena: { width: 720, height: 720, wallRestitution: 1 },
    maxDurationSeconds: 60,
    heroes: [
      {
        id: "player-a",
        displayName: "Player A",
        body: { radius: 28, mass: 1, color: "#2563eb", initialSpeed: 260, restitution: 1 },
        combat: { maxHp: 100, attack: 10, damageCooldownMs: 400 },
        abilities: []
      },
      {
        id: "player-b",
        displayName: "Player B",
        body: { radius: 28, mass: 1, color: "#dc2626", initialSpeed: 260, restitution: 1 },
        combat: { maxHp: 100, attack: 10, damageCooldownMs: 400 },
        abilities: []
      }
    ],
    rules: { collisionDamage: "both", doubleKoResult: "draw", timeoutResult: "draw" }
  }
}

export function parseBattleConfig(input: unknown): ParseBattleConfigResult {
  const result = battleConfigSchema.safeParse(input)
  if (result.success) {
    return { success: true, config: result.data }
  }

  return {
    success: false,
    errors: result.error.issues.map((issue) => `${issue.path.join(".")}: ${formatIssueMessage(issue)}`)
  }
}

function formatIssueMessage(issue: z.ZodIssue): string {
  if (issue.code === "invalid_value" && "values" in issue && Array.isArray(issue.values)) {
    const options = issue.values.map((value) => JSON.stringify(value)).join(" | ")
    return `Invalid option: expected one of ${options}`
  }

  return issue.message
}
