import { Button } from '@ui/Button'
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@ui/Dialog'
import { useWelcome } from '../events/useEditorEvents'
import { editorEvents } from '../events/events'
import { isMobile } from './isMobile'

export function WelcomeScreen() {
  const open = useWelcome()

  function handleClose() {
    editorEvents.emit('welcome', false)
  }

  const mobile = isMobile()
  return (
    <Dialog
      open={open}
      onClose={handleClose}
      className="top-[15vh]! max-w-150! translate-y-0!"
    >
      <DialogTitle>Welcome to Creagen Editor!</DialogTitle>
      <DialogContent>
        <p className="text-sm text-(--color-text-secondary)">
          This is a creative coding web editor with a focus on being minimal,
          customizable, fast and powerful. Its goal is to provide easy
          accessibility to make and share creative coding projects.
        </p>
        <h6 className="mt-4 text-base font-semibold text-(--color-text-primary)">
          Getting Started
        </h6>
        <div className="text-sm text-(--color-text-secondary)">
          {mobile ? (
            <ol>
              <li>
                To run the current code, tap the button in the top right corner.
              </li>
              <li>
                Open the <b>Menu</b> to view saved changes, settings, and other
                project options.
              </li>
            </ol>
          ) : (
            <ol>
              <li>Write Code</li>
              <li>
                Press <b>Control+Shift+Enter</b> to render code or{' '}
                <b>press the top right button</b>
              </li>
              <li>
                In the <b>Menu</b>{' '}
                <span className="text-[0.9rem] text-(--color-text-disabled)">
                  (Sideways arrow in the top left corner)
                </span>
                : Add dependencies, Manage sketch versions, Manage settings, Change keybindings and more
              </li>
            </ol>
          )}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Got it</Button>
      </DialogActions>
    </Dialog>
  )
}
