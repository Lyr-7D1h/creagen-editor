import type React from 'react'
import type { HistoryItem } from 'versie'
import type { CommitMetadata } from '../creagen-editor/CommitMetadata'
import { dateString, timeAgoString } from '../util'
import { Tooltip } from '@ui/Tooltip'

export function CommitTooltip({
  historyItem,
  children,
}: {
  historyItem: HistoryItem<CommitMetadata>
  children: React.ReactElement
}) {
  const { commit, bookmarks } = historyItem

  const tooltip = (
    <div className="wrap-anywhere" style={{ lineHeight: 1.5, position: 'relative' }}>
      <p className="text-right text-sm text-(--color-text-disabled)">
        {timeAgoString(commit.createdOn)} ({dateString(commit.createdOn)})
      </p>
      {bookmarks.length > 0 && (
        <p className="text-sm">
          <strong>Bookmarks:</strong>{' '}
          {bookmarks.map((bm) => bm.name).join(', ')}
        </p>
      )}
      <p className="text-sm">
        <strong>Author:</strong> {commit.metadata.author ?? 'local'}
      </p>
      <p className="text-sm">
        <strong>Editor Version:</strong>{' '}
        {commit.metadata.editorVersion.toString()}
      </p>
      {commit.metadata.libraries.length > 0 && (
        <p className="text-sm">
          <strong>Libraries:</strong>{' '}
          {commit.metadata.libraries
            .map((l) => `${l.name}@${l.version.toString()}`)
            .join(', ')}
        </p>
      )}
      <p className="mt-2 font-mono text-sm">
        <em>{commit.toHex()}</em>
      </p>
    </div>
  )

  return <Tooltip content={tooltip} side="bottom" className="max-w-125!">{children}</Tooltip>
}
