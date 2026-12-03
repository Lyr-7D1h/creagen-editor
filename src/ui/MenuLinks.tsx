import { FileText, Bug, GitFork } from 'lucide-react'
import { IconButton } from '@ui/IconButton'
import { Tooltip } from '@ui/Tooltip'
import { DiscordIcon } from '../menu/DiscordIcon'

export function MenuLinks() {
  return (
    <div>
      <Tooltip content="Documentation" side="bottom">
        <IconButton
          aria-label="Documentation"
          href="https://creagen.dev/docs/"
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.25"
        >
          <FileText size={18} />
        </IconButton>
      </Tooltip>
      <Tooltip content="Join our discord" side="bottom">
        <IconButton
          aria-label="Join our discord"
          href="https://discord.gg/dJcSMZeU4M"
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.25"
        >
          <DiscordIcon className="size-[1.1rem]" />
        </IconButton>
      </Tooltip>
      <Tooltip content="Its open-source!" side="bottom">
        <IconButton
          aria-label="Its open-source!"
          href="https://github.com/Lyr-7D1h/creagen-editor"
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.25"
        >
          <GitFork size={18} />
        </IconButton>
      </Tooltip>
      <Tooltip content="Report a bug" side="bottom">
        <IconButton
          aria-label="Report a bug"
          href="https://github.com/Lyr-7D1h/creagen-editor/issues"
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.25"
        >
          <Bug size={18} />
        </IconButton>
      </Tooltip>
    </div>
  )
}
