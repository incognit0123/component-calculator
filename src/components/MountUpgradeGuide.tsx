import { useState } from 'react'
import { Modal } from 'antd'
import { MAX_MOUNT_LEVEL, type MountLevel } from '../data/lineBonuses'
import {
  canLimitBoost, isLegendaryMount, LEGENDARY_MOUNTS, LIMIT_BOOST_SHARD_COSTS, MAX_LIMIT_BOOST,
  MOUNTS, syncRateFor, type MountKey, type MountLimitBoostMap,
} from '../data/mounts'
import { UNIVERSAL_MODULE_LEVELS } from '../data/universalModule'
import { UniversalModuleGuide } from './UniversalModuleGuide'

// Expo's per-level costs. Entry zero is the unlock.
const SHARDS = {
  Better: [30, 20, 25, 40, 50, 75, 100, 120, 160],
  Excellent: [50, 10, 15, 20, 35, 45, 60, 75, 100],
  Legendary: [80, 20, 30, 45, 65, 100, 140, 180, 220],
}
const LEGENDARY_CORES = [0, 1, 1, 2, 2, 4, 4, 4, 6]
const FIRST_LEGENDARY = LEGENDARY_MOUNTS[0]
const BASIC_MOUNTS = { Better: 'electricScooter', Excellent: 'techHoverboard' } as const
const GRADES = ['Better', 'Excellent', 'Legendary'] as const
const MODULE_TAB = 'Universal Module'
const GUIDE_TABS = [...GRADES, MODULE_TAB] as const
const STAR_LABELS = ['Zero stars', 'Yellow 1', 'Yellow 2', 'Yellow 3', 'Yellow 4', 'Red 1', 'Red 2', 'Red 3', 'Red 4']
const ROW_BONUS_LEVELS = [2, 4, 6, 8] as const
const LIMIT_BOOST_MILESTONES = [1, 3, 6, MAX_LIMIT_BOOST] as const

type Grade = typeof GRADES[number]
type UpgradeStep = { mount: MountKey; benefit: string } & (
  | { action: 'unlock' }
  | { action: 'equip' }
  | { action: 'upgrade'; from: MountLevel; to: MountLevel }
  | { action: 'boost'; from: number; to: number }
)

interface Props {
  selectedMount: MountKey
  unlocked: Record<MountKey, boolean>
  levels: Record<MountKey, MountLevel>
  limitBoosts: MountLimitBoostMap
  universalModuleLevel: number
  mountEnergy: number
  onSelectMount: (mount: MountKey) => void
  onUnlockedChange: (mount: MountKey, unlocked: boolean) => void
  onLevelChange: (mount: MountKey, level: MountLevel) => void
  onLimitBoostChange: (mount: MountKey, level: number) => void
  onUniversalModuleLevelChange: (level: number) => void
}

function basicSteps(mount: MountKey): UpgradeStep[] {
  return [
    { action: 'unlock', mount, benefit: `An additional board at ${syncRateFor(mount, 0)}% sync.` },
    ...ROW_BONUS_LEVELS.map((to, index): UpgradeStep => ({
      action: 'upgrade', mount, from: index === 0 ? 0 : ROW_BONUS_LEVELS[index - 1], to,
      benefit: `${syncRateFor(mount, to)}% sync or a bonus for ${5 + index} filled rows when equipped.`,
    })),
  ]
}

