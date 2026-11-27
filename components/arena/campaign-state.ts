'use client'

import { useMemo, useReducer } from 'react'
import { CHAPTERS, GPU_BONUS_XP, HONEST_BADGE, rankFor } from './campaign.config'
import type { MissionResult } from './mission-shell'
import { MISSIONS, type MissionId } from './missions.config'

export type CPhase = 'persona' | 'laptop' | 'chapter' | 'finale' | 'results'
export type CStep = 'title' | 'brief' | 'pre' | 'mission' | 'post' | 'complete'

export type CState = {
  phase: CPhase
  chapter: number
  step: CStep
  /** Bumps whenever a chapter is (re)started so missions remount cleanly. */
  run: number
  results: Partial<Record<MissionId, MissionResult>>
  bonus: Partial<Record<MissionId, number>>
  honest: boolean
}

export type CAction =
  | { type: 'to'; patch: Partial<Pick<CState, 'phase' | 'chapter' | 'step'>> }
  | { type: 'start'; chapter: number }
  | { type: 'result'; r: MissionResult }
  | { type: 'bonus'; id: MissionId; xp: number }
  | { type: 'honest' }
  | { type: 'reset' }

export const initialCampaign: CState = { phase: 'persona', chapter: 0, step: 'title', run: 0, results: {}, bonus: {}, honest: false }

const rank = { failed: 0, partial: 1, success: 2 } as const

function reducer(c: CState, a: CAction): CState {
  switch (a.type) {
    case 'to':
      return { ...c, ...a.patch }
    case 'start':
      return { ...c, phase: 'chapter', chapter: a.chapter, step: 'title', run: c.run + 1 }
    case 'result': {
      const prev = c.results[a.r.id]
      const better = !prev || a.r.stars > prev.stars || (a.r.stars === prev.stars && a.r.score > prev.score) || rank[a.r.result] > rank[prev.result]
      return better ? { ...c, results: { ...c.results, [a.r.id]: a.r } } : c
    }
    case 'bonus':
      return { ...c, bonus: { ...c.bonus, [a.id]: Math.max(c.bonus[a.id] ?? 0, a.xp) } }
    case 'honest':
      return c.honest ? c : { ...c, honest: true }
    case 'reset':
      return initialCampaign
  }
}

export const chapterXp = (r: MissionResult | undefined, bonus = 0) => (r && r.stars > 0 ? Math.round(r.score * 0.5) + r.stars * 100 + bonus : 0)

export type Campaign = CState & {
  d: (a: CAction) => void
  xp: number
  starsById: Partial<Record<MissionId, number>>
  totalStars: number
  unlocked: (i: number) => boolean
  badges: { id: string; name: string; hint: string; earned: boolean }[]
  rankName: string
  rankNote: string
}

export function useCampaign(): Campaign {
  const [c, d] = useReducer(reducer, initialCampaign)
  return useMemo(() => {
    const starsById: Partial<Record<MissionId, number>> = {}
    let xp = 0
    let totalStars = 0
    for (const m of MISSIONS) {
      const r = c.results[m.id]
      if (r) {
        starsById[m.id] = r.stars
        totalStars += r.stars
      }
      xp += chapterXp(r, c.bonus[m.id])
    }
    const badges = [
      ...CHAPTERS.map((ch) => {
        const r = c.results[ch.id]
        const earned = ch.id === 'showdown' ? r?.result === 'success' : !!r && r.stars > 0
        return { ...ch.badge, earned }
      }),
      { ...HONEST_BADGE, earned: c.honest },
    ]
    const unlocked = (i: number) => i === 0 || (starsById[CHAPTERS[i - 1].id] ?? 0) >= 1
    const rk = rankFor(xp)
    return { ...c, d, xp, starsById, totalStars, unlocked, badges, rankName: rk.name, rankNote: rk.note }
  }, [c])
}

export { GPU_BONUS_XP }
