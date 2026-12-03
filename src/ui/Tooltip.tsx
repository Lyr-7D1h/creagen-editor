import * as PopoverPrimitive from '@radix-ui/react-popover'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { useEffect, useState, type ReactNode } from 'react'

type Side = 'top' | 'right' | 'bottom' | 'left'

interface TooltipProps {
  content: ReactNode
  children: ReactNode
  side?: Side
  className?: string
}

const CONTENT_CLASS =
  'z-120 max-w-75 rounded-md border border-(--color-border) bg-(--color-surface) px-2 py-1.5 text-xs text-(--color-text-primary) shadow-lg'

function isCoarsePointer(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(pointer: coarse)').matches
}

export function Tooltip({
  content,
  children,
  side = 'right',
  className = '',
}: TooltipProps) {
  const [isTouch, setIsTouch] = useState(isCoarsePointer)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const onMatch = () => setIsTouch(mq.matches)
    mq.addEventListener('change', onMatch)
    return () => mq.removeEventListener('change', onMatch)
  }, [])

  if (!content) return <>{children}</>

  // On touch devices there's no hover, so render a tap-to-toggle popover
  // instead of a hover-only tooltip.
  if (isTouch) {
    return (
      <PopoverPrimitive.Root>
        <PopoverPrimitive.Trigger asChild>{children}</PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            side={side}
            sideOffset={6}
            align="start"
            className={`${CONTENT_CLASS} ${className}`}
          >
            {content}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    )
  }

  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className={`${CONTENT_CLASS} ${className}`}
        >
          {content}
          <TooltipPrimitive.Arrow className="fill-(--color-surface)" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
