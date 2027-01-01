import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getHref } from '../utils/router';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected display error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Tools Universe runtime error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-extrabold text-[#1A1A1A] sm:text-3xl">
            Something went wrong loading this page
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#595959]">
            Please reload the page or return to the homepage to try again.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-lg bg-[#F5F5F5] px-3 py-2 font-mono text-xs text-[#595959] break-words max-w-full">
              {this.state.message}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[42px] rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17]"
            >
              Reload Page
            </button>
            <a
              href={getHref('/')}
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex min-h-[42px] items-center rounded-lg border border-[#DCDCDC] bg-white px-5 text-sm font-semibold text-[#1A1A1A] transition-colors hover:bg-[#F5F5F5]"
            >
              Go Home
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
