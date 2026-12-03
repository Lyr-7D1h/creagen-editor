import { X } from 'lucide-react'
import { IconButton } from '@ui/IconButton'

export function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <IconButton onClick={onClose} title="Close">
      <X size={16} />
    </IconButton>
  )
}
