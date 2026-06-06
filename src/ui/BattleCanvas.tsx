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
