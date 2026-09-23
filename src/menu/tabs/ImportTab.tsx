import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Stack,
  Typography,
} from '@mui/material'
import { Download, Upload } from 'lucide-react'
import type React from 'react'
import { useRef, useState } from 'react'
import { useCreagenEditor } from '../../creagen-editor/CreagenContext'
import { logger } from '../../logs/logger'

export function ImportTab() {
  const creagenEditor = useCreagenEditor()
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [exportOptions, setExportOptions] = useState({
    commits: true,
    sketches: creagenEditor.storage.remote,
    // In remote mode blobs are stored on the server and can't be exported
    blobs: !creagenEditor.storage.remote,
    bookmarks: true,
  })
  const [message, setMessage] = useState<{
    type: 'success' | 'error' | 'info'
    text: string
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const nothingSelected =
    !exportOptions.commits && !exportOptions.blobs && !exportOptions.bookmarks

  const handleExport = () => {
    setIsExporting(true)
    setMessage(null)
    creagenEditor
      .export(exportOptions)
      .then((data) => {
        // Create a JSON blob with the exported data
        const blob = new Blob([JSON.stringify(data, null, 2)], {
          type: 'application/json',
        })

        // Create download link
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
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      })
  }

  return (
    <Box sx={{ padding: 2 }}>
      <Typography variant="h6" gutterBottom>
        Import/Export Data
      </Typography>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Choose what to include in the JSON export.
      </Typography>

      <Stack spacing={2}>
        <FormGroup row>
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={exportOptions.commits}
                onChange={(e) =>
                  setExportOptions((prev) => ({
                    ...prev,
                    commits: e.target.checked,
                  }))
                }
              />
            }
            label="Raw commit data"
          />
          {creagenEditor.storage.remote ? (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={exportOptions.sketches}
                  onChange={(e) =>
                    setExportOptions((prev) => ({
                      ...prev,
                      sketches: e.target.checked,
                    }))
                  }
                />
              }
              label="Sketches"
            />
          ) : (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={exportOptions.blobs}
                  onChange={(e) =>
                    setExportOptions((prev) => ({
                      ...prev,
                      blobs: e.target.checked,
                    }))
                  }
                />
              }
              label="Blobs and deltas"
            />
          )}
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={exportOptions.bookmarks}
                onChange={(e) =>
                  setExportOptions((prev) => ({
                    ...prev,
                    bookmarks: e.target.checked,
                  }))
                }
              />
            }
            label="Bookmarks"
          />
        </FormGroup>

        <Button
          variant="contained"
          startIcon={<Download />}
          onClick={handleExport}
          disabled={isExporting || isImporting || nothingSelected}
          fullWidth
        >
          {isExporting ? 'Exporting...' : 'Export Data'}
        </Button>

        {!creagenEditor.storage.remote && (
          <>
            <Button
              variant="outlined"
              startIcon={<Upload />}
              onClick={handleImportClick}
              disabled={isExporting || isImporting}
              fullWidth
            >
              {isImporting ? 'Importing...' : 'Import Data'}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleFileSelected}
            />
            <Box sx={{ mt: 2 }}>
              <Typography variant="caption" color="text.secondary">
                <strong>Note:</strong> Imported commits and blobs will be added
                to your existing data. Duplicate entries (with the same hash)
                will be skipped automatically.
              </Typography>
            </Box>
          </>
        )}

        {message && (
          <Alert severity={message.type} onClose={() => setMessage(null)}>
            {message.text}
          </Alert>
        )}
      </Stack>
    </Box>
  )
}
