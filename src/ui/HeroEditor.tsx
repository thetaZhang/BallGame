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
  return (
    <aside className="editor-panel" aria-label={`${label} editor`}>
      <h2>{label}</h2>
      <label>
        Hero Preset
        <select aria-label={`${label} hero preset`} value="custom">
          <option value="custom">Custom</option>
        </select>
      </label>
      <label>
        Name
        <input
          aria-label={`${label} name`}
          value={hero.displayName}
          onChange={(event) => onChange({ ...hero, displayName: event.target.value })}
        />
      </label>
      <label>
        Color
        <input
          aria-label={`${label} color`}
          type="color"
          value={hero.body.color}
          onChange={(event) =>
            onChange({ ...hero, body: { ...hero.body, color: event.target.value } })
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
            onChange({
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
            onChange({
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
            onChange({ ...hero, body: { ...hero.body, radius: numberValue(event.target.value) } })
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
            onChange({ ...hero, body: { ...hero.body, mass: numberValue(event.target.value) } })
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
            onChange({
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
            onChange({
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
            onChange({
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
