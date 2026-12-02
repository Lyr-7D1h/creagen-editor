import { useEffect, useMemo, useState } from 'react'
import { SemVer } from 'semver'
import { useCreagenEditor } from '../../creagen-editor/CreagenContext'
import { useLibraries } from '../../events/useEditorEvents'
import { Importer } from '../../importer'
import { logger } from '../../logs/logger'
import { Select } from '../../ui/Select'

const supportedLibraries = [
  { name: 'creagen' },
  { name: 'p5' },
  { name: 'q5' },
  { name: 'three' },
] as { name: string; disabled?: boolean }[]

function isDevBuild(version: SemVer) {
  return version.prerelease.length > 0
}

export function DependenciesTab() {
  const editor = useCreagenEditor()
  const libraries = useLibraries()
  const [versions, setVersions] = useState<Record<string, string[]>>({})
  const [selectedVersion, setSelectedVersion] = useState<
    Record<string, string>
  >({})

  useEffect(() => {
    Promise.allSettled(supportedLibraries.map((l) => Importer.versions(l.name)))
      .then((vers) => {
        const versions: Record<string, string[]> = {}
        const latestVersions: Record<string, string> = {}
        for (let i = 0; i < vers.length; i++) {
          if (typeof supportedLibraries[i] === 'undefined')
            throw Error('library not found')
          const name = supportedLibraries[i]!.name

          const ver = vers[i]!
          if (ver.status === 'rejected') {
            logger.error(ver.reason)
            continue
          }
          versions[name] = ver.value
          const latestIndex = versions[name]
            .map((v) => new SemVer(v))
            .findIndex((v) => !isDevBuild(v))

          latestVersions[name] = versions[name][latestIndex]!

          if (name === 'creagen' && CREAGEN_DEV_VERSION) {
            const devVersion = CREAGEN_DEV_VERSION
            versions[name].unshift(devVersion)
            latestVersions[name] = devVersion
          }
        }

        setVersions(versions)
        setSelectedVersion((selectedVersions) => ({
          ...latestVersions,
          ...selectedVersions,
        }))
      })
      .catch(logger.error)
  }, [])

  const mergedSelectedVersion = useMemo(() => {
    const merged = { ...selectedVersion }
    for (const lib of libraries.values()) {
      merged[lib.name] = lib.version.toString()
    }
    return merged
  }, [selectedVersion, libraries])

  const libraryNames = Array.from(libraries.values(), (l) => l.name)

  const toggleLibrary = (name: string, version: string) => {
    if (libraries.has(name)) {
      editor.removeLibrary(name)
      editor.commit().catch(logger.error)
    } else {
      if (!version) return
      let semver: SemVer
      try {
        semver = new SemVer(version)
      } catch {
        logger.error(`Invalid version for ${name}: ${version}`)
        return
      }
      editor
        .addLibrary({ name, version: semver })
        .then(() => editor.commit())
        .catch(logger.error)
    }
  }

  return (
    <div className="flex flex-col gap-1">
      {supportedLibraries.map((lib) => {
        const active = libraryNames.includes(lib.name)
        const libVersions = versions[lib.name]
        const loaded = libVersions !== undefined
        const disabled =
          !loaded || libVersions?.length === 0 || (lib.disabled ?? false)

        return (
          <div
            key={lib.name}
            role="button"
            tabIndex={0}
            aria-pressed={active}
            onClick={() => {
              if (disabled) return
              toggleLibrary(lib.name, mergedSelectedVersion[lib.name] ?? '')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                if (!disabled) {
                  toggleLibrary(lib.name, mergedSelectedVersion[lib.name] ?? '')
                }
              }
            }}
            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm transition-colors ${
              active
                ? 'border-(--color-primary) bg-(--color-primary) text-(--color-primary-fg)'
                : 'border-(--color-border) text-(--color-text-primary) hover:bg-(--color-bg-hover)'
            } ${
              disabled
                ? 'cursor-not-allowed opacity-50'
                : active
                  ? 'cursor-default'
                  : ''
            }`}
          >
            <span>{lib.name}</span>
            {libVersions ? (
              <Select
                value={mergedSelectedVersion[lib.name] ?? libVersions[0]}
                disabled={disabled}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                onChange={(e) => {
                  const name = lib.name
                  if (libraries.has(name)) {
                    editor
                      .addLibrary({ name, version: new SemVer(e.target.value) })
                      .catch(logger.error)
                  }
                  setSelectedVersion({
                    ...selectedVersion,
                    [name]: e.target.value,
                  })
                }}
                className="w-28 shrink-0 self-stretch cursor-pointer rounded-md border border-(--color-border) bg-(--color-surface) px-2 py-1 text-sm text-(--color-text-primary) outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1"
                options={libVersions.map((v) => ({
                  value: v.toString(),
                  label: v.toString(),
                }))}
              />
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
