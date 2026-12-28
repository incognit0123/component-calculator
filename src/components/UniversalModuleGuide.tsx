import { UNIVERSAL_MODULE_LEVELS } from '../data/universalModule'

interface Props {
  level: number
  mountEnergy: number
  onLevelChange: (level: number) => void
}

export function UniversalModuleGuide({ level, mountEnergy, onLevelChange }: Props) {
  const nextLevel = level + 1
  const next = UNIVERSAL_MODULE_LEVELS[nextLevel]
  const energyNeeded = next ? Math.max(0, next.energy - mountEnergy) : 0

  return (
    <>
      <section aria-label="Next module upgrade" className="mb-4 rounded-lg border border-accent/70 bg-accent/15 p-3 sm:p-4">
        <p className="text-xs font-semibold text-blue-200">{mountEnergy} Mount Energy</p>
        <h3 className="mt-1 text-base font-semibold text-white">
          {next ? (level === 0 ? 'Unlock the Universal Component Module' : `Upgrade the module to level ${nextLevel}`) : 'Universal Component Module complete'}
        </h3>
        {next && (
          <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
            <div className="text-sm text-gray-200">
              <p>{next.energy} Mount Energy · {next.cores} Mount {next.cores === 1 ? 'Core' : 'Cores'} required</p>
              {energyNeeded > 0 && <p className="mt-1">{energyNeeded} more Mount Energy needed. Unlock or star up your mounts to earn it.</p>}
            </div>
            <button type="button" className="app-button px-3 py-1.5 text-xs" disabled={energyNeeded > 0} onClick={() => onLevelChange(nextLevel)}>
              Record module {level === 0 ? 'unlock' : 'upgrade'}
            </button>
          </div>
        )}
      </section>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-gray-300">
          <caption className="pb-2 text-left">
            Prioritize levels 1, 2, 4, and 6 when you can fill the new rows. Record upgrades after you make them in game.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="px-2 pb-1">Level</th>
              <th scope="col" className="px-2 pb-1">Mount Energy</th>
              <th scope="col" className="px-2 pb-1">Cores</th>
              <th scope="col" className="px-2 pb-1">Unlocked rows</th>
              <th scope="col" className="px-2 pb-1">Mount Surge</th>
            </tr>
          </thead>
          <tbody>
            {UNIVERSAL_MODULE_LEVELS.slice(1).map((upgrade, index) => {
              const target = index + 1
              return (
                <tr key={target} className={`border-t border-bg-line/70 ${target === nextLevel ? 'bg-accent/20 text-white' : ''}`}>
                  <th scope="row" className="px-2 py-2 font-normal">
                    {target}
                    {target === nextLevel && <span className="ml-2 font-semibold text-blue-200">Next</span>}
                    {target <= level && <span className="ml-2 text-emerald-200">Done</span>}
                  </th>
                  <td className="px-2 tabular-nums">{upgrade.energy}</td>
                  <td className="px-2 tabular-nums">{upgrade.cores}</td>
                  <td className="px-2 tabular-nums">{upgrade.rows}</td>
                  <td className="px-2">+{upgrade.surge}% per skill trigger, up to +{upgrade.surge * upgrade.stacks}%</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
