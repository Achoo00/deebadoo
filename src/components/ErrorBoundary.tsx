import { Component, type ReactNode } from 'react'
import { loadData } from '../lib/storage'
import { downloadExport } from '../lib/io'

/**
 * Last-resort recovery UI. Data lives in localStorage and survives a render
 * crash; without a boundary the user would just see a white screen with no
 * way to rescue their backup. The fallback can export straight from storage
 * without touching the crashed React tree.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="panel" style={{ margin: 24 }} role="alert">
        <h2>Something crashed — your data is safe</h2>
        <p className="muted">
          The app hit an unexpected error ({this.state.error.message}). Your habits and XP are
          stored in this browser and are not affected. Export a backup, then reload.
        </p>
        <div className="row">
          <button className="btn" onClick={() => downloadExport(loadData())}>Export backup (.json)</button>
          <button className="btn secondary" onClick={() => window.location.reload()}>Reload Deebadoo</button>
        </div>
      </div>
    )
  }
}
