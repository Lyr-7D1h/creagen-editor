import { useMemo, useState } from 'react'
import { useCreagenEditor } from '../creagen-editor/CreagenContext'
import { useActiveBookmark, useIsDirty } from '../events/useEditorEvents'
import { logger } from '../logs/logger'
import { AddBookmarkButton } from './AddBookmarkButton'
import { TextInput } from './TextInput'

export function ActiveBookmark({ color }: { color?: string }) {
  const creagenEditor = useCreagenEditor()
  const activeBookmark = useActiveBookmark()
  const isDirty = useIsDirty(creagenEditor)
  const [isEditing, setIsEditing] = useState(false)
  const [isAddingBookmark, setIsAddingBookmark] = useState(false)
  const hasUsername = Boolean(activeBookmark.username)

  function onSave(value: string) {
    creagenEditor
      .renameBookmark(activeBookmark.name, value)
      .then(() => {
        setIsEditing(false)
      })
      .catch(logger.error)
  }

  const isUncommitted = activeBookmark.commit === null
  const uncommittedMarker = useMemo(
    () =>
      isDirty ? (
        <span className="text-(--color-text-disabled)">*</span>
      ) : null,
    [isDirty],
  )

  function handleAddBookmark() {
    if (creagenEditor.head && !isAddingBookmark) {
      setIsAddingBookmark(true)
      creagenEditor
        .addBookmark(
          creagenEditor.activeBookmark.name,
          creagenEditor.head.hash,
          new Date(),
        )
        .then(() => {
          setIsAddingBookmark(false)
        })
        .catch((error) => {
          logger.error(error)
          setIsAddingBookmark(false)
        })
    }
  }

  return (
    <div className="flex items-center">
      <span
        onClick={hasUsername ? undefined : () => setIsEditing(true)}
        className={`text-[0.95rem] whitespace-nowrap overflow-hidden pl-2 pr-1 ${
          isUncommitted ? 'opacity-70' : ''
        } ${
          hasUsername ? 'cursor-default' : 'cursor-pointer'
        } ${!hasUsername && !isEditing ? 'rounded hover:bg-(--color-bg-hover)' : ''}`}
        style={{
          color: color ?? 'var(--color-text-primary)',
        }}
      >
        {hasUsername && (
          <span className="text-(--color-text-disabled)">{activeBookmark.username}/</span>
        )}
        {isEditing ? (
          <TextInput
            onSave={onSave}
            onClose={() => setIsEditing(false)}
            initialValue={activeBookmark.name}
          />
        ) : activeBookmark.name.length > 30 ? (
          <>
            {activeBookmark.name.substring(0, 30)}
            {uncommittedMarker}
            ...
          </>
        ) : (
          <>
            {activeBookmark.name}
            {uncommittedMarker}
          </>
        )}
      </span>
      {isUncommitted && activeBookmark.commit !== null && !isEditing && (
        <AddBookmarkButton
          onClick={handleAddBookmark}
          disabled={isAddingBookmark}
        />
      )}
    </div>
  )
}
