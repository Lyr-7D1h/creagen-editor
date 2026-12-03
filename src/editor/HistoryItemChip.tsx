import { Plus, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import type { ComponentProps } from 'react'
import type { HistoryItem } from 'versie'
import type { Bookmark } from 'versie'
import type { CommitMetadata } from '../creagen-editor/CommitMetadata'
import { useCreagenEditor } from '../creagen-editor/CreagenContext'
import type { ActiveBookmark } from '../creagen-editor/CreagenEditor'
import { logger } from '../logs/logger'
import { Chip } from '@ui/Chip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@ui/DropdownMenu'
import { IconButton } from '@ui/IconButton'
import { AddBookmarkButton } from './AddBookmarkButton'
import { CommitTooltip } from './CommitTooltip'
import { TextInput } from './TextInput'

interface BookmarkMenuProps {
  bookmarks: Bookmark[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onBookmarkSelect: (bookmarkName: string) => void
  onCreateBookmark: () => void
  trigger: React.ReactElement
}

function BookmarkMenu({
  bookmarks,
  open,
  onOpenChange,
  onBookmarkSelect,
  onCreateBookmark,
  trigger,
}: BookmarkMenuProps) {
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="max-h-50 min-w-30 overflow-y-auto">
        {bookmarks.map((bookmark) => (
          <DropdownMenuItem
            key={bookmark.name}
            onClick={() => onBookmarkSelect(bookmark.name)}
            className="px-2 py-1 text-xs"
          >
            {bookmark.name}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={onCreateBookmark}
          className="px-2 py-1 text-xs"
        >
          <Plus size={12} />
          New bookmark
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Must forward props to IconButton: when used as a Radix
// DropdownMenuTrigger child (asChild), Radix injects the open/close
// pointer handlers and anchor ref through props. There must be no own
// onClick either, or the click would double-toggle and cancel out.
function CollapsibleButton({
  open,
  ...props
}: { open: boolean } & ComponentProps<typeof IconButton>) {
  return (
    <IconButton
      {...props}
      title={open ? 'Collapse' : 'Expand'}
      className="size-4! m-0! p-0! text-inherit! hover:bg-[darkgray]!"
    >
      <ChevronRight
        style={{
          fontSize: 12,
          transform: open ? 'rotate(270deg)' : 'rotate(90deg)',
          transition: 'transform 0.3s',
        }}
      />
    </IconButton>
  )
}

export function HistoryItemChip({
  item,
  fullscreen,
  activeBookmark,
  active,
}: {
  item: HistoryItem<CommitMetadata>
  fullscreen: boolean
  activeBookmark: ActiveBookmark
  active: boolean
}) {
  const creagenEditor = useCreagenEditor()

  const [collapsed, setCollapsed] = useState(false)
  // if string it is editing
  const [isEditing, setIsEditing] = useState<string | null>(null)

  const { commit } = item
  let { bookmarks } = item
  bookmarks = bookmarks.filter((b) => b.name !== activeBookmark.name)

  const label = (
    <CommitTooltip historyItem={item}>
      <span
        className={`text-xs leading-1.2 ${
          isEditing == null && !active
            ? 'cursor-pointer hover:text-(--color-primary) hover:underline'
            : ''
        }`}
        onClick={() => {
          if (isEditing === null) {
            creagenEditor
              .setBookmarkCommit(creagenEditor.activeBookmark.name, commit.hash)
              .catch(logger.error)
          }
        }}
      >
        {isEditing !== null ? (
          <TextInput
            onClose={() => setIsEditing(null)}
            onSave={(name) => {
              creagenEditor
                .addBookmark(name, commit.hash, new Date())
                .then(() => {
                  setIsEditing(null)
                })
                .catch(logger.error)
            }}
            initialValue={isEditing}
          />
        ) : bookmarks.length > 0 ? (
          bookmarks[0]!.name
        ) : (
          commit.toSub()
        )}
      </span>
    </CommitTooltip>
  )

  const actions =
    isEditing !== null ? (
      <></>
    ) : bookmarks.length > 0 ? (
      <BookmarkMenu
        bookmarks={bookmarks}
        open={collapsed}
        onOpenChange={setCollapsed}
        onBookmarkSelect={(bookmarkName) => {
          creagenEditor.checkoutBookmark(bookmarkName).catch(logger.error)
          setCollapsed(false)
        }}
        onCreateBookmark={() => {
          setCollapsed(false)
          // Small delay to ensure menu closes before starting edit mode
          setTimeout(() => {
            setIsEditing('')
          }, 10)
        }}
        trigger={<CollapsibleButton open={collapsed} />}
      />
    ) : (
      <AddBookmarkButton onClick={() => setIsEditing('')} />
    )

  if (active || bookmarks.length > 0) {
    return (
      <Chip
        active={active}
        className={`h-full ${fullscreen ? 'rounded-none!' : ''} ${
          active ? '' : 'bg-(--color-bg-hover)'
        }`}
      >
        <span className="flex items-center gap-1 pl-1.5 pr-0.5">{label}</span>
        <span className="flex items-center">{actions}</span>
      </Chip>
    )
  }

  return (
    <div
      className="flex h-full items-center gap-0.5 text-xs"
      style={{ color: fullscreen ? '#ddd' : 'grey' }}
    >
      {label}
      {actions}
    </div>
  )
}
