import {
  addDays,
  endOfWeek,
  format,
  isSameDay,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfWeek,
} from 'date-fns'
import { ja } from 'date-fns/locale'
import type { Application, CalendarEvent, Channel } from '../types'

export function formatDateJa(dateStr: string) {
  try {
    const hasTime = dateStr.includes('T') && dateStr.length > 10
    const d = parseISO(dateStr)
    if (hasTime) {
      return format(d, 'M月d日(E) H:mm', { locale: ja })
    }
    return format(d, 'M月d日(E)', { locale: ja })
  } catch {
    return dateStr
  }
}

/** 時刻だけ（なければ空文字） */
export function formatTimeOnly(dateStr: string) {
  const time = interviewTimePart(dateStr)
  return time || ''
}

export function formatChannel(channel: Channel, channelOther: string) {
  if (channel === 'その他' && channelOther.trim()) {
    return `その他（${channelOther.trim()}）`
  }
  return channel
}

export function collectEvents(applications: Application[]): CalendarEvent[] {
  const events: CalendarEvent[] = []
  for (const app of applications) {
    if (app.deadline) {
      events.push({
        applicationId: app.id,
        companyName: app.companyName,
        position: app.position,
        date: app.deadline,
        kind: 'deadline',
        label: 'エントリー',
      })
    }
    for (const date of app.interviewDates) {
      if (!date) continue
      events.push({
        applicationId: app.id,
        companyName: app.companyName,
        position: app.position,
        date,
        kind: 'interview',
        label: '面接',
      })
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date))
}

export function eventsOnDay(events: CalendarEvent[], day: Date) {
  return events.filter((e) => {
    try {
      return isSameDay(parseISO(e.date), day)
    } catch {
      return false
    }
  })
}

export function eventsToday(events: CalendarEvent[], now = new Date()) {
  return eventsOnDay(events, now)
}

export function eventsThisWeek(events: CalendarEvent[], now = new Date()) {
  const start = startOfWeek(now, { weekStartsOn: 1 })
  const end = endOfWeek(now, { weekStartsOn: 1 })
  return events.filter((e) => {
    try {
      const d = parseISO(e.date)
      return isWithinInterval(d, { start, end })
    } catch {
      return false
    }
  })
}

export function upcomingNotifyEvents(events: CalendarEvent[], now = new Date()) {
  const today = startOfDay(now)
  const tomorrow = addDays(today, 1)
  return events.filter((e) => {
    try {
      const d = startOfDay(parseISO(e.date))
      return isSameDay(d, today) || isSameDay(d, tomorrow)
    } catch {
      return false
    }
  })
}

export function notificationKey(event: CalendarEvent, now = new Date()) {
  return `${format(now, 'yyyy-MM-dd')}:${event.applicationId}:${event.kind}:${event.date}`
}

export function statusCounts(applications: Application[]) {
  const counts = new Map<string, number>()
  for (const app of applications) {
    counts.set(app.status, (counts.get(app.status) ?? 0) + 1)
  }
  return counts
}

export function toDateInputValue(isoOrDate: string | null) {
  if (!isoOrDate) return ''
  return isoOrDate.slice(0, 10)
}

/** 面接用: 日付部分 YYYY-MM-DD */
export function interviewDatePart(value: string) {
  if (!value) return ''
  return value.slice(0, 10)
}

/** 面接用: 時刻部分 HH:mm（なければ空） */
export function interviewTimePart(value: string) {
  if (!value || !value.includes('T')) return ''
  const time = value.slice(11, 16)
  return /^\d{2}:\d{2}$/.test(time) ? time : ''
}

/** 日付と時刻を結合（時刻なしなら日付のみ） */
export function mergeInterviewDateTime(datePart: string, timePart: string) {
  if (!datePart) return ''
  if (!timePart) return datePart
  return `${datePart}T${timePart}`
}
