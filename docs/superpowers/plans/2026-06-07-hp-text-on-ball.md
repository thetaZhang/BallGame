# HP Text on Ball — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the HP bar above each ball with the current HP number rendered as stroked white text centered on the ball.

**Architecture:** Single-file Canvas 2D rendering change in BattleCanvas.tsx. Replace the `fillRect`-based HP bar with `strokeText` + `fillText` for a high-contrast HP number. No new dependencies or core logic changes.

**Tech Stack:** TypeScript, React, Canvas 2D.

---

### Task 1: Replace HP Bar with HP Text on Ball

**Files:**
- Modify: `src/ui/BattleCanvas.tsx:39-44`

- [ ] **Step 1: Replace HP bar rendering code with text rendering**

In `src/ui/BattleCanvas.tsx`, replace lines 39-44:

```ts
const barWidth = radius * 2
const hpRatio = hero.currentHp / hero.maxHp
ctx.fillStyle = "#e5e7eb"
ctx.fillRect(x - radius, y - radius - 14, barWidth, 6)
ctx.fillStyle = hpRatio > 0.4 ? "#16a34a" : "#dc2626"
ctx.fillRect(x - radius, y - radius - 14, barWidth * hpRatio, 6)
```

with:

```ts
ctx.font = `bold ${Math.round(radius * 0.7)}px Inter, sans-serif`
ctx.textAlign = "center"
ctx.textBaseline = "middle"
ctx.strokeStyle = "#0f172a"
ctx.lineWidth = 3
ctx.strokeText(hero.currentHp.toString(), x, y)
ctx.fillStyle = "#ffffff"
ctx.fillText(hero.currentHp.toString(), x, y)
```

- [ ] **Step 2: Run tests**

Run: `npm test`

Expected: 21 tests PASS. DOM-level assertions in BattleCanvas and AppShell tests remain valid.

- [ ] **Step 3: Run build**

Run: `npm run build`

Expected: PASS. TypeScript compiles without errors.

- [ ] **Step 4: Commit**

```bash
git add src/ui/BattleCanvas.tsx
git commit -m "feat: show HP as text on ball instead of bar"
```
