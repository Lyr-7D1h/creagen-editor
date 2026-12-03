import { Stack } from '@ui/Stack'
import { useEffect, useState } from 'react'
import { editorEvents } from '../events/events'
import { StatRow } from './MonitorStatRow'

export function MonitorCoordinatesSection() {
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    return editorEvents.on('sandbox:mouse-move', setCoords)
  }, [])

  return (
    <Stack
      spacing={0.5}
      className="border-b border-(--color-border) px-3 py-2"
    >
      <StatRow label="x:" value={coords !== null ? String(coords.x) : '—'} />
      <StatRow label="y:" value={coords !== null ? String(coords.y) : '—'} />
    </Stack>
  )
}
