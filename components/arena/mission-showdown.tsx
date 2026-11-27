'use client'

import { useEffect, useReducer, useRef, useState } from 'react'
import { PBtn } from './bits'
import type { Bay } from './data'
import { HoloGuide } from './holo-guide'
import { MissionShell, type MissionCtx, type ShellProps } from './mission-shell'
import { MISSION_BY_ID, TUNING, rng, type MissionId } from './missions.config'

const T = TUNING.showdown
const BAYS: Bay[] = ['CPU', 'GPU', 'NPU']
const JOBS: { label: string; best: Bay }[] = [
  { label: 'Vision filter', best: 'GPU' },
  { label: 'Speech clean-up', best: 'NPU' },
  { label: 'Spreadsheet recalc', best: 'CPU' },
  { label: 'Graphics render', best: 'GPU' },
  { label: 'Live captions', best: 'NPU' },
  { label: 'Browser tabs', best: 'CPU' },
]
const ATTACKS = ['DRAIN', 'SPIKE', 'BLACKOUT'] as const
const VEGA_LINES = {
  calm: 'VEGA: Stay steady.',
  surge: 'VEGA: SURGE incoming. Hold, then release in the green.',
  DRAIN: 'VEGA: DRAIN pattern. Windows are decaying twice as fast.',
  SPIKE: 'VEGA: SPIKE incoming. One window is about to be hit.',
  BLACKOUT: 'VEGA: BLACKOUT incoming. A panel is going dark.',
  jobs: 'VEGA: Final wave. Route each AI job to its best engine.',
}

type Loadout = { sweet: number; decay: number; hp: number; gain: number }
export const loadoutFrom = (stars: Partial<Record<MissionId, number>>): Loadout => ({
  sweet: (stars.awakening ?? 0) * 4,
  decay: 1 - (stars.mayhem ?? 0) * 0.1,
  hp: (stars.blackout ?? 0) * 8,
  gain: (stars.neural ?? 0) * 0.8,
})

