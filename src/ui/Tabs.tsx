import type { ReactNode } from 'react'

export interface TabOption<T extends string> {
  value: T
  label: ReactNode
}

interface TabsProps<T extends string> {
  value: T
  onChange: (value: T) => void
  tabs: TabOption<T>[]
}

export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
}: TabsProps<T>) {
  return (
    <div role="tablist" className="inline-flex">
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={`relative cursor-pointer px-4 py-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 ${
              active
                ? 'text-(--color-primary)'
                : 'text-(--color-text-secondary) hover:text-(--color-text-primary)'
            }`}
          >
            {tab.label}
            {active && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-(--color-primary)" />
            )}
          </button>
        )
      })}
    </div>
  )
}
