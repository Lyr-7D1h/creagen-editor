import { KeybindHint } from '@ui/KeybindHint'
import { useCallback, useEffect, useState } from 'react'

interface KeyCaptureInputProps {
  value: string
  onCapture: (key: string) => void
  onCancel: () => void
}

export function KeyCaptureInput({
  value,
  onCapture,
  onCancel,
}: KeyCaptureInputProps) {
  const [capturedKey, setCapturedKey] = useState(value)
  const [isRecording, setIsRecording] = useState(true)

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      event.preventDefault()
      event.stopPropagation()

      const { key, ctrlKey, altKey, shiftKey, metaKey } = event

      if (key === 'Escape') {
        setIsRecording(false)
        onCancel()
        return
      }

      if (key === 'Delete' || key === 'Backspace') {
        setCapturedKey('')
        return
      }

      if (key === 'Enter' && !ctrlKey && !altKey && !shiftKey && !metaKey) {
        onCapture(capturedKey)
        setIsRecording(false)
        return
      }

      const parts: string[] = []
      if (ctrlKey) parts.push('ctrl')
      if (altKey) parts.push('alt')
      if (shiftKey) parts.push('shift')
      if (metaKey) parts.push('meta')

      const lowerKey = key.toLowerCase()
      if (
        !['control', 'alt', 'shift', 'meta', 'os'].includes(lowerKey) &&
        !parts.includes(lowerKey)
      ) {
        parts.push(lowerKey)
      }

      const keyString = parts.join('+')
      setCapturedKey(keyString)
    },
    [capturedKey, onCapture, onCancel],
  )

  useEffect(() => {
    if (isRecording) {
      document.addEventListener('keydown', handleKeyDown, true)
    } else {
      document.removeEventListener('keydown', handleKeyDown, true)
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [isRecording, handleKeyDown])

  if (isRecording) {
    return (
      <div className="flex items-center gap-2">
        <div className="min-w-30 rounded border border-(--color-primary) bg-(--color-primary) px-2 py-1 text-center text-(--color-primary-fg)">
          <KeybindHint keybind={capturedKey} emptyLabel="Press keys..." />
        </div>
        <span className="text-xs text-(--color-text-secondary)">
          Press Enter to save, Esc to cancel, Delete to remove
        </span>
      </div>
    )
  }

  return null
}
