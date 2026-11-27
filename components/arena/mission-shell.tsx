'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Hand, Keyboard, Mouse, Star, Waves } from 'lucide-react'
import { PBtn, Tag } from './bits'
import type { Zone } from './data'
import { HoloGuide } from './holo-guide'
import type { MissionDef, MissionId } from './missions.config'
import { useStory } from './story-provider'
import { useMissionAudio, type MissionAudio } from './use-mission-audio'

export type Pt = { x: number; y: number }
export type Outcome = 'success' | 'partial' | 'failed'
export type FinishInput = { result: Outcome; bonus?: number; perfect?: boolean; recap: string[] }
export type MissionResult = {
  id: MissionId
  result: Outcome
  score: number
  stars: 0 | 1 | 2 | 3
  timeLeft: number
  accuracy: number
  recap: string[]
}

export type MissionCtx = {
  timeLeft: number
  score: number
  combo: number
  power: number
  reduce: boolean
  audio: MissionAudio
  add: (pts: number, at?: Pt | null, text?: string) => number
  miss: (text?: string, at?: Pt | null) => void
  pt: (e: { clientX: number; clientY: number }) => Pt
  setPower: (p: number | ((p: number) => number)) => void
  objective: (id: string) => void
  zone: (z: Zone | null) => void
  finish: (r: FinishInput) => void
  getElapsed: () => number
  getTimeLeft: () => number
  stats: () => { hits: number; misses: number; combo: number }
  onTimeUp: MutableRefObject<(() => void) | null>
}

export type ShellProps = {
  soundOn: boolean
  onZone: (z: Zone | null) => void
  onResult: (r: MissionResult) => void
  onBack: () => void
  onNext?: () => void
  nextLabel?: string
  extra?: { label: string; onClick: () => void }
  /** Skip the built-in briefing (the campaign shows its own VEGA briefing first). */
  autoStart?: boolean
}

type Phase = 'brief' | 'count' | 'play' | 'result'
type Fx = { id: number; x: number; y: number; text?: string; color: string }

const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n))
const KIND_ICON = { mouse: Mouse, touch: Hand, keys: Keyboard } as const

