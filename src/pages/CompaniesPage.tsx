import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { CHANNELS, STATUSES, type Channel, type Status } from '../types'
import { useAppStore } from '../store'
import { formatChannel, formatDateJa } from '../lib/events'

export function CompaniesPage() {
  const applications = useAppStore((s) => s.applications)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | 'all'>('all')
  const [channel, setChannel] = useState<Channel | 'all'>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return applications
      .filter((app) => {
        if (status !== 'all' && app.status !== status) return false
        if (channel !== 'all' && app.channel !== channel) return false
        if (!q) return true
        return (
          app.companyName.toLowerCase().includes(q) ||
          app.position.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const si = STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status)
        if (si !== 0) return si
        return a.companyName.localeCompare(b.companyName, 'ja')
      })
  }, [applications, query, status, channel])

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>企業一覧</h1>
          <p className="muted">{filtered.length} / {applications.length} 件</p>
        </div>
        <Link to="/companies/new" className="btn primary">
          新規追加
        </Link>
      </div>

      <div className="filters">
        <input
          type="search"
          placeholder="企業名・職種で検索"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value as Status | 'all')}>
          <option value="all">ステータス: すべて</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select value={channel} onChange={(e) => setChannel(e.target.value as Channel | 'all')}>
          <option value="all">応募経路: すべて</option>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="panel empty">
          <p>該当する企業がありません</p>
          <Link to="/companies/new" className="btn primary">
            企業を追加
          </Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>企業名</th>
                <th>職種</th>
                <th>ステータス</th>
                <th>応募経路</th>
                <th>エントリー日</th>
                <th>次の面接</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((app) => {
                const nextInterview = [...app.interviewDates].filter(Boolean).sort()[0]
                return (
                  <tr key={app.id}>
                    <td>
                      <Link to={`/companies/${app.id}`} className="row-link">
                        {app.companyName}
                      </Link>
                    </td>
                    <td>{app.position || '—'}</td>
                    <td>
                      <span className="chip status">{app.status}</span>
                    </td>
                    <td>{formatChannel(app.channel, app.channelOther)}</td>
                    <td>{app.deadline ? formatDateJa(app.deadline) : '—'}</td>
                    <td>{nextInterview ? formatDateJa(nextInterview) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
