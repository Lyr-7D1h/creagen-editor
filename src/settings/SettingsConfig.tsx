import { Select } from '@ui/Select'
import type { ChangeEvent } from 'react'
import { z } from 'zod'

export type ThemeValue = 'system' | 'light' | 'dark'
export const SETTINGS_CONFIG = {
  // state settings (not stored)
  hide_all: {
    type: 'param-query' as const,
    // Used for parsing query search string to the value and defining that it is also stored in url query param
    fromQueryParam: (value: string) => {
      return value === 'true'
    },
    default: false as boolean,
  },
  show_control_panel: {
    type: 'param-query' as const,
    fromQueryParam: (value: string) => {
      return value === 'true'
    },
    default: false as boolean,
  },
  show_qr: {
    type: 'param-query' as const,
    fromQueryParam: (value: string) => {
      return value === 'true'
    },
    default: false as boolean,
  },
  'parameters.regen_interval': {
    type: 'param-query' as const,
    fromQueryParam: (value: string) => {
      const parsed = Number(value)
      if (!Number.isFinite(parsed)) return 0
      return Math.max(0, Math.floor(parsed))
    },
    default: 0 as number,
  },

  'editor.theme': {
    type: 'param',
    label: 'Theme',
    render: (value, onChangeFn) => {
      return (
        <Select<ThemeValue>
          value={value as ThemeValue}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => {
            const newValue = e.target.value
            if (
              newValue === 'system' ||
              newValue === 'light' ||
              newValue === 'dark'
            ) {
              onChangeFn?.(newValue)
            }
          }}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      )
    },
    validate: (value) => {
      if (value !== 'system' && value !== 'light' && value !== 'dark')
        return 'Theme must be of value light, dark or system'
      return null
    },
    default: 'system' as ThemeValue,
  },
  'editor.backend': {
    type: 'param',
    label: 'Editor backend',
    details:
      'Experimental: the CodeMirror backend does not have language features (completion, diagnostics, go to definition) yet. Takes effect on reload.',
    render: (value, onChangeFn) => {
      return (
        <Select<'monaco' | 'codemirror'>
          value={value as 'monaco' | 'codemirror'}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => {
            const newValue = e.target.value
            if (newValue === 'monaco' || newValue === 'codemirror') {
              onChangeFn?.(newValue)
            }
          }}
          options={[
            { value: 'monaco', label: 'Monaco' },
            { value: 'codemirror', label: 'CodeMirror (experimental)' },
          ]}
        />
      )
    },
    validate: (value) => {
      if (value !== 'monaco' && value !== 'codemirror')
        return 'Editor backend must be monaco or codemirror'
      return null
    },
    default: 'monaco' as 'monaco' | 'codemirror',
  },
  'editor.format_on_render': {
    type: 'param' as const,
    label: 'Format on render',
    default: false as boolean,
  },
  'editor.fullscreen': {
    type: 'param' as const,
    label: 'Fullscreen',
    default: false as boolean,
  },
  'editor.vim': {
    type: 'param' as const,
    label: 'Vim',
    details: "Very experimental, don't expect all vim features",
    default: false as boolean,
  },
  'editor.relative_lines': {
    type: 'param' as const,
    label: 'Relative Lines',
    default: false as boolean,
  },
  'editor.folding': {
    type: 'param' as const,
    label: 'Code Folding',
    default: true as boolean,
  },
  'editor.show_history': {
    type: 'param' as const,
    label: 'Show file history in toolbar',
    default: true as boolean,
  },
  'editor.show_active_bookmark': {
    type: 'param' as const,
    label: 'Show active bookmark in the top bar of the editor',
    default: true as boolean,
  },
  'editor.history_buffer_size': {
    type: 'param' as const,
    label: 'History Buffer Size',
    validate: (v: number) => {
      const d = z.number().min(1).max(50).safeParse(v)
      if (d.success === false) return z.prettifyError(d.error)
      return null
    },
    default: 10 as number,
  },
  'editor.init_render': {
    type: 'param' as const,
    label: 'Render code on start up',
    default: true as boolean,
  },

  'controller.enabled': {
    type: 'param' as const,
    label: 'Enable controller',
    default: true as boolean,
  },
  'controller.qr_size': {
    type: 'param' as const,
    label: 'QR Size',
    validate: (v) => {
      const d = z.number().min(1).max(1000).safeParse(v)
      if (!d.success) return z.prettifyError(d.error)
      return null
    },
    default: 100 as number,
  },

  'console.buffer_size': {
    type: 'param',
    label: 'Buffer size',
    validate: (v) => {
      const d = z.number().min(1).max(10000).safeParse(v)
      if (!d.success) return z.prettifyError(d.error)
      return null
    },
    default: 500 as number,
  },

  'actions.export_enabled': {
    type: 'param' as const,
    label: 'Enable svg export action',
    default: true as boolean,
  },
  'actions.export_optimize': {
    type: 'param' as const,
    label: 'Optimize svg export',
    default: true as boolean,
  },

  'sandbox.resource_monitor': {
    type: 'param' as const,
    label: 'View resource usage in the top right of the sandbox',
    default: false as boolean,
  },
  'sandbox.coordinates': {
    type: 'param' as const,
    label: 'View cursor coordinates in the sandbox',
    default: false as boolean,
  },

  'parameters.auto_render': {
    type: 'param' as const,
    label: 'Auto render on parameter change',
    default: true as boolean,
  },
  'parameters.compact_layout': {
    type: 'param' as const,
    label: 'Compact layout',
    default: false as boolean,
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} as const satisfies Record<string, SettingsEntry<any>>

export const FOLDERS = {
  editor: {
    title: 'Editor',
  },
  controller: {
    title: 'Controller',
  },
  console: {
    title: 'Console',
  },
  actions: {
    title: 'Actions',
  },
  sandbox: {
    title: 'Sandbox',
  },
  parameters: {
    title: 'Parameters',
  },
}

export function isSettingsConfigKey(key: string): key is SettingsConfigKey {
  return key in SETTINGS_CONFIG
}
export type SettingsConfigKey = keyof typeof SETTINGS_CONFIG
export type SettingsEntryType<K extends SettingsConfigKey> =
  (typeof SETTINGS_CONFIG)[K]['default']

export type SettingsEntry<T = unknown> =
  | ParamSetting<T>
  | {
      type: 'param-query'
      default: T
      fromQueryParam: (value: string) => T
    }
export type ParamSetting<T = unknown> = {
  type: 'param'
  default: T
  label?: string
  /** return null in case its valid, otherwise string explaining the error */
  validate?: (value: T) => null | string
  details?: string
  readonly?: boolean
  render?: (value: T, onChange?: (newValue: T) => void) => React.ReactNode
}
