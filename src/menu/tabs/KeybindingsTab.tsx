import { IconButton } from '@ui/IconButton'
import { KeybindHint } from '@ui/KeybindHint'
import type { ColumnDef } from '@ui/Table'
import { Table } from '@ui/Table'
import { RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Command } from '../../creagen-editor/commands'
import { COMMANDS } from '../../creagen-editor/commands'
import { useCreagenEditor } from '../../creagen-editor/CreagenContext'
import type {
  ActiveKeybinding,
  KeyInfo,
} from '../../creagen-editor/keybindings'
import { getDefaultKeybindingsForCommand } from '../../creagen-editor/keybindings'
import { logger } from '../../logs/logger'
import { KeyCaptureInput } from './KeyCaptureInput'

interface KeybindingRow {
  command: Command
  keybindings: ActiveKeybinding[]
}

export function KeybindingsTab() {
  const creagen = useCreagenEditor()
  const [, setTick] = useState(0)
  // Editing a specific binding: { command, oldKey } where oldKey undefined means "adding new"
  const [editingCommand, setEditingCommand] = useState<{
    command: Command
    oldKey?: string
  } | null>(null)
  const forceUpdate = () => setTick((t) => t + 1)

  const handleUpdateKeybinding = async (
    command: Command,
    key: KeyInfo,
    oldKey?: KeyInfo,
  ) => {
    if (oldKey != null)
      await creagen.keybindings.removeKeybinding(oldKey, command)
    if (key.length > 0) {
      await creagen.keybindings.addKeybinding(key, command)
    }
    setEditingCommand(null)
    forceUpdate()
  }

  const handleResetKeybinding = async (command: Command) => {
    await creagen.keybindings.reset(command)
    forceUpdate()
  }

  const handleRemoveSingle = async (key: string, command: Command) => {
    await creagen.keybindings.removeKeybinding(key, command)
    forceUpdate()
  }

  const keybindingData: KeybindingRow[] = Object.keys(COMMANDS).map(
    (command) => ({
      command: command as Command,
      keybindings: creagen.keybindings.getKeybindingsToCommand(
        command as Command,
      ),
    }),
  )

  const columns: ColumnDef<KeybindingRow>[] = [
    {
      header: 'Command',
      cell: ({ command }) => COMMANDS[command].description,
    },
    {
      header: 'Keybinding',
      width: 200,
      cell: ({ command, keybindings }) => {
        // If editing this command (either adding new or editing existing), show capture input
        if (editingCommand?.command === command) {
          const oldKey = editingCommand.oldKey
          return (
            <KeyCaptureInput
              value={oldKey ?? ''}
              onCapture={(key) => {
                handleUpdateKeybinding(command, key, oldKey).catch(logger.error)
              }}
              onCancel={() => setEditingCommand(null)}
            />
          )
        }

        // Determine whether current bindings differ from the defaults
        const defaultKeys = getDefaultKeybindingsForCommand(command)
        const currentKeys = keybindings.map((kb) => kb.key)
        const sortAndString = (arr: string[]) => arr.slice().sort().join('|')
        const hasChanged =
          sortAndString(defaultKeys) !== sortAndString(currentKeys)

        return (
          <div
            className="flex flex-wrap items-center gap-2"
            onClick={() => setEditingCommand({ command })}
          >
            {keybindings.length > 0 ? (
              keybindings.map((kb) => (
                <div
                  key={kb.key}
                  className="flex items-center gap-1.5"
                  onClick={(e) => {
                    e.stopPropagation()
                    setEditingCommand({ command, oldKey: kb.key })
                  }}
                >
                  <div className="cursor-pointer rounded border border-(--color-border) bg-(--color-bg-hover) px-2 py-1">
                    <KeybindHint keybind={kb.key} />
                  </div>
                  <IconButton
                    title="Remove binding"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemoveSingle(kb.key, command).catch(logger.error)
                    }}
                  >
                    <Trash2 className="size-4" />
                  </IconButton>
                </div>
              ))
            ) : (
              <b className="cursor-pointer">Unbound</b>
            )}

            <code
              onClick={(e) => {
                e.stopPropagation()
                setEditingCommand({ command })
              }}
              className="cursor-pointer rounded border border-dashed border-(--color-border) px-2 py-1"
            >
              +
            </code>

            {hasChanged && (
              <IconButton
                title="Reset to default bindings"
                onClick={(e) => {
                  e.stopPropagation()
                  handleResetKeybinding(command).catch(logger.error)
                }}
              >
                <RotateCcw className="size-4" />
              </IconButton>
            )}
          </div>
        )
      },
    },
    {
      header: 'When',
      width: 120,
      cell: ({ keybindings }) => {
        const whens = keybindings.flatMap((kb) => kb.when ?? [])
        const uniq = Array.from(new Set(whens))
        const label = uniq.length > 0 ? uniq.join(', ') : 'Global'
        return uniq.length === 0 ? (
          <span className="rounded-full bg-(--color-bg-hover) px-2 py-0.5 text-xs text-(--color-text-secondary)">
            {label}
          </span>
        ) : (
          <span className="rounded-full bg-(--color-primary) px-2 py-0.5 text-xs text-(--color-primary-fg)">
            {label}
          </span>
        )
      },
    },
  ]

  return (
    <Table
      columns={columns}
      data={keybindingData}
      getRowKey={({ command }) => command}
      getRowSx={({ keybindings }) => ({
        backgroundColor: keybindings.some((kb) => kb.custom)
          ? 'var(--color-bg-hover)'
          : 'transparent',
      })}
    />
  )
}
