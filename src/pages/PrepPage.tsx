import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { STATUSES, type Application, type Status } from '../types'
import { createEmptyInput, useAppStore } from '../store'
import { formatChannel, formatDateJa } from '../lib/events'

const INTERVIEW_STATUSES: Status[] = ['一次面接', '二次面接', '最終面接']

function preview(text: string, max = 80) {
  const t = text.trim().replace(/\s+/g, ' ')
  if (!t) return '未記入'
  return t.length > max ? `${t.slice(0, max)}…` : t
}

function PrepCard({ app }: { app: Application }) {
  const updateApplication = useAppStore((s) => s.updateApplication)
  const [open, setOpen] = useState(false)
  const [motivation, setMotivation] = useState(app.motivation)
  const [notes, setNotes] = useState(app.notes)
  const [contact, setContact] = useState(app.contact)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setMotivation(app.motivation)
    setNotes(app.notes)
    setContact(app.contact)
    setSaved(false)
  }, [app.id, app.motivation, app.notes, app.contact, app.updatedAt])

  const nextInterview = [...app.interviewDates].filter(Boolean).sort()[0]
  const dirty =
    motivation !== app.motivation || notes !== app.notes || contact !== app.contact

  function save() {
    updateApplication(app.id, {
      ...createEmptyInput(),
      companyName: app.companyName,
      position: app.position,
      status: app.status,
      channel: app.channel,
      channelOther: app.channelOther,
      deadline: app.deadline,
      interviewDates: app.interviewDates,
      contact,
      motivation,
      notes,
    })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1500)
  }

  return (
    <article className={`prep-card ${open ? 'open' : ''}`}>
      <button type="button" className="prep-card-head" onClick={() => setOpen((v) => !v)}>
        <div>
          <strong>{app.companyName}</strong>
          <span className="muted">
            {app.position || '職種未設定'} · {app.status}
            {nextInterview ? ` · 面接 ${formatDateJa(nextInterview)}` : ''}
          </span>
          {!open && <p className="prep-preview">{preview(app.motivation)}</p>}
        </div>
        <span className="prep-toggle">{open ? '閉じる' : '開く'}</span>
      </button>

      {open && (
        <div className="prep-card-body">
          <p className="muted prep-meta">
            応募経路: {formatChannel(app.channel, app.channelOther)}
          </p>
          <label>
            志望動機
            <textarea
              rows={6}
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
              placeholder="なぜこの会社か、何をしたいか"
            />
          </label>
          <label>
            メモ（逆質問・注意点など）
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="面接で聞かれそうなこと、伝えたいエピソード"
            />
          </label>
          <label>
            連絡先
            <textarea
              rows={2}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </label>
          <div className="form-actions">
            <button type="button" className="btn primary" disabled={!dirty} onClick={save}>
              保存
            </button>
            <Link to={`/companies/${app.id}`} className="btn ghost">
              企業詳細へ
            </Link>
            {saved && <span className="ok-text">保存しました</span>}
          </div>
        </div>
      )}
    </article>
  )
}

export function PrepPage() {
  const applications = useAppStore((s) => s.applications)
  const commonPrep = useAppStore((s) => s.commonPrep)
  const setCommonPrep = useAppStore((s) => s.setCommonPrep)

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | 'interview' | 'all'>('interview')
  const [draft, setDraft] = useState(commonPrep)
  const [commonSaved, setCommonSaved] = useState(false)

  useEffect(() => {
    setDraft(commonPrep)
  }, [commonPrep])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return applications
      .filter((app) => {
        if (status === 'interview' && !INTERVIEW_STATUSES.includes(app.status)) return false
        if (status !== 'all' && status !== 'interview' && app.status !== status) return false
        if (!q) return true
        return (
          app.companyName.toLowerCase().includes(q) ||
          app.position.toLowerCase().includes(q) ||
          app.motivation.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const ai = STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status)
        if (ai !== 0) return ai
        return a.companyName.localeCompare(b.companyName, 'ja')
      })
  }, [applications, query, status])

  const dirty =
    draft.selfIntro !== commonPrep.selfIntro ||
    draft.workHistory !== commonPrep.workHistory ||
    draft.motivation !== commonPrep.motivation ||
    draft.strengths !== commonPrep.strengths ||
    draft.other !== commonPrep.other

  function saveCommon() {
    setCommonPrep(draft)
    setCommonSaved(true)
    window.setTimeout(() => setCommonSaved(false), 1500)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>面接対策</h1>
          <p className="muted">共通メモと、企業ごとの志望動機・メモをまとめて確認できます。</p>
        </div>
      </div>

      <section className="panel prep-common">
        <h2>共通メモ</h2>
        <p className="muted">面接でよく使う回答を、項目ごとに整理できます。</p>

        <label>
          自己紹介
          <textarea
            rows={5}
            value={draft.selfIntro}
            onChange={(e) => setDraft((d) => ({ ...d, selfIntro: e.target.value }))}
            placeholder="簡潔な自己紹介（1分版など）"
          />
        </label>
        <label>
          職務経歴
          <textarea
            rows={5}
            value={draft.workHistory}
            onChange={(e) => setDraft((d) => ({ ...d, workHistory: e.target.value }))}
            placeholder="これまでの職歴・担当業務・成果"
          />
        </label>
        <label>
          志望動機
          <textarea
            rows={5}
            value={draft.motivation}
            onChange={(e) => setDraft((d) => ({ ...d, motivation: e.target.value }))}
            placeholder="転職・就活の軸や、業界・職種を志望する理由"
          />
        </label>
        <label>
          自分の強み
          <textarea
            rows={5}
            value={draft.strengths}
            onChange={(e) => setDraft((d) => ({ ...d, strengths: e.target.value }))}
            placeholder="強みと、それを示すエピソード"
          />
        </label>
        <label>
          その他
          <textarea
            rows={5}
            value={draft.other}
            onChange={(e) => setDraft((d) => ({ ...d, other: e.target.value }))}
            placeholder="逆質問・注意点・よくある質問への回答など"
          />
        </label>

        <div className="form-actions">
          <button type="button" className="btn primary" disabled={!dirty} onClick={saveCommon}>
            共通メモを保存
          </button>
          {commonSaved && <span className="ok-text">保存しました</span>}
        </div>
      </section>

      <section className="prep-companies">
        <div className="page-head">
          <div>
            <h2>企業別の対策</h2>
            <p className="muted">{filtered.length} 社</p>
          </div>
        </div>

        <div className="filters">
          <input
            type="search"
            placeholder="企業名・職種・志望動機で検索"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Status | 'interview' | 'all')}
          >
            <option value="interview">面接中のみ</option>
            <option value="all">すべてのステータス</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="panel empty">
            <p>表示する企業がありません</p>
            <Link to="/companies/new" className="btn primary">
              企業を追加
            </Link>
          </div>
        ) : (
          <div className="prep-list">
            {filtered.map((app) => (
              <PrepCard key={app.id} app={app} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
