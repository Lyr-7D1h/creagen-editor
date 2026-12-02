import { Download, Upload } from 'lucide-react'
import type React from 'react'
import { useRef, useState } from 'react'
import { useCreagenEditor } from '../../creagen-editor/CreagenContext'
import { logger } from '../../logs/logger'
import { Alert, type AlertSeverity } from '@ui/Alert'
import { Button } from '@ui/Button'
import { Checkbox } from '@ui/Checkbox'

type ExportOptions = {
  commits: boolean
  sketches: boolean
  blobs: boolean
  bookmarks: boolean
}

export function ImportTab() {
  const creagenEditor = useCreagenEditor()
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    commits: true,
    sketches: creagenEditor.storage.remote,
    // In remote mode blobs are stored on the server and can't be exported
    blobs: !creagenEditor.storage.remote,
    bookmarks: true,
  })
  const [message, setMessage] = useState<{
    type: AlertSeverity
    text: string
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const nothingSelected =
    !exportOptions.commits && !exportOptions.blobs && !exportOptions.bookmarks

  const toggleOption = (key: keyof ExportOptions) => (checked: boolean) =>
    setExportOptions((prev) => ({ ...prev, [key]: checked }))

  const handleExport = () => {
    setIsExporting(true)
    setMessage(null)
    creagenEditor
      .export(exportOptions)
      .then((data) => {
        const blob = new Blob([JSON.stringify(data, null, 2)], {
          type: 'application/json',
        })

        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `creagen-export-${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)

        setMessage({
          type: 'success',
          text: `Exported ${data.commits?.length ?? 0} commits, ${data.sketches?.length ?? 0} sketches and ${data.blobs?.length ?? 0} blobs and deltas and ${data.bookmarks?.length ?? 0} bookmarks`,
        })
      })
      .catch((error) => {
        logger.error('Export failed:', error)
        setMessage({
          type: 'error',
          text: `Export failed: ${error instanceof Error ? error.message : String(error)}`,
        })
      })
      .finally(() => {
        setIsExporting(false)
      })
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsImporting(true)
    setMessage(null)

    file
      .text()
      .then(async (text) => {
        const data = JSON.parse(text) as unknown

        await creagenEditor.import(data)
      })
      .then(() => {
        setMessage({
          type: 'success',
          text: 'Successfully imported data',
        })
      })
      .catch((error) => {
        logger.error('Import failed:', error)
        setMessage({
          type: 'error',
          text: `Import failed: ${error instanceof Error ? error.message : String(error)}`,
        })
      })
      .finally(() => {
        setIsImporting(false)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      })
  }

  const buttonDisabled = isExporting || isImporting

  return (
    <div className="space-y-2">
      <h6 className="text-base font-medium text-(--color-text-primary)">
        Import/Export Data
      </h6>
      <p className="text-sm text-(--color-text-secondary)">
        Choose what to include in the JSON export.
      </p>

      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <Checkbox
          checked={exportOptions.commits}
          onChange={toggleOption('commits')}
          label="Raw commit data"
        />
        {creagenEditor.storage.remote ? (
          <Checkbox
            checked={exportOptions.sketches}
            onChange={toggleOption('sketches')}
            label="Sketches"
          />
        ) : (
          <Checkbox
            checked={exportOptions.blobs}
            onChange={toggleOption('blobs')}
            label="Blobs and deltas"
          />
        )}
        <Checkbox
          checked={exportOptions.bookmarks}
          onChange={toggleOption('bookmarks')}
          label="Bookmarks"
        />
      </div>

      <Button
        onClick={handleExport}
        disabled={buttonDisabled || nothingSelected}
        className="w-full"
      >
        <Download className="size-4" />
        {isExporting ? 'Exporting...' : 'Export Data'}
      </Button>

      {!creagenEditor.storage.remote && (
        <>
          <Button
            variant="outlined"
            onClick={handleImportClick}
            disabled={buttonDisabled}
            className="w-full"
          >
            <Upload className="size-4" />
            {isImporting ? 'Importing...' : 'Import Data'}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileSelected}
          />
          <p className="text-xs text-(--color-text-secondary)">
            <strong>Note:</strong> Imported commits and blobs will be added to
            your existing data. Duplicate entries (with the same hash) will be
            skipped automatically.
          </p>
        </>
      )}

      {message && (
        <Alert severity={message.type} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}
    </div>
  )
}
