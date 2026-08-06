import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Application, ApplicationInput, Channel, Status } from './types'
import { CHANNELS, STATUSES } from './types'

export interface CommonPrep {
  selfPr: string
  motivation: string
  previousJob: string
  other: string
}

export const emptyCommonPrep = (): CommonPrep => ({
  selfPr: '',
  motivation: '',
  previousJob: '',
  other: '',
})

interface AppState {
  applications: Application[]
  notifiedKeys: string[]
  commonPrep: CommonPrep
  /** @deprecated migrated into commonPrep */
  commonPrepNotes?: string
  addApplication: (input: ApplicationInput) => Application
  updateApplication: (id: string, input: ApplicationInput) => void
  deleteApplication: (id: string) => void
  replaceApplications: (applications: Application[]) => void
  setCommonPrep: (prep: CommonPrep) => void
  markNotified: (key: string) => void
  hasNotified: (key: string) => boolean
}

const LEGACY_STATUSES = new Set(['エントリー前', 'ES提出', '適性検査'])

export function normalizeStatus(status: string): Status {
  if (STATUSES.includes(status as Status)) return status as Status
  if (LEGACY_STATUSES.has(status)) return '一次面接'
  return '一次面接'
}

export function normalizeChannel(channel: string): Channel | null {
  const trimmed = channel.trim()
  if (!trimmed) return null
  const exact = CHANNELS.find((c) => c === trimmed)
  if (exact) return exact
  const lower = trimmed.toLowerCase()
  const ci = CHANNELS.find((c) => c.toLowerCase() === lower)
  if (ci) return ci
  // よくある表記ゆれ
  const aliases: Record<string, Channel> = {
    indeed: 'Indeed',
    openwork: 'OpenWork',
    'open work': 'OpenWork',
    geekly: 'Geekly',
    doda: 'doda',
    企業hp: '企業HP',
    企業ホームページ: '企業HP',
  }
  return aliases[lower] ?? null
}

function nowIso() {
  return new Date().toISOString()
}

export function createEmptyInput(): ApplicationInput {
  return {
    companyName: '',
    position: '',
    status: '一次面接',
    channel: 'マイナビ',
    channelOther: '',
    deadline: null,
    interviewDates: [],
    contact: '',
    motivation: '',
    notes: '',
  }
}

export function isValidApplication(value: unknown): value is Application {
  if (!value || typeof value !== 'object') return false
  const a = value as Record<string, unknown>
  const status = typeof a.status === 'string' ? normalizeStatus(a.status) : null
  return (
    typeof a.id === 'string' &&
    typeof a.companyName === 'string' &&
    typeof a.position === 'string' &&
    status !== null &&
    typeof a.channel === 'string' &&
    CHANNELS.includes(a.channel as Application['channel']) &&
    typeof a.channelOther === 'string' &&
    (a.deadline === null || typeof a.deadline === 'string') &&
    Array.isArray(a.interviewDates) &&
    a.interviewDates.every((d) => typeof d === 'string') &&
    typeof a.contact === 'string' &&
    typeof a.motivation === 'string' &&
    typeof a.notes === 'string' &&
    typeof a.createdAt === 'string' &&
    typeof a.updatedAt === 'string'
  )
}

export function sanitizeApplication(value: Application): Application {
  return {
    ...value,
    status: normalizeStatus(value.status),
  }
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      applications: [],
      notifiedKeys: [],
      commonPrep: emptyCommonPrep(),
      addApplication: (input) => {
        const stamp = nowIso()
        const app: Application = {
          ...input,
          status: normalizeStatus(input.status),
          id: crypto.randomUUID(),
          createdAt: stamp,
          updatedAt: stamp,
        }
        set((state) => ({ applications: [app, ...state.applications] }))
        return app
      },
      updateApplication: (id, input) => {
        set((state) => ({
          applications: state.applications.map((app) =>
            app.id === id
              ? {
                  ...app,
                  ...input,
                  status: normalizeStatus(input.status),
                  updatedAt: nowIso(),
                }
              : app,
          ),
        }))
      },
      deleteApplication: (id) => {
        set((state) => ({
          applications: state.applications.filter((app) => app.id !== id),
        }))
      },
      replaceApplications: (applications) => {
        set({ applications: applications.map(sanitizeApplication) })
      },
      setCommonPrep: (prep) => {
        set({ commonPrep: prep })
      },
      markNotified: (key) => {
        set((state) => {
          if (state.notifiedKeys.includes(key)) return state
          return { notifiedKeys: [...state.notifiedKeys, key] }
        })
      },
      hasNotified: (key) => get().notifiedKeys.includes(key),
    }),
    {
      name: 'shukatsu-tracker',
      partialize: (state) => ({
        applications: state.applications,
        notifiedKeys: state.notifiedKeys,
        commonPrep: state.commonPrep,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState> & { commonPrepNotes?: string }
        const applications = (p.applications ?? current.applications).map((app) =>
          sanitizeApplication(app as Application),
        )

        let commonPrep = emptyCommonPrep()
        if (p.commonPrep && typeof p.commonPrep === 'object') {
          commonPrep = {
            selfPr: p.commonPrep.selfPr ?? '',
            motivation: p.commonPrep.motivation ?? '',
            previousJob: p.commonPrep.previousJob ?? '',
            other: p.commonPrep.other ?? '',
          }
        } else if (typeof p.commonPrepNotes === 'string' && p.commonPrepNotes.trim()) {
          // 旧・単一メモからの移行
          commonPrep = { ...emptyCommonPrep(), selfPr: p.commonPrepNotes }
        }

        return {
          ...current,
          ...p,
          applications,
          notifiedKeys: p.notifiedKeys ?? current.notifiedKeys,
          commonPrep,
        }
      },
    },
  ),
)
