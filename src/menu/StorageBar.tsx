import { useEffect, useState } from 'react'
import { roundToDec } from '../util'
import { logger } from '../logs/logger'
import { useCreagenEditor } from '../creagen-editor/CreagenContext'
import { editorEvents } from '../events/events'
import { LinearProgress } from '@ui/LinearProgress'

function LinearProgressWithLabelSetting({
  value,
  minLabel,
  maxLabel,
  current,
}: {
  value: number
  minLabel: string
  maxLabel: string
  current: number
}) {
  const [isHovered, setIsHovered] = useState(false)
  return (
    <div
      className="w-full"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative flex items-center">
        <div className="w-full flex-1">
          <LinearProgress value={value} className="h-6!" squared />
        </div>
        <span className="absolute left-2 text-sm text-(--color-text-secondary)">
          {minLabel}
        </span>
        <span className="absolute right-2 text-sm text-(--color-text-secondary)">
          {maxLabel}
        </span>
        <div className="absolute top-1/2 left-1/2 flex h-full min-w-8.75 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
          <span className="text-sm text-(--color-text-secondary)">
            {isHovered ? formatBytes(current) : `${value}%`}
          </span>
        </div>
      </div>
    </div>
  )
}

function formatBytes(bytes: number) {
  if (bytes >= 1e12) return `${roundToDec(bytes / 1e12, 3)}TB`
  if (bytes >= 1e9) return `${roundToDec(bytes / 1e9, 2)}GB`
  if (bytes >= 1e6) return `${roundToDec(bytes / 1e6, 0)}MB`
  if (bytes >= 1e3) return `${roundToDec(bytes / 1e3, 0)}KB`
  return `${bytes}B`
}

export function StorageBar() {
  const creagenEditor = useCreagenEditor()
  const [usageEstimation, setUsageEstimation] = useState<Storage | null>(null)
  useEffect(() => {
    function calculate() {
      creagenEditor.storage
        .estimateUsage()
        .then((storage) =>
          setUsageEstimation({
            current: storage.usage ?? 0,
            max: storage.quota ?? 1,
          }),
        )
        .catch(logger.error)
    }
    calculate()
    // recalculate usage on commit
    editorEvents.on('vcs:commit', calculate)
  }, [creagenEditor])

  return (
    <LinearProgressWithLabelSetting
      minLabel="0B"
      maxLabel={usageEstimation ? formatBytes(usageEstimation.max) : '0B'}
      value={roundToDec(
        usageEstimation
          ? (usageEstimation.current / usageEstimation.max) * 100
          : 0,
        3,
      )}
      current={usageEstimation?.current ?? 0}
    />
  )
}

type Storage = {
  current: number
  max: number
}
