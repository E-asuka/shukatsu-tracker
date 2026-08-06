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
    return format(parseISO(dateStr), 'M月d日(E)', { locale: ja })
  } catch {
    return dateStr
  }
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
        label: '締切',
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
