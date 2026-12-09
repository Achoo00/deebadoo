import { Component, type ReactNode } from 'react'
import { downloadGroceryExport } from './io'
import { useGroceryStore } from './store'

interface BoundaryState {
  error: Error | null
  backupError: string
}

export default class GroceryErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null, backupError: '' }

  static getDerivedStateFromError(error: Error): Partial<BoundaryState> {
    return { error }
  }

  private downloadBackup = () => {
    try {
      downloadGroceryExport(useGroceryStore.getState().data)
      this.setState({ backupError: '' })
    } catch (issue) {
      this.setState({ backupError: issue instanceof Error ? issue.message : 'Could not download Grocery data.' })
    }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grocery-app">
        <section className="grocery-panel" role="alert">
          <h1>Grocery hit an unexpected error</h1>
          <p>Your Grocery data remains separate in this browser. You can try to download a backup before reloading.</p>
          <p className="grocery-error">{this.state.error.message}</p>
          {this.state.backupError && <p className="grocery-error">{this.state.backupError}</p>}
          <div className="grocery-actions">
            <button className="grocery-button" onClick={this.downloadBackup}>Download Grocery backup</button>
            <button className="grocery-button secondary" onClick={() => window.location.reload()}>Reload site</button>
          </div>
        </section>
      </div>
    )
  }
}
