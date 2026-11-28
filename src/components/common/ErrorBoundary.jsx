import { Component } from 'react'
import { sanitizeErrorMessage } from '../../utils/errorHandler'

/**
 * React Error Boundary for isolating component-level runtime failures.
 * User-friendly: never exposes technical stack traces or code errors to the user.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', this.props.name || 'Boundary', error, errorInfo)
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      const safeMessage = sanitizeErrorMessage(
        this.state.error,
        'Please refresh the page or try again in a few moments.'
      )

      return (
        <div className="bg-surface border border-borderDefault rounded-2xl p-6 text-center space-y-3 shadow-xs">
          <div className="inline-flex items-center justify-center size-10 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-inkPrimary">
              Something went wrong
            </h3>
            <p className="text-xs text-inkMuted mt-1">
              {safeMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleRetry}
            className="px-3.5 py-1.5 rounded-lg border border-borderDefault bg-subtle hover:bg-surface text-xs font-semibold text-inkPrimary transition-colors cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
