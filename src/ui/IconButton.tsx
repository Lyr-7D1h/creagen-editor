import type { ButtonHTMLAttributes } from 'react'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  title: string
  danger?: boolean
}

export function IconButton({
  title,
  danger = false,
  className = '',
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      title={title}
      className={`inline-flex cursor-pointer items-center justify-center rounded-sm p-1 text-(--color-text-secondary) transition-colors hover:bg-(--color-bg-hover) focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${
        danger
          ? 'hover:text-(--color-icon-error)'
          : 'hover:text-(--color-text-primary)'
      } ${className}`}
      {...props}
    />
  )
}
