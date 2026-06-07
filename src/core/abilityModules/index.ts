import { vampireAbility } from "./vampire"
import type { AbilityModule } from "../types"

export const abilityModules: Record<string, AbilityModule> = {
  vampire: vampireAbility
}

export { vampireAbility }
