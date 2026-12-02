import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'outlined'

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-(--color-primary) text-(--color-primary-fg) hover:bg-(--color-primary-hover)',
  outlined:
    'border border-(--color-border) text-(--color-text-primary) hover:bg-(--color-bg-hover)',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
      {...props}
    />
  )
}