export function MissionShowdown({ stars, ...p }: ShellProps & { stars: Partial<Record<MissionId, number>> }) {
  const [ready, setReady] = useState(false)
  const lo = loadoutFrom(stars)
  if (!ready) {
    const rows = [
      ['Awakening', stars.awakening ?? 0, `Shield window +${lo.sweet}%`],
      ['Mayhem', stars.mayhem ?? 0, `Windows decay ${Math.round((1 - lo.decay) * 100)}% slower`],
      ['Blackout', stars.blackout ?? 0, `Core starts +${lo.hp} HP`],
      ['Neural Reactor', stars.neural ?? 0, `Restart +${lo.gain.toFixed(1)} per correct job`],
    ] as const
    return (
      <div className="flex h-full flex-col justify-center gap-3">
        <h3 className="font-pixel text-xs text-amber">LOADOUT FROM YOUR CAMPAIGN</h3>
        <ul className="grid gap-1.5 md:grid-cols-2">
          {rows.map(([n, s, text]) => (
            <li key={n} className="rounded border border-cyan/30 bg-navy-2/80 p-2 text-xs text-phosphor">
              <span className="font-pixel text-[8px] text-cyan">{n}</span> <span className="text-amber">{'★'.repeat(s)}{'☆'.repeat(3 - s)}</span>
              <span className="block text-phosphor/80">{text}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-phosphor/70">Stars add small abilities. No stars? You can still win. This is a game, and a retry is always free.</p>
        <div className="flex gap-2">
          <PBtn variant="amber" autoFocus onClick={() => setReady(true)}>
            START FIGHT
          </PBtn>
          <PBtn variant="ghost" onClick={p.onBack}>
            BACK TO HUB
          </PBtn>
        </div>
      </div>
    )
  }
  return (
    <MissionShell cfg={MISSION_BY_ID.showdown} {...p}>
      {(ctx) => <Play ctx={ctx} lo={lo} />}
    </MissionShell>
  )
}

function Play({ ctx, lo }: { ctx: MissionCtx; lo: Loadout }) {
  const [, force] = useReducer((n: number) => n + 1, 0)
  const rand = useRef(rng(909))
  const g = useRef({
    core: T.coreHp + lo.hp,
    charge: 0,
    holding: false,
    surge: { start: 0, resolved: false },
    blocks: 0,
    actions: 0,
    meter: 0,
    video: 80,
    stream: 80,
    dark: 0,
    attack: { name: null as (typeof ATTACKS)[number] | null, at: 0, until: 0, fired: false },
    nextAttack: 31,
    job: { i: 0, born: 0, n: 0 },
    phase: 0,
    announced: -1,
    line: VEGA_LINES.calm,
    over: false,
  })
  const G = g.current
  const [lo0, hi0] = T.sweet
  const sweet: [number, number] = [lo0 - lo.sweet / 2, hi0 + lo.sweet / 2]

  const hp = () => Math.max(0, 100 - 100 * (T.weights[0] * Math.min(1, G.blocks / T.blocksNeeded) + T.weights[1] * Math.min(1, G.actions / T.actionsNeeded) + T.weights[2] * (G.meter / 100)))

  const end = (won: boolean) => {
    if (G.over) return
    G.over = true
    const left = hp()
    ctx.finish({
      result: won ? 'success' : left <= T.partialHp ? 'partial' : 'failed',
      bonus: Math.round((100 - left) * 3 + G.core * 2 + (won ? ctx.getTimeLeft() * 3 : 0)),
      perfect: won && G.core >= T.perfectCore,
      recap: won
        ? ['Phase 1 shield, phase 2 balance and phase 3 routing all landed.', `CORE finished with ${Math.round(G.core)}% power and the reactor restarted.`, 'No single engine won every task: precision, balance and routing all mattered.']
        : ['SYSTEM OVERLOAD held on this time. Retry with a better loadout.', `Boss integrity left: ${Math.round(left)}%. Replaying earlier missions earns stars that help here.`, 'Retries are free; there is no penalty for trying again.'],
    })
  }
  ctx.onTimeUp.current = () => end(false)

  const hurt = (n: number, text?: string) => {
    G.core = Math.max(0, G.core - n)
    ctx.miss(text)
    if (G.core <= 0) end(false)
  }

  const release = () => {
    if (!G.holding) return
    G.holding = false
    ctx.audio.hum(null)
    const c = G.charge
    G.charge = 0
    if (c < 8) return force()
    const t = ctx.getElapsed()
    const active = G.phase === 0 && t - G.surge.start >= T.surgeTelegraph && t - G.surge.start <= T.surgeTelegraph + T.surgeWindow
    if (active && !G.surge.resolved && c >= sweet[0] && c <= sweet[1]) {
      G.surge.resolved = true
      G.blocks += 1
      ctx.add(25, null, 'BLOCKED')
      ctx.audio.chord([392, 523, 659], 260)
      if (G.blocks >= T.blocksNeeded) ctx.objective('p1')
    } else ctx.miss('MISTIMED')
    force()
  }

  useEffect(() => {
    ctx.setPower(70)
    ctx.audio.loop(1)
    const id = setInterval(() => {
      if (G.over) return
      const dt = 0.1
      const t = ctx.getElapsed()
      const phase = Math.min(2, Math.floor(t / T.phaseSecs))
      if (phase !== G.phase) {
        G.phase = phase
        G.announced = -1
        ctx.audio.loop(phase + 1)
        ctx.audio.chord([220, 330, 440], 500)
        ctx.setPower((p) => p + 5)
      }
      if (G.holding) {
        G.charge = Math.min(100, G.charge + T.chargeRate * dt)
        ctx.audio.hum(90 + G.charge * 3)
        if (G.charge >= 100) release()
      }
      if (phase === 0) {
        const el = t - G.surge.start
        if (el >= T.surgeEvery) {
          if (!G.surge.resolved && G.announced === 0) hurt(T.surgeDamage, 'SURGE HIT')
          G.surge = { start: t, resolved: false }
          G.announced = 0
          G.line = VEGA_LINES.surge
          ctx.audio.tone(200, 300, { type: 'sawtooth', to: 120, vol: 0.06 })
        }
      } else if (phase === 1) {
        const attack = G.attack
        if (!attack.name && t >= G.nextAttack) {
          attack.name = ATTACKS[Math.floor(rand.current() * 3)]
          attack.at = t + T.telegraphSecs
          attack.until = attack.at + 3
          attack.fired = false
          G.line = VEGA_LINES[attack.name]
          ctx.audio.tone(330, 200, { type: 'square', vol: 0.05 })
        }
        const draining = attack.name === 'DRAIN' && t >= attack.at && t < attack.until
        if (attack.name && t >= attack.at && !attack.fired) {
          attack.fired = true
          if (attack.name === 'SPIKE') {
            const k = rand.current() > 0.5 ? 'video' : 'stream'
            G[k] = Math.max(0, G[k] - T.spikeHit)
          }
          if (attack.name === 'BLACKOUT') G.dark = t
        }
        if (attack.name && t >= attack.until) {
          attack.name = null
          G.nextAttack = t + T.attackEvery
          G.line = VEGA_LINES.calm
        }
        const mul = (draining ? T.drainMul : 1) * lo.decay
        G.video = Math.max(0, G.video - T.decay.video * mul * dt)
        G.stream = Math.max(0, G.stream - T.decay.stream * mul * dt)
        if (G.video <= 0 || G.stream <= 0) {
          G.core = Math.max(0, G.core - T.zeroDrain * dt)
          if (G.core <= 0) end(false)
        }
        if (G.dark && t - G.dark > T.panelDarkSecs) {
          G.dark = 0
          hurt(T.panelPenalty, 'PANEL LOST')
        }
        if (G.actions >= T.actionsNeeded) ctx.objective('p2')
      } else {
        if (G.announced !== 2) {
          G.announced = 2
          G.line = VEGA_LINES.jobs
          G.job = { i: Math.floor(rand.current() * JOBS.length), born: t, n: 0 }
        }
        if (t - G.job.born > T.jobTtl) {
          hurt(T.jobMissCore, 'TOO SLOW')
          G.job = { i: Math.floor(rand.current() * JOBS.length), born: t, n: G.job.n + 1 }
        }
      }
      ctx.setPower(Math.max(10, G.core * 0.8 + (100 - hp()) * 0.2))
      force()
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx])

  const answer = (b: Bay) => {
    const job = JOBS[G.job.i]
    const t = ctx.getElapsed()
    if (b === job.best) {
      G.meter = Math.min(100, G.meter + T.jobGain + lo.gain)
      ctx.add(20, null, 'ROUTED')
      ctx.audio.tone(520 + G.meter * 4, 100, { type: 'triangle' })
      if (G.meter >= 100) {
        ctx.objective('p3')
        ctx.audio.chord([130, 196, 262, 392, 523], 1800, 0.06)
        end(true)
        return
      }
    } else hurt(T.jobMissCore, 'WRONG ENGINE')
    G.job = { i: Math.floor(rand.current() * JOBS.length), born: t, n: G.job.n + 1 }
    force()
  }

  const boost = (k: 'video' | 'stream') => {
    const useful = G[k] < 70
    G[k] = Math.min(100, G[k] + T.boost)
    if (useful) {
      G.actions += 1
      ctx.add(12, null, 'BALANCED')
    } else ctx.add(1, null, 'TOPPED UP')
    ctx.audio.tone(k === 'video' ? 480 : 560, 60)
    force()
  }

  const t = ctx.getElapsed()
  const el = t - G.surge.start
  const surgeActive = G.phase === 0 && el >= T.surgeTelegraph && el <= T.surgeTelegraph + T.surgeWindow && !G.surge.resolved
  const bossHp = hp()
  const mood = G.core < 30 ? 'urgent' : G.attack.name || G.phase === 0 ? 'alert' : 'calm'
  const job = JOBS[G.job.i]

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === ' ' && G.phase === 0) {
        e.preventDefault()
        G.holding = true
      }
      const idx = ['1', '2', '3'].indexOf(e.key)
      if (idx >= 0 && G.phase === 2) answer(BAYS[idx])
    }
    const up = (e: KeyboardEvent) => e.key === ' ' && release()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex h-full flex-col gap-1.5 overflow-y-auto p-1.5 scroll-thin">
      <div className="flex items-center gap-2">
        <HoloGuide mood={mood} speaking={!!G.attack.name || surgeActive} size={36} />
        <p className="flex-1 text-[11px] text-cyan" aria-live="polite">{G.line}</p>
        <span className="font-pixel text-[8px] text-white">PHASE {G.phase + 1}/3</span>
      </div>
      <div>
        <div className="flex justify-between font-pixel text-[7px] text-white">
          <span>SYSTEM OVERLOAD</span>
          <span>CORE {Math.round(G.core)}%</span>
        </div>
        <div className="mt-0.5 h-3 overflow-hidden rounded bg-navy-2" role="progressbar" aria-label="System overload health" aria-valuenow={Math.round(bossHp)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-rose-500 transition-all" style={{ width: `${bossHp}%` }} />
        </div>
        <div className="mt-0.5 h-1.5 overflow-hidden rounded bg-navy-2" aria-hidden="true">
          <div className="h-full bg-emerald-400" style={{ width: `${Math.min(100, G.core)}%` }} />
        </div>
      </div>

      {G.phase === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          <p className="text-xs text-phosphor/80">Phase 1: shield the core. Blocks {G.blocks}/{T.blocksNeeded}</p>
          <div className={`relative h-5 w-64 overflow-hidden rounded border-2 ${surgeActive ? 'border-emerald-400' : 'border-slate-600'}`}>
            <span className="absolute inset-y-0 bg-emerald-400/50" style={{ left: `${sweet[0]}%`, width: `${sweet[1] - sweet[0]}%` }} />
            <span className="absolute inset-y-0 left-0 bg-cyan" style={{ width: `${G.charge}%` }} />
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              G.holding = true
            }}
            onPointerUp={release}
            onPointerCancel={release}
            aria-label="Shield. Hold, then release in the green while a surge is active."
            className={`min-h-16 w-52 touch-none rounded-lg border-2 font-pixel text-[9px] focus-visible:outline-2 focus-visible:outline-amber ${surgeActive ? 'border-emerald-400 bg-emerald-400/20 text-emerald-200' : 'border-cyan/50 text-cyan'}`}
          >
            HOLD TO CHARGE SHIELD
          </button>
        </div>
      )}

      {G.phase === 1 && (
        <div className="grid flex-1 grid-cols-3 gap-1.5">
          {(['video', 'stream'] as const).map((k) => (
            <section key={k} className="flex flex-col gap-1 rounded border border-cyan/30 bg-navy/80 p-1.5">
              <span className="font-pixel text-[7px] text-white">{k === 'video' ? 'VIDEO EDIT' : 'STREAM'}</span>
              <div className="h-2 overflow-hidden rounded bg-navy-2">
                <div className="h-full" style={{ width: `${G[k]}%`, background: G[k] > 50 ? '#4ade80' : G[k] > 25 ? '#ffb000' : '#f87171' }} />
              </div>
              <button type="button" onClick={() => boost(k)} className="min-h-14 flex-1 rounded border border-amber font-pixel text-[8px] text-amber focus-visible:outline-2 focus-visible:outline-amber">
                BOOST
              </button>
            </section>
          ))}
          <button
            type="button"
            onClick={() => {
              if (!G.dark) return
              G.dark = 0
              G.actions += 1
              ctx.add(15, null, 'RESTORED')
              ctx.audio.sweep(200, 700, 300)
              force()
            }}
            className={`min-h-14 rounded border-2 font-pixel text-[8px] focus-visible:outline-2 focus-visible:outline-amber ${G.dark ? 'animate-pulse border-red-400 bg-red-950/70 text-red-200' : 'border-emerald-400/60 bg-emerald-400/10 text-emerald-300'}`}
          >
            {G.dark ? 'PANEL DARK: TAP' : 'PANEL ONLINE'}
          </button>
          <p className="col-span-3 text-center text-xs text-phosphor/80">Phase 2: balance. Actions {Math.min(G.actions, T.actionsNeeded)}/{T.actionsNeeded}</p>
        </div>
      )}

      {G.phase === 2 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          <p className="text-xs text-phosphor/80">Phase 3: route the final wave. Restart meter {Math.round(G.meter)}%</p>
          <div className="h-3 w-64 overflow-hidden rounded bg-navy-2">
            <div className="h-full bg-emerald-400" style={{ width: `${G.meter}%` }} />
          </div>
          <p className="rounded border border-cyan/50 px-3 py-1 font-pixel text-[9px] text-white">{job.label}</p>
          <div className="flex gap-2">
            {BAYS.map((b, i) => (
              <button key={b} type="button" onClick={() => answer(b)} aria-label={`${b} engine (key ${i + 1})`} className="min-h-14 min-w-24 rounded-lg border-2 border-cyan font-pixel text-[10px] text-cyan hover:bg-cyan/15 focus-visible:outline-2 focus-visible:outline-amber">
                {b}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
