import { useEffect, useRef } from "react"
import type { RenderSnapshot } from "../core/types"

type BattleCanvasProps = {
  snapshot: RenderSnapshot
}

type FloatingText = {
  key: string
  amount: number
  canvasX: number
  canvasY: number
  spawnedAt: number
}

const FLOAT_DURATION_MS = 800
const FLOAT_RISE_PX = 30

export function BattleCanvas({ snapshot }: BattleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const floatingRef = useRef<Map<string, FloatingText>>(new Map())
  const lastDamageStepRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) {
      return
    }

    const scaleX = canvas.width / snapshot.arena.width
    const scaleY = canvas.height / snapshot.arena.height

    // Register new floating damage texts — only for steps we haven't seen yet
    const now = Date.now()
    for (const event of snapshot.damageEvents) {
      if (event.step > lastDamageStepRef.current) {
        const key = `${event.heroId}:${event.step}`
        floatingRef.current.set(key, {
          key,
          amount: event.amount,
          canvasX: event.position.x * scaleX,
          canvasY: event.position.y * scaleY,
          spawnedAt: now
        })
      }
    }
    if (snapshot.damageEvents.length > 0) {
      const maxStep = Math.max(...snapshot.damageEvents.map((e) => e.step))
      lastDamageStepRef.current = Math.max(lastDamageStepRef.current, maxStep)
    }

    // Clean up expired floating texts
    for (const [key, ft] of floatingRef.current) {
      if (now - ft.spawnedAt > FLOAT_DURATION_MS) {
        floatingRef.current.delete(key)
      }
    }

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

      ctx.font = `bold ${Math.round(radius * 0.7)}px Inter, sans-serif`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.strokeStyle = "#0f172a"
      ctx.lineWidth = 3
      ctx.strokeText(hero.currentHp.toString(), x, y)
      ctx.fillStyle = "#ffffff"
      ctx.fillText(hero.currentHp.toString(), x, y)
    }

    // Draw floating damage texts
    for (const ft of floatingRef.current.values()) {
      const elapsed = now - ft.spawnedAt
      const progress = elapsed / FLOAT_DURATION_MS
      const opacity = 1 - progress
      const offsetY = -FLOAT_RISE_PX * progress

      ctx.save()
      ctx.globalAlpha = Math.max(0, opacity)
      ctx.font = "bold 18px Inter, sans-serif"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillStyle = "#dc2626"
      ctx.fillText(`-${ft.amount}`, ft.canvasX, ft.canvasY + offsetY)
      ctx.restore()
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
