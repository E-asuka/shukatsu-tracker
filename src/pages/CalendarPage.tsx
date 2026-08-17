import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { ja } from 'date-fns/locale'
import holidayJp from '@holiday-jp/holiday_jp'
import { useAppStore } from '../store'
import { collectEvents, eventsOnDay, formatDateJa, formatTimeOnly } from '../lib/events'
import { exportInterviewIcs } from '../lib/ics'

function dayToneClass(day: Date, holidayName: string | undefined) {
  if (holidayName) return 'holiday'
  const dow = getDay(day) // 0=Sun ... 6=Sat
  if (dow === 0) return 'sunday'
  if (dow === 6) return 'saturday'
  return ''
}

export function CalendarPage() {
  const applications = useAppStore((s) => s.applications)
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState<Date>(() => new Date())

  const events = useMemo(
    () => collectEvents(applications).filter((e) => e.kind === 'interview'),
    [applications],
  )

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [month])

  const holidayMap = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
    const map = new Map<string, string>()
    for (const h of holidayJp.between(start, end)) {
      map.set(format(h.date, 'yyyy-MM-dd'), h.name)
    }
    return map
  }, [month])

  const selectedEvents = useMemo(() => eventsOnDay(events, selected), [events, selected])
  const selectedKey = format(selected, 'yyyy-MM-dd')
  const selectedHoliday = holidayMap.get(selectedKey)

  const interviewCount = events.length

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>カレンダー</h1>
          <p className="muted">面接日時を月表示で確認できます。</p>
        </div>
        <div className="month-nav">
          <button
            type="button"
            className="btn primary"
            onClick={() => exportInterviewIcs(applications)}
            disabled={interviewCount === 0}
          >
            スマホカレンダー用ICS（{interviewCount}件）
          </button>
          <button type="button" className="btn ghost" onClick={() => setMonth((m) => subMonths(m, 1))}>
            前月
          </button>
          <strong>{format(month, 'yyyy年M月', { locale: ja })}</strong>
          <button type="button" className="btn ghost" onClick={() => setMonth((m) => addMonths(m, 1))}>
            翌月
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              const now = new Date()
              setMonth(startOfMonth(now))
              setSelected(now)
            }}
          >
            今月
          </button>
        </div>
      </div>

      <div className="panel ics-help">
        <p className="muted">
          ICSを書き出してスマホに取り込めます。iPhoneはファイルを開いて「カレンダーに追加」、AndroidはGoogleカレンダーのインポートから追加してください。面接日を変更したら、もう一度書き出して取り込み直してください。
        </p>
      </div>

      <div className="calendar-layout">
        <div className="panel calendar-panel">
          <div className="cal-weekdays">
            <div>月</div>
            <div>火</div>
            <div>水</div>
            <div>木</div>
            <div>金</div>
            <div className="sat">土</div>
            <div className="sun">日</div>
          </div>
          <div className="cal-grid">
            {days.map((day) => {
              const dayEvents = eventsOnDay(events, day)
              const key = format(day, 'yyyy-MM-dd')
              const holidayName = holidayMap.get(key)
              const selectedCls = key === selectedKey ? 'selected' : ''
              const tone = dayToneClass(day, holidayName)
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  title={holidayName}
                  className={[
                    'cal-day',
                    tone,
                    !isSameMonth(day, month) ? 'outside' : '',
                    isToday(day) ? 'today' : '',
                    selectedCls,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setSelected(day)}
                >
                  <span className="cal-num">{format(day, 'd')}</span>
                  {holidayName && <span className="cal-holiday-name">{holidayName}</span>}
                  <span className="cal-event-labels">
                    {dayEvents.slice(0, 3).map((e) => {
                      const time = formatTimeOnly(e.date)
                      return (
                        <span
                          key={`${e.applicationId}-${e.date}`}
                          className="cal-event-label interview"
                          title={`${e.companyName}${time ? ` ${time}` : ''}`}
                        >
                          {time ? `面接 ${time}` : '面接'}
                        </span>
                      )
                    })}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="cal-legend">
            <span>
              <i className="swatch saturday" /> 土曜
            </span>
            <span>
              <i className="swatch sunday" /> 日曜
            </span>
            <span>
              <i className="swatch holiday" /> 祝日
            </span>
            <span>
              <i className="dot interview" /> 面接
            </span>
          </div>
        </div>

        <div className="panel">
          <h2>{formatDateJa(selectedKey)}</h2>
          {selectedHoliday && <p className="holiday-label">{selectedHoliday}</p>}
          {selectedEvents.length === 0 ? (
            <p className="muted">この日の予定はありません</p>
          ) : (
            <ul className="event-list">
              {selectedEvents.map((e) => {
                const time = formatTimeOnly(e.date)
                return (
                  <li key={`${e.applicationId}-${e.kind}-${e.date}`}>
                    <Link to={`/companies/${e.applicationId}`}>
                      <span className={`chip ${e.kind}`}>{e.label}</span>
                      {e.kind === 'interview' && time && (
                        <span className="event-time">{time}</span>
                      )}
                      <strong>{e.companyName}</strong>
                      <span className="muted">{e.position}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
