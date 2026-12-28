import type { MountLevel } from './lineBonuses'
import { MOUNT_KEYS, type MountKey } from './mounts'

export const UNIVERSAL_MODULE_KEY = 'universalModule'
export const UNIVERSAL_MODULE_COLS = 12

// Expo's module thresholds and per-upgrade costs. Rows open from the top.
export const UNIVERSAL_MODULE_LEVELS = [
  { energy: 0, cores: 0, rows: 0, surge: 0, stacks: 0 },
  { energy: 440, cores: 1, rows: 2, surge: 1.5, stacks: 3 },
  { energy: 680, cores: 2, rows: 4, surge: 1.5, stacks: 3 },
  { energy: 840, cores: 2, rows: 4, surge: 2, stacks: 3 },
  { energy: 840, cores: 3, rows: 6, surge: 2, stacks: 3 },
  { energy: 1000, cores: 3, rows: 6, surge: 4, stacks: 2 },
  { energy: 1000, cores: 4, rows: 8, surge: 4, stacks: 2 },
  { energy: 1080, cores: 5, rows: 8, surge: 5, stacks: 2 },
] as const

const ENERGY_PER_STAR: Record<MountKey, number> = {
  electricScooter: 15,
  techHoverboard: 40,
  doomsteed: 80,
  netherflameStalker: 80,
  ruinWarskitter: 80,
}

export function mountEnergyFor(
  levels: Record<MountKey, MountLevel>,
  unlocked: Record<MountKey, boolean>,
): number {
  return MOUNT_KEYS.reduce((total, key) =>
    total + (unlocked[key] ? (levels[key] + 1) * ENERGY_PER_STAR[key] : 0), 0)
}

export function isUniversalModuleLevel(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < UNIVERSAL_MODULE_LEVELS.length
}
