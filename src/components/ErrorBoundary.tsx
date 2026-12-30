import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen sage-atmosphere flex items-center justify-center p-6">
          <div className="pdf-panel border border-[#b7c3d9] dark:border-[#303d56] rounded-[6px] max-w-md w-full p-6 space-y-4">
            <h2 className="text-base font-bold text-[#182139] dark:text-white">Workspace Recovery</h2>
            <p className="text-xs text-[#303e59] dark:text-[#e8eef9] leading-relaxed">
              {this.state.message || 'The 3D workspace encountered an unexpected error.'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#304bb6] hover:bg-[#263b94] dark:bg-[#7189ed] dark:hover:bg-[#a5b5ff] dark:text-[#0e1424] rounded cursor-pointer"
              >
                Resume Workspace
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 text-xs font-medium text-[#303e59] dark:text-[#e8eef9] bg-[#e3e9f5] dark:bg-[#23272e] border border-[#b7c3d9]/40 dark:border-[#383d46] hover:bg-[#cbd5e8] dark:hover:bg-[#2c313a] rounded cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
