import { ChevronDown, ChevronUp } from 'lucide-react'
import { IconButton } from '@ui/IconButton'

export function CollapseButton({
  collapsed,
  onCollapse,
}: {
  collapsed: boolean
  onCollapse: () => void
}) {
  return (
    <IconButton
      onClick={onCollapse}
      title={collapsed ? 'Expand' : 'Collapse'}
      className="ml-1"
    >
      {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
    </IconButton>
  )
}
