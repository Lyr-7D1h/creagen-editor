import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'outlined' | 'text'
type Color = 'primary' | 'inherit' | 'error'
type Size = 'xs' | 'sm' | 'md'

const variantClasses: Record<Variant, Record<Color, string>> = {
  primary: {
    primary:
      'bg-(--color-primary) text-(--color-primary-fg) hover:bg-(--color-primary-hover)',
    inherit:
      'bg-(--color-text-primary) text-(--color-surface) hover:opacity-90',
    error:
      'bg-(--color-icon-error) text-(--color-primary-fg) hover:bg-(--color-bg-error-hover)',
  },
  outlined: {
    primary:
      'border border-(--color-border) text-(--color-text-primary) hover:bg-(--color-bg-hover)',
    inherit:
      'border border-(--color-border) text-(--color-text-primary) hover:bg-(--color-bg-hover)',
    error:
      'border border-(--color-icon-error) text-(--color-icon-error) hover:bg-(--color-bg-error)',
  },
  text: {
    primary: 'text-(--color-primary) hover:bg-(--color-bg-hover)',
    inherit: 'text-(--color-text-primary) hover:bg-(--color-bg-hover)',
    error: 'text-(--color-icon-error) hover:bg-(--color-bg-error)',
  },
}

const sizeClasses: Record<Size, string> = {
  xs: 'gap-1 px-1 py-0.5 text-[0.7rem] [&_svg]:size-3.5',
  sm: 'gap-1 px-2 py-1 text-xs [&_svg]:size-3.5',
  md: 'gap-2 px-3 py-2 text-sm [&_svg]:size-4',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  color?: Color
  size?: Size
  startIcon?: ReactNode
}

export function Button({
  variant = 'primary',
  color = 'primary',
  size = 'md',
  startIcon,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center rounded-md font-medium transition-colors focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant][color]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {startIcon && (
        <span className="-ml-1 flex shrink-0 items-center">{startIcon}</span>
      )}
      {children}
    </button>
  )
}
