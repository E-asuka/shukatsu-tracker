import { NavLink, Outlet } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAppStore, useHasHydrated } from '../store'
import { startReminderLoop, exportApplicationsCsv, parseImportFile } from '../lib/reminders'

export function Layout() {
  const hydrated = useHasHydrated()
  const applications = useAppStore((s) => s.applications)
  const replaceApplications = useAppStore((s) => s.replaceApplications)
  const [importError, setImportError] = useState<string | null>(null)

  useEffect(() => {
    if (!hydrated) return
    return startReminderLoop(() => ({
      applications: useAppStore.getState().applications,
      hasNotified: useAppStore.getState().hasNotified,
      markNotified: useAppStore.getState().markNotified,
    }))
  }, [hydrated])

  async function onImport(file: File | null) {
    if (!file) return
    setImportError(null)
    try {
      const apps = await parseImportFile(file)
      if (!window.confirm(`${apps.length}件の企業データで置き換えます。よろしいですか？`)) return
      replaceApplications(apps)
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'インポートに失敗しました')
    }
  }

  if (!hydrated) {
    return (
      <div className="app-shell">
        <p className="muted" style={{ padding: '2rem 0' }}>
          読み込み中…
        </p>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-block">
          <p className="brand">就活トラッカー</p>
          <p className="brand-sub">応募企業を一箇所で管理</p>
        </div>
        <nav className="nav">
          <NavLink to="/" end>
            ダッシュボード
          </NavLink>
          <NavLink to="/companies">企業一覧</NavLink>
          <NavLink to="/prep">面接対策</NavLink>
          <NavLink to="/calendar">カレンダー</NavLink>
          <NavLink to="/companies/new" className="nav-cta">
            新規追加
          </NavLink>
        </nav>
      </header>

      <div className="toolbar">
        <button type="button" className="btn ghost" onClick={() => exportApplicationsCsv(applications)}>
          CSVエクスポート
        </button>
        <label className="btn ghost file-btn">
          CSVインポート
          <input
            type="file"
            accept=".csv,text/csv,.json,application/json"
            hidden
            onChange={(e) => {
              void onImport(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
        </label>
        {importError && <span className="error-text">{importError}</span>}
      </div>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
