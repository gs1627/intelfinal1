'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Lock, Star } from 'lucide-react'
import { PBtn, Tag } from './bits'
import type { View, Zone } from './data'
import { MissionAwakening } from './mission-awakening'
import { MissionBlackout } from './mission-blackout'
import { MissionMayhem } from './mission-mayhem'
import { MissionNeural } from './mission-neural'
import type { MissionResult, ShellProps } from './mission-shell'
import { MissionShowdown } from './mission-showdown'
import { MISSIONS, type MissionId } from './missions.config'
import { useStory } from './story-provider'

type Store = { results: Partial<Record<MissionId, MissionResult>>; unlockAll: boolean }
let store: Store = { results: {}, unlockAll: false }
const subs = new Set<() => void>()
const emit = (next: Store) => {
  store = next
  subs.forEach((f) => f())
}
const RANK = { failed: 0, partial: 1, success: 2 } as const

function record(r: MissionResult) {
  const prev = store.results[r.id]
  const better = !prev || RANK[r.result] >= RANK[prev.result]
  const merged: MissionResult = { ...(better ? r : prev), score: Math.max(r.score, prev?.score ?? 0), stars: Math.max(r.stars, prev?.stars ?? 0) as MissionResult['stars'] }
  emit({ ...store, results: { ...store.results, [r.id]: merged } })
}

const useStore = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => store,
    () => store,
  )

type Screen = 'hub' | 'summary' | MissionId

