'use client'

import { useEffect, useReducer, useRef } from 'react'
import { motion } from 'framer-motion'
import type { Bay } from './data'
import { MissionShell, type MissionCtx, type ShellProps } from './mission-shell'
import { MISSION_BY_ID, TUNING, rng } from './missions.config'

const T = TUNING.neural
const BAYS: Bay[] = ['CPU', 'GPU', 'NPU']
const BAY_COLOR: Record<Bay, string> = { CPU: '#3b82f6', GPU: '#f59e0b', NPU: '#22d3ee' }

type JobType = 'language' | 'vision' | 'audio' | 'sustained' | 'graphics' | 'general'
const JOBS: Record<JobType, { label: string; best: Bay; ok: Bay[]; work: number; dep: boolean }> = {
  language: { label: 'Language task', best: 'NPU', ok: ['GPU'], work: 2, dep: true },
  vision: { label: 'Vision task', best: 'GPU', ok: ['NPU'], work: 2.4, dep: true },
  audio: { label: 'Audio task', best: 'NPU', ok: ['CPU'], work: 1.6, dep: false },
  sustained: { label: 'Sustained background AI', best: 'NPU', ok: ['CPU'], work: 3.6, dep: false },
  graphics: { label: 'Graphics render', best: 'GPU', ok: ['CPU'], work: 2.2, dep: false },
  general: { label: 'Bursty general task', best: 'CPU', ok: ['GPU'], work: 1.2, dep: false },
}
const ORDER: JobType[] = ['language', 'sustained', 'graphics', 'audio', 'general', 'vision']

type Fit = 'best' | 'ok' | 'wrong'
type Job = { id: number; type: JobType; born: number; supported: boolean; known: boolean; engine?: Bay; fit?: Fit; progress: number }
type Eng = { on: boolean; power: number; heat: number; throttled: boolean; queue: Job[] }

export function MissionNeural(p: ShellProps) {
  return (
    <MissionShell cfg={MISSION_BY_ID.neural} {...p}>
      {(ctx) => <Play ctx={ctx} />}
    </MissionShell>
  )
}

function bestFor(j: Job): Bay {
  const d = JOBS[j.type]
  if (!d.dep || !j.known) return d.best
  if (j.type === 'language') return j.supported ? 'NPU' : 'GPU'
  return j.supported ? 'GPU' : 'CPU'
}

