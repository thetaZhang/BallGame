# HP Text on Ball — Design Spec

**Date:** 2026-06-07
**Status:** approved

## Requirement

Replace the HP bar above each ball with the current HP number drawn directly on the ball using Canvas 2D text rendering.

## Scope

Single-file change to `src/ui/BattleCanvas.tsx`. No core logic changes. No new dependencies.

## Visual Specification

| Property | Value |
|----------|-------|
| Text content | `hero.currentHp.toString()` |
| Font | `bold ${Math.round(radius * 0.7)}px Inter, sans-serif` |
| Fill color | `#ffffff` (white) |
| Stroke color | `#0f172a` (dark, for contrast) |
| Stroke width | 3px |
| Text alignment | centered horizontally, middle vertically |
| Position | center of the ball (x, y) |

## Implementation

In `BattleCanvas.tsx`, remove lines 39-44 (HP bar rendering) and replace with `strokeText` + `fillText` calls after the ball arc rendering inside the hero loop.

## Testing

- Existing `BattleCanvas.test.tsx` DOM-level assertions remain valid (canvas label, time display).
- Visual verification in browser: confirm HP numbers are readable on both Player A (blue) and Player B (red) balls at various HP values.
- `npm test` must continue to pass.
