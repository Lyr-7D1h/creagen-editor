import { Plus } from 'lucide-react'
import { IconButton } from '@ui/IconButton'
import { Tooltip } from '@ui/Tooltip'

export function AddBookmarkButton({
  onClick,
  disabled,
}: {
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <Tooltip content="Add bookmark" side="bottom">
      <IconButton
        onClick={onClick}
        disabled={disabled}
        aria-label="Add bookmark"
        className="-ml-0.5! size-4! p-0! text-inherit! hover:bg-[darkgray]!"
      >
        <Plus size={12} />
      </IconButton>
    </Tooltip>
  )
}
