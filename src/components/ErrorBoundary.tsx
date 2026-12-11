import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  override componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F5F3ED] p-6 text-[#102B2B]">
          <div className="max-w-lg rounded-xl border border-[#102B2B]/15 bg-white p-8 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-widest text-[#B99B65]">
              Taqwa Realtor Ltd.
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold">
              We encountered a temporary interruption
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#14243D]/80">
              Please reload the page to restore your session. If a permission or network issue
              occurred, sign in again to refresh your credentials.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-[#102B2B] px-5 py-2.5 text-sm font-medium text-[#F5F3ED] hover:bg-[#14243D] transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
