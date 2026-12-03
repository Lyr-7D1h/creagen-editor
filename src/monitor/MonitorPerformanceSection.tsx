import { ChevronUp, ChevronDown } from 'lucide-react'
import { Collapse } from '@ui/Collapse'
import { IconButton } from '@ui/IconButton'
import { Stack } from '@ui/Stack'
import { useEffect, useState } from 'react'
import { useCreagenEditor } from '../creagen-editor/CreagenContext'
import { StatRow } from './MonitorStatRow'

interface PerformanceStats {
  averageFPS: number
  averageFrameTime: number
  maxFrameTime: number
  minFrameTime: number
}

export function MonitorPerformanceSection() {
  const creagenEditor = useCreagenEditor()

  const [isExpanded, setIsExpanded] = useState(true)
  const [stats, setStats] = useState<PerformanceStats>({
    averageFPS: 0,
    averageFrameTime: 0,
    maxFrameTime: 0,
    minFrameTime: 0,
  })

  useEffect(() => {
    const id = setInterval(() => {
      const s = creagenEditor.resourceMonitor.getStats()
      setStats({
        averageFPS: s.averageFPS,
        averageFrameTime: s.averageFrameTime,
        maxFrameTime: s.maxFrameTime,
        minFrameTime: s.minFrameTime,
      })
    }, 500)

    return () => clearInterval(id)
  }, [creagenEditor.resourceMonitor])

  const fpsColor =
    stats.averageFPS > 55
      ? 'text-(--color-icon-success)'
      : stats.averageFPS > 30
        ? 'text-(--color-icon-warn)'
        : 'text-(--color-icon-error)'

  const maxColor =
    stats.maxFrameTime < 20
      ? 'text-(--color-icon-success)'
      : stats.maxFrameTime < 50
        ? 'text-(--color-icon-warn)'
        : 'text-(--color-icon-error)'

  return (
    <>
      <div
        className={`flex cursor-pointer items-center justify-between border-b px-3 py-1 select-none ${
          isExpanded ? 'border-(--color-border)' : 'border-transparent'
        } hover:bg-(--color-bg-hover)`}
        // Clicks bubble from the chevron button above.
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {isExpanded ? (
          <span className="text-xs font-bold font-mono text-(--color-text-primary)">
            Performance
          </span>
        ) : (
          <span className="flex items-center gap-2 font-mono text-xs text-(--color-text-secondary)">
            FPS:
            <span className={`font-bold ${fpsColor}`}>
              {stats.averageFPS.toFixed(1)}
            </span>
          </span>
        )}
        <IconButton
          title={isExpanded ? 'Collapse' : 'Expand'}
          className="size-5! p-0!"
        >
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </IconButton>
      </div>
      <Collapse open={isExpanded}>
        <Stack
          spacing={0.5}
          className="px-3 py-2 font-mono text-xs"
        >
          <StatRow
            label="FPS:"
            value={stats.averageFPS.toFixed(1)}
            color={fpsColor}
          />
          <StatRow
            label="Avg Frame:"
            value={`${stats.averageFrameTime.toFixed(1)}ms`}
          />
          <StatRow
            label="Min:"
            value={`${stats.minFrameTime.toFixed(1)}ms`}
            color="text-(--color-icon-success)"
          />
          <StatRow
            label="Max:"
            value={`${stats.maxFrameTime.toFixed(1)}ms`}
            color={maxColor}
          />
        </Stack>
      </Collapse>
    </>
  )
}
