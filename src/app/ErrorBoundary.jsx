import { Component } from 'react';
import { Button } from '@/components/ui';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '', stack: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
      stack: error?.stack || '',
    };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught an error:', error, info);
    if (info?.componentStack) {
      this.setState({ stack: info.componentStack });
    }
  }

  handleResetAndReload = () => {
    try {
      window.localStorage.removeItem('hi-hubble-web-store-v1');
      window.localStorage.removeItem('hi-hubble-web-store-v2');
    } catch {
      // ignore storage errors
    }
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-cosmic-bg p-6 text-white">
          <div className="max-w-md rounded-3xl border border-cosmic-border bg-cosmic-surface p-6 text-center shadow-cosmic">
            <h1 className="font-display text-2xl font-bold text-hubble-accentPink">
              Application Error
            </h1>
            <p className="mt-3 text-sm text-cosmic-muted">{this.state.message}</p>
            {this.state.stack && (
              <details className="mt-3 rounded-xl bg-cosmic-bg/70 p-2.5 text-left text-[11px] text-cosmic-muted">
                <summary className="cursor-pointer font-semibold text-cosmic-accent">
                  Technical details
                </summary>
                <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words">
                  {this.state.stack}
                </pre>
              </details>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Button onClick={() => window.location.reload()}>Reload HiHubble</Button>
              <Button variant="secondary" onClick={this.handleResetAndReload}>
                Reset Saved Data
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
