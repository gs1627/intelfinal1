'use client'

import { useEffect, useReducer, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Tag } from './bits'
import { MissionShell, type MissionCtx, type ShellProps } from './mission-shell'
import { MISSION_BY_ID, TUNING, rng } from './missions.config'

const T = TUNING.blackout
type PanelId = 'power' | 'cooling' | 'comms' | 'display' | 'storage' | 'security'
const PANELS: { id: PanelId; name: string }[] = [
  { id: 'power', name: 'Power Grid' },
  { id: 'cooling', name: 'Cooling' },
  { id: 'comms', name: 'Comms' },
  { id: 'display', name: 'Display' },
  { id: 'storage', name: 'Storage' },
  { id: 'security', name: 'Security' },
]
const WIRE_COLORS = ['#f87171', '#4ade80', '#38bdf8']
const PATHS = [
  [0, 1, 2, 5, 8],
  [6, 3, 4, 5, 2],
  [0, 3, 6, 7, 8],
]

export function MissionBlackout(p: ShellProps) {
  return (
    <MissionShell cfg={MISSION_BY_ID.blackout} {...p}>
      {(ctx) => <Play ctx={ctx} />}
    </MissionShell>
  )
}

type Done = (ok: boolean) => void

function Dial({ target, onDone, ctx }: { target: number; onDone: Done; ctx: MissionCtx }) {
  const [angle, setAngle] = useState(0)
  const drag = useRef(false)
  const ref = useRef<HTMLDivElement>(null)
  const set = (e: React.PointerEvent) => {
    const b = ref.current?.getBoundingClientRect()
    if (!b) return
    setAngle((Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)) * 180) / Math.PI + 90)
  }
  const confirm = () => {
    const d = Math.abs((((angle - target) % 360) + 540) % 360 - 180)
    ctx.audio.tone(300, 80, { type: 'square' })
    onDone(180 - d <= 14)
  }
  return (
    <div
      ref={ref}
      tabIndex={0}
      role="slider"
      aria-label="Dial. Arrow keys rotate, Enter confirms."
      aria-valuenow={Math.round(angle)}
      aria-valuemin={-180}
      aria-valuemax={180}
      onPointerDown={(e) => {
        drag.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        set(e)
      }}
      onPointerMove={(e) => drag.current && set(e)}
      onPointerUp={() => {
        drag.current = false
        confirm()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') setAngle((a) => a + 15)
        if (e.key === 'ArrowLeft') setAngle((a) => a - 15)
        if (e.key === 'Enter') confirm()
      }}
      className="relative mx-auto size-24 touch-none rounded-full border-2 border-cyan/60 bg-navy-2 focus-visible:outline-2 focus-visible:outline-amber"
    >
      <span className="absolute left-1/2 top-0 h-3 w-1 -translate-x-1/2 rounded bg-emerald-400" style={{ transformOrigin: '50% 48px', transform: `translateX(-50%) rotate(${target}deg)` }} />
      <span className="absolute left-1/2 top-2 h-10 w-1.5 -translate-x-1/2 rounded bg-amber" style={{ transformOrigin: '50% 40px', transform: `translateX(-50%) rotate(${angle}deg)` }} />
    </div>
  )
}

function Hold({ onDone, ctx }: { onDone: Done; ctx: MissionCtx }) {
  const [v, setV] = useState(0)
  const [on, setOn] = useState(false)
  const val = useRef(0)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => {
      val.current = Math.min(100, val.current + 3)
      setV(val.current)
      ctx.audio.hum(100 + val.current * 3)
    }, 50)
    return () => clearInterval(id)
  }, [on, ctx])
  const end = () => {
    if (!on) return
    setOn(false)
    ctx.audio.hum(null)
    const ok = val.current >= 62 && val.current <= 88
    val.current = 0
    setV(0)
    onDone(ok)
  }
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        setOn(true)
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && setOn(true)}
      onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && end()}
      className="relative mx-auto flex min-h-14 w-full touch-none flex-col justify-center overflow-hidden rounded border border-cyan/50 px-2 font-pixel text-[8px] text-white focus-visible:outline-2 focus-visible:outline-amber"
    >
      HOLD, RELEASE IN GREEN
      <span className="relative mt-1 block h-3 rounded bg-navy-2">
        <span className="absolute inset-y-0 rounded bg-emerald-400/50" style={{ left: '62%', width: '26%' }} />
        <span className="absolute inset-y-0 left-0 rounded bg-cyan" style={{ width: `${v}%` }} />
      </span>
    </button>
  )
}

