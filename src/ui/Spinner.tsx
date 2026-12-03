interface SpinnerProps {
  size?: number | string
  className?: string
}

export function Spinner({ size = 40, className = '' }: SpinnerProps) {
  const numericSize = Number.parseInt(String(size), 10) || 40
  return (
    <div
      role="status"
      className={`animate-spin rounded-full border-(--color-border) border-t-(--color-primary) ${className}`}
      style={{
        width: size,
        height: size,
        borderWidth: Math.max(3, numericSize / 10),
      }}
    />
  )
}
