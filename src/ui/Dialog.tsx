import * as DialogPrimitive from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'

interface DialogProps {
  open: boolean
  onClose: () => void
  className?: string
  children: ReactNode
}

export function Dialog({ open, onClose, className = '', children }: DialogProps) {
  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" />
        <DialogPrimitive.Content className={`fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-111 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-(--color-surface) shadow-2xl outline-none ${className}`}>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export function DialogTitle({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <DialogPrimitive.Title
      className={`px-6 pt-4 pb-0 text-xl font-medium text-(--color-text-primary) ${className}`}
    >
      {children}
    </DialogPrimitive.Title>
  )
}

export function DialogContent({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return <div className={`px-6 pt-5 pb-5 ${className}`}>{children}</div>
}

export function DialogActions({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={`flex items-center justify-end gap-2 px-6 pt-2 pb-6 ${className}`}
    >
      {children}
    </div>
  )
}
