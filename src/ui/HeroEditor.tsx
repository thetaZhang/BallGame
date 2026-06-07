import { HERO_PRESET_OPTIONS } from "../core/heroPresets"
import type { HeroPresetId, HeroSlotConfig, ResolvedHeroConfig } from "../core/types"

type HeroEditorProps = {
  label: "Player A" | "Player B"
  hero: HeroSlotConfig
  resolvedHero: ResolvedHeroConfig
  onChange(hero: HeroSlotConfig): void
}

function numberValue(value: string): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function HeroEditor({ label, hero, resolvedHero, onChange }: HeroEditorProps) {
  function updateDisplayName(displayName: string) {
    onChange({ ...hero, overrides: { ...hero.overrides, displayName } })
  }

  function updateBodyOverride(key: "color" | "initialSpeed" | "radius" | "mass", value: string | number) {
    onChange({
      ...hero,
      overrides: {
        ...hero.overrides,
        body: { ...hero.overrides?.body, [key]: value }
      }
    })
  }

  function updateMaxHp(maxHp: number) {
    onChange({
      ...hero,
      overrides: {
        ...hero.overrides,
        combat: { ...hero.overrides?.combat, maxHp }
      }
    })
  }

  return (
    <aside className="editor-panel" aria-label={`${label} editor`}>
      <h2>{label}</h2>
      <label>
        Hero Preset
        <select
          aria-label={`${label} hero preset`}
          value={hero.presetId}
          onChange={(event) => onChange({ presetId: event.target.value as HeroPresetId })}
        >
          {HERO_PRESET_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.displayName}
            </option>
          ))}
        </select>
      </label>
      <label>
        Name
        <input
          aria-label={`${label} name`}
          value={resolvedHero.displayName}
          onChange={(event) => updateDisplayName(event.target.value)}
        />
      </label>
      <label>
        Color
        <input
          aria-label={`${label} color`}
          type="color"
          value={resolvedHero.body.color}
          onChange={(event) => updateBodyOverride("color", event.target.value)}
        />
      </label>
      <label>
        Max HP
        <input
          aria-label={`${label} max HP`}
          type="number"
          min={1}
          value={resolvedHero.combat.maxHp}
          onChange={(event) => updateMaxHp(numberValue(event.target.value))}
        />
      </label>
      <label>
        Radius
        <input
          aria-label={`${label} radius`}
          type="number"
          min={1}
          value={resolvedHero.body.radius}
          onChange={(event) => updateBodyOverride("radius", numberValue(event.target.value))}
        />
      </label>
      <label>
        Mass
        <input
          aria-label={`${label} mass`}
          type="number"
          min={0.1}
          step={0.1}
          value={resolvedHero.body.mass}
          onChange={(event) => updateBodyOverride("mass", numberValue(event.target.value))}
        />
      </label>
      <label>
        Speed
        <input
          aria-label={`${label} initial speed`}
          type="number"
          min={0}
          value={resolvedHero.body.initialSpeed}
          onChange={(event) => updateBodyOverride("initialSpeed", numberValue(event.target.value))}
        />
      </label>
    </aside>
  )
}
