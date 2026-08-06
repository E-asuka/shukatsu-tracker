import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CHANNELS, STATUSES, type ApplicationInput, type Channel, type Status } from '../types'
import { createEmptyInput, useAppStore } from '../store'
import { toDateInputValue, interviewDatePart, interviewTimePart, mergeInterviewDateTime } from '../lib/events'

export function CompanyFormPage() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const applications = useAppStore((s) => s.applications)
  const addApplication = useAppStore((s) => s.addApplication)
  const updateApplication = useAppStore((s) => s.updateApplication)
  const deleteApplication = useAppStore((s) => s.deleteApplication)

  const existing = useMemo(
    () => (isNew ? null : applications.find((a) => a.id === id) ?? null),
    [applications, id, isNew],
  )

  const [form, setForm] = useState<ApplicationInput>(createEmptyInput)

  useEffect(() => {
    if (existing) {
      setForm({
        companyName: existing.companyName,
        position: existing.position,
        status: existing.status,
        channel: existing.channel,
        channelOther: existing.channelOther,
        deadline: existing.deadline,
        interviewDates: existing.interviewDates,
        contact: existing.contact,
        motivation: existing.motivation,
        notes: existing.notes,
      })
    } else if (isNew) {
      setForm(createEmptyInput())
    }
  }, [existing, isNew, id])

  if (!isNew && !existing) {
    return (
      <div className="page">
        <div className="panel">
          <p>企業が見つかりませんでした</p>
          <Link to="/companies" className="btn ghost">
            一覧へ戻る
          </Link>
        </div>
      </div>
    )
  }

  function setField<K extends keyof ApplicationInput>(key: K, value: ApplicationInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.companyName.trim()) {
      window.alert('企業名を入力してください')
      return
    }
    const payload: ApplicationInput = {
      ...form,
      companyName: form.companyName.trim(),
      position: form.position.trim(),
      deadline: form.deadline || null,
      interviewDates: form.interviewDates.filter(Boolean).sort(),
    }
    if (isNew) {
      const created = addApplication(payload)
      navigate(`/companies/${created.id}`)
    } else if (id) {
      updateApplication(id, payload)
      navigate(`/companies/${id}`)
    }
  }

  function onDelete() {
    if (!id || isNew) return
    if (!window.confirm(`「${form.companyName}」を削除しますか？`)) return
    deleteApplication(id)
    navigate('/companies')
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{isNew ? '企業を追加' : form.companyName || '企業詳細'}</h1>
          <p className="muted">{isNew ? '応募情報を登録します' : '内容を編集して保存できます'}</p>
        </div>
        <Link to="/companies" className="btn ghost">
          一覧へ
        </Link>
      </div>

      <form className="panel form" onSubmit={onSubmit}>
        <div className="form-grid">
          <label>
            企業名 *
            <input
              required
              value={form.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
            />
          </label>
          <label>
            職種
            <input value={form.position} onChange={(e) => setField('position', e.target.value)} />
          </label>
          <label>
            選考ステータス
            <select
              value={form.status}
              onChange={(e) => setField('status', e.target.value as Status)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            応募経路
            <select
              value={form.channel}
              onChange={(e) => setField('channel', e.target.value as Channel)}
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          {form.channel === 'その他' && (
            <label className="span-2">
              応募経路（その他・詳細）
              <input
                value={form.channelOther}
                onChange={(e) => setField('channelOther', e.target.value)}
                placeholder="例: 大学のキャリアセンター"
              />
            </label>
          )}
          <label>
            エントリー日
            <input
              type="date"
              value={toDateInputValue(form.deadline)}
              onChange={(e) => setField('deadline', e.target.value || null)}
            />
          </label>
        </div>

        <fieldset className="interview-fieldset">
          <legend>面接日時</legend>
          {form.interviewDates.length === 0 && <p className="muted">面接日時はまだありません</p>}
          {form.interviewDates.map((value, index) => (
            <div key={index} className="interview-row">
              <input
                type="date"
                value={interviewDatePart(value)}
                onChange={(e) => {
                  const next = [...form.interviewDates]
                  next[index] = mergeInterviewDateTime(e.target.value, interviewTimePart(value))
                  setField('interviewDates', next)
                }}
              />
              <input
                type="time"
                value={interviewTimePart(value)}
                onChange={(e) => {
                  const next = [...form.interviewDates]
                  const datePart = interviewDatePart(value) || toDateInputValue(new Date().toISOString())
                  next[index] = mergeInterviewDateTime(datePart, e.target.value)
                  setField('interviewDates', next)
                }}
              />
              <button
                type="button"
                className="btn ghost"
                onClick={() =>
                  setField(
                    'interviewDates',
                    form.interviewDates.filter((_, i) => i !== index),
                  )
                }
              >
                削除
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn ghost"
            onClick={() => setField('interviewDates', [...form.interviewDates, ''])}
          >
            面接日時を追加
          </button>
        </fieldset>

        <label>
          連絡先
          <textarea
            rows={3}
            value={form.contact}
            onChange={(e) => setField('contact', e.target.value)}
            placeholder="担当者名・メール・電話など"
          />
        </label>
        <label>
          志望動機
          <textarea
            rows={5}
            value={form.motivation}
            onChange={(e) => setField('motivation', e.target.value)}
          />
        </label>
        <label>
          メモ
          <textarea
            rows={4}
            value={form.notes}
            onChange={(e) => setField('notes', e.target.value)}
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn primary">
            {isNew ? '追加する' : '保存する'}
          </button>
          {!isNew && (
            <button type="button" className="btn danger" onClick={onDelete}>
              削除
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