function legendarySteps({ selectedMount, unlocked, levels }: Props): UpgradeStep[] {
  const owned = LEGENDARY_MOUNTS.filter((mount) => unlocked[mount])
    .sort((a, b) => levels[b] - levels[a])
  const primary = isLegendaryMount(selectedMount) ? selectedMount : owned[0] ?? FIRST_LEGENDARY
  const synced = LEGENDARY_MOUNTS.filter((mount) => mount !== primary)
    .sort((a, b) => levels[b] - levels[a])

  const syncUpgrades = (from: MountLevel, to: MountLevel): UpgradeStep[] => synced.map((mount) => ({
    action: 'upgrade', mount, from, to, benefit: `${syncRateFor(mount, to)}% sync.`,
  }))
  const equippedUpgrade = (from: MountLevel, to: MountLevel, rows: number): UpgradeStep => ({
    action: 'upgrade', mount: primary, from, to, benefit: `Equipped bonus for ${rows} filled rows.`,
  })

  return [
    {
      action: 'unlock', mount: primary,
      benefit: primary === FIRST_LEGENDARY ? 'Ruinous Shots inflict Vulnerability at zero stars.' : 'Your starting Legendary board.',
    },
    {
      action: 'equip', mount: primary,
      benefit: primary === FIRST_LEGENDARY ? 'Aim for four filled rows to unlock the Vulnerability stacking bonus.' : 'Use the equipped board to activate its row bonuses.',
    },
    ...synced.map((mount): UpgradeStep => ({
      action: 'unlock', mount, benefit: `A board at ${syncRateFor(mount, 0)}% sync when you have spare pieces.`,
    })),
    ...(primary === 'doomsteed' ? [] : [equippedUpgrade(0, 2, 5)]),
    ...syncUpgrades(0, 4),
    ...syncUpgrades(4, 5),
    equippedUpgrade(primary === 'doomsteed' ? 0 : 2, 4, 6),
    equippedUpgrade(4, 6, 7),
    ...syncUpgrades(5, 6),
    ...syncUpgrades(6, 8),
    equippedUpgrade(6, 8, 8),
    ...LIMIT_BOOST_MILESTONES.flatMap((to, index) => synced.map((mount): UpgradeStep => ({
      action: 'boost', mount, from: index === 0 ? 0 : LIMIT_BOOST_MILESTONES[index - 1], to,
      benefit: `${syncRateFor(mount, MAX_MOUNT_LEVEL, to)}% sync.`,
    }))),
  ]
}

function costForStep(costs: readonly number[], step: UpgradeStep, currentLevel?: number): number {
  if (step.action === 'unlock') return costs[0]
  if (step.action === 'equip') return 0
  const from = Math.max(step.from, currentLevel ?? step.from)
  return costs.slice(from + 1, step.to + 1).reduce((total, cost) => total + cost, 0)
}

function stepLabel(step: UpgradeStep): string {
  const name = MOUNTS[step.mount].name
  if (step.action === 'unlock') return `Unlock ${name}`
  if (step.action === 'equip') return `Equip ${name}`
  if (step.action === 'boost') return `${name} to Limit Boost ${step.to}`
  return `${name} to ${STAR_LABELS[step.to]}`
}

export function MountUpgradeGuide(props: Props) {
  const { universalModuleLevel, mountEnergy, onUniversalModuleLevelChange } = props
  const [isOpen, setIsOpen] = useState(false)
  const [tab, setTab] = useState<Grade | typeof MODULE_TAB>('Legendary')
  const nextModuleLevel = universalModuleLevel + 1
  const nextModule = UNIVERSAL_MODULE_LEVELS[nextModuleLevel]

  return (
    <>
      <button type="button" aria-haspopup="dialog" className="app-button px-2 py-1 text-xs" onClick={() => setIsOpen(true)}>
        Upgrade guide
      </button>
      <Modal
        open={isOpen}
        title="Mount upgrade guide"
        footer={null}
        width={720}
        onCancel={() => setIsOpen(false)}
        styles={{
          container: { background: 'var(--sio-accent-surface)' },
          header: { background: 'transparent' },
          title: { color: 'var(--sio-text)' },
        }}
        closeIcon={<span className="text-gray-300">×</span>}
      >
        <fieldset className="mb-4 mt-3 flex flex-wrap gap-2" aria-label="Upgrade categories">
          {GUIDE_TABS.map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={tab === option}
              onClick={() => setTab(option)}
              className={`app-button px-3 py-1.5 text-xs hover:bg-bg-elev ${tab === option ? 'border-accent bg-accent/25' : 'border-bg-line bg-bg text-gray-300'}`}
            >
              {option}
            </button>
          ))}
        </fieldset>

        {tab === MODULE_TAB ? (
          <UniversalModuleGuide level={universalModuleLevel} mountEnergy={mountEnergy} onLevelChange={onUniversalModuleLevelChange} />
        ) : (
          <>
            {nextModule && (
              <button type="button" className="mb-3 text-left text-xs font-medium text-blue-200 underline" onClick={() => setTab(MODULE_TAB)}>
                Module level {nextModuleLevel} · {mountEnergy}/{nextModule.energy} Mount Energy
              </button>
            )}
            <MountUpgradeSteps {...props} grade={tab} />
          </>
        )}
      </Modal>
    </>
  )
}

