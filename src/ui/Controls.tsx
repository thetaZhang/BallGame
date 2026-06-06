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
