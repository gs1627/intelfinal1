'use client'

import { useEffect, useRef, useState } from 'react'
import { BatteryCharging, WifiOff } from 'lucide-react'
import { GameFrame, PBtn, Tag, beep, useGameClock } from './bits'
import type { Typing } from './data'

type GameProps = { soundOn: boolean; onScore: (n: number) => void; onExit: () => void }

/* ---------- BATTERY.SSD ---------- */
export function BatteryGame({ soundOn, onScore, onExit }: GameProps) {
  const clock = useGameClock(30)
  const [battery, setBattery] = useState(100)
  const [path, setPath] = useState<'CPU' | 'NPU'>('CPU')
  const [caught, setCaught] = useState(0)
  const [blobs, setBlobs] = useState<{ id: number; x: number; y: number }[]>([])
  const pathRef = useRef(path)
  const idRef = useRef(1)
  const reported = useRef(false)
  pathRef.current = path

  useEffect(() => {
    if (clock.phase !== 'play') return
    let spawn = 0
    const id = setInterval(() => {
      const dt = 0.05
      spawn += dt
      setBattery((b) => Math.max(0, b - (pathRef.current === 'CPU' ? 2.4 : 0.9) * dt))
      setBlobs((bs) => {
        let next = bs.map((b) => ({ ...b, y: b.y + 22 * dt }))
        const missed = next.filter((b) => b.y >= 100).length
        if (missed) setBattery((v) => Math.max(0, v - 2 * missed))
        next = next.filter((b) => b.y < 100)
        if (spawn > 1.1) {
          spawn = 0
          next.push({ id: idRef.current++, x: 8 + Math.random() * 80, y: 0 })
        }
        return next
      })
    }, 50)
    return () => clearInterval(id)
  }, [clock.phase, clock.run])

  const score = Math.round(battery) + caught * 2
  useEffect(() => {
    if (clock.phase === 'done' && !reported.current) {
      reported.current = true
      onScore(score)
    }
  }, [clock.phase, score, onScore])

  const restart = () => {
    reported.current = false
    setBattery(100)
    setPath('CPU')
    setCaught(0)
    setBlobs([])
    clock.restart()
  }

  return (
    <GameFrame
      title="BATTERY.SSD · Battery Boss"
      clock={{ ...clock, restart }}
      score={score}
      tag="ILLUSTRATIVE"
      teaches="Always-on AI tasks can drain a battery when they run on the general-purpose path. When an app supports it, the NPU path is built for low-power sustained AI. Drain here is illustrative only, not a battery test."
      onExit={onExit}
      tutorial="Live captions are always on. Switch the task to the NPU path, then tap falling background-task blobs before they hit the floor."
      summary={<p className="mt-2 text-sm">Battery left: {Math.round(battery)}% · Blobs caught: {caught}</p>}
    >
      <div className="flex h-full min-h-[320px] flex-col gap-2">
        <div className="flex items-center gap-3">
          <BatteryCharging className="size-6 text-emerald-300" aria-hidden="true" />
          <div className="h-5 flex-1 overflow-hidden rounded border border-cyan/40 bg-black/50" role="progressbar" aria-valuenow={Math.round(battery)} aria-valuemin={0} aria-valuemax={100} aria-label="Battery">
            <div className="h-full transition-[width]" style={{ width: `${battery}%`, background: battery > 40 ? '#4ade80' : battery > 20 ? '#ffb000' : '#f43f5e' }} />
          </div>
          <span className="w-12 font-pixel text-[10px]">{Math.round(battery)}%</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>Always-on task: Live captions</span>
          <PBtn variant={path === 'CPU' ? 'amber' : 'ghost'} className="!min-h-10" onClick={() => setPath('CPU')}>
            CPU PATH
          </PBtn>
          <PBtn variant={path === 'NPU' ? 'primary' : 'ghost'} className="!min-h-10" onClick={() => setPath('NPU')}>
            NPU PATH (if app supports it)
          </PBtn>
          <Tag kind="ILLUSTRATIVE">illustrative drain only</Tag>
        </div>
        <div className="relative min-h-[200px] flex-1 overflow-hidden rounded-lg border border-cyan/25 bg-black/40">
          {blobs.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-label="Background task blob"
              onPointerDown={() => {
                setBlobs((bs) => bs.filter((x) => x.id !== b.id))
                setCaught((c) => c + 1)
                beep(soundOn, 700, 50)
              }}
              className="absolute size-12 -translate-x-1/2 rounded-full border-2 border-amber bg-amber/30 text-[9px] text-white"
              style={{ left: `${b.x}%`, top: `${b.y}%` }}
            >
              sync
            </button>
          ))}
          {path === 'NPU' && <p className="absolute bottom-2 left-2 text-[11px] text-cyan">Captions now on the low-power path (illustrative)</p>}
        </div>
      </div>
    </GameFrame>
  )
}