export function MissionsHub({
  soundOn,
  go,
  onZone,
  contrast,
  onToggleContrast,
}: {
  soundOn: boolean
  go: (v: View) => void
  onZone: (z: Zone | null) => void
  contrast: boolean
  onToggleContrast: () => void
}) {
  const story = useStory()
  const { results, unlockAll } = useStore()
  const [screen, setScreen] = useState<Screen>('hub')
  const zoneRef = useRef(onZone)
  zoneRef.current = onZone
  useEffect(() => () => zoneRef.current(null), [])

  const stars = (id: MissionId) => results[id]?.stars ?? 0
  const unlocked = (i: number) => unlockAll || i === 0 || stars(MISSIONS[i - 1].id) >= 1
  const totalStars = MISSIONS.reduce((s, m) => s + stars(m.id), 0)
  const completed = MISSIONS.filter((m) => stars(m.id) >= 1).length
  const totalScore = MISSIONS.reduce((s, m) => s + (results[m.id]?.score ?? 0), 0)

  const idx = MISSIONS.findIndex((m) => m.id === screen)
  if (idx >= 0) {
    const m = MISSIONS[idx]
    const last = idx === MISSIONS.length - 1
    const shell: ShellProps = {
      soundOn,
      onZone,
      onResult: record,
      onBack: () => setScreen('hub'),
      onNext: () => setScreen(last ? 'summary' : MISSIONS[idx + 1].id),
      nextLabel: last ? 'CAMPAIGN SUMMARY' : 'NEXT MISSION',
      extra: last ? { label: 'NOW SEE HOW REAL LAPTOPS COMPARE', onClick: () => go('compare') } : undefined,
    }
    const key = `${m.id}`
    switch (m.id) {
      case 'awakening':
        return <MissionAwakening key={key} {...shell} />
      case 'mayhem':
        return <MissionMayhem key={key} {...shell} />
      case 'blackout':
        return <MissionBlackout key={key} {...shell} />
      case 'neural':
        return <MissionNeural key={key} {...shell} />
      case 'showdown':
        return <MissionShowdown key={key} {...shell} stars={{ awakening: stars('awakening'), mayhem: stars('mayhem'), blackout: stars('blackout'), neural: stars('neural') }} />
    }
  }

  if (screen === 'summary') {
    return (
      <div>
        <h2 className="font-pixel text-xs text-amber">CAMPAIGN SUMMARY</h2>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[
            ['TOTAL SCORE', totalScore],
            ['STARS', `${totalStars}/15`],
            ['COMPLETE', `${completed}/5`],
          ].map(([k, v]) => (
            <div key={k} className="rounded border border-cyan/25 bg-navy-2 p-2">
              <p className="font-pixel text-[7px] text-slate-400">{k}</p>
              <p className="mt-1 font-pixel text-[11px] text-cyan">{v}</p>
            </div>
          ))}
        </div>
        <ul className="mt-2 space-y-1">
          {MISSIONS.map((m) => {
            const r = results[m.id]
            return (
              <li key={m.id} className="flex items-center justify-between rounded border border-cyan/20 px-2 py-1.5 text-xs text-phosphor">
                <span>
                  {m.n}. {m.name}
                </span>
                <span className="text-phosphor/80">
                  {r ? `${r.result.toUpperCase()} | ${r.score} pts | ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}` : 'not played'}
                </span>
              </li>
            )
          })}
        </ul>
        <div className="mt-2 rounded-md border border-emerald-400/50 bg-emerald-400/10 p-2">
          <p className="font-pixel text-[8px] text-emerald-300">WHAT YOU LEARNED</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-phosphor">
            {MISSIONS.filter((m) => stars(m.id) >= 1).map((m) => (
              <li key={m.id}>{m.learn}</li>
            ))}
            {completed === 0 && <li>Finish a mission to see what it teaches.</li>}
          </ul>
        </div>
        <p className="mt-1 text-[10px] text-slate-400">All missions are simulations. Scores are game scores, not measurements of any laptop.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <PBtn variant="amber" onClick={() => go('compare')}>
            NOW SEE HOW REAL LAPTOPS COMPARE
          </PBtn>
          <PBtn variant="ghost" onClick={() => setScreen('hub')}>
            BACK TO HUB
          </PBtn>
        </div>
      </div>
    )
  }

  const line = completed === 0 ? 0 : Math.min(100, ((completed - 1 + (completed < 5 ? 0.5 : 1)) / 4) * 100)

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-pixel text-xs text-amber">MISSIONS</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <Tag kind="SIMULATED">SIMULATED / ILLUSTRATIVE</Tag>
          <button type="button" aria-pressed={unlockAll} onClick={() => emit({ ...store, unlockAll: !unlockAll })} className="min-h-9 rounded border border-slate-600 px-2 font-pixel text-[7px] text-slate-300 aria-pressed:border-amber aria-pressed:text-amber focus-visible:outline-2 focus-visible:outline-amber">
            UNLOCK ALL
          </button>
          <button type="button" aria-pressed={contrast} onClick={onToggleContrast} className="min-h-9 rounded border border-slate-600 px-2 font-pixel text-[7px] text-slate-300 aria-pressed:border-cyan aria-pressed:text-cyan focus-visible:outline-2 focus-visible:outline-amber">
            HI-CONTRAST
          </button>
          <button type="button" aria-pressed={story.reduce} onClick={story.toggleReduce} className="min-h-9 rounded border border-slate-600 px-2 font-pixel text-[7px] text-slate-300 aria-pressed:border-cyan aria-pressed:text-cyan focus-visible:outline-2 focus-visible:outline-amber">
            REDUCE MOTION
          </button>
        </div>
      </div>
      <p className="mt-1 text-xs text-phosphor/80">A standalone campaign. Each mission has its own timer and never touches the 150-second journey.</p>

      <div className="mt-2 flex items-center gap-2" title="STORY METER, not a hardware reading">
        <span className="font-pixel text-[7px] text-white">CORE POWER</span>
        <div className="h-2.5 flex-1 overflow-hidden rounded bg-navy-2" role="progressbar" aria-label="Core power" aria-valuenow={totalStars} aria-valuemin={0} aria-valuemax={15}>
          <div className="h-full bg-cyan transition-all duration-500" style={{ width: `${(totalStars / 15) * 100}%` }} />
        </div>
        <span className="font-pixel text-[7px] text-slate-400">STORY METER, not a hardware reading</span>
      </div>

      <div className="relative mx-3 my-3 flex items-center justify-between" aria-hidden="true">
        <span className="absolute inset-x-3 top-1/2 h-1 -translate-y-1/2 rounded bg-slate-800" />
        <span className="absolute left-3 top-1/2 h-1 -translate-y-1/2 rounded bg-cyan shadow-[0_0_10px_#00c7fd] transition-all duration-700" style={{ width: `calc((100% - 24px) * ${line / 100})` }} />
        {MISSIONS.map((m, i) => (
          <span
            key={m.id}
            className={`relative z-10 flex size-8 items-center justify-center rounded-full border-2 font-pixel text-[9px] ${stars(m.id) >= 1 ? 'border-emerald-400 bg-emerald-400/30 text-white' : unlocked(i) ? 'border-cyan bg-navy text-cyan' : 'border-slate-700 bg-navy text-slate-600'}`}
          >
            {m.n}
          </span>
        ))}
      </div>

      <ul className="grid gap-2 md:grid-cols-2">
        {MISSIONS.map((m, i) => {
          const open = unlocked(i)
          const r = results[m.id]
          const status = stars(m.id) >= 1 ? 'COMPLETE' : open ? 'READY' : 'LOCKED'
          return (
            <li key={m.id} className={i === 4 ? 'md:col-span-2' : ''}>
              <button
                type="button"
                disabled={!open}
                onClick={() => setScreen(m.id)}
                aria-label={`Mission ${m.n}, ${m.name}, ${status}`}
                className="flex min-h-16 w-full items-start gap-2 rounded-lg border-2 bg-navy-2/70 p-2 text-left enabled:hover:bg-navy-2 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-amber"
                style={{ borderColor: open ? m.color : '#334155' }}
              >
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full font-pixel text-[9px] text-navy" style={{ background: open ? m.color : '#475569' }}>
                  {open ? m.n : <Lock className="size-3" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="font-pixel text-[8px] text-white">{m.name}</span>
                    <span className={`rounded-sm border px-1 font-pixel text-[6px] ${status === 'COMPLETE' ? 'border-emerald-400 text-emerald-300' : status === 'READY' ? 'border-cyan text-cyan' : 'border-slate-600 text-slate-400'}`}>{status}</span>
                  </span>
                  <span className="block text-xs text-phosphor/80">{m.objective}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400">
                    <span>{m.seconds}s</span>
                    <span>Best {r?.score ?? 0}</span>
                    <span className="flex" role="img" aria-label={`${stars(m.id)} of 3 stars`}>
                      {[1, 2, 3].map((n) => (
                        <Star key={n} className={`size-3 ${n <= stars(m.id) ? 'fill-amber text-amber' : 'text-slate-600'}`} aria-hidden="true" />
                      ))}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="mt-2 flex gap-2">
        <PBtn variant="ghost" disabled={completed === 0} onClick={() => setScreen('summary')}>
          CAMPAIGN SUMMARY
        </PBtn>
        <PBtn variant="ghost" onClick={() => go('games')}>
          BACK TO GAMES
        </PBtn>
      </div>
    </div>
  )
}
