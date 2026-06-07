import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { createSnapshot } from "../core/engine"
import { createInitialState } from "../core/initialState"
import { createDefaultBattleConfig } from "../core/schema"
import { BattleCanvas } from "./BattleCanvas"

describe("BattleCanvas", () => {
  it("renders an accessible Pixi battle arena container and match status", () => {
    const snapshot = createSnapshot(createInitialState(createDefaultBattleConfig()))

    render(<BattleCanvas snapshot={snapshot} />)

    expect(screen.getByLabelText("Battle arena")).toBeInTheDocument()
    expect(screen.getByText("0.00s")).toBeInTheDocument()
  })
})
