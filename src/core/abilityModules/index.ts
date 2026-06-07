import { vampireAbility } from "./vampire"
import { laserAbility } from "./laser"
import { wdcAbility } from "./wdc"
import { poisonStingAbility } from "./poisonSting"
import type { AbilityModule } from "../types"

export const abilityModules: Record<string, AbilityModule> = {
  vampire: vampireAbility,
  laser: laserAbility,
  wdc: wdcAbility,
  poisonSting: poisonStingAbility
}

export { vampireAbility, laserAbility, wdcAbility, poisonStingAbility }
