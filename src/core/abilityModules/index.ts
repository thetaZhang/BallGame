import { vampireAbility } from "./vampire"
import { laserAbility } from "./laser"
import type { AbilityModule } from "../types"

export const abilityModules: Record<string, AbilityModule> = {
  vampire: vampireAbility,
  laser: laserAbility
}

export { vampireAbility, laserAbility }
