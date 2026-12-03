import type { CSSProperties, ReactNode } from 'react'

interface StackProps {
  direction?: 'row' | 'column'
  spacing?: number
  className?: string
  style?: CSSProperties
  children: ReactNode
}

export function Stack({
  direction = 'column',
  spacing = 0,
  className = '',
  style,
  children,
}: StackProps) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: direction,
        gap: spacing * 8,
        ...style,
      }}
    >
      {children}
    </div>
  )
}
