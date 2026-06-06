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
