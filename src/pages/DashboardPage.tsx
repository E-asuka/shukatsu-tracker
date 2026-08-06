import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { STATUSES } from '../types'
import { useAppStore } from '../store'
import {
  collectEvents,
  eventsThisWeek,
  eventsToday,
  formatChannel,
  formatDateJa,
  statusCounts,
} from '../lib/events'
import { requestNotificationPermission } from '../lib/reminders'

export function DashboardPage() {
  const applications = useAppStore((s) => s.applications)
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (!('Notification' in window)) return 'unsupported'
    return Notification.permission
  })

  const events = useMemo(() => collectEvents(applications), [applications])
  const today = useMemo(() => eventsToday(events), [events])
  const week = useMemo(() => eventsThisWeek(events), [events])
  const counts = useMemo(() => statusCounts(applications), [applications])
  const recent = useMemo(
    () => [...applications].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5),
    [applications],
  )

  async function enableNotifications() {
    const result = await requestNotificationPermission()
    setPerm(result)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>ダッシュボード</h1>
          <p className="muted">今日と今週のエントリー日・面接を確認できます。</p>
        </div>
        <div className="notify-box">
          {perm === 'unsupported' && <span className="muted">このブラウザは通知に対応していません</span>}
          {perm === 'granted' && <span className="ok-text">ブラウザ通知ON</span>}
          {perm === 'denied' && <span className="error-text">通知がブロックされています</span>}
          {(perm === 'default' || perm === 'denied') && (
            <button type="button" className="btn primary" onClick={() => void enableNotifications()}>
              通知を許可
            </button>
          )}
        </div>
      </div>

      <section className="grid-2">
        <div className="panel">
          <h2>今日の予定</h2>
          {today.length === 0 ? (
            <p className="muted">本日のエントリー日・面接はありません</p>
          ) : (
            <ul className="event-list">
              {today.map((e) => (
                <li key={`${e.applicationId}-${e.kind}-${e.date}`}>
                  <Link to={`/companies/${e.applicationId}`}>
                    <span className={`chip ${e.kind}`}>{e.label}</span>
                    <strong>{e.companyName}</strong>
                    <span className="muted">{e.position}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="panel">
          <h2>今週の予定</h2>
          {week.length === 0 ? (
            <p className="muted">今週のエントリー日・面接はありません</p>
          ) : (
            <ul className="event-list">
              {week.map((e) => (
                <li key={`${e.applicationId}-${e.kind}-${e.date}-week`}>
                  <Link to={`/companies/${e.applicationId}`}>
                    <span className={`chip ${e.kind}`}>{e.label}</span>
                    <strong>{e.companyName}</strong>
                    <span className="muted">{formatDateJa(e.date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="panel">
        <h2>ステータス別件数</h2>
        <div className="status-grid">
          {STATUSES.map((status) => (
            <div key={status} className="status-cell">
              <span className="muted">{status}</span>
              <strong>{counts.get(status) ?? 0}</strong>
            </div>
          ))}
        </div>
        <p className="muted total-line">登録企業 {applications.length} 社</p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>最近更新した企業</h2>
          <Link to="/companies">一覧へ</Link>
        </div>
        {recent.length === 0 ? (
          <p className="muted">
            まだ企業がありません。<Link to="/companies/new">最初の企業を追加</Link>
          </p>
        ) : (
          <ul className="company-mini-list">
            {recent.map((app) => (
              <li key={app.id}>
                <Link to={`/companies/${app.id}`}>
                  <div>
                    <strong>{app.companyName}</strong>
                    <span className="muted">
                      {app.position} · {app.status} · {formatChannel(app.channel, app.channelOther)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
