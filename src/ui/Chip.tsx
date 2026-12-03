import type { HTMLAttributes } from 'react'

interface ChipProps extends HTMLAttributes<HTMLDivElement> {
  active?: boolean
}

export function Chip({
  active = false,
  className = '',
  ...props
}: ChipProps) {
  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full text-xs transition-colors ${
        active
          ? 'bg-(--color-primary) text-(--color-primary-fg)'
          : 'bg-(--color-bg-hover) text-(--color-text-primary)'
      } ${className}`}
      {...props}
    />
  )
}
