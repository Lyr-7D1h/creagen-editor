import { Button } from '@ui/Button'
import { Dialog, DialogActions, DialogContent, DialogTitle } from '@ui/Dialog'

interface AccountModalProps {
  open: boolean
  onClose: () => void
  username: string
  onLogout: () => void
}

export function AccountModal({
  open,
  onClose,
  username,
  onLogout,
}: AccountModalProps) {
  function handleLogout() {
    onLogout()
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Account</DialogTitle>
      <DialogContent>
        <div className="flex flex-col items-center gap-3 py-4">
          <p className="text-xl font-medium text-(--color-text-primary)">
            {username}
          </p>
        </div>
        <div className="mb-4 border-t border-(--color-border)" />
      </DialogContent>
      <DialogActions>
        <Button variant="text" size="sm" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="outlined"
          color="error"
          size="sm"
          onClick={handleLogout}
        >
          Log out
        </Button>
      </DialogActions>
    </Dialog>
  )
}
