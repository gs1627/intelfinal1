'use client'

import { useCallback, useEffect, useReducer, useRef } from 'react'
import { motion } from 'framer-motion'
import { MissionShell, type MissionCtx, type ShellProps } from './mission-shell'
import { MISSION_BY_ID, TUNING, rng } from './missions.config'

const T = TUNING.mayhem
type Key = 'video' | 'browser' | 'stream' | 'bg'
const KEYS: Key[] = ['video', 'browser', 'stream', 'bg']
const NAMES: Record<Key, string> = { video: 'VIDEO EDIT', browser: 'BROWSER', stream: 'STREAM', bg: 'BACKGROUND APPS' }
const JAMS = ['SYNC', 'BACKUP', 'INDEX', 'UPDATE']

type Game = {
  m: Record<Key, number>
  pool: number
  tabs: { id: number; pinned: boolean }[]
  jams: { id: number; label: string }[]
  next: { tab: number; jam: number; spike: number; id: number }
  spikeUntil: Record<Key, number>
  zeroed: Record<Key, boolean>
  directorUntil: number
  directorReady: number
  aliveT: number
  totalT: number
  streakT: number
  second: number
  closed: number
  directorUsed: boolean
}

const fresh = (): Game => ({
  m: { video: 80, browser: 80, stream: 80, bg: 80 },
  pool: T.poolMax,
  tabs: [],
  jams: [],
  next: { tab: 2, jam: 3, spike: T.spikeEvery, id: 1 },
  spikeUntil: { video: 0, browser: 0, stream: 0, bg: 0 },
  zeroed: { video: false, browser: false, stream: false, bg: false },
  directorUntil: 0,
  directorReady: 0,
  aliveT: 0,
  totalT: 0,
  streakT: 0,
  second: 0,
  closed: 0,
  directorUsed: false,
})

export function MissionMayhem(p: ShellProps) {
  return (
    <MissionShell cfg={MISSION_BY_ID.mayhem} {...p}>
      {(ctx) => <Play ctx={ctx} />}
    </MissionShell>
  )
}

const tone = (v: number) => (v > 60 ? '#4ade80' : v > 30 ? '#ffb000' : '#f87171')

