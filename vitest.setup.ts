import "@testing-library/jest-dom/vitest"
import { vi } from "vitest"

vi.mock("pixi.js", () => ({
  Application: vi.fn().mockImplementation(() => ({
    init: vi.fn().mockResolvedValue(undefined),
    canvas: document.createElement("canvas"),
    stage: {
      addChild: vi.fn(),
      removeChildren: vi.fn()
    },
    renderer: { resize: vi.fn() }
  })),
  Container: vi.fn(),
  Graphics: vi.fn().mockImplementation(() => ({
    rect: vi.fn().mockReturnThis(),
    circle: vi.fn().mockReturnThis(),
    moveTo: vi.fn().mockReturnThis(),
    lineTo: vi.fn().mockReturnThis(),
    fill: vi.fn().mockReturnThis(),
    stroke: vi.fn().mockReturnThis()
  })),
  Text: vi.fn().mockImplementation((opts: { text?: string }) => ({
    text: opts?.text ?? "",
    x: 0,
    y: 0,
    alpha: 1,
    anchor: { set: vi.fn() },
    width: 0,
    height: 0
  }))
}))
