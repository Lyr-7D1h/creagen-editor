import type { ErrorInfo, ReactNode } from 'react'
import React, { Component } from 'react'
import { logger } from '../logs/logger'
import { MenuLinks } from '@ui/MenuLinks'
import { Button } from '@ui/Button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
  errorInfo?: ErrorInfo
}

class ErrorBoundaryComponent extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error(error, errorInfo.componentStack, React.captureOwnerStack())
    this.setState({ errorInfo })
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen flex-col items-center justify-center bg-[#fcefee] p-4 text-center text-(--color-icon-error)">
          <h4 className="mb-4 text-2xl">Oops! Something went wrong.</h4>
          <p className="mb-4 text-base">
            An unexpected error has occurred. Please try again or report the
            bug.
          </p>
          <div className="mb-4 max-w-200 overflow-x-auto rounded bg-white p-2 text-left">
            <h6 className="text-base text-(--color-icon-error)">
              {this.state.error?.name}: {this.state.error?.message}
            </h6>
            <pre className="mt-2 break-all whitespace-pre-wrap">
              {this.state.error?.stack}
            </pre>
            {this.state.errorInfo && (
              <pre className="mt-4 break-all whitespace-pre-wrap">
                Component Stack:
                {this.state.errorInfo.componentStack}
              </pre>
            )}
          </div>
          <div className="mb-4 flex gap-4">
            <Button
              variant="primary"
              color="error"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
            <Button
              variant="outlined"
              color="error"
              onClick={() => {
                const { error, errorInfo } = this.state
                const body = `
**Error:** ${error?.name}: ${error?.message}
**Stack Trace:**
\`\`\`
${error?.stack}
\`\`\`
**Component Stack:**
\`\`\`
${errorInfo?.componentStack}
\`\`\`
`
                const url = `https://github.com/Lyr-7D1h/creagen-editor/issues/new?body=${encodeURIComponent(
                  body,
                )}&title=Bug Report from Error Page`
                window.open(url, '_blank')
              }}
            >
              Report Bug
            </Button>
          </div>
          <MenuLinks />
        </div>
      )
    }

    return this.props.children
  }
}

export const ErrorBoundary = ErrorBoundaryComponent