function Play({ ctx }: { ctx: MissionCtx }) {
  const g = useRef<Game>(fresh())
  const rand = useRef(rng(2026))
  const [, force] = useReducer((n: number) => n + 1, 0)

  const spend = useCallback((cost: number) => {
    const ok = g.current.pool >= cost
    g.current.pool = Math.max(0, g.current.pool - cost)
    return ok ? 1 : 0.5
  }, [])
  const feed = useCallback((k: Key, amount: number, cost: number, at?: { x: number; y: number }) => {
    const f = spend(cost)
    g.current.m[k] = Math.min(100, g.current.m[k] + amount * f)
    ctx.add(2, at ?? null, f < 1 ? 'POOL LOW' : undefined)
    force()
  }, [ctx, spend])

  ctx.onTimeUp.current = () => {
    const u = g.current.totalT ? g.current.aliveT / g.current.totalT : 0
    const result = u >= T.uptimeSuccess ? 'success' : u >= T.uptimePartial ? 'partial' : 'failed'
    ctx.finish({
      result,
      bonus: Math.round(u * T.uptimePts),
      perfect: u >= T.uptimePerfect,
      recap: [
        `All four windows stayed alive ${Math.round(u * 100)}% of the time.`,
        'Attention is a shared pool: feeding one window drained it for the others.',
        'Multitasking is about distribution, not one fast engine.',
      ],
    })
  }

  useEffect(() => {
    ctx.setPower(60)
    const id = setInterval(() => {
      const G = g.current
      const dt = 0.1
      const t = ctx.getElapsed()
      const directing = t < G.directorUntil
      if (t >= G.next.tab && G.tabs.length < T.maxTabs) {
        G.tabs.push({ id: G.next.id++, pinned: false })
        G.next.tab = t + T.tabEvery
        ctx.audio.tone(520, 50, { type: 'sine' })
      } else if (t >= G.next.tab) G.next.tab = t + T.tabEvery
      if (t >= G.next.jam && G.jams.length < T.maxJams) {
        G.jams.push({ id: G.next.id++, label: JAMS[Math.floor(rand.current() * JAMS.length)] })
        G.next.jam = t + T.jamEvery
      } else if (t >= G.next.jam) G.next.jam = t + T.jamEvery
      if (t >= G.next.spike) {
        const k = KEYS[Math.floor(rand.current() * 4)]
        G.next.spike = t + T.spikeEvery
        if (!directing) {
          G.m[k] = Math.max(0, G.m[k] - T.spikeHit)
          G.spikeUntil[k] = t + T.spikeSecs
          ctx.miss(`SPIKE: ${NAMES[k]}`)
          ctx.audio.tone(220, 350, { type: 'sawtooth', to: 140, vol: 0.06 })
        }
      }
      G.pool = Math.min(T.poolMax, G.pool + T.poolRegen * (directing ? 2 : 1) * dt)
      KEYS.forEach((k) => {
        if (directing) {
          G.m[k] = G.m[k] + (65 - G.m[k]) * 0.25
          return
        }
        const open = G.tabs.filter((x) => !x.pinned).length
        const rate = T.decay[k] + (k === 'browser' ? open * T.tabDrain : 0) + (k === 'bg' ? G.jams.length * T.jamDrain : 0)
        G.m[k] = Math.max(0, G.m[k] - rate * dt * (t < G.spikeUntil[k] ? 2.2 : 1))
        if (G.m[k] <= 0 && !G.zeroed[k]) {
          G.zeroed[k] = true
          ctx.miss(`${NAMES[k]} DOWN`)
          ctx.audio.tone(160, 260, { type: 'square', vol: 0.05 })
        } else if (G.m[k] > 12) G.zeroed[k] = false
      })
      const alive = KEYS.every((k) => G.m[k] > 0)
      G.totalT += dt
      if (alive) {
        G.aliveT += dt
        G.streakT += dt
        if (G.streakT >= 15) ctx.objective('alive')
      } else G.streakT = 0
      G.second += dt
      if (G.second >= 1) {
        G.second = 0
        if (alive) {
          ctx.add(5, { x: 60, y: 20 }, 'ALIVE +')
          ctx.audio.tone(660, 70, { type: 'triangle', vol: 0.04 })
        }
      }
      ctx.setPower(Math.min(100, KEYS.reduce((s, k) => s + G.m[k], 0) / 4 + (alive ? 10 : 0)))
      force()
    }, 100)
    return () => clearInterval(id)
  }, [ctx])

  const G = g.current
  const t = ctx.getElapsed()
  const directing = t < G.directorUntil
  const cd = Math.max(0, G.directorReady - t)

  const useDirector = () => {
    if (cd > 0) return
    G.directorUntil = t + T.directorSecs
    G.directorReady = t + T.directorCooldown
    G.directorUsed = true
    ctx.objective('director')
    ctx.add(15, null, 'BALANCED')
    ctx.audio.chord([392, 523, 659], 500)
    force()
  }

  const beat = () => {
    const ph = ctx.getElapsed() % 1
    const near = ph < 0.18 || ph > 0.82
    feed('video', T.gain.video + (near ? T.gain.beat : 0), T.cost.video)
    if (near) ctx.add(3, null, 'ON BEAT')
    ctx.audio.tone(near ? 700 : 440, 70)
  }

  const beatPulse = Math.abs(((t % 1) + 0.5) % 1 - 0.5) < 0.18

  return (
    <div className="flex h-full flex-col gap-1.5 overflow-y-auto p-1.5 scroll-thin">
      <div className="grid grid-cols-2 gap-1.5">
        {KEYS.map((k) => (
          <motion.section
            key={k}
            aria-label={NAMES[k]}
            animate={!ctx.reduce && G.m[k] < 18 ? { x: [0, -3, 3, 0] } : { x: 0 }}
            transition={{ duration: 0.25, repeat: G.m[k] < 18 ? Infinity : 0 }}
            className={`rounded-md border bg-navy/80 p-1.5 ${G.m[k] <= 0 ? 'border-red-400 bg-red-950/60' : 'border-cyan/30'}`}
          >
            <header className="mb-1 flex items-center gap-1.5">
              <span className="font-pixel text-[7px] text-white">{NAMES[k]}</span>
              <div className="h-2 flex-1 overflow-hidden rounded bg-navy-2" role="progressbar" aria-valuenow={Math.round(G.m[k])} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full" style={{ width: `${G.m[k]}%`, background: tone(G.m[k]), transition: 'width 0.1s' }} />
              </div>
            </header>
            <div className="flex min-h-14 flex-wrap items-center gap-1">
              {k === 'video' && (
                <>
                  <button type="button" onClick={beat} className="min-h-14 flex-1 rounded border border-amber bg-amber/15 font-pixel text-[8px] text-amber focus-visible:outline-2 focus-visible:outline-amber">
                    RENDER NUDGE
                  </button>
                  <span aria-hidden="true" className={`size-4 rounded-full ${beatPulse ? 'bg-amber' : 'bg-slate-700'}`} />
                </>
              )}
              {k === 'stream' && (
                <button type="button" onClick={() => feed('stream', T.gain.boost, T.cost.boost)} className="min-h-14 flex-1 rounded border border-cyan bg-cyan/15 font-pixel text-[8px] text-cyan focus-visible:outline-2 focus-visible:outline-amber">
                  BOOST BUFFER
                </button>
              )}
              {k === 'browser' &&
                G.tabs.map((tab) => (
                  <div key={tab.id} className={`flex size-14 flex-col overflow-hidden rounded border text-[8px] ${tab.pinned ? 'border-emerald-400' : 'border-slate-500'}`}>
                    <button
                      type="button"
                      aria-label={`Close tab ${tab.id}`}
                      onClick={() => {
                        G.tabs = G.tabs.filter((x) => x.id !== tab.id)
                        G.closed += 1
                        if (G.closed >= 5) ctx.objective('tabs')
                        feed('browser', T.gain.tab, T.cost.close)
                      }}
                      className="flex-1 bg-red-500/20 font-pixel text-red-200 focus-visible:outline-2 focus-visible:outline-amber"
                    >
                      X
                    </button>
                    <button
                      type="button"
                      aria-label={`Pin tab ${tab.id}`}
                      disabled={tab.pinned}
                      onClick={() => {
                        tab.pinned = true
                        spend(T.cost.pin)
                        ctx.add(2, null, 'PINNED')
                        force()
                      }}
                      className="flex-1 bg-emerald-500/20 font-pixel text-emerald-200 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-amber"
                    >
                      PIN
                    </button>
                  </div>
                ))}
              {k === 'browser' && G.tabs.length === 0 && <span className="text-[10px] text-slate-400">No tabs open</span>}
              {k === 'bg' &&
                G.jams.map((j) => (
                  <motion.button
                    key={j.id}
                    type="button"
                    drag
                    dragSnapToOrigin
                    dragMomentum={false}
                    aria-label={`Clear jammed ${j.label}`}
                    onClick={() => {
                      G.jams = G.jams.filter((x) => x.id !== j.id)
                      feed('bg', T.gain.jam, T.cost.jam)
                    }}
                    onDragEnd={(_, info) => {
                      if (Math.abs(info.offset.x) > 40 || Math.abs(info.offset.y) > 40) {
                        G.jams = G.jams.filter((x) => x.id !== j.id)
                        feed('bg', T.gain.jam, T.cost.jam)
                      }
                    }}
                    className="size-14 touch-none rounded border-2 border-red-400 bg-red-500/20 font-pixel text-[7px] text-red-100"
                  >
                    {j.label}
                    <br />
                    JAM
                  </motion.button>
                ))}
              {k === 'bg' && G.jams.length === 0 && <span className="text-[10px] text-slate-400">Swipe jams away</span>}
            </div>
          </motion.section>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className="font-pixel text-[7px] text-phosphor/70">RESOURCE POOL</span>
        <div className="h-3 flex-1 overflow-hidden rounded bg-navy-2" role="progressbar" aria-label="Resource pool" aria-valuenow={Math.round(G.pool)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-intel" style={{ width: `${G.pool}%` }} />
        </div>
        <button
          type="button"
          onClick={useDirector}
          disabled={cd > 0}
          className={`relative min-h-14 min-w-36 overflow-hidden rounded border-2 px-2 font-pixel text-[8px] focus-visible:outline-2 focus-visible:outline-amber ${directing ? 'border-emerald-400 text-emerald-300' : 'border-amber text-amber'} disabled:opacity-60`}
        >
          {directing ? 'BALANCING...' : cd > 0 ? `THREAD DIRECTOR ${Math.ceil(cd)}s` : 'THREAD DIRECTOR'}
        </button>
      </div>
      <p className="text-center text-[9px] text-phosphor/60">Pool drains when you act and regenerates slowly. Thread Director here is a game power-up, ILLUSTRATIVE.</p>
    </div>
  )
}
