import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react'

type Color = 'default' | 'primary' | 'inherit'

interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'>,
    Pick<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel'> {
  title?: string
  danger?: boolean
  color?: Color
}

const colorClasses: Record<Color, string> = {
  default: 'text-(--color-text-secondary) hover:text-(--color-text-primary)',
  primary: 'text-(--color-primary) hover:text-(--color-primary)',
  inherit: 'text-inherit hover:text-inherit',
}

export function IconButton({
  title,
  danger = false,
  color = 'default',
  href,
  target,
  rel,
  className = '',
  ...props
}: IconButtonProps) {
  const classes = `inline-flex cursor-pointer items-center justify-center rounded-sm p-1 transition-colors hover:bg-(--color-bg-hover) focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${colorClasses[color]} ${
    danger ? 'hover:text-(--color-icon-error)' : ''
  } ${className}`

  if (href != null) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        title={title}
        className={classes}
        {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}
      />
    )
  }

  return <button type="button" title={title} className={classes} {...props} />
}
