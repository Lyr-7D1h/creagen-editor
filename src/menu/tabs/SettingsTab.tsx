import { Checkbox } from '@ui/Checkbox'
import { IconButton } from '@ui/IconButton'
import { Input } from '@ui/Input'
import { Tooltip } from '@ui/Tooltip'
import { ChevronDown, ChevronsDown, ChevronsUp, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useCreagenEditor } from '../../creagen-editor/CreagenContext'
import { logger } from '../../logs/logger'
import type { ParamSetting } from '../../settings/SettingsConfig'
import {
  FOLDERS,
  SETTINGS_CONFIG,
  type SettingsConfigKey,
  type SettingsEntryType,
} from '../../settings/SettingsConfig'
import { useLocalStorage } from '../../storage/useLocalStorage'

const SECTIONS = Object.values(
  Object.entries(SETTINGS_CONFIG).reduce(
    (acc, [key, entry]) => {
      if (entry.type !== 'param') return acc
      const folder = key.split('.')[0]! as keyof typeof FOLDERS
      if (!(folder in acc)) {
        const folderEntry = FOLDERS[folder]
        if (!folderEntry) return acc
        acc[folder] = {
          folderKey: folder,
          folderEntry,
          entries: [],
        }
      }
      acc[folder]!.entries.push([key, entry as ParamSetting])
      return acc
    },
    {} as Record<
      string,
      {
        folderKey: string
        folderEntry: { title: string }
        entries: [string, ParamSetting][]
      }
    >,
  ),
)

function useForceUpdateOnSettingsChange() {
  const settings = useCreagenEditor().settings
  const [, forceUpdate] = useState({})

  useEffect(() => {
    return settings.onAny(() => {
      forceUpdate({})
    })
  }, [settings])
}

export function SettingsTab() {
  const settings = useCreagenEditor().settings
  useForceUpdateOnSettingsChange()
  const [hidden, setHidden] = useLocalStorage('menu-settings-hidden', [])

  const allOpen = hidden.length === 0

  return (
    <>
      {SECTIONS.length > 1 ? (
        <div className="flex justify-end pr-1 pb-1">
          <IconButton
            title={allOpen ? 'Collapse all sections' : 'Expand all sections'}
            aria-label={
              allOpen ? 'Collapse all sections' : 'Expand all sections'
            }
            aria-pressed={allOpen}
            onClick={() =>
              setHidden(
                allOpen ? SECTIONS.map(({ folderKey }) => folderKey) : [],
              )
            }
          >
            {allOpen ? <ChevronsUp size={20} /> : <ChevronsDown size={20} />}
          </IconButton>
        </div>
      ) : null}
      {SECTIONS.map(({ folderKey, folderEntry, entries }) => (
        <details
          key={folderKey}
          open={!hidden.includes(folderKey)}
          onToggle={(e) => {
            const isOpen = (e.target as HTMLDetailsElement).open
            if (isOpen) {
              setHidden(hidden.filter((k) => k !== folderKey))
            } else {
              setHidden([...hidden, folderKey])
            }
          }}
          className="group mb-2 overflow-hidden rounded-md border border-(--color-border) bg-(--color-surface) last:mb-0"
        >
          <summary className="flex cursor-pointer select-none items-center justify-between border-b border-(--color-border) bg-(--color-bg-hover) px-2 py-1.5 text-sm font-semibold text-(--color-text-primary) transition-colors hover:brightness-105">
            <span>{folderEntry.title}</span>
            <ChevronDown
              size={20}
              className="text-(--color-text-secondary) transition-transform group-open:rotate-180"
            />
          </summary>

          <div>
            {entries.map(([paramKey, entry]) => {
              const settingsKey = paramKey as SettingsConfigKey
              const value = settings.get(settingsKey)

              return (
                <div
                  key={paramKey}
                  className="flex min-h-10 items-center justify-between gap-2 border-t border-(--color-border) px-2 py-1.5"
                >
                  <div className="flex items-center gap-0.5">
                    {entry.details?.length ? (
                      <Tooltip content={entry.details}>
                        <span
                          tabIndex={0}
                          className="flex cursor-help items-center gap-0.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-(--color-icon-warn)"
                        >
                          <span className="text-sm text-(--color-text-primary)">
                            {entry.label}
                          </span>
                          <Info
                            size={16}
                            className="shrink-0 text-(--color-text-secondary)"
                          />
                        </span>
                      </Tooltip>
                    ) : (
                      <span className="text-sm text-(--color-text-primary)">
                        {entry.label}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0">
                    {entry.render ? (
                      entry.render(value, (newValue) => {
                        settings.set(
                          settingsKey,
                          newValue as SettingsEntryType<typeof settingsKey>,
                        )
                      })
                    ) : typeof value === 'boolean' ? (
                      <Checkbox
                        checked={value}
                        onChange={(checked) =>
                          settings.set(settingsKey, checked)
                        }
                      />
                    ) : (
                      <Input
                        type={typeof value === 'number' ? 'number' : 'text'}
                        disabled={entry.readonly}
                        defaultValue={value}
                        onChange={(e) => {
                          let v: number | string

                          if (typeof value === 'number') {
                            v = Number(e.target.value)
                            if (Number.isNaN(v)) {
                              logger.error(
                                `Invalid number given: ${e.target.value}`,
                              )
                              return
                            }
                          } else {
                            v = e.target.value
                          }

                          if (entry.validate) {
                            const error = entry.validate(v)
                            if (typeof error === 'string') {
                              logger.error(error)
                              return
                            }
                          }

                          settings.set(
                            settingsKey,
                            v as SettingsEntryType<typeof settingsKey>,
                          )
                        }}
                      />
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </details>
      ))}
    </>
  )
}
