export function StatRow({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color?: string
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-mono text-xs text-(--color-text-secondary)">
        {label}
      </span>
      <span className={`font-mono text-xs font-bold ${color ?? 'text-(--color-text-primary)'}`}>
        {value}
      </span>
    </div>
  )
}
