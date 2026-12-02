import type { InputHTMLAttributes } from 'react'

export function Input({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-md border border-(--color-border) bg-(--color-surface) px-2 py-1 text-sm text-(--color-text-primary) transition-colors focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 outline-none disabled:opacity-50 ${className}`}
      {...props}
    />
  )
}