function Wires({ onDone, ctx, seed }: { onDone: Done; ctx: MissionCtx; seed: number }) {
  const order = useRef([0, 1, 2].sort(() => rng(seed)() - 0.5))
  const [left, setLeft] = useState<number | null>(null)
  const [linked, setLinked] = useState<number[]>([])
  const pick = (right: number) => {
    if (left === null) return
    if (left === right) {
      ctx.audio.noise(120, { freq: 4000, vol: 0.07 })
      const next = [...linked, left]
      setLinked(next)
      setLeft(null)
      if (next.length === 3) onDone(true)
    } else {
      setLeft(null)
      onDone(false)
    }
  }
  return (
    <div className="flex items-center justify-between gap-6 px-2">
      <div className="flex flex-col gap-1">
        {[0, 1, 2].map((i) => (
          <button key={i} type="button" aria-label={`Left wire ${i + 1}`} disabled={linked.includes(i)} onClick={() => setLeft(i)} className="size-9 rounded-full border-2" style={{ background: WIRE_COLORS[i], borderColor: left === i ? '#fff' : 'transparent', opacity: linked.includes(i) ? 0.35 : 1 }} />
        ))}
      </div>
      <div className="flex flex-col gap-1">
        {order.current.map((c) => (
          <button key={c} type="button" aria-label={`Right socket ${c + 1}`} disabled={linked.includes(c)} onClick={() => pick(c)} className="size-9 rounded border-2" style={{ background: WIRE_COLORS[c], borderColor: '#0b1b33', opacity: linked.includes(c) ? 0.35 : 0.9 }} />
        ))}
      </div>
    </div>
  )
}