/* ---------- STUDY.SSD ---------- */
const NOTES = ['Cell cycle', 'Newton laws', 'Ohm law', 'Mughal era', 'Python loops', 'Supply & demand']
type Note = { x: number; y: number; vx: number; vy: number; gone: boolean }

export function StudyGame({ soundOn, onScore, onExit }: GameProps) {
  const clock = useGameClock(30)
  const area = useRef<HTMLDivElement>(null)
  const els = useRef<(HTMLButtonElement | null)[]>([])
  const notes = useRef<Note[]>([])
  const dragRef = useRef<{ i: number; px: number; py: number; t: number; vx: number; vy: number } | null>(null)
  const [done, setDone] = useState<string[]>([])
  const reported = useRef(false)

  const reset = () => {
    const w = area.current?.clientWidth ?? 400
    const h = area.current?.clientHeight ?? 260
    notes.current = NOTES.map((_, i) => ({ x: 20 + (i % 3) * (w / 3.2), y: h - 56 - Math.floor(i / 3) * 54, vx: 0, vy: 0, gone: false }))
    setDone([])
    reported.current = false
  }

  useEffect(reset, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      const a = area.current
      if (a && clock.phase === 'play') {
        const W = a.clientWidth
        const H = a.clientHeight
        const cloud = { x: W * 0.3, y: 0, w: W * 0.4, h: H * 0.28 }
        notes.current.forEach((n, i) => {
          const el = els.current[i]
          if (!el || n.gone) return
          if (dragRef.current?.i !== i) {
            n.x += n.vx * dt
            n.y += n.vy * dt
            const f = Math.pow(0.985, dt * 60)
            n.vx *= f
            n.vy *= f
            if (n.x < 0 || n.x > W - 84) {
              n.vx *= -0.7
              n.x = Math.max(0, Math.min(W - 84, n.x))
            }
            if (n.y > H - 48 || n.y < 0) {
              n.vy *= -0.7
              n.y = Math.max(0, Math.min(H - 48, n.y))
            }
          }
          const cx = n.x + 42
          const cy = n.y + 24
          if (cx > cloud.x && cx < cloud.x + cloud.w && cy < cloud.y + cloud.h) {
            n.gone = true
            el.style.display = 'none'
            setDone((d) => [...d, NOTES[i]])
            beep(soundOn, 880, 90)
          } else {
            el.style.transform = `translate(${n.x}px, ${n.y}px)`
          }
        })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [clock.phase, soundOn])

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = dragRef.current
      const a = area.current
      if (!d || !a) return
      const r = a.getBoundingClientRect()
      const n = notes.current[d.i]
      const now = performance.now()
      const dt = Math.max(0.008, (now - d.t) / 1000)
      n.x = Math.max(0, Math.min(r.width - 84, e.clientX - r.left - 42))
      n.y = Math.max(0, Math.min(r.height - 48, e.clientY - r.top - 24))
      d.vx = (e.clientX - d.px) / dt
      d.vy = (e.clientY - d.py) / dt
      d.px = e.clientX
      d.py = e.clientY
      d.t = now
      const el = els.current[d.i]
      if (el) el.style.transform = `translate(${n.x}px, ${n.y}px)`
    }
    const up = () => {
      const d = dragRef.current
      if (!d) return
      const n = notes.current[d.i]
      const stale = performance.now() - d.t > 80
      n.vx = stale ? 0 : Math.max(-1400, Math.min(1400, d.vx))
      n.vy = stale ? 0 : Math.max(-1400, Math.min(1400, d.vy))
      dragRef.current = null
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [])

  const score = done.length * 10 + (done.length === NOTES.length ? Math.round(clock.left) : 0)
  useEffect(() => {
    if (clock.phase === 'done' && !reported.current) {
      reported.current = true
      onScore(score)
    }
  }, [clock.phase, score, onScore])

  const restart = () => {
    els.current.forEach((el) => el && (el.style.display = ''))
    reset()
    clock.restart()
  }

  return (
    <GameFrame
      title="STUDY.SSD · Offline Study Sprint"
      clock={{ ...clock, restart }}
      score={score}
      tag="SIMULATED"
      teaches="Local AI can work without a network connection when the model and app run on the device. But Wi-Fi being disabled is not proof of local execution: only a verified run can show where the work happened."
      onExit={onExit}
      tutorial="Drag and flick the sticky notes up into the local AI cloud. They bounce off the walls and turn into a typed revision checklist."
      summary={<p className="mt-2 text-sm">Notes turned into a checklist: {done.length} / {NOTES.length}</p>}
    >
      <div className="flex h-full min-h-[320px] flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="flex items-center gap-1 rounded bg-navy-2 px-2 py-1">
            <WifiOff className="size-4 text-rose-300" aria-hidden="true" /> Wi-Fi disconnected
          </span>
          <span className="text-phosphor/80">Wi-Fi disabled is not proof of local execution.</span>
        </div>
        <div ref={area} className="relative min-h-[220px] flex-1 touch-none overflow-hidden rounded-lg border border-cyan/25 bg-black/40">
          <div className="pointer-events-none absolute left-[30%] top-0 flex h-[28%] w-[40%] items-center justify-center rounded-b-[3rem] border border-cyan/60 bg-cyan/15 text-center font-pixel text-[8px] leading-relaxed text-cyan">
            LOCAL AI CLOUD
          </div>
          {NOTES.map((n, i) => (
            <button
              key={n}
              ref={(el) => {
                els.current[i] = el
              }}
              type="button"
              className="absolute left-0 top-0 flex h-12 w-[84px] cursor-grab items-center justify-center rounded-sm bg-yellow-200 p-1 text-center text-[11px] font-semibold leading-tight text-slate-800 shadow-lg active:cursor-grabbing"
              style={{ transform: 'translate(0,0)' }}
              onPointerDown={(e) => {
                dragRef.current = { i, px: e.clientX, py: e.clientY, t: performance.now(), vx: 0, vy: 0 }
                notes.current[i].vx = 0
                notes.current[i].vy = 0
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <ul className="grid max-h-24 grid-cols-2 gap-x-3 overflow-y-auto text-xs scroll-thin" aria-label="Revision checklist">
          {done.map((d) => (
            <li key={d} className="text-emerald-300">
              [x] Revise: {d}
            </li>
          ))}
        </ul>
      </div>
    </GameFrame>
  )
}

/* ---------- FRAMES.SSD ---------- */
export function FramesGame({ onScore, onExit }: Omit<GameProps, 'soundOn'>) {
  const clock = useGameClock(30)
  const cv = useRef<HTMLCanvasElement>(null)
  const graph = useRef<HTMLCanvasElement>(null)
  const [quality, setQuality] = useState(4)
  const [fps, setFps] = useState(0)
  const [score, setScore] = useState(0)
  const qRef = useRef(quality)
  const playRef = useRef(false)
  const reported = useRef(false)
  qRef.current = quality
  playRef.current = clock.phase === 'play'

  useEffect(() => {
    const c = cv.current
    const g = graph.current
    if (!c || !g) return
    const ctx = c.getContext('2d')!
    const gctx = g.getContext('2d')!
    const parts = Array.from({ length: 5000 }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28, s: 0.1 + Math.random() * 0.3 }))
    const times: number[] = []
    let last = performance.now()
    let acc = 0
    let raf = 0
    const loop = (now: number) => {
      const ft = now - last
      last = now
      times.push(ft)
      if (times.length > 90) times.shift()
      acc += ft
      if (acc > 500) {
        acc = 0
        const avg = times.reduce((s, v) => s + v, 0) / times.length
        const f = 1000 / avg
        setFps(Math.round(f))
        if (playRef.current && f >= 30) setScore((s) => s + qRef.current)
      }
      const W = c.width
      const H = c.height
      ctx.fillStyle = '#050b1a'
      ctx.fillRect(0, 0, W, H)
      const n = qRef.current * 500
      const t = now / 1000
      for (let i = 0; i < n; i++) {
        const p = parts[i]
        const x = ((p.x + Math.cos(p.a + t * p.s) * 0.15) % 1) * W
        const y = ((p.y + Math.sin(p.a + t * p.s) * 0.15) % 1) * H
        ctx.fillStyle = `hsl(${190 + (i % 60)} 90% ${50 + (i % 20)}%)`
        ctx.fillRect(Math.abs(x), Math.abs(y), 2 + qRef.current * 0.3, 2 + qRef.current * 0.3)
      }
      gctx.fillStyle = '#050b1a'
      gctx.fillRect(0, 0, g.width, g.height)
      gctx.strokeStyle = '#00c7fd'
      gctx.beginPath()
      times.forEach((v, i) => {
        const gx = (i / 90) * g.width
        const gy = g.height - Math.min(g.height, (v / 50) * g.height)
        i ? gctx.lineTo(gx, gy) : gctx.moveTo(gx, gy)
      })
      gctx.stroke()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (clock.phase === 'done' && !reported.current) {
      reported.current = true
      onScore(score)
    }
  }, [clock.phase, score, onScore])

  const restart = () => {
    reported.current = false
    setScore(0)
    clock.restart()
  }

  return (
    <GameFrame
      title="FRAMES.SSD · Frame Forge"
      clock={{ ...clock, restart }}
      score={score}
      tag="LIVE SESSION"
      teaches="GPU matters here: frame rate depends on how much graphics work the GPU can draw. The NPU is not an FPS booster. This FPS is measured live in your browser, on this one device."
      onExit={onExit}
      tutorial="Push the quality slider as high as you can while keeping real FPS at 30 or more. You earn points each half-second above 30 FPS."
      summary={<p className="mt-2 text-sm">Final quality level {quality}/10 · last FPS {fps}</p>}
    >
      <div className="flex h-full min-h-[320px] flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2">
            Quality {quality}
            <input type="range" min={1} max={10} value={quality} onChange={(e) => setQuality(+e.target.value)} className="h-6 w-32 accent-cyan" aria-label="Quality" />
          </label>
          <span className="rounded bg-navy-2 px-2 py-1 font-pixel text-[9px] text-cyan">{fps} FPS (measured)</span>
          <span className="text-phosphor/80">GPU matters here, the NPU is not an FPS booster.</span>
        </div>
        <canvas ref={cv} width={640} height={300} className="min-h-0 w-full flex-1 rounded-lg border border-cyan/25 bg-black" aria-label="Particle scene" />
        <div>
          <p className="font-pixel text-[7px] text-cyan">FRAME-TIME GRAPH (last 90 frames)</p>
          <canvas ref={graph} width={320} height={40} className="h-10 w-full rounded border border-cyan/25" />
        </div>
      </div>
    </GameFrame>
  )
}

/* ---------- Typing pad (shared with ARENA stage 4) ---------- */
const SENTENCE = 'The quick study plan keeps every task moving while the assistant works quietly in the background, so nothing ever has to wait.'

export function TypingPad({
  active,
  onStats,
  taskSeconds = 30,
}: {
  active: boolean
  onStats: (t: Typing) => void
  taskSeconds?: number
}) {
  const [text, setText] = useState('')
  const [progress, setProgress] = useState(0)
  const start = useRef(0)
  const lags = useRef<number[]>([])

  useEffect(() => {
    if (!active) return
    const t0 = Date.now()
    const id = setInterval(() => setProgress(Math.min(100, ((Date.now() - t0) / (taskSeconds * 1000)) * 100)), 200)
    return () => clearInterval(id)
  }, [active, taskSeconds])

  return (
    <div className="space-y-2">
      <p className="rounded-md bg-black/40 p-2 text-sm leading-relaxed">
        {SENTENCE.split('').map((ch, i) => (
          <span key={i} className={i < text.length ? (text[i] === ch ? 'text-emerald-300' : 'bg-rose-500/40 text-rose-200') : 'text-phosphor/60'}>
            {ch}
          </span>
        ))}
      </p>
      <textarea
        value={text}
        disabled={!active}
        onChange={(e) => {
          if (!start.current) start.current = performance.now()
          const lag = performance.now() - (e.nativeEvent as Event).timeStamp
          if (lag >= 0 && lag < 1000) lags.current.push(lag)
          const v = e.target.value
          setText(v)
          const secs = Math.max(5, (performance.now() - start.current) / 1000)
          const avg = lags.current.reduce((s, x) => s + x, 0) / Math.max(1, lags.current.length)
          onStats({ wpm: Math.round(v.length / 5 / (secs / 60)), lagMs: Math.round(avg), chars: v.length, seconds: Math.round(secs) })
        }}
        rows={3}
        placeholder="Start typing the sentence above..."
        aria-label="Typing area"
        className="w-full rounded-md border border-cyan/40 bg-navy p-2 text-base text-white focus-visible:outline-2 focus-visible:outline-amber"
      />
      <div>
        <div className="flex items-center justify-between text-[11px]">
          <span>Background AI task</span>
          <Tag kind="SIMULATED" />
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded bg-black/50">
          <div className="h-full bg-cyan transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <p className="text-[11px] text-phosphor/70">Browser task, not a hardware benchmark.</p>
    </div>
  )
}

export function TypingGame({ onScore, onExit }: Omit<GameProps, 'soundOn'>) {
  const clock = useGameClock(30)
  const [stats, setStats] = useState<Typing>({ wpm: 0, lagMs: 0, chars: 0, seconds: 0 })
  const reported = useRef(false)

  useEffect(() => {
    if (clock.phase === 'done' && !reported.current) {
      reported.current = true
      onScore(stats.wpm)
    }
  }, [clock.phase, stats.wpm, onScore])

  const restart = () => {
    reported.current = false
    setStats({ wpm: 0, lagMs: 0, chars: 0, seconds: 0 })
    clock.restart()
  }

  return (
    <GameFrame
      title="TYPING.SSD · Keep Working"
      clock={{ ...clock, restart }}
      score={stats.wpm}
      tag="LIVE SESSION"
      teaches="Foreground work should stay responsive while background AI runs. Your WPM and input lag are measured live in this browser tab. They are not a hardware benchmark."
      onExit={onExit}
      tutorial="Type the sentence as fast and accurately as you can for 30 seconds while a simulated background AI task runs."
      summary={
        <p className="mt-2 text-sm">
          {stats.wpm} WPM · {stats.chars} characters · average browser input lag {stats.lagMs} ms (live, this tab only)
        </p>
      }
    >
      <TypingPad key={clock.run} active={clock.phase === 'play'} onStats={setStats} />
    </GameFrame>
  )
}
