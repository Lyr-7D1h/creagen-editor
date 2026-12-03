import { Button } from '@ui/Button'
import { MenuLinks } from '@ui/MenuLinks'
import {
  BookOpen,
  Bookmark,
  GitBranch,
  GitCommitHorizontal,
  Keyboard,
  Settings,
  Upload,
} from 'lucide-react'
import type React from 'react'
import type { Ref, RefAttributes } from 'react'
import { useCallback, useEffect, useMemo } from 'react'
import { localStorage } from '../storage/LocalStorage'
import { useLocalStorage } from '../storage/useLocalStorage'
import { StorageBar } from './StorageBar'
import { BookmarksTab } from './tabs/BookmarksTab'
import { CommitsTab } from './tabs/CommitsTab'
import { DependenciesTab } from './tabs/DependenciesTab'
import { ImportTab } from './tabs/ImportTab'
import { KeybindingsTab } from './tabs/KeybindingsTab'
import { SettingsTab } from './tabs/SettingsTab'

export type MenuProps = {
  width?: string
}

interface TabConfig {
  icon: React.ReactElement
  title?: string
  content?: React.ReactElement
  parent?: string
  sub?: Record<string, TabConfig>
}

const tabs: Record<string, TabConfig> = {
  vcs: {
    icon: <GitBranch />,
    title: 'Version Control',
  },
  'vcs-bookmarks': {
    title: 'Bookmarks',
    content: <BookmarksTab />,
    icon: <Bookmark />,
    parent: 'vcs',
  },
  'vcs-commits': {
    title: 'Commits',
    content: <CommitsTab />,
    icon: <GitCommitHorizontal />,
    parent: 'vcs',
  },
  dependencies: {
    icon: <BookOpen />,
    title: 'Dependencies',
    content: <DependenciesTab />,
  },
  keybinds: {
    icon: <Keyboard />,
    title: 'Keybindings',
    content: <KeybindingsTab />,
  },
  'vcs-actions': {
    title: 'Import/Export',
    content: <ImportTab />,
    icon: <Upload />,
    parent: 'vcs',
  },
  settings: {
    icon: <Settings />,
    title: 'Settings',
    content: <SettingsTab />,
  },
}

const defaultKey = 'vcs-bookmarks'

export function Menu<T>({ ref, width }: MenuProps & RefAttributes<T>) {
  const [selectedTabKey, setSelectedTabKey] = useLocalStorage(
    'menu-view-tab',
    defaultKey,
  )

  const activeTabs = tabs
  const parentTabs = useMemo(
    () =>
      Object.entries(activeTabs).filter(
        ([_, c]) => typeof c.parent === 'undefined',
      ),
    [activeTabs],
  )
  const childTabs = useMemo(
    () =>
      Object.entries(activeTabs).filter(
        ([_, c]) => typeof c.parent !== 'undefined',
      ),
    [activeTabs],
  )

  const setTab = useCallback(
    (tab: string) => {
      localStorage.set('menu-view-tab', selectedTabKey)
      setSelectedTabKey(tab)
    },
    [selectedTabKey, setSelectedTabKey],
  )

  // reset in case of invalid key
  useEffect(() => {
    if (typeof activeTabs[selectedTabKey]?.content === 'undefined') {
      setTab(defaultKey)
    }
  }, [activeTabs, selectedTabKey, setSelectedTabKey, setTab])

  const selectedTab = activeTabs[selectedTabKey]
  if (typeof selectedTab === 'undefined') return ''

  return (
    <div
      ref={ref as Ref<HTMLDivElement>}
      style={{ width: width ?? '100%' }}
      className="flex h-full flex-col overflow-scroll bg-(--color-surface) text-(--color-text-primary)"
    >
      <div className="@container border-b border-(--color-border) bg-(--color-bg-hover) p-2 pt-0">
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-bold">Creagen Editor</span>
            <span className="text-xs text-(--color-text-secondary)">
              {CREAGEN_EDITOR_VERSION}{' '}
              {CREAGEN_EDITOR_COMMIT_HASH != null &&
                `(${CREAGEN_EDITOR_COMMIT_HASH.substring(0, 7)})`}
            </span>
          </div>
          <MenuLinks />
        </div>
        <StorageBar />
        <div className="mt-1.25 flex w-full overflow-hidden rounded-md">
          {parentTabs.map(([key, tab]) => {
            const selected =
              selectedTabKey === key ||
              (selectedTab.parent != null ? selectedTab.parent === key : false)
            return (
              <Button
                key={key}
                variant={selected ? 'primary' : 'outlined'}
                onClick={() => setTab(key)}
                startIcon={tab.icon}
                className={`min-w-0! flex-1! rounded-none! first:rounded-l-md! last:rounded-r-md! px-2! py-1! text-xs! [&_svg]:size-4 ${
                  selected
                    ? ''
                    : 'border-(--color-primary)! -ml-px! text-(--color-primary)! first:ml-0!'
                }`}
              >
                <span className="truncate @max-[480px]:hidden">{tab.title}</span>
              </Button>
            )
          })}
        </div>
        {typeof selectedTab.parent !== 'undefined' && (
          <div className="mt-1 flex w-full overflow-hidden rounded-md">
            {childTabs.map(([key, tab]) => {
              const selected = key === selectedTabKey
              return (
                <Button
                  key={key}
                  variant={selected ? 'primary' : 'outlined'}
                  onClick={() => setTab(key)}
                  startIcon={tab.icon}
                  className={`min-w-0! flex-1! rounded-none! first:rounded-l-md! last:rounded-r-md! px-2! py-1! text-xs! [&_svg]:size-4 ${
                    selected
                      ? ''
                      : 'border-(--color-primary)! -ml-px! text-(--color-primary)! first:ml-0!'
                  }`}
                >
                  <span className="truncate @max-[480px]:hidden">{tab.title}</span>
                </Button>
              )
            })}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-4">
        {selectedTab.title != null ? (
          <h5 className="mb-2 text-center text-xl font-medium">
            {selectedTab.title}
          </h5>
        ) : (
          ''
        )}
        {selectedTab.content ?? selectedTab.content}
      </div>
    </div>
  )
}
