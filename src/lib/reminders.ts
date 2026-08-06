import type { Application } from '../types'
import { isValidApplication, normalizeChannel, normalizeStatus, sanitizeApplication } from '../store'
import { collectEvents, formatDateJa, notificationKey, upcomingNotifyEvents } from './events'

const INTERVAL_MS = 30 * 60 * 1000

const CSV_HEADERS = [
  'id',
  'companyName',
  'position',
  'status',
  'channel',
  'channelOther',
  'deadline',
  'interviewDates',
  'contact',
  'motivation',
  'notes',
  'createdAt',
  'updatedAt',
] as const

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied'
  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied') return 'denied'
  return Notification.requestPermission()
}

export function runReminderCheck(options: {
  applications: Application[]
  hasNotified: (key: string) => boolean
  markNotified: (key: string) => void
}) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return

  const events = upcomingNotifyEvents(collectEvents(options.applications))
  for (const event of events) {
    const key = notificationKey(event)
    if (options.hasNotified(key)) continue
    const when = formatDateJa(event.date)
    const title =
      event.kind === 'deadline'
        ? `エントリー日リマインド: ${event.companyName}`
        : `面接リマインド: ${event.companyName}`
    const body = `${event.position || '職種未設定'} — ${when}（${event.label}）`
    try {
      new Notification(title, { body, tag: key })
      options.markNotified(key)
    } catch {
      // ignore notification failures (e.g. insecure context)
    }
  }
}

export function startReminderLoop(getOptions: () => {
  applications: Application[]
  hasNotified: (key: string) => boolean
  markNotified: (key: string) => void
}) {
  const tick = () => runReminderCheck(getOptions())
  tick()
  const id = window.setInterval(tick, INTERVAL_MS)
  return () => window.clearInterval(id)
}

function escapeCsvCell(value: string) {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function applicationToCsvRow(app: Application): string {
  const values = [
    app.id,
    app.companyName,
    app.position,
    app.status,
    app.channel,
    app.channelOther,
    app.deadline ?? '',
    app.interviewDates.join(';'),
    app.contact,
    app.motivation,
    app.notes,
    app.createdAt,
    app.updatedAt,
  ]
  return values.map(escapeCsvCell).join(',')
}

export function exportApplicationsCsv(applications: Application[]) {
  const lines = [CSV_HEADERS.join(','), ...applications.map(applicationToCsvRow)]
  // Excel で日本語が崩れないよう UTF-8 BOM 付き
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `shukatsu-tracker-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (ch === '\r') {
      // skip, handle on \n or as line end
      if (next !== '\n') {
        row.push(cell)
        rows.push(row)
        row = []
        cell = ''
      }
    } else {
      cell += ch
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

function rowToApplication(header: string[], cells: string[]): Application {
  const map = new Map<string, string>()
  header.forEach((key, i) => {
    map.set(key.trim(), cells[i] ?? '')
  })

  const statusRaw = map.get('status') ?? ''
  const channelRaw = map.get('channel') ?? ''
  const channel = normalizeChannel(channelRaw)
  if (!channel) {
    throw new Error(
      `応募経路「${channelRaw}」は使えません。Indeed / マイナビ / doda など一覧にある値を指定してください`,
    )
  }

  const deadlineRaw = map.get('deadline') ?? ''
  const interviewRaw = map.get('interviewDates') ?? ''
  const companyName = (map.get('companyName') ?? '').trim()
  if (!companyName) {
    throw new Error('企業名（companyName）が空です')
  }

  const app: Application = {
    id: map.get('id')?.trim() || crypto.randomUUID(),
    companyName,
    position: map.get('position') ?? '',
    status: normalizeStatus(statusRaw),
    channel,
    channelOther: map.get('channelOther') ?? '',
    deadline: deadlineRaw.trim() === '' ? null : deadlineRaw.trim(),
    interviewDates: interviewRaw
      .split(/[;|]/)
      .map((d) => d.trim())
      .filter(Boolean),
    contact: map.get('contact') ?? '',
    motivation: map.get('motivation') ?? '',
    notes: map.get('notes') ?? '',
    createdAt: map.get('createdAt')?.trim() || new Date().toISOString(),
    updatedAt: map.get('updatedAt')?.trim() || new Date().toISOString(),
  }

  if (!isValidApplication(app)) {
    throw new Error('必須項目の形式が不正です')
  }
  return sanitizeApplication(app)
}

function parseCsvApplications(text: string): Application[] {
  const cleaned = text.replace(/^\uFEFF/, '')
  const rows = parseCsvRows(cleaned)
  if (rows.length < 2) {
    throw new Error('CSVにデータ行がありません')
  }
  const header = rows[0]
  const required = ['companyName', 'status', 'channel']
  for (const key of required) {
    if (!header.includes(key)) {
      throw new Error(`CSVヘッダーに ${key} がありません`)
    }
  }

  const apps: Application[] = []
  for (let i = 1; i < rows.length; i++) {
    try {
      apps.push(rowToApplication(header, rows[i]))
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'データ形式が不正です'
      throw new Error(`${i + 1}行目: ${detail}`)
    }
  }
  return apps
}

function parseJsonApplications(text: string): Application[] {
  const data = JSON.parse(text) as unknown
  let list: unknown[] = []
  if (Array.isArray(data)) {
    list = data
  } else if (
    data &&
    typeof data === 'object' &&
    Array.isArray((data as { applications?: unknown }).applications)
  ) {
    list = (data as { applications: unknown[] }).applications
  } else {
    throw new Error('JSON形式が不正です')
  }
  if (!list.every(isValidApplication)) {
    throw new Error('データ形式が不正です')
  }
  return list.map((app) => sanitizeApplication(app as Application))
}

export async function parseImportFile(file: File): Promise<Application[]> {
  const text = await file.text()
  const name = file.name.toLowerCase()
  if (name.endsWith('.csv') || file.type === 'text/csv') {
    return parseCsvApplications(text)
  }
  if (name.endsWith('.json') || file.type === 'application/json' || text.trimStart().startsWith('{') || text.trimStart().startsWith('[')) {
    return parseJsonApplications(text)
  }
  // 拡張子不明時は CSV を優先試行
  try {
    return parseCsvApplications(text)
  } catch {
    return parseJsonApplications(text)
  }
}
