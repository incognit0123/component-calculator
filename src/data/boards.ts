import { MOUNTS, type MountKey, type MountSpec } from './mounts'
import { UNIVERSAL_MODULE_COLS, UNIVERSAL_MODULE_KEY } from './universalModule'

export type BoardKey = MountKey | typeof UNIVERSAL_MODULE_KEY

type BoardSpec = Pick<MountSpec,
  'name' | 'iconUrl' | 'cols' | 'lineBonusTiers' | 'lineBonusNotes' | 'lineBonusesPending'
>

export const BOARD_SPECS: Record<BoardKey, BoardSpec> = {
  ...MOUNTS,
  [UNIVERSAL_MODULE_KEY]: {
    name: 'Universal Component Module',
    cols: UNIVERSAL_MODULE_COLS,
    lineBonusTiers: [],
  },
}
