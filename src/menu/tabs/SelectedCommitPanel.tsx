import { Button } from '@ui/Button'
import { useState } from 'react'
import type { Commit, CommitHash } from 'versie'
import type { CommitMetadata } from '../../creagen-editor/CommitMetadata'
import { useCreagenEditor } from '../../creagen-editor/CreagenContext'
import type { ActiveBookmark } from '../../creagen-editor/CreagenEditor'
import { logger } from '../../logs/logger'

interface SelectedCommitPanelProps {
  selectedCommit: Commit<CommitMetadata>
  onFocusCommit: (hash: string) => void
}

export function SelectedCommitPanel({
  selectedCommit,
  onFocusCommit,
}: SelectedCommitPanelProps) {
  const creagenEditor = useCreagenEditor()
  const [checkoutMenuOpen, setCheckoutMenuOpen] = useState(false)

  const handleCheckout = async (commit: CommitHash) => {
    try {
      await creagenEditor.checkoutCommitHeadless(commit)
      logger.info('Successfully checked out commit', {
        hash: commit.toHex(),
      })
      onFocusCommit(commit.toHex())
    } catch (e) {
      logger.error(`Failed to checkout ${commit.toSub()}: `, e)
    }
  }

  const handleSetActiveBookmarkCommit = async (commit: CommitHash) => {
    try {
      const bookmark = await creagenEditor.setBookmarkCommit(
        creagenEditor.activeBookmark.name,
        commit,
      )
      logger.info('Successfully checked out bookmark', {
        bookmark: bookmark.name,
      })
      onFocusCommit(commit.toHex())
    } catch (e) {
      logger.error('Failed to checkout bookmark', e)
    }
  }

  const handleCheckoutCommitAsBookmark = async (
    commit: Commit<CommitMetadata>,
    bookmarkName: string,
  ) => {
    try {
      await creagenEditor.setBookmarkCommit(bookmarkName, commit.hash)
      await creagenEditor.checkoutBookmark(bookmarkName)
      logger.info('Successfully checked out commit as bookmark', {
        hash: commit.hash.toHex(),
        bookmark: bookmarkName,
      })
      onFocusCommit(commit.hash.toHex())
    } catch (e) {
      logger.error(e)
    }
    setCheckoutMenuOpen(false)
  }

  const isCurrentCommit =
    creagenEditor.head?.hash.toHex() === selectedCommit.hash.toHex()

  const commitBookmarks: (ActiveBookmark & { active?: boolean })[] = [
    ...(creagenEditor.bookmarkLookup(selectedCommit.hash) ?? []),
    ...(creagenEditor.activeBookmark.commit
      ? [{ ...creagenEditor.activeBookmark, active: true as const }]
      : []),
  ]

  const checkoutBookmark = (
    bookmark: ActiveBookmark & { active?: boolean },
  ) => {
    setCheckoutMenuOpen(false)
    if (bookmark.active) {
      handleSetActiveBookmarkCommit(selectedCommit.hash).catch(console.error)
    } else {
      handleCheckoutCommitAsBookmark(selectedCommit, bookmark.name).catch(
        console.error,
      )
    }
  }

  const renderCheckoutBookmarkButton =
    commitBookmarks.length === 0 ? null : commitBookmarks.length === 1 ? (
      <Button
        variant="outlined"
        size="sm"
        onClick={() => checkoutBookmark(commitBookmarks[0]!)}
      >
        Checkout as {commitBookmarks[0]!.name}
      </Button>
    ) : (
      <div className="relative">
        <Button
          variant="outlined"
          size="sm"
          onClick={() => setCheckoutMenuOpen((open) => !open)}
          disabled={isCurrentCommit}
          aria-haspopup="menu"
          aria-expanded={checkoutMenuOpen}
        >
          Checkout as...
        </Button>
        {checkoutMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setCheckoutMenuOpen(false)}
            />
            <div className="absolute right-0 z-20 mt-1 min-w-40 rounded-md border border-(--color-border) bg-(--color-surface) p-1 shadow-lg">
              {commitBookmarks.map((bookmark) => (
                <button
                  key={bookmark.name}
                  onClick={() => checkoutBookmark(bookmark)}
                  className="block w-full cursor-pointer rounded-sm px-2 py-1 text-left text-sm text-(--color-text-primary) hover:bg-(--color-bg-hover)"
                >
                  {bookmark.name} {bookmark.active ? '(active)' : ''}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    )

  return (
    <div className="mt-2 rounded-md border border-(--color-border) bg-(--color-surface) p-2">
      <div className="mb-1 flex items-center justify-between">
        <h6 className="text-sm font-semibold text-(--color-text-primary)">
          Selected Commit
        </h6>
        <div className="flex gap-1">
          {renderCheckoutBookmarkButton}
          <Button
            size="sm"
            onClick={() => void handleCheckout(selectedCommit.hash)}
            disabled={isCurrentCommit}
          >
            {isCurrentCommit ? 'Current' : 'Checkout'}
          </Button>
        </div>
      </div>

      <p className="text-sm text-(--color-text-secondary)">
        <strong className="text-(--color-text-primary)">Hash:</strong>{' '}
        <span className="font-mono">{selectedCommit.hash.toHex()}</span>
      </p>
      <p className="text-sm text-(--color-text-secondary)">
        <strong className="text-(--color-text-primary)">Blob Hash:</strong>{' '}
        <span className="font-mono">{selectedCommit.blob.toHex()}</span>
      </p>
      <p className="text-sm text-(--color-text-secondary)">
        <strong className="text-(--color-text-primary)">Author:</strong>{' '}
        {selectedCommit.metadata.author ?? 'local'}
      </p>
      <p className="text-sm text-(--color-text-secondary)">
        <strong className="text-(--color-text-primary)">Created:</strong>{' '}
        {selectedCommit.createdOn.toLocaleString()}
      </p>
      <p className="text-sm text-(--color-text-secondary)">
        <strong className="text-(--color-text-primary)">Editor Version:</strong>{' '}
        {selectedCommit.metadata.editorVersion.toString()}
      </p>
      <p className="text-sm text-(--color-text-secondary)">
        <strong className="text-(--color-text-primary)">Libraries:</strong>{' '}
        {selectedCommit.metadata.libraries.map((l) => l.name).join(', ') ||
          'None'}
      </p>
      {selectedCommit.parent && (
        <p className="text-sm text-(--color-text-secondary)">
          <strong className="text-(--color-text-primary)">Parent:</strong>{' '}
          <span className="font-mono">{selectedCommit.parent.toHex()}</span>
        </p>
      )}
      {(() => {
        const bookmarksForCommit = creagenEditor.bookmarkLookup(
          selectedCommit.hash,
        )
        if (bookmarksForCommit && bookmarksForCommit.length > 0) {
          return (
            <p className="text-sm text-(--color-text-secondary)">
              <strong className="text-(--color-text-primary)">
                Bookmarks:
              </strong>{' '}
              {bookmarksForCommit.map((b) => b.name).join(', ')}
            </p>
          )
        }
        return null
      })()}
    </div>
  )
}
