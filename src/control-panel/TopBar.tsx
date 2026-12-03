import { ChevronDown, Minimize2, Maximize2 } from 'lucide-react'
import { IconButton } from '@ui/IconButton'
import { Tooltip } from '@ui/Tooltip'
import { CloseButton } from './CloseButton'

interface TopBarProps {
  tabs: Array<{
    label: string
    index: number
    metadata: string
    disabled: boolean
  }>
  validActiveTab: number
  onTabChange: (newValue: number) => void
  onClose?: () => void
  draggable?: boolean
  onMaximizeToggle?: () => void
  isMaximized?: boolean
  floating?: boolean
}

export function TopBar({
  tabs,
  validActiveTab,
  onTabChange,
  onClose,
  draggable,
  onMaximizeToggle,
  isMaximized,
  floating = false,
}: TopBarProps) {
  return (
    <div
      className={`flex min-h-8 shrink-0 items-center gap-1 ${
        draggable === true ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      <div role="tablist" className="flex flex-1 items-center">
        {tabs.map((tab) => {
          const active = validActiveTab === tab.index
          return (
            <button
              key={tab.index}
              role="tab"
              id={`control-panel-tab-${tab.index}`}
              aria-selected={active}
              aria-controls={`control-panel-tabpanel-${tab.index}`}
              disabled={tab.disabled}
              onClick={() => onTabChange(tab.index)}
              className={`flex cursor-pointer items-center gap-1 rounded-sm px-3 py-1 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 ${
                active
                  ? 'bg-(--color-primary) text-(--color-primary-fg) hover:bg-(--color-primary-hover)'
                  : 'text-(--color-text-secondary) hover:bg-(--color-bg-hover)'
              }`}
            >
              <span>{tab.label}</span>
              {tab.metadata && (
                <span className="text-[0.65rem] opacity-70">{tab.metadata}</span>
              )}
            </button>
          )
        })}
      </div>
      {onMaximizeToggle && (
        <Tooltip content={isMaximized ? 'Restore' : 'Maximize'} side="bottom">
          <IconButton
            onClick={onMaximizeToggle}
            aria-label={isMaximized ? 'Restore' : 'Maximize'}
          >
            {isMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </IconButton>
        </Tooltip>
      )}
      {onClose && !floating && (
        <Tooltip content="Collapse" side="bottom">
          <IconButton onClick={onClose} aria-label="Collapse">
            <ChevronDown size={16} />
          </IconButton>
        </Tooltip>
      )}
      {onClose && floating && <CloseButton onClose={onClose} />}
    </div>
  )
}
