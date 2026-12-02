import type { ButtonHTMLAttributes } from 'react'

interface BadgeProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
}

export function Badge({
  active = false,
  className = '',
  ...props
}: BadgeProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`cursor-pointer rounded-full px-2 py-0.5 text-xs transition-colors ${
        active
          ? 'bg-(--color-primary) text-(--color-primary-fg)'
          : 'bg-(--color-bg-hover) text-(--color-text-secondary) hover:bg-(--color-border)'
      } ${className}`}
      {...props}
    />
  )
}
