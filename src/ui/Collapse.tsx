import type { ReactNode } from 'react'

interface CollapseProps {
  open: boolean
  children: ReactNode
}

export function Collapse({ open, children }: CollapseProps) {
  return (
    <div
      className={`grid transition-[grid-template-rows] duration-200 ease-in ${
        open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
      }`}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  )
}
