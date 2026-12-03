import type React from 'react'
import { useEffect } from 'react'
import { useSettings } from '../events/useEditorEvents'

type ColorScheme = 'light' | 'dark'

function applyColorScheme(scheme: ColorScheme) {
  document.documentElement.setAttribute('data-theme', scheme)
}

function ColorSchemeSync({ colorScheme }: { colorScheme: ColorScheme }) {
  useEffect(() => {
    applyColorScheme(colorScheme)
  }, [colorScheme])
  return null
}

// Inner component that syncs the data-theme attribute with the editor
// theme setting, following the OS preference when set to 'system'.
function ThemeSync() {
  const themeSetting = useSettings('editor.theme')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')

    const apply = () => {
      if (themeSetting === 'dark') {
        applyColorScheme('dark')
      } else if (themeSetting === 'light') {
        applyColorScheme('light')
      } else {
        applyColorScheme(mq.matches ? 'dark' : 'light')
      }
    }

    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [themeSetting])

  return null
}

export function Theme({
  children,
  colorScheme,
}: React.PropsWithChildren & {
  sync?: boolean
  colorScheme?: 'light' | 'dark'
}) {
  const fixedScheme = colorScheme ?? null
  return (
    <>
      {fixedScheme === null ? <ThemeSync /> : <ColorSchemeSync colorScheme={fixedScheme} />}
      {children}
    </>
  )
}
