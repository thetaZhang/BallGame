import { z } from "zod"
import type { BattleConfig, ParseBattleConfigResult } from "./types"

const abilityConfigSchema = z.object({
  type: z.literal("baseCollision"),
  enabled: z.boolean(),
  params: z.record(z.string(), z.unknown())
}).strict()

const heroConfigSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1).max(40),
  body: z.object({
    radius: z.number().positive().max(200),
    mass: z.number().positive().max(1000),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    initialSpeed: z.number().min(0).max(2000),
    restitution: z.number().min(0).max(1.5)
  }).strict(),
  combat: z.object({
    maxHp: z.number().positive().max(100000),
    attack: z.number().min(0).max(100000),
    damageCooldownMs: z.number().min(0).max(10000)
  }).strict(),
  abilities: z.array(abilityConfigSchema)
}).strict()

export const battleConfigSchema = z.object({
  seed: z.string().min(1).max(80),
  arena: z.object({
    width: z.number().min(240).max(4000),
    height: z.number().min(240).max(4000),
    wallRestitution: z.number().min(0).max(1.5)
  }).strict(),
  maxDurationSeconds: z.number().positive().max(3600),
  heroes: z.tuple([heroConfigSchema, heroConfigSchema]),
  rules: z.object({
    collisionDamage: z.literal("both"),
    doubleKoResult: z.literal("draw"),
    timeoutResult: z.literal("draw")
  }).strict()
}).strict() satisfies z.ZodType<BattleConfig>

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
    errors: result.error.issues.map((issue) => `${formatIssuePath(issue)}: ${formatIssueMessage(issue)}`)
  }
}

function formatIssuePath(issue: z.ZodIssue): string {
  return issue.path.length > 0 ? issue.path.join(".") : "<root>"
}

function formatIssueMessage(issue: z.ZodIssue): string {
  const details = issue as z.ZodIssue & {
    inclusive?: boolean
    keys?: string[]
    maximum?: number
    minimum?: number
    origin?: string
    values?: unknown[]
  }

  if (issue.code === "too_small" && typeof details.minimum === "number") {
    if (details.origin === "string") {
      return `Too small: expected string to have >=${details.minimum} characters`
    }

    if (details.origin === "array") {
      return `Too small: expected array to have >=${details.minimum} items`
    }

    return `Too small: expected number to be ${details.inclusive ? ">=" : ">"}${details.minimum}`
  }

  if (issue.code === "too_big" && typeof details.maximum === "number") {
    if (details.origin === "string") {
      return `Too big: expected string to have <=${details.maximum} characters`
    }

    if (details.origin === "array") {
      return `Too big: expected array to have <=${details.maximum} items`
    }

    return `Too big: expected number to be ${details.inclusive ? "<=" : "<"}${details.maximum}`
  }

  if (issue.code === "invalid_value" && Array.isArray(details.values)) {
    const options = details.values.map((value) => JSON.stringify(value)).join(" | ")
    return `Invalid option: expected one of ${options}`
  }

  if (issue.code === "unrecognized_keys" && Array.isArray(details.keys)) {
    const keys = details.keys.map((key) => JSON.stringify(key)).join(", ")
    return details.keys.length === 1 ? `Unrecognized key: ${keys}` : `Unrecognized keys: ${keys}`
  }

  return issue.message
}
