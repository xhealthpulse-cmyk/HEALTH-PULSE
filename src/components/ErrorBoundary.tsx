import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Health Pulse error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b1116] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl hb-card p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-lg font-bold text-slate-100">
                Something went wrong
              </h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Health Pulse ran into an unexpected error while loading your
              wellness data. Refreshing the page usually fixes this.
            </p>
            <p className="text-xs font-mono text-slate-300 bg-[#0d151b] border border-[#22303c] p-3 rounded-lg break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl hb-btn-primary px-4 py-2.5 text-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Health Pulse
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
