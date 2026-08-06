export const STATUSES = [
  '一次面接',
  '二次面接',
  '最終面接',
  '内定',
  '辞退',
  '落選',
] as const

export type Status = (typeof STATUSES)[number]

export const CHANNELS = [
  'マイナビ',
  'リクナビ',
  'ワンキャリア',
  'OpenWork',
  'Indeed',
  'doda',
  'Geekly',
  '企業HP',
  '紹介',
  'その他',
] as const

export type Channel = (typeof CHANNELS)[number]

export interface Application {
  id: string
  companyName: string
  position: string
  status: Status
  channel: Channel
  channelOther: string
  deadline: string | null
  interviewDates: string[]
  contact: string
  motivation: string
  notes: string
  createdAt: string
  updatedAt: string
}

export type ApplicationInput = Omit<Application, 'id' | 'createdAt' | 'updatedAt'>

export type EventKind = 'deadline' | 'interview'

export interface CalendarEvent {
  applicationId: string
  companyName: string
  position: string
  date: string
  kind: EventKind
  label: string
}
