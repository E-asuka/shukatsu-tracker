import { addDays, addHours, format, parseISO } from 'date-fns'
import type { Application } from '../types'
import { collectEvents } from './events'

function escapeIcsText(text: string) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n/g, '\\n')
    .replace(/\n/g, '\\n')
}

function formatIcsStamp(date = new Date()) {
  return format(date, "yyyyMMdd'T'HHmmss")
}

function parseEventDate(dateStr: string) {
  const hasTime = dateStr.includes('T') && dateStr.length > 10
  const d = parseISO(dateStr)
  if (hasTime) {
    return {
      allDay: false,
      start: format(d, "yyyyMMdd'T'HHmmss"),
      end: format(addHours(d, 1), "yyyyMMdd'T'HHmmss"),
    }
  }
  const day = format(d, 'yyyyMMdd')
  return {
    allDay: true,
    start: day,
    end: format(addDays(d, 1), 'yyyyMMdd'),
  }
}

function eventToVevent(
  event: ReturnType<typeof collectEvents>[number],
  stamp: string,
): string {
  const { allDay, start, end } = parseEventDate(event.date)
  const summary = escapeIcsText(`面接: ${event.companyName}`)
  const descriptionParts = [
    event.position ? `職種: ${event.position}` : '',
    '就活トラッカーから書き出し',
  ].filter(Boolean)
  const description = escapeIcsText(descriptionParts.join('\n'))
  const uid = escapeIcsText(`${event.applicationId}-${event.date}@shukatsu-tracker`)

  const dtStart = allDay
    ? `DTSTART;VALUE=DATE:${start}`
    : `DTSTART:${start}`
  const dtEnd = allDay ? `DTEND;VALUE=DATE:${end}` : `DTEND:${end}`

  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    dtStart,
    dtEnd,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
  ].join('\r\n')
}

export function buildInterviewIcs(applications: Application[]): string {
  const events = collectEvents(applications).filter((e) => e.kind === 'interview')
  const stamp = formatIcsStamp()
  const vevents = events.map((e) => eventToVevent(e, stamp))

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shukatsu Tracker//JP',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:就活トラッカー（面接）',
    ...vevents,
    'END:VCALENDAR',
  ].join('\r\n')
}

export function exportInterviewIcs(applications: Application[]) {
  const events = collectEvents(applications).filter((e) => e.kind === 'interview')
  if (events.length === 0) {
    window.alert('書き出す面接日がありません')
    return
  }

  const ics = buildInterviewIcs(applications)
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `shukatsu-interviews-${new Date().toISOString().slice(0, 10)}.ics`
  a.click()
  URL.revokeObjectURL(url)
}
