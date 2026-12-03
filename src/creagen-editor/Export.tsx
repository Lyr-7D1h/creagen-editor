import { Download, ChevronDown } from 'lucide-react'
import JSZip from 'jszip'
import { useState } from 'react'
import { IconButton } from '@ui/IconButton'
import { Spinner } from '@ui/Spinner'
import { Tooltip } from '@ui/Tooltip'
import {
  useActiveBookmark,
  useEditorEvent,
  useHead,
  useSettings,
} from '../events/useEditorEvents'
import { logger } from '../logs/logger'
import { useCreagenEditor } from './CreagenContext'
import { isMobile } from './isMobile'

export function Export({
  color = 'primary',
  size,
  className = '',
}: {
  color?: 'default' | 'primary' | 'inherit'
  size: string
  className?: string
}) {
  const optimizeExport = useSettings('actions.export_optimize')
  const analysisResult = useEditorEvent('sandbox:analysis-complete')
  const creagenEditor = useCreagenEditor()
  const head = useHead()
  const activeBookmark = useActiveBookmark()

  const [downloading, setDownloading] = useState<boolean>(false)
  const [selectedIndex, setSelectedIndex] = useState<number | 'all'>(0)
  const [expanded, setExpanded] = useState<boolean>(false)

  async function download() {
    if (downloading) return
    setDownloading(true)

    function triggerDownload(blob: Blob, filename: string) {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.setAttribute('download', filename)
      a.setAttribute('href', url)
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    }

    try {
      let index = selectedIndex
      const svgCount = analysisResult?.result.svgs.length ?? 0
      if (index === 'all' && svgCount <= 1) index = 0
      if (index === 'all') {
        const zip = new JSZip()

        for (let svgIndex = 0; svgIndex < svgCount; svgIndex += 1) {
          const blob = await creagenEditor.sandbox.svgExport(
            svgIndex,
            optimizeExport,
            head,
          )

          if (blob === null) {
            logger.error(`No svg found at index ${svgIndex}`)
            continue
          }

          zip.file(`${activeBookmark.name}-${svgIndex + 1}.svg`, blob)
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' })
        triggerDownload(zipBlob, `${activeBookmark.name}.zip`)

        return
      }

      const blob = await creagenEditor.sandbox.svgExport(
        index,
        optimizeExport,
        head,
      )

      if (blob === null) {
        logger.error('No svg found')
        return
      }

      triggerDownload(blob, `${activeBookmark.name}.svg`)
    } finally {
      setDownloading(false)
    }
  }

  if (analysisResult === null) return ''
  if (analysisResult.result.svgs.length === 0) return ''

  const hasMultipleSvgs = analysisResult.result.svgs.length > 1

  const actionButtonClass = `${
    isMobile() ? 'bg-(--color-surface) hover:bg-(--color-primary-fg)' : ''
  } ${className}`

  return (
    <div style={{ position: 'relative', fontSize: size }}>
      <Tooltip content="Download svg" side="bottom">
        <IconButton
          aria-label="Download svg"
          color={color}
          className={`${actionButtonClass} pr-0!`}
          onClick={() => {
            download().catch(logger.error)
          }}
        >
          {downloading ? <Spinner size={size} /> : <Download size={size} />}
        </IconButton>
      </Tooltip>

      {hasMultipleSvgs && (
        <>
          <Tooltip content="Select SVG" side="bottom">
            <IconButton
              aria-label="Select SVG"
              color="default"
              style={{
                transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
              }}
              className={`${actionButtonClass} ml-1! mt-1.25! p-0!`}
              onClick={() => setExpanded(!expanded)}
            >
              <ChevronDown size={size} />
            </IconButton>
          </Tooltip>

          {expanded && (
            <div className="absolute top-full right-0 z-10 min-w-30 max-h-55 overflow-y-auto rounded-md border border-(--color-border) bg-(--color-surface) py-2 shadow-lg">
              <button
                onClick={() => {
                  setSelectedIndex('all')
                  setExpanded(false)
                }}
                className={`block w-full px-2 py-1 text-left text-sm transition-colors hover:bg-(--color-bg-hover) ${
                  selectedIndex === 'all' ? 'bg-(--color-primary)/10' : ''
                }`}
              >
                All SVGs
              </button>

              {analysisResult.result.svgs.map((_, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setSelectedIndex(index)
                    setExpanded(false)
                  }}
                  className={`block w-full px-2 py-1 text-left text-sm transition-colors hover:bg-(--color-bg-hover) ${
                    selectedIndex === index ? 'bg-(--color-primary)/10' : ''
                  }`}
                >
                  SVG {index + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
