import { Component, type ErrorInfo, type ReactNode } from 'react';

/** If a screen breaks, the visitor sees what to do and not an empty page. Saved progress is not touched. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('A screen broke:', error, info.componentStack);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="wrap" role="alert">
        <div className="page-head">
          <h1 className="page-title">Something went wrong</h1>
          <p className="sub">Your progress is safe. Load the page again to carry on.</p>
        </div>
        <button className="btn btn-go" type="button" onClick={() => location.reload()}>
          Load again
        </button>
      </div>
    );
  }
}
