import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import type { ComponentType, ReactNode } from 'react'

export type AlertSeverity = 'success' | 'error' | 'info' | 'warning'

const styles: Record<
  AlertSeverity,
  { Icon: ComponentType<{ className?: string }>; container: string }
> = {
  success: {
    Icon: CheckCircle2,
    container: 'bg-(--color-bg-success) text-(--color-icon-success)',
  },
  error: {
    Icon: AlertTriangle,
    container: 'bg-(--color-bg-error) text-(--color-icon-error)',
  },
  info: {
    Icon: Info,
    container: 'bg-(--color-bg-hover) text-(--color-icon-info)',
  },
  warning: {
    Icon: AlertTriangle,
    container: 'bg-(--color-bg-warn) text-(--color-icon-warn)',
  },
}

interface AlertProps {
  severity: AlertSeverity
  onClose?: () => void
  className?: string
  children: ReactNode
}

export function Alert({
  severity,
  onClose,
  className = '',
  children,
}: AlertProps) {
  const { Icon, container } = styles[severity]
  return (
    <div
      className={`flex items-start gap-2 rounded-md border border-current px-3 py-2 text-sm ${container} ${className}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="flex-1 self-center text-(--color-text-primary)">
        {children}
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="cursor-pointer shrink-0 rounded-sm p-0.5 text-current transition-colors hover:bg-(--color-bg-hover) focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 outline-none"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
