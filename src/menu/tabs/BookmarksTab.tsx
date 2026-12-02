import { Trash2 } from 'lucide-react'
import type React from 'react'
import type { Bookmark } from 'versie'
import { useCreagenEditor } from '../../creagen-editor/CreagenContext'
import { useBookmarks } from '../../events/useEditorEvents'
import { logger } from '../../logs/logger'
import { IconButton } from '@ui/IconButton'
import type { ColumnDef } from '@ui/Table'
import { Table } from '@ui/Table'
import { dateString } from '../../util'

export const BookmarksTab = () => {
  const creagenEditor = useCreagenEditor()
  const bookmarks = useBookmarks()

  bookmarks.sort((a, b) => b.createdOn.getTime() - a.createdOn.getTime())

  const handleDeleteBookmark = (
    event: React.MouseEvent,
    bookmarkName: string,
  ) => {
    event.stopPropagation()
    creagenEditor.removeBookmark(bookmarkName).catch(logger.error)
  }

  const columns: ColumnDef<Bookmark>[] = [
    {
      header: 'Name',
      accessorKey: 'name',
    },
    {
      header: 'Created On',
      width: 140,
      cell: (bookmark) => (
        <span className="font-mono text-(--color-text-secondary)">
          {dateString(bookmark.createdOn)}
        </span>
      ),
    },
    {
      header: 'Commit',
      width: 80,
      sx: { textAlign: 'center' },
      cell: (bookmark) => (
        <span className="rounded-sm bg-(--color-bg-hover) px-1.5 py-0.5 font-mono text-(--color-text-secondary)">
          {bookmark.commit.toSub()}
        </span>
      ),
    },
    {
      header: '',
      width: 34,
      sx: { textAlign: 'center' },
      cell: (bookmark) => (
        <IconButton
          danger
          title="Delete bookmark"
          onClick={(event) => handleDeleteBookmark(event, bookmark.name)}
        >
          <Trash2 className="size-4" />
        </IconButton>
      ),
    },
  ]

  return (
    <>
      {bookmarks.length === 0 ? (
        <p className="p-1 text-sm text-(--color-text-secondary)">
          No bookmarks found
        </p>
      ) : (
        <Table
          columns={columns}
          data={bookmarks}
          getRowKey={(bookmark) => bookmark.commit.toHex() + bookmark.name}
          onRowClick={(bookmark) => {
            creagenEditor.checkoutBookmark(bookmark.name).catch(logger.error)
          }}
        />
      )}
    </>
  )
}
