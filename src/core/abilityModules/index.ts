import { vampireAbility } from "./vampire"
import { laserAbility } from "./laser"
import { wdcAbility } from "./wdc"
import type { AbilityModule } from "../types"

export const abilityModules: Record<string, AbilityModule> = {
  vampire: vampireAbility,
  laser: laserAbility,
  wdc: wdcAbility
}

export { vampireAbility, laserAbility, wdcAbility }
