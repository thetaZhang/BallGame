import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import { AppShell } from "./AppShell"

describe("AppShell", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it("edits player parameters", async () => {
    const user = userEvent.setup()
    render(<AppShell />)

    const hpInput = screen.getByLabelText("Player A max HP")
    await user.clear(hpInput)
    await user.type(hpInput, "150")

    expect(hpInput).toHaveValue(150)
  })

  it("starts and replays a match", async () => {
    const user = userEvent.setup()
    render(<AppShell />)

    await user.click(screen.getByRole("button", { name: "Start" }))
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Replay" }))
    expect(screen.getByText("Ready")).toBeInTheDocument()
  })

  it("exports config JSON into a textarea for copyable output", async () => {
    const user = userEvent.setup()
    render(<AppShell />)

    await user.click(screen.getByRole("button", { name: "Export JSON" }))

    const exported = screen.getByLabelText("Exported battle config") as HTMLTextAreaElement
    expect(exported.value).toContain('"seed"')
  })

  it("imports valid JSON from the textarea", async () => {
    const user = userEvent.setup()
    render(<AppShell />)
    await user.click(screen.getByRole("button", { name: "Export JSON" }))
    const textArea = screen.getByLabelText("Battle config JSON")

    const jsonString = JSON.stringify({
      seed: "imported-seed",
      arena: { width: 720, height: 720, wallRestitution: 1 },
      maxDurationSeconds: 60,
      heroes: [
        {
          presetId: "base-blue",
          overrides: {
            displayName: "Imported A",
            combat: { maxHp: 123 }
          }
        },
        {
          presetId: "base-red",
          overrides: {
            displayName: "Imported B"
          }
        }
      ],
      rules: {
        collisionDamage: "both",
        doubleKoResult: "draw",
        timeoutResult: "draw"
      }
    })
    fireEvent.change(textArea, { target: { value: jsonString } })
    await user.click(screen.getByRole("button", { name: "Import JSON" }))

    expect(screen.getByLabelText("Player A name")).toHaveValue("Imported A")
    expect(screen.getByLabelText("Player A max HP")).toHaveValue(123)
  })

  it("shows hero preset names in the selector", () => {
    render(<AppShell />)

    expect(screen.getAllByRole("option", { name: "Vampire" })).toHaveLength(2)
    expect(screen.getAllByRole("option", { name: "Laser" })).toHaveLength(2)
    expect(screen.getAllByRole("option", { name: "WDC" })).toHaveLength(2)
    expect(screen.getAllByRole("option", { name: "Poison Sting" })).toHaveLength(2)
  })
})
