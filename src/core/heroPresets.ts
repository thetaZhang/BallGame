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
    }
  }
}

export const HERO_PRESET_OPTIONS = Object.values(HERO_PRESETS).map((preset) => ({
  id: preset.id,
  displayName: preset.hero.displayName
}))

export function resolveHeroPreset(
  presetId: HeroPresetId,
  overrides: HeroOverrides = {}
): ResolvedHeroConfig {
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
