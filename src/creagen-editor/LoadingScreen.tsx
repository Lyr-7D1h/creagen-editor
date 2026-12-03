import { Messages } from '../logs/Messages'

export function LoadingScreen() {
  return (
    <div className="flex h-screen items-center justify-center bg-(--color-surface)">
      <img src="/loading.webp" alt="Loading" />
      <Messages />
    </div>
  )
}