function MountUpgradeSteps({ grade, ...props }: Props & { grade: Grade }) {
  const {
    levels, limitBoosts, unlocked, selectedMount,
    onLevelChange, onLimitBoostChange, onSelectMount, onUnlockedChange,
  } = props
  const steps = grade === 'Legendary' ? legendarySteps(props) : basicSteps(BASIC_MOUNTS[grade])

  const progressFor = (step: UpgradeStep) => step.action === 'boost' ? limitBoosts[step.mount] ?? 0 : levels[step.mount]
  const isDone = (step: UpgradeStep) => {
    if (step.action === 'equip') return selectedMount === step.mount
    if (step.action === 'unlock') return unlocked[step.mount]
    if (step.action === 'boost' && !canLimitBoost(step.mount, levels[step.mount])) return false
    return unlocked[step.mount] && progressFor(step) >= step.to
  }
  const next = steps.find((step) => !isDone(step))
  const shards = (step: UpgradeStep, currentLevel?: number) => costForStep(
    step.action === 'boost' ? LIMIT_BOOST_SHARD_COSTS : SHARDS[grade], step, currentLevel,
  )
  const cores = (step: UpgradeStep, currentLevel?: number) => grade === 'Legendary' && step.action !== 'boost'
    ? costForStep(LEGENDARY_CORES, step, currentLevel)
    : 0

  function recordStep(step: UpgradeStep) {
    if (step.action === 'unlock') onUnlockedChange(step.mount, true)
    else if (step.action === 'equip') onSelectMount(step.mount)
    else if (step.action === 'boost') onLimitBoostChange(step.mount, step.to)
    else onLevelChange(step.mount, step.to)
  }

  return (
    <>
      <section aria-label="Next recommended step" aria-live="polite" className="mb-4 rounded-lg border border-accent/70 bg-accent/15 p-3 sm:p-4">
        {next ? (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-blue-200">Recommended next</p>
              <h3 className="mt-1 text-base font-semibold text-white">{stepLabel(next)}</h3>
              <p className="mt-1 text-sm text-gray-200">{next.benefit}</p>
              {next.action !== 'equip' && (
                <p className="mt-1 text-xs font-semibold text-blue-100">
                  {shards(next, progressFor(next))} shards · {cores(next, progressFor(next))} cores required
                </p>
              )}
            </div>
            <button type="button" className="app-button px-3 py-1.5 text-xs" onClick={() => recordStep(next)}>
              {next.action === 'equip' ? 'Equip in optimizer' : next.action === 'boost' ? 'Record Limit Boost' : `Record ${next.action}`}
            </button>
          </div>
        ) : (
          <p className="text-sm font-semibold text-white">All {grade.toLowerCase()} steps complete</p>
        )}
      </section>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-gray-300">
          <caption className="pb-2 text-left text-gray-300">
            Suggested upgrade order. Record upgrades after you make them in game. Costs are per step.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="px-2 pb-1">Step</th>
              <th scope="col" className="px-2 pb-1 text-right">Shards</th>
              <th scope="col" className="px-2 pb-1 text-right">Cores</th>
              <th scope="col" className="px-2 pb-1">Benefit</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((step) => {
              const label = stepLabel(step)
              const current = step === next
              return (
                <tr key={label} className={`border-t border-bg-line/70 ${current ? 'bg-accent/20 text-white' : ''}`}>
                  <th scope="row" className={`px-2 py-2 ${current ? 'font-semibold' : 'font-normal'}`}>
                    {label}
                    {current && <span className="ml-2 font-semibold text-blue-200">Next</span>}
                    {isDone(step) && <span className="ml-2 text-emerald-200">Done</span>}
                  </th>
                  <td className="px-2 text-right tabular-nums">{shards(step)}</td>
                  <td className="px-2 text-right tabular-nums">{cores(step)}</td>
                  <td className="px-2">{step.benefit}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