function Play({ ctx }: { ctx: MissionCtx }) {
  const [, force] = useReducer((n: number) => n + 1, 0)
  const rand = useRef(rng(77))
  const g = useRef({
    jobs: [] as Job[],
    eng: { CPU: { on: true, power: 50, heat: 10, throttled: false, queue: [] }, GPU: { on: true, power: 50, heat: 10, throttled: false, queue: [] }, NPU: { on: true, power: 40, heat: 5, throttled: false, queue: [] } } as Record<Bay, Eng>,
    selected: null as number | null,
    def: null as Bay | null,
    next: 0.8,
    n: 0,
    done: 0,
    complete: 0,
    best: 0,
    routed: 0,
    maxHeat: 0,
    ever: false,
    checked: false,
    heatSum: 0,
    ticks: 0,
  })
  const G = g.current

  ctx.onTimeUp.current = () => end(false)
  const end = (won: boolean) => {
    const eff = G.ticks ? Math.max(0, 100 - G.heatSum / G.ticks) : 0
    const acc = G.routed ? G.best / G.routed : 0
    ctx.finish({
      result: won ? 'success' : G.complete >= 60 ? 'partial' : 'failed',
      bonus: Math.round((won ? ctx.getTimeLeft() * T.timePts : 0) + (eff / 100) * T.coolPts + G.complete),
      perfect: won && acc >= 0.85 && !G.ever,
      recap: [
        `The network reached ${Math.round(G.complete)}% complete; ${G.best} of ${G.routed} routed jobs were a best fit.`,
        G.ever ? 'An engine overheated and throttled, so work slowed down.' : 'No engine overheated, so throughput stayed steady.',
        'Right engine for the right job beats maximum power everywhere. This is a game, not a measurement.',
      ],
    })
  }

  const route = (jobId: number, bay: Bay) => {
    const job = G.jobs.find((j) => j.id === jobId)
    if (!job || job.engine) return
    const d = JOBS[job.type]
    const best = bestFor(job)
    const unsure = d.dep && !job.known
    const fit: Fit = unsure ? 'ok' : bay === best ? 'best' : d.ok.includes(bay) || (job.known && bay === d.best) ? 'ok' : 'wrong'
    job.engine = bay
    job.fit = fit
    G.eng[bay].queue.push(job)
    G.selected = null
    G.routed += 1
    if (fit === 'best') {
      G.best += 1
      ctx.add(T.pts.best, null, 'SMOOTH')
      if (G.best >= 5) ctx.objective('route')
    } else if (fit === 'ok') {
      ctx.add(T.pts.ok, null, 'OK, INEFFICIENT')
      G.eng[bay].heat += 4
    } else {
      ctx.miss('STUTTER')
      G.eng[bay].heat += 8
    }
    ctx.audio.tone(bay === 'CPU' ? 600 : bay === 'GPU' ? 300 : 440, bay === 'CPU' ? 40 : 140, { type: bay === 'CPU' ? 'square' : bay === 'GPU' ? 'sawtooth' : 'sine', to: bay === 'GPU' ? 700 : undefined, vol: 0.05 })
    force()
  }

  useEffect(() => {
    ctx.setPower(35)
    const id = setInterval(() => {
      const dt = 0.1
      const t = ctx.getElapsed()
      if (t >= G.next) {
        const type = ORDER[Math.floor(rand.current() * ORDER.length)]
        G.jobs.push({ id: ++G.n, type, born: t, supported: G.n % 2 === 1, known: false, progress: 0 })
        G.next = t + T.spawnEvery
      }
      G.jobs.forEach((j) => {
        if (!j.engine && G.def && t - j.born > T.autoRouteDelay) route(j.id, G.def)
      })
      const expired = G.jobs.filter((j) => !j.engine && t - j.born > T.jobTtl)
      if (expired.length) {
        expired.forEach(() => ctx.miss('JOB LOST'))
        G.jobs = G.jobs.filter((j) => !expired.includes(j))
      }
      let hot = 0
      BAYS.forEach((b) => {
        const e = G.eng[b]
        const head = e.queue[0]
        const mult = e.throttled ? 0.3 : 1
        const power = e.on ? e.power : 0
        if (head) {
          const speed = (power / 100) * T.engineRate[b] * T.fitSpeed[head.fit!] * mult * (b === 'NPU' && head.fit === 'best' ? 1.4 : 1)
          head.progress += speed * dt
          e.heat += (power / 100) * 7 * T.heatRate[b] * T.fitHeat[head.fit!] * dt
          if (head.progress >= JOBS[head.type].work) {
            e.queue.shift()
            G.jobs = G.jobs.filter((j) => j !== head)
            G.done += 1
            G.complete = Math.min(100, G.complete + (T.fitWeight[head.fit!] * 100) / T.goalJobs)
            ctx.audio.tone(500 + G.complete * 4, 90, { type: 'triangle' })
            if (G.complete >= 50) ctx.objective('half')
          }
        } else e.heat += (power / 100) * 1 * dt
        e.heat = Math.max(0, e.heat - T.cool * dt)
        if (e.heat >= T.throttleAt && !e.throttled) {
          e.throttled = true
          G.ever = true
          ctx.audio.tone(130, 400, { type: 'sawtooth', vol: 0.07 })
          ctx.miss(`${b} OVERHEAT`)
        } else if (e.heat < T.recoverAt) e.throttled = false
        e.heat = Math.min(120, e.heat)
        hot = Math.max(hot, e.heat)
      })
      G.maxHeat = Math.max(G.maxHeat, hot)
      G.heatSum += hot
      G.ticks += 1
      ctx.setPower(Math.max(15, G.complete * 0.7 + (100 - hot) * 0.3))
      if (G.complete >= 100) end(true)
      force()
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx])

  const setPower = (b: Bay, v: number) => {
    const others = BAYS.filter((x) => x !== b).reduce((s, x) => s + (G.eng[x].on ? G.eng[x].power : 0), 0)
    G.eng[b].power = Math.max(0, Math.min(v, T.budget - others))
    force()
  }

  const used = BAYS.reduce((s, b) => s + (G.eng[b].on ? G.eng[b].power : 0), 0)
  const loads = BAYS.map((b) => G.eng[b].queue.length)
  const contention = Math.max(...loads) >= T.queueWarn && Math.min(...loads) === 0
  const sel = G.jobs.find((j) => j.id === G.selected)
  const lit = Math.floor((G.complete / 100) * 13)
  const layers = [4, 5, 4]
  let nodeIdx = 0

  return (
    <div className="flex h-full flex-col gap-1 overflow-y-auto p-1.5 scroll-thin">
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 160 46" className="h-12 w-40 shrink-0" role="img" aria-label={`Neural network ${Math.round(G.complete)} percent complete`}>
          {layers.map((n, li) =>
            Array.from({ length: n }, (_, i) => {
              const idx = nodeIdx++
              const x = 20 + li * 60
              const y = 6 + i * (34 / (n - 1))
              const next = layers[li + 1]
              return (
                <g key={`${li}-${i}`}>
                  {next && Array.from({ length: next }, (_, k) => <line key={k} x1={x} y1={y} x2={x + 60} y2={6 + k * (34 / (next - 1))} stroke="#22d3ee" strokeOpacity={idx < lit ? 0.5 : 0.1} strokeWidth="0.7" />)}
                  <circle cx={x} cy={y} r="3.2" fill={idx < lit ? '#c084fc' : '#12304a'} />
                </g>
              )
            }),
          )}
        </svg>
        <div className="flex-1">
          <div className="flex items-center justify-between font-pixel text-[8px] text-white">
            <span>NETWORK {Math.round(G.complete)}%</span>
            <span className="text-slate-300">BUDGET {Math.round(used)}/{T.budget}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded bg-navy-2">
            <div className="h-full bg-purple-400 transition-all" style={{ width: `${G.complete}%` }} />
          </div>
          {contention && <p className="mt-0.5 text-[10px] text-amber">One engine overloaded, others idle. Spread the work.</p>}
        </div>
      </div>
      <div className="flex min-h-14 flex-wrap items-center gap-1" aria-label="Incoming AI jobs">
        {G.jobs.filter((j) => !j.engine).map((j) => (
          <motion.button
            key={j.id}
            type="button"
            drag
            dragSnapToOrigin
            dragMomentum={false}
            onTap={() => {
              G.selected = G.selected === j.id ? null : j.id
              force()
            }}
            onDragEnd={(_, info) => {
              const el = document.elementsFromPoint(info.point.x - window.scrollX, info.point.y - window.scrollY).find((x) => (x as HTMLElement).dataset?.engine) as HTMLElement | undefined
              if (el?.dataset.engine) route(j.id, el.dataset.engine as Bay)
            }}
            aria-pressed={G.selected === j.id}
            aria-label={`${JOBS[j.type].label}${JOBS[j.type].dep ? ', app-dependent' : ''}`}
            className={`min-h-14 touch-none rounded border-2 px-2 text-left text-[10px] text-white focus-visible:outline-2 focus-visible:outline-amber ${G.selected === j.id ? 'border-amber bg-amber/20' : 'border-cyan/50 bg-navy-2'}`}
          >
            {JOBS[j.type].label}
            {JOBS[j.type].dep && <span className="block font-pixel text-[6px] text-amber">{j.known ? (j.supported ? 'SUPPORTED' : 'NOT SUPPORTED') : 'APP-DEPENDENT'}</span>}
          </motion.button>
        ))}
        {sel && JOBS[sel.type].dep && !sel.known && (
          <button
            type="button"
            onClick={() => {
              sel.known = true
              G.checked = true
              ctx.objective('check')
              ctx.add(5, null, sel.supported ? 'SUPPORTED' : 'NOT SUPPORTED')
              force()
            }}
            className="min-h-14 rounded border-2 border-emerald-400 px-2 font-pixel text-[8px] text-emerald-300 focus-visible:outline-2 focus-visible:outline-amber"
          >
            CHECK SUPPORT
          </button>
        )}
        {G.jobs.filter((j) => !j.engine).length === 0 && <span className="text-xs text-slate-400">Waiting for jobs...</span>}
      </div>

      <div className="grid shrink-0 grid-cols-3 gap-1.5">
        {BAYS.map((b) => {
          const e = G.eng[b]
          return (
            <section key={b} aria-label={`${b} engine`} data-engine={b} className={`flex flex-col gap-1 rounded-md border-2 bg-navy/80 p-1.5 ${e.throttled ? 'border-red-400' : ''}`} style={{ borderColor: e.throttled ? undefined : BAY_COLOR[b] }}>
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[9px]" style={{ color: BAY_COLOR[b] }}>{b}</span>
                <button
                  type="button"
                  aria-pressed={e.on}
                  aria-label={`${b} power toggle`}
                  onClick={() => {
                    e.on = !e.on
                    force()
                  }}
                  className={`min-h-9 rounded border px-2 font-pixel text-[7px] focus-visible:outline-2 focus-visible:outline-amber ${e.on ? 'border-emerald-400 text-emerald-300' : 'border-slate-500 text-slate-400'}`}
                >
                  {e.on ? 'ON' : 'OFF'}
                </button>
              </div>
              <input type="range" min={0} max={100} value={e.power} disabled={!e.on} aria-label={`${b} power`} onChange={(ev) => setPower(b, Number(ev.target.value))} className="h-6 w-full" style={{ accentColor: BAY_COLOR[b] }} />
              <div className="h-2 overflow-hidden rounded bg-navy-2" role="progressbar" aria-label={`${b} heat`} aria-valuenow={Math.round(e.heat)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full" style={{ width: `${Math.min(100, e.heat)}%`, background: e.heat > 80 ? '#f87171' : e.heat > 55 ? '#ffb000' : '#4ade80' }} />
              </div>
              <div className="flex min-h-5 flex-wrap content-start gap-0.5 text-[8px] text-phosphor/80">
                {e.queue.map((j) => (
                  <span key={j.id} className={`rounded px-1 ${j.fit === 'best' ? 'bg-emerald-400/20' : j.fit === 'ok' ? 'bg-amber/20' : 'bg-red-400/20'}`}>{JOBS[j.type].label.split(' ')[0]}</span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (G.selected !== null) route(G.selected, b)
                  else {
                    G.def = G.def === b ? null : b
                    force()
                  }
                }}
                className="min-h-14 rounded border px-1 font-pixel text-[7px] text-white focus-visible:outline-2 focus-visible:outline-amber"
                style={{ borderColor: BAY_COLOR[b], background: G.def === b ? `${BAY_COLOR[b]}44` : undefined }}
              >
                {G.selected !== null ? `ROUTE TO ${b}` : G.def === b ? 'DEFAULT: ON' : 'SET DEFAULT'}
              </button>
            </section>
          )
        })}
      </div>
      <p className="text-center text-[9px] text-amber">ILLUSTRATIVE SIMULATION: NPU path not verified in browser. Game scores only; graphics jobs fit the GPU.</p>
    </div>
  )
}