export function MissionShell({
  cfg,
  children,
  soundOn,
  onZone,
  onResult,
  onBack,
  onNext,
  nextLabel = 'NEXT MISSION',
  extra,
  autoStart,
}: ShellProps & { cfg: MissionDef; children: (ctx: MissionCtx) => ReactNode }) {
  const story = useStory()
  const [prefers, setPrefers] = useState(false)
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefers(m.matches)
    const f = () => setPrefers(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  const reduce = story.reduce || prefers
  const reduceRef = useRef(reduce)
  reduceRef.current = reduce

  const audio = useMissionAudio(soundOn)
  const [run, setRun] = useState(0)
  const [phase, setPhase] = useState<Phase>(autoStart ? 'count' : 'brief')
  const [step, setStep] = useState(3)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [power, setPowerState] = useState(50)
  const [timeLeft, setTimeLeft] = useState(cfg.seconds)
  const [checked, setChecked] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const [fx, setFx] = useState<Fx[]>([])
  const [glow, setGlow] = useState<{ k: number; c: string } | null>(null)
  const [shake, setShake] = useState(0)
  const [result, setResult] = useState<MissionResult | null>(null)

  const areaRef = useRef<HTMLDivElement>(null)
  const timeUp = useRef<(() => void) | null>(null)
  const r = useRef({ score: 0, streak: 0, power: 50, hits: 0, misses: 0, start: 0, over: false, fx: 0, checked: [] as string[] })
  const props = useRef({ cfg, onResult, onZone })
  props.current = { cfg, onResult, onZone }

  const api = useMemo(() => {
    const spawn = (x: number, y: number, text: string | undefined, color: string) => {
      const id = ++r.current.fx
      setFx((f) => [...f.slice(-12), { id, x, y, text, color }])
      setTimeout(() => setFx((f) => f.filter((o) => o.id !== id)), 900)
    }
    const flash = (c: string) => setGlow({ k: ++r.current.fx, c })
    const setPower = (p: number | ((p: number) => number)) => {
      const next = clamp(typeof p === 'function' ? p(r.current.power) : p)
      r.current.power = next
      setPowerState(next)
    }
    const pt = (e: { clientX: number; clientY: number }): Pt => {
      const b = areaRef.current?.getBoundingClientRect()
      return b ? { x: e.clientX - b.left, y: e.clientY - b.top } : { x: 0, y: 0 }
    }
    const centre = (): Pt => {
      const b = areaRef.current?.getBoundingClientRect()
      return { x: (b?.width ?? 300) / 2, y: (b?.height ?? 200) / 2 }
    }
    const add = (pts: number, at?: Pt | null, text?: string) => {
      const mult = 1 + Math.min(3, Math.floor(r.current.streak / 4))
      const gain = Math.round(pts * mult)
      r.current.score += gain
      r.current.streak += 1
      r.current.hits += 1
      setScore(r.current.score)
      setStreak(r.current.streak)
      setPower((p) => p + 2)
      const p = at ?? centre()
      spawn(p.x, p.y, text ?? `+${gain}`, '#4ade80')
      flash('rgba(74,222,128,0.55)')
      return gain
    }
    const miss = (text?: string, at?: Pt | null) => {
      r.current.streak = 0
      r.current.misses += 1
      setStreak(0)
      setPower((p) => p - 5)
      const p = at ?? centre()
      spawn(p.x, p.y, text ?? 'MISS', '#f87171')
      flash('rgba(248,113,113,0.65)')
      setShake((k) => k + 1)
    }
    const objective = (id: string) => {
      if (r.current.checked.includes(id)) return
      r.current.checked = [...r.current.checked, id]
      setChecked(r.current.checked)
      const o = props.current.cfg.objectives.find((x) => x.id === id)
      if (o) {
        setToast(o.text)
        setTimeout(() => setToast((t) => (t === o.text ? null : t)), 1600)
      }
    }
    const finish = (input: FinishInput) => {
      if (r.current.over) return
      r.current.over = true
      audio.stopAll()
      const final = r.current.score + Math.round(input.bonus ?? 0)
      const [good, great] = props.current.cfg.stars
      let stars: 0 | 1 | 2 | 3 = 0
      if (input.result !== 'failed') stars = final >= great && input.perfect ? 3 : final >= good ? 2 : 1
      const total = r.current.hits + r.current.misses
      const left = Math.max(0, props.current.cfg.seconds - (performance.now() - r.current.start) / 1000)
      const res: MissionResult = {
        id: props.current.cfg.id,
        result: input.result,
        score: final,
        stars,
        timeLeft: left,
        accuracy: total ? r.current.hits / total : 0,
        recap: input.recap.slice(0, 3),
      }
      if (input.result === 'success') setPower(100)
      setResult(res)
      setPhase('result')
      props.current.onResult(res)
    }
    return {
      add,
      miss,
      pt,
      setPower,
      objective,
      finish,
      zone: (z: Zone | null) => props.current.onZone(z),
      getElapsed: () => (performance.now() - r.current.start) / 1000,
      getTimeLeft: () => Math.max(0, props.current.cfg.seconds - (performance.now() - r.current.start) / 1000),
      stats: () => ({ hits: r.current.hits, misses: r.current.misses, combo: 1 + Math.min(3, Math.floor(r.current.streak / 4)) }),
    }
  }, [audio])

  useEffect(() => {
    if (phase !== 'brief') return
    const t = setTimeout(() => setPhase('count'), 3000)
    return () => clearTimeout(t)
  }, [phase, run])

  useEffect(() => {
    if (phase !== 'count') return
    setStep(3)
    audio.tone(440, 90)
    let n = 3
    const id = setInterval(() => {
      n -= 1
      setStep(n)
      audio.tone(n === 0 ? 880 : 440, n === 0 ? 220 : 90)
      if (n < 0) {
        clearInterval(id)
        setPhase('play')
      }
    }, 700)
    return () => clearInterval(id)
  }, [phase, run, audio])

  useEffect(() => {
    if (phase !== 'play') return
    r.current.start = performance.now()
    const id = setInterval(() => {
      const left = api.getTimeLeft()
      setTimeLeft(left)
      if (left <= 0) {
        clearInterval(id)
        timeUp.current?.()
        api.finish({ result: 'failed', recap: ['Time ran out before the objective was met.', 'Retry with a calmer, steadier rhythm.', 'Every attempt teaches the arena something new.'] })
      }
    }, 100)
    return () => clearInterval(id)
  }, [phase, run, api])

  const secsLeft = Math.ceil(timeLeft)
  useEffect(() => {
    if (phase === 'play' && secsLeft <= 5 && secsLeft > 0) audio.tone(900, 60, { vol: 0.04 })
  }, [secsLeft, phase, audio])

  const retry = useCallback(() => {
    r.current = { score: 0, streak: 0, power: 50, hits: 0, misses: 0, start: 0, over: false, fx: r.current.fx, checked: [] }
    timeUp.current = null
    setScore(0)
    setStreak(0)
    setPowerState(50)
    setTimeLeft(cfg.seconds)
    setChecked([])
    setToast(null)
    setFx([])
    setResult(null)
    setRun((n) => n + 1)
    setPhase('count')
  }, [cfg.seconds])

  const combo = 1 + Math.min(3, Math.floor(streak / 4))
  // One stable object, mutated each render, so mission effects keyed on ctx run once.
  const ctxRef = useRef({} as MissionCtx)
  const ctx = Object.assign(ctxRef.current, api, { timeLeft, score, combo, power, reduce, audio, onTimeUp: timeUp })
  const urgent = phase === 'play' && timeLeft <= 5
  const ringLen = 2 * Math.PI * 15

  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        <svg viewBox="0 0 36 36" className="size-9 shrink-0" role="img" aria-label={`${secsLeft} seconds left`}>
          <circle cx="18" cy="18" r="15" fill="none" stroke="#12304a" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke={urgent ? '#f87171' : cfg.color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${(timeLeft / cfg.seconds) * ringLen} ${ringLen}`}
            transform="rotate(-90 18 18)"
          />
          <text x="18" y="21.5" textAnchor="middle" fontSize="9" fill={urgent ? '#f87171' : '#e6faff'} fontFamily="monospace">
            {secsLeft}
          </text>
        </svg>
        <span className="rounded bg-navy-2 px-2 py-1 font-pixel text-[9px] text-cyan" aria-live="off">
          SCORE {score}
        </span>
        <span className={`rounded px-2 py-1 font-pixel text-[9px] ${combo > 1 ? 'bg-amber text-navy' : 'bg-navy-2 text-phosphor/70'}`}>x{combo}</span>
        <div className="flex min-w-[88px] flex-1 items-center gap-1.5" title="STORY METER, not a hardware reading">
          <span className="font-pixel text-[7px] text-phosphor/70">CORE</span>
          <div className="h-2 flex-1 overflow-hidden rounded bg-navy-2">
            <div className="h-full transition-all duration-300" style={{ width: `${power}%`, background: power < 30 ? '#f87171' : cfg.color }} />
          </div>
        </div>
        <Tag kind="SIMULATED">SIMULATED / ILLUSTRATIVE</Tag>
        <button
          type="button"
          onClick={story.toggleReduce}
          aria-pressed={reduce}
          aria-label="Reduce motion"
          className="flex min-h-9 items-center gap-1 rounded border border-slate-600 px-2 font-pixel text-[7px] text-slate-300 aria-pressed:border-cyan aria-pressed:text-cyan focus-visible:outline-2 focus-visible:outline-amber"
        >
          <Waves className="size-3" aria-hidden="true" /> {reduce ? 'CALM' : 'MOTION'}
        </button>
      </div>
      <ul className="flex flex-wrap gap-1" aria-label="Objectives">
        {cfg.objectives.map((o) => (
          <li
            key={o.id}
            className={`rounded-full border px-2 py-0.5 text-[10px] ${checked.includes(o.id) ? 'border-emerald-400 bg-emerald-400/15 text-emerald-300' : 'border-slate-600 text-slate-400'}`}
          >
            {checked.includes(o.id) ? 'Done: ' : ''}
            {o.text}
          </li>
        ))}
      </ul>

      <motion.div
        key={`shake-${shake}`}
        animate={!reduce && shake ? { x: [0, -7, 6, -4, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        ref={areaRef}
        className="relative min-h-[240px] flex-1 overflow-hidden rounded-lg border border-cyan/25 bg-[#02091a]"
      >
        <Reactor power={power} reduce={reduce} color={cfg.color} />
        <div className="relative z-10 h-full">{phase === 'play' && <div key={run} className="h-full">{children(ctx)}</div>}</div>

        <AnimatePresence>
          {glow && (
            <motion.div
              key={glow.k}
              initial={{ opacity: 0.9 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.2 : 0.5 }}
              className="pointer-events-none absolute inset-0 z-20"
              style={{ boxShadow: `inset 0 0 36px 6px ${glow.c}` }}
            />
          )}
        </AnimatePresence>
        {fx.map((f) => (
          <div key={f.id} className="pointer-events-none absolute z-20" style={{ left: f.x, top: f.y }} aria-hidden="true">
            {!reduce && (
              <>
                <motion.span
                  initial={{ scale: 0.2, opacity: 0.8 }}
                  animate={{ scale: 2.4, opacity: 0 }}
                  transition={{ duration: 0.6 }}
                  className="absolute -left-4 -top-4 size-8 rounded-full border-2"
                  style={{ borderColor: f.color }}
                />
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <motion.span
                    key={i}
                    initial={{ x: 0, y: 0, opacity: 1 }}
                    animate={{ x: Math.cos((i / 6) * Math.PI * 2) * 26, y: Math.sin((i / 6) * Math.PI * 2) * 26, opacity: 0 }}
                    transition={{ duration: 0.55 }}
                    className="absolute size-1.5 rounded-full"
                    style={{ background: f.color }}
                  />
                ))}
              </>
            )}
            {f.text && (
              <motion.span
                initial={{ y: 0, opacity: 1 }}
                animate={{ y: reduce ? 0 : -34, opacity: 0 }}
                transition={{ duration: 0.9 }}
                className="absolute -translate-x-1/2 whitespace-nowrap font-pixel text-[10px]"
                style={{ color: f.color }}
              >
                {f.text}
              </motion.span>
            )}
          </div>
        ))}

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className="pointer-events-none absolute left-1/2 top-2 z-30 -translate-x-1/2 rounded border border-cyan bg-navy/90 px-3 py-1 font-pixel text-[8px] text-cyan shadow-[0_0_14px_rgba(0,199,253,0.5)]"
            >
              OBJECTIVE COMPLETE: {toast}
            </motion.div>
          )}
        </AnimatePresence>

        {phase === 'brief' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-navy/90 p-3 text-center" role="dialog" aria-label={`${cfg.name} briefing`}>
            <div className="flex items-center gap-2">
              <HoloGuide mood="calm" size={52} />
              <div className="text-left">
                <p className="font-pixel text-[8px] text-slate-400">MISSION {cfg.n}</p>
                <h3 className="font-pixel text-xs" style={{ color: cfg.color }}>
                  {cfg.name}
                </h3>
              </div>
            </div>
            <p className="max-w-md text-sm text-phosphor">{cfg.objective}</p>
            <ul className="flex flex-wrap justify-center gap-2" aria-label="Controls">
              {cfg.controls.map((c) => {
                const Icon = KIND_ICON[c.kind]
                return (
                  <li key={c.text} className="flex items-center gap-1 rounded border border-cyan/30 px-2 py-1 text-[10px] text-phosphor/80">
                    <Icon className="size-3 text-cyan" aria-hidden="true" /> {c.text}
                  </li>
                )
              })}
            </ul>
            <div className="h-1 w-40 overflow-hidden rounded bg-navy-2" aria-hidden="true">
              <motion.div key={run} className="h-full bg-cyan" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 3, ease: 'linear' }} />
            </div>
            <PBtn autoFocus variant="amber" onClick={() => setPhase('count')}>
              SKIP BRIEFING
            </PBtn>
          </div>
        )}
        {phase === 'count' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-navy/70" role="status" aria-live="assertive">
            <motion.span
              key={step}
              initial={reduce ? false : { scale: 1.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="font-pixel text-4xl"
              style={{ color: step === 0 ? '#4ade80' : cfg.color }}
            >
              {step > 0 ? step : 'GO'}
            </motion.span>
          </div>
        )}
        {phase === 'result' && result && (
          <ResultView cfg={cfg} res={result} reduce={reduce} onRetry={retry} onBack={onBack} onNext={result.result !== 'failed' ? onNext : undefined} nextLabel={nextLabel} extra={result.result === 'success' ? extra : undefined} />
        )}
      </motion.div>
    </div>
  )
}

function Reactor({ power, reduce, color }: { power: number; reduce: boolean; color: string }) {
  const unstable = power < 30
  return (
    <motion.svg
      viewBox="0 0 200 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      animate={reduce ? { opacity: 0.25 + power / 160 } : unstable ? { opacity: [0.15, 0.4, 0.1, 0.35, 0.2] } : { opacity: 0.25 + power / 160 }}
      transition={unstable && !reduce ? { duration: 0.6, repeat: Infinity } : { duration: 0.6 }}
    >
      <motion.g
        style={{ transformOrigin: '100px 100px' }}
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 20 + power * 0.5, repeat: Infinity, ease: 'linear' }}
      >
        {[30, 52, 74, 96].map((rad, i) => (
          <circle key={rad} cx="100" cy="100" r={rad} fill="none" stroke={unstable ? '#f87171' : color} strokeWidth="0.6" strokeDasharray={`${6 + i * 4} ${10 - i}`} opacity={0.35 + power / 200} />
        ))}
      </motion.g>
      <circle cx="100" cy="100" r={10 + power / 12} fill={unstable ? '#f87171' : color} opacity={0.08 + power / 500} />
    </motion.svg>
  )
}

function ResultView({
  cfg,
  res,
  reduce,
  onRetry,
  onBack,
  onNext,
  nextLabel,
  extra,
}: {
  cfg: MissionDef
  res: MissionResult
  reduce: boolean
  onRetry: () => void
  onBack: () => void
  onNext?: () => void
  nextLabel: string
  extra?: { label: string; onClick: () => void }
}) {
  const label = res.result === 'success' ? 'SUCCESS' : res.result === 'partial' ? 'PARTIAL' : 'FAILED'
  const tone = res.result === 'success' ? 'text-emerald-300' : res.result === 'partial' ? 'text-amber' : 'text-red-300'
  return (
    <div className="absolute inset-0 z-40 overflow-y-auto bg-navy/95 p-3 scroll-thin" role="dialog" aria-label={`${cfg.name} result`}>
      {res.result === 'success' && !reduce && (
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.1, opacity: 0.8 }}
          animate={{ scale: cfg.id === 'showdown' ? 9 : 5, opacity: 0 }}
          transition={{ duration: 1.2 }}
          className="pointer-events-none absolute left-1/2 top-1/3 size-24 -translate-x-1/2 rounded-full border-4"
          style={{ borderColor: cfg.color }}
        />
      )}
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <h3 className={`font-pixel text-sm ${tone}`}>{label}</h3>
        <div className="flex gap-0.5" role="img" aria-label={`${res.stars} of 3 stars`}>
          {[1, 2, 3].map((n) => (
            <Star key={n} className={`size-5 ${n <= res.stars ? 'fill-amber text-amber' : 'text-slate-600'}`} aria-hidden="true" />
          ))}
        </div>
      </div>
      <dl className="relative mt-2 grid grid-cols-3 gap-2 text-center">
        {[
          ['GAME SCORE', res.score],
          ['TIME LEFT', `${res.timeLeft.toFixed(1)}s`],
          ['ACCURACY', `${Math.round(res.accuracy * 100)}%`],
        ].map(([k, v]) => (
          <div key={k} className="rounded border border-cyan/25 bg-navy-2 p-2">
            <dt className="font-pixel text-[7px] text-slate-400">{k}</dt>
            <dd className="mt-1 font-pixel text-[11px] text-cyan">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="relative mt-2 rounded-md border border-emerald-400/50 bg-emerald-400/10 p-2">
        <p className="font-pixel text-[8px] text-emerald-300">HOW YOUR ACTIONS CHANGED THE ARENA</p>
        <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-phosphor">
          {res.recap.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </div>
      <p className="relative mt-1 text-[10px] text-slate-400">Game scores only. Nothing here is a hardware measurement.</p>
      <div className="relative mt-2 flex flex-wrap gap-2">
        <PBtn autoFocus onClick={onRetry}>
          RETRY
        </PBtn>
        {onNext && (
          <PBtn variant="amber" onClick={onNext}>
            {nextLabel}
          </PBtn>
        )}
        {extra && (
          <PBtn variant="amber" onClick={extra.onClick}>
            {extra.label}
          </PBtn>
        )}
        <PBtn variant="ghost" onClick={onBack}>
          BACK TO HUB
        </PBtn>
      </div>
    </div>
  )
}
