import { useEffect, useRef } from "react"
import { Application, Container, Graphics, Text } from "pixi.js"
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
  const containerRef = useRef<HTMLDivElement | null>(null)
  const appRef = useRef<Application | null>(null)
  const floatingRef = useRef<Map<string, FloatingText>>(new Map())
  const lastDamageStepRef = useRef(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    if (!appRef.current) {
      const newApp = new Application()
      appRef.current = newApp
      newApp.init({ width: 720, height: 720, background: "#ffffff" }).then(() => {
        if (!container.firstChild) {
          container.appendChild(newApp.canvas)
        }
      })
    }

    const draw = () => {
      const app = appRef.current
      if (!app || !app.stage) return

      // Remove all children from stage
      app.stage.removeChildren()

      const { arena, heroes } = snapshot
      const scaleX = 720 / arena.width
      const scaleY = 720 / arena.height

      // Arena border
      const border = new Graphics()
      border.rect(1, 1, 718, 718)
      border.stroke({ color: "#111827", width: 2 })
      app.stage.addChild(border)

      // Render effects
      for (const effect of snapshot.renderEffects) {
        if (effect.type === "laserLine") {
          const line = new Graphics()
          line.moveTo(effect.from.x * scaleX, effect.from.y * scaleY)
          line.lineTo(effect.to.x * scaleX, effect.to.y * scaleY)
          line.stroke({ color: effect.color, width: 3 })
          app.stage.addChild(line)
        } else if (effect.type === "laserEmitter") {
          const dot = new Graphics()
          dot.circle(effect.position.x * scaleX, effect.position.y * scaleY, 4)
          dot.fill({ color: "#ffffff" })
          dot.stroke({ color: effect.color, width: 2 })
          app.stage.addChild(dot)
        } else if (effect.type === "domainGrid") {
          const grid = new Graphics()
          const cellW = (arena.width / 3) * scaleX
          const cellH = (arena.height / 3) * scaleY
          for (let i = 0; i < 9; i++) {
            const col = i % 3
            const row = Math.floor(i / 3)
            const x = col * cellW
            const y = row * cellH
            grid.rect(x, y, cellW, cellH)
            grid.fill({ color: "#4f46e5", alpha: 0.15 })
            grid.rect(x, y, cellW, cellH)
            grid.stroke({ color: "#4f46e5", width: 1, alpha: 0.3 })
            const label = new Text({
              text: effect.cells[i].toString(),
              style: { fontSize: 14, fill: "#4f46e5", fontFamily: "Inter, sans-serif" }
            })
            label.x = x + cellW / 2 - label.width / 2
            label.y = y + cellH / 2 - label.height / 2
            app.stage.addChild(label)
          }
          app.stage.addChild(grid)
        } else if (effect.type === "poisonSting") {
          const sting = new Graphics()
          const cx = effect.position.x * scaleX
          const cy = effect.position.y * scaleY
          sting.circle(cx, cy, 6)
          sting.fill({ color: "#16a34a", alpha: 0.6 })
          sting.stroke({ color: "#16a34a", width: 2 })
          app.stage.addChild(sting)
        } else if (effect.type === "poisonBubbles") {
          const hero = heroes.find((h) => h.id === effect.heroId)
          if (hero) {
            const bubbles = new Graphics()
            const hx = hero.position.x * scaleX
            const hy = hero.position.y * scaleY
            for (let i = 0; i < 3; i++) {
              const angle = (i / 3) * Math.PI * 2
              const bx = hx + Math.cos(angle) * (hero.radius * Math.min(scaleX, scaleY) + 6)
              const by = hy + Math.sin(angle) * (hero.radius * Math.min(scaleX, scaleY) + 6)
              bubbles.circle(bx, by, 3)
              bubbles.fill({ color: "#16a34a", alpha: 0.5 })
            }
            app.stage.addChild(bubbles)
          }
        }
      }

      // Heroes
      for (const hero of heroes) {
        const x = hero.position.x * scaleX
        const y = hero.position.y * scaleY
        const radius = hero.radius * Math.min(scaleX, scaleY)

        const circle = new Graphics()
        circle.circle(x, y, radius)
        circle.fill({ color: hero.color })
        circle.stroke({ color: "#0f172a", width: 2 })
        app.stage.addChild(circle)

        const hpText = new Text({
          text: hero.currentHp.toString(),
          style: {
            fontSize: Math.round(radius * 0.7),
            fill: "#ffffff",
            fontFamily: "Inter, sans-serif",
            fontWeight: "bold",
            stroke: { color: "#0f172a", width: 3 }
          }
        })
        hpText.anchor.set(0.5)
        hpText.x = x
        hpText.y = y
        app.stage.addChild(hpText)
      }

      // Floating damage texts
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

      for (const [key, ft] of floatingRef.current) {
        if (now - ft.spawnedAt > FLOAT_DURATION_MS) {
          floatingRef.current.delete(key)
        }
      }

      for (const ft of floatingRef.current.values()) {
        const elapsed = now - ft.spawnedAt
        const progress = elapsed / FLOAT_DURATION_MS
        const opacity = 1 - progress
        const offsetY = -FLOAT_RISE_PX * progress

        const floatText = new Text({
          text: `-${ft.amount}`,
          style: {
            fontSize: 18,
            fill: "#dc2626",
            fontFamily: "Inter, sans-serif",
            fontWeight: "bold"
          }
        })
        floatText.anchor.set(0.5)
        floatText.x = ft.canvasX
        floatText.y = ft.canvasY + offsetY
        floatText.alpha = Math.max(0, opacity)
        app.stage.addChild(floatText)
      }
    }

    draw()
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
      <div
        ref={containerRef}
        aria-label="Battle arena"
        className="battle-canvas"
      />
    </section>
  )
}