function Breakers({ onDone, ctx, seed }: { onDone: Done; ctx: MissionCtx; seed: number }) {
  const seq = useRef(['A', 'B', 'C', 'D'].sort(() => rng(seed)() - 0.5))
  const [n, setN] = useState(0)
  return (
    <div>
      <p className="text-center font-pixel text-[8px] text-amber">ORDER: {seq.current.join(' ')}</p>
      <div className="mt-1 flex justify-center gap-1">
        {['A', 'B', 'C', 'D'].map((l) => (
          <button
            key={l}
            type="button"
            aria-label={`Breaker ${l}`}
            onClick={() => {
              ctx.audio.tone(140, 90, { type: 'square' })
              if (seq.current[n] !== l) {
                setN(0)
                return onDone(false)
              }
              if (n + 1 === 4) return onDone(true)
              setN(n + 1)
            }}
            className={`size-11 rounded border-2 font-pixel text-[10px] ${seq.current.indexOf(l) < n ? 'border-emerald-400 bg-emerald-400/30 text-white' : 'border-slate-500 text-slate-200'}`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  )
}

function Trace({ onDone, ctx, seed }: { onDone: Done; ctx: MissionCtx; seed: number }) {
  const path = PATHS[seed % PATHS.length]
  const [n, setN] = useState(0)
  return (
    <div className="mx-auto grid w-[132px] grid-cols-3 gap-1">
      {Array.from({ length: 9 }, (_, i) => {
        const idx = path.indexOf(i)
        return (
          <button
            key={i}
            type="button"
            aria-label={`Cell ${i + 1}${idx >= 0 ? `, step ${idx + 1}` : ''}`}
            onClick={() => {
              ctx.audio.tone(300 + n * 80, 60, { type: 'triangle' })
              if (path[n] !== i) {
                setN(0)
                return onDone(false)
              }
              if (n + 1 === path.length) return onDone(true)
              setN(n + 1)
            }}
            className={`h-10 rounded border text-[9px] ${idx >= 0 && idx < n ? 'border-emerald-400 bg-emerald-400/40 text-white' : idx >= 0 ? 'border-cyan/60 text-cyan' : 'border-slate-700 text-transparent'}`}
          >
            {idx >= 0 ? idx + 1 : '.'}
          </button>
        )
      })}
    </div>
  )
}

function Play({ ctx }: { ctx: MissionCtx }) {
  const [, force] = useReducer((n: number) => n + 1, 0)
  const g = useRef({
    restored: [] as PanelId[],
    active: [] as PanelId[],
    progress: {} as Partial<Record<PanelId, number>>,
    round: {} as Partial<Record<PanelId, number>>,
    battery: 100,
    live: 80,
    saver: false,
    liveOk: 0,
    total: 0,
    over: false,
  })
  const [mouse, setMouse] = useState({ x: 50, y: 30 })
  const G = g.current
  const speed = (G.live < T.liveThreshold ? T.slowSpeed : 1) * (G.saver ? T.saverSpeed : 1)
  const left = ctx.getTimeLeft()

  ctx.onTimeUp.current = () => end()
  const end = () => {
    if (G.over) return
    G.over = true
    const n = G.restored.length
    const liveRatio = G.total ? G.liveOk / G.total : 0
    ctx.finish({
      result: n >= 6 ? 'success' : n >= 4 ? 'partial' : 'failed',
      bonus: Math.round(n * 20 + liveRatio * T.livePts + G.battery * T.batteryPts),
      perfect: n >= 6 && liveRatio > 0.8 && G.battery > 30,
      recap: [
        `${n} of 6 systems restored; each one lit a section of the arena.`,
        `The live feed stayed healthy ${Math.round(liveRatio * 100)}% of the time, and battery reserve ended at ${Math.round(G.battery)}%.`,
        'Efficiency and responsiveness both matter in real work. Power saver slows drain and slows responses (ILLUSTRATIVE).',
      ],
    })
  }

  useEffect(() => {
    ctx.setPower(15)
    ctx.audio.sweep(220, 40, 1100, 'sawtooth')
    const id = setInterval(() => {
      if (G.over) return
      const dt = 0.1
      G.battery = Math.max(0, G.battery - (T.drainBase + T.drainPerActive * G.active.length) * (G.saver ? T.saverDrain : 1) * dt)
      G.live = Math.max(0, G.live - T.liveDecay * dt)
      G.total += dt
      if (G.live >= T.liveThreshold) G.liveOk += dt
      else if (Math.random() < 0.05) ctx.audio.tone(90, 120, { type: 'sawtooth', vol: 0.03 })
      ctx.setPower(Math.max(10, G.restored.length * 15 + G.live / 10 + G.battery / 10))
      if (G.battery <= 0) {
        G.battery = 0
        end()
      }
      force()
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx])

  const toggle = (id: PanelId) => {
    if (G.restored.includes(id)) return
    if (G.active.includes(id)) G.active = G.active.filter((x) => x !== id)
    else if (G.active.length < T.maxActive) G.active = [...G.active, id]
    else ctx.miss('MAX 3 ACTIVE')
    force()
  }

  const result = (id: PanelId, ok: boolean) => {
    if (!ok) {
      ctx.miss('FAULT')
      G.round[id] = (G.round[id] ?? 0) + 1
      force()
      return
    }
    G.progress[id] = (G.progress[id] ?? 0) + 100 * speed
    G.round[id] = (G.round[id] ?? 0) + 1
    if ((G.progress[id] ?? 0) >= 99) {
      G.restored = [...G.restored, id]
      G.active = G.active.filter((x) => x !== id)
      ctx.add(T.restorePts, null, 'RESTORED')
      ctx.audio.sweep(200, 900, 420, 'sawtooth')
      const n = G.restored.length
      if (n === 1) ctx.objective('first')
      if (n === 3) ctx.objective('half')
      if (n === 6) {
        ctx.objective('all')
        end()
      }
    } else ctx.add(T.stepPts, null, 'PARTIAL')
    force()
  }

  const widget = (id: PanelId) => {
    const seed = (G.round[id] ?? 0) + PANELS.findIndex((p) => p.id === id) * 7 + 3
    const key = `${id}-${G.round[id] ?? 0}`
    const done: Done = (ok) => result(id, ok)
    switch (id) {
      case 'power':
        return <Dial key={key} ctx={ctx} target={[60, -80, 120][seed % 3]} onDone={done} />
      case 'security':
        return <Dial key={key} ctx={ctx} target={[-120, 90, 30][seed % 3]} onDone={done} />
      case 'cooling':
        return <Hold key={key} ctx={ctx} onDone={done} />
      case 'comms':
        return <Wires key={key} ctx={ctx} seed={seed} onDone={done} />
      case 'display':
        return <Breakers key={key} ctx={ctx} seed={seed} onDone={done} />
      case 'storage':
        return <Trace key={key} ctx={ctx} seed={seed} onDone={done} />
    }
  }

  const dark = Math.max(0.15, 0.94 - G.restored.length * 0.14)
  const dead = G.battery <= 0 || left <= 0

  return (
    <div className="flex h-full flex-col gap-1.5 overflow-y-auto p-1.5 scroll-thin">
      <div className="flex gap-1" aria-hidden="true">
        {PANELS.map((p) => (
          <span key={p.id} className={`h-1.5 flex-1 rounded transition-all duration-500 ${G.restored.includes(p.id) ? 'bg-emerald-300 shadow-[0_0_10px_#6ee7b7]' : 'bg-slate-800'}`} />
        ))}
      </div>
      <div
        className="relative grid grid-cols-3 gap-1 md:grid-cols-6"
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          setMouse({ x: e.clientX - b.left, y: e.clientY - b.top })
        }}
      >
        {PANELS.map((p) => {
          const on = G.restored.includes(p.id)
          const act = G.active.includes(p.id)
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={act}
              aria-label={`${p.name}: ${on ? 'restored' : act ? 'active' : 'dead'}`}
              onClick={() => toggle(p.id)}
              className={`relative z-20 min-h-14 rounded border-2 px-1 font-pixel text-[7px] focus-visible:outline-2 focus-visible:outline-amber ${on ? 'border-emerald-400 bg-emerald-400/25 text-white' : act ? 'border-amber bg-amber/15 text-amber' : 'border-slate-700 bg-navy-2 text-slate-300'}`}
            >
              {p.name}
              <span className="block text-[7px] opacity-80">{on ? 'ONLINE' : act ? `${Math.round(G.progress[p.id] ?? 0)}%` : 'OFFLINE'}</span>
            </button>
          )
        })}
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{ background: `radial-gradient(circle 70px at ${mouse.x}px ${mouse.y}px, transparent 0, rgba(1,4,12,${dark * 0.6}) 100%)` }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex min-w-32 flex-1 flex-col gap-0.5">
          <span className="font-pixel text-[7px] text-white">LIVE FEED {Math.round(G.live)}%</span>
          <div className="h-2 overflow-hidden rounded bg-navy-2">
            <div className={`h-full ${G.live < T.liveThreshold ? 'bg-red-400' : 'bg-cyan'}`} style={{ width: `${G.live}%` }} />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            G.live = Math.min(100, G.live + T.liveBoost)
            ctx.audio.tone(520, 60)
            force()
          }}
          className="min-h-14 rounded border-2 border-cyan px-3 font-pixel text-[8px] text-cyan focus-visible:outline-2 focus-visible:outline-amber"
        >
          KEEP ALIVE
        </button>
        <div className="flex min-w-32 flex-1 flex-col gap-0.5">
          <span className="font-pixel text-[7px] text-white">BATTERY RESERVE {Math.round(G.battery)}%</span>
          <div className="h-2 overflow-hidden rounded bg-navy-2">
            <div className={`h-full ${G.battery < 25 ? 'bg-red-400' : 'bg-emerald-400'}`} style={{ width: `${G.battery}%` }} />
          </div>
        </div>
        <button
          type="button"
          aria-pressed={G.saver}
          onClick={() => {
            G.saver = !G.saver
            force()
          }}
          className={`min-h-14 rounded border-2 px-2 font-pixel text-[8px] focus-visible:outline-2 focus-visible:outline-amber ${G.saver ? 'border-emerald-400 text-emerald-300' : 'border-slate-500 text-slate-300'}`}
        >
          POWER SAVER {G.saver ? 'ON' : 'OFF'}
        </button>
        <Tag kind="ILLUSTRATIVE" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-1.5">
        {G.active.map((id) => (
          <div key={id} className="rounded-md border border-amber/50 bg-navy/80 p-1.5">
            <p className="mb-1 font-pixel text-[7px] text-amber">{PANELS.find((p) => p.id === id)?.name}</p>
            {widget(id)}
          </div>
        ))}
        {G.active.length === 0 && <p className="col-span-3 py-2 text-center text-xs text-phosphor/70">Tap up to 3 dark panels to start restoring them. More at once drains the battery faster.</p>}
      </div>
      {(dead || G.live < T.liveThreshold) && (
        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30" animate={ctx.reduce ? { opacity: 0.15 } : { opacity: dead ? [0, 0.35, 0] : [0, 0.12, 0] }} transition={{ duration: 0.7, repeat: Infinity }} style={{ background: '#f87171' }} />
      )}
    </div>
  )
}
