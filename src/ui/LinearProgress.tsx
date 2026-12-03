interface LinearProgressProps {
  value: number
  className?: string
  squared?: boolean
}

export function LinearProgress({
  value,
  className = '',
  squared = false,
}: LinearProgressProps) {
  return (
    <div
      className={`h-1 w-full overflow-hidden ${squared ? 'rounded-sm' : 'rounded-full'} bg-(--color-bg-hover) ${className}`}
    >
      <div
        className={`h-full ${squared ? 'rounded-sm' : 'rounded-full'} bg-(--color-primary) transition-[width]`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}
