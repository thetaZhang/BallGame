import { useEffect, useMemo, useRef, useState } from "react"
import { createSnapshot, stepBattle } from "../core/engine"
import { resolveHeroPreset } from "../core/heroPresets"
import { createInitialState } from "../core/initialState"
import { createDefaultBattleConfig, parseBattleConfig } from "../core/schema"
import type { BattleConfig, BattleRuntimeState, HeroSlotConfig, RenderSnapshot } from "../core/types"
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
  const resolvedHeroes = useMemo(
    () =>
      config.heroes.map((hero) => resolveHeroPreset(hero.presetId, hero.overrides)) as [
        ReturnType<typeof resolveHeroPreset>,
        ReturnType<typeof resolveHeroPreset>
      ],
    [config]
  )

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

  function updateHero(index: 0 | 1, hero: HeroSlotConfig) {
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
        <HeroEditor
          label="Player A"
          hero={config.heroes[0]}
          resolvedHero={resolvedHeroes[0]}
          onChange={(hero) => updateHero(0, hero)}
        />
        <BattleCanvas snapshot={snapshot} />
        <HeroEditor
          label="Player B"
          hero={config.heroes[1]}
          resolvedHero={resolvedHeroes[1]}
          onChange={(hero) => updateHero(1, hero)}
        />
      </section>
    </main>
  )
}
