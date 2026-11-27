'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, Cpu, Flame, Gauge, ShieldCheck, Sparkles } from 'lucide-react'
import { GameFrame, PBtn, Tag, beep, useGameClock } from './bits'
import { PERSONAS, TILES, type Bay, type PersonaId } from './data'

type FallTile = { uid: number; tid: string; lane: number; y: number }
type Entry = { name: string; yours: string; best: string; verdict: 'best' | 'ok' | 'wrong' | 'guess' | 'checked' | 'dropped' }

const BAYS: { id: Bay; sub: string; color: string }[] = [
  { id: 'CPU', sub: 'Everyday compute', color: '#3b82f6' },
  { id: 'GPU', sub: 'Graphics + parallel', color: '#f59e0b' },
  { id: 'NPU', sub: 'Supported AI, low power', color: '#22d3ee' },
]

const VERDICT_LABEL: Record<Entry['verdict'], string> = {
  best: 'Best fit',
  ok: 'Works, inefficient',
  wrong: 'Stutter',
  guess: 'Guessed',
  checked: 'Checked support',
  dropped: 'Dropped',
}

export function DispatchGame({
  persona,
  round,
  soundOn,
  onScore,
  onAchieve,
  onExit,
}: {
  persona: PersonaId
  round: number
  soundOn: boolean
  onScore: (n: number) => void
  onAchieve: (id: string) => void
  onExit: () => void
}) {
  const clock = useGameClock(30)
  const [tiles, setTiles] = useState<FallTile[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [heat, setHeat] = useState(0)
  const [peakHeat, setPeakHeat] = useState(0)
  const [msg, setMsg] = useState('Route each task to the engine that fits its role.')
  const [entries, setEntries] = useState<Entry[]>([])
  const [loads, setLoads] = useState<Record<Bay, number>>({ CPU: 0, GPU: 0, NPU: 0 })
  const [director, setDirector] = useState(round >= 3)
  const [drag, setDrag] = useState<{ uid: number; x: number; y: number; moved: boolean; sx: number; sy: number } | null>(null)

  const tilesRef = useRef<FallTile[]>([])
  const routeTimes = useRef<Record<Bay, number[]>>({ CPU: [], GPU: [], NPU: [] })
  const comboRef = useRef(0)
  const uidRef = useRef(1)
  const timeRef = useRef(0)
  const spawnRef = useRef(0)
  const reported = useRef(false)

  const personaTiles = PERSONAS.find((p) => p.id === persona)!.tiles

  const log = useCallback((e: Entry) => setEntries((xs) => [...xs, e]), [])

  const addHeat = useCallback((n: number) => {
    setHeat((h) => {
      const v = Math.min(100, h + n)
      setPeakHeat((p) => Math.max(p, v))
      return v
    })
  }, [])

  const removeTile = useCallback((uid: number) => {
    tilesRef.current = tilesRef.current.filter((t) => t.uid !== uid)
    setTiles(tilesRef.current)
    setSelected((s) => (s === uid ? null : s))
  }, [])

  const route = useCallback(
    (uid: number, bay: Bay) => {
      const t = tilesRef.current.find((x) => x.uid === uid)
      if (!t) return
      const def = TILES.find((x) => x.id === t.tid)!
      const now = timeRef.current
      routeTimes.current[bay] = [...routeTimes.current[bay].filter((s) => now - s < 6), now]
      const count = routeTimes.current[bay].length
      setLoads({ CPU: routeTimes.current.CPU.length, GPU: routeTimes.current.GPU.length, NPU: routeTimes.current.NPU.length })
      let pts = 0
      let verdict: Entry['verdict']
      if (def.dependent) {
        verdict = 'guess'
        pts = 3
        comboRef.current = 0
        setMsg(`${def.name}: that was a guess. ${def.why} Use "Check support" next time.`)
      } else if (def.best === bay) {
        verdict = 'best'
        comboRef.current += 1
        pts = 10 + (comboRef.current >= 3 ? 5 : 0)
        setMsg(comboRef.current >= 3 ? `SMOOTH combo x${comboRef.current}! ${def.why}` : `Best fit. ${def.why}`)
        beep(soundOn, 780)
      } else if (def.ok.includes(bay)) {
        verdict = 'ok'
        pts = 3
        comboRef.current = 0
        addHeat(14)
        setMsg(`Acceptable but inefficient: heat and power rise. Typical best fit: ${def.best}.`)
        beep(soundOn, 440)
      } else {
        verdict = 'wrong'
        pts = -5
        comboRef.current = 0
        addHeat(8)
        setMsg(`STUTTER! ${def.why}`)
        beep(soundOn, 160, 160)
      }
      if (count >= 4) {
        pts -= 2
        setMsg(`CONTENTION: ${bay} is overloaded while the other engines sit idle. Spread the work.`)
      }
      if (comboRef.current >= 3) onAchieve('smooth')
      setCombo(comboRef.current)
      setScore((s) => Math.max(0, s + pts))
      log({ name: def.name, yours: bay, best: def.dependent ? 'Depends on app' : def.best, verdict })
      removeTile(uid)
    },
    [addHeat, log, onAchieve, removeTile, soundOn],
  )

  const checkSupport = () => {
    const t = tilesRef.current.find((x) => x.uid === selected)
    if (!t) {
      setMsg('Select a falling tile first, then tap Check support.')
      return
    }
    const def = TILES.find((x) => x.id === t.tid)!
    if (!def.dependent) {
      setMsg(`${def.name} is not app-dependent. Route it to ${def.best}.`)
      return
    }
    comboRef.current += 1
    setCombo(comboRef.current)
    setScore((s) => s + 10)
    setMsg(`Support checked: ${def.name} only uses the NPU if the app supports it. Honest answer.`)
    log({ name: def.name, yours: 'Check support', best: 'Depends on app', verdict: 'checked' })
    onAchieve('honest')
    removeTile(t.uid)
  }

  const threadDirector = () => {
    const lowest = [...tilesRef.current].sort((a, b) => b.y - a.y).slice(0, 3)
    if (!lowest.length) return
    setDirector(false)
    lowest.forEach((t) => {
      const def = TILES.find((x) => x.id === t.tid)!
      setScore((s) => s + 10)
      log({ name: def.name, yours: 'Thread Director', best: def.dependent ? 'Depends on app' : def.best, verdict: def.dependent ? 'checked' : 'best' })
      removeTile(t.uid)
    })
    setMsg('Thread Director auto-routed 3 tiles to their typical best fit.')
  }

  useEffect(() => {
    if (clock.phase !== 'play') return
    let raf = 0
    let last = performance.now()
    const frame = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - last) / 1000)
      last = nowMs
      timeRef.current += dt
      const t = timeRef.current
      const speed = 1 + Math.floor(t / 10) * 0.4
      if (t < 27 && t - spawnRef.current > 1.9 / speed) {
        spawnRef.current = t
        const pool = TILES.flatMap((x) => (personaTiles.includes(x.id) ? [x, x, x] : [x]))
        const pick = pool[Math.floor(Math.random() * pool.length)]
        const taken = tilesRef.current.filter((x) => x.y < 0.25).map((x) => x.lane)
        const free = [0, 1, 2, 3, 4].filter((l) => !taken.includes(l))
        const lane = free[Math.floor(Math.random() * free.length)] ?? 2
        tilesRef.current = [...tilesRef.current, { uid: uidRef.current++, tid: pick.id, lane, y: -0.05 }]
      }
      const dropped: FallTile[] = []
      tilesRef.current = tilesRef.current
        .map((x) => ({ ...x, y: x.y + 0.13 * speed * dt }))
        .filter((x) => {
          if (x.y >= 1) {
            dropped.push(x)
            return false
          }
          return true
        })
      setTiles(tilesRef.current)
      if (dropped.length) {
        dropped.forEach((d) => {
          const def = TILES.find((x) => x.id === d.tid)!
          log({ name: def.name, yours: 'Dropped', best: def.dependent ? 'Depends on app' : def.best, verdict: 'dropped' })
        })
        comboRef.current = 0
        setCombo(0)
        setScore((s) => Math.max(0, s - 5 * dropped.length))
        setMsg('A task hit the floor: stutter!')
        beep(soundOn, 120, 160)
      }
      setHeat((h) => Math.max(0, h - 4 * dt))
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [clock.phase, clock.run, log, personaTiles, soundOn])

  useEffect(() => {
    if (clock.phase === 'play' && clock.run >= 0 && timeRef.current > 0 && clock.left > 29.5) return
  }, [clock.phase, clock.left, clock.run])

  useEffect(() => {
    if (clock.phase === 'done' && !reported.current) {
      reported.current = true
      onScore(score)
      tilesRef.current = []
      setTiles([])
    }
  }, [clock.phase, score, onScore])

  const restart = () => {
    tilesRef.current = []
    timeRef.current = 0
    spawnRef.current = 0
    comboRef.current = 0
    reported.current = false
    routeTimes.current = { CPU: [], GPU: [], NPU: [] }
    setTiles([])
    setScore(0)
    setCombo(0)
    setHeat(0)
    setPeakHeat(0)
    setEntries([])
    setLoads({ CPU: 0, GPU: 0, NPU: 0 })
    setSelected(null)
    setMsg('Route each task to the engine that fits its role.')
    clock.restart()
  }

  // drag handling
  useEffect(() => {
    if (!drag) return
    const move = (e: PointerEvent) =>
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8 } : d))
    const up = (e: PointerEvent) => {
      setDrag((d) => {
        if (d?.moved) {
          const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bay]') as HTMLElement | null
          if (el) route(d.uid, el.dataset.bay as Bay)
        }
        return null
      })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [drag?.uid, route]) // eslint-disable-line react-hooks/exhaustive-deps

  const contention = (Object.entries(loads) as [Bay, number][]).find(([, n]) => n >= 4)
  const draggedTile = drag ? tiles.find((t) => t.uid === drag.uid) : null

  const summary = (
    <div className="mt-3 space-y-3">
      <div className="overflow-x-auto rounded-md border border-cyan/25">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">Your routing versus typical best fit</caption>
          <thead className="bg-navy-2 font-pixel text-[7px] text-cyan">
            <tr>
              <th className="p-2">TASK</th>
              <th className="p-2">YOUR ROUTING</th>
              <th className="p-2">TYPICAL BEST FIT</th>
              <th className="p-2">RESULT</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 && (
              <tr>
                <td colSpan={4} className="p-2 text-phosphor/70">
                  No tasks routed this round.
                </td>
              </tr>
            )}
            {entries.map((e, i) => (
              <tr key={i} className="border-t border-cyan/10">
                <td className="p-2">{e.name}</td>
                <td className="p-2">{e.yours}</td>
                <td className="p-2">{e.best}</td>
                <td className={`p-2 ${e.verdict === 'best' || e.verdict === 'checked' ? 'text-emerald-300' : e.verdict === 'ok' || e.verdict === 'guess' ? 'text-amber' : 'text-rose-300'}`}>
                  {VERDICT_LABEL[e.verdict]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <p className="font-pixel text-[8px] text-cyan">POWER METER (PEAK)</p>
        <div className="mt-1 h-3 overflow-hidden rounded bg-navy-2">
          <div className="h-full bg-gradient-to-r from-emerald-400 via-amber to-rose-500" style={{ width: `${Math.max(4, peakHeat)}%` }} />
        </div>
      </div>
      <div className="rounded-md border border-amber/60 bg-amber/10 p-3 text-sm">
        <p className="font-pixel text-[8px] text-amber">TAKEAWAY</p>
        <p className="mt-1">Matching each job to the right engine beats sending everything to one. Some answers are honestly {'"depends on app support"'}.</p>
      </div>
      <Tag kind="ILLUSTRATIVE">ILLUSTRATIVE, not a hardware measurement</Tag>
    </div>
  )

  return (
    <GameFrame
      title="DISPATCH.SSD · Engine Dispatch"
      clock={{ ...clock, restart }}
      score={score}
      tag="ILLUSTRATIVE"
      teaches="CPU, GPU and NPU each have a role. Routing by role fit keeps things smooth, one overloaded engine stutters while others idle, and the NPU is for supported AI work, never a gaming FPS booster."
      summary={summary}
      onExit={onExit}
      tutorial="Drag a falling task onto CPU, GPU or NPU, or tap a tile then tap a bay. Tiles marked APP-DEPENDENT need the Check support button instead of a guess."
    >
      <div className="flex h-full min-h-[300px] flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded bg-navy-2 px-2 py-1 font-pixel text-[8px] text-emerald-300">COMBO x{combo}</span>
          <span className="flex items-center gap-1 rounded bg-navy-2 px-2 py-1">
            <Flame className="size-3 text-amber" aria-hidden="true" />
            <span className="font-pixel text-[8px]">HEAT/POWER</span>
            <span className="inline-block h-2 w-16 overflow-hidden rounded bg-black/40">
              <span className="block h-full bg-gradient-to-r from-emerald-400 via-amber to-rose-500" style={{ width: `${heat}%` }} />
            </span>
          </span>
          <span className="rounded bg-navy-2 px-2 py-1 font-pixel text-[8px] text-phosphor">ROUND {round}</span>
          <PBtn variant="ghost" className="ml-auto !min-h-9 !px-2 !text-[8px]" onClick={checkSupport}>
            <ShieldCheck className="mr-1 inline size-3" aria-hidden="true" />
            CHECK SUPPORT
          </PBtn>
          {round >= 3 && (
            <PBtn variant="amber" className="!min-h-9 !px-2 !text-[8px]" disabled={!director} onClick={threadDirector}>
              <Sparkles className="mr-1 inline size-3" aria-hidden="true" />
              THREAD DIRECTOR
            </PBtn>
          )}
        </div>
        <p className="min-h-4 truncate text-[11px] text-phosphor" aria-live="polite">
          {msg}
        </p>
        <div className="relative min-h-[110px] flex-1 overflow-hidden rounded-lg border border-cyan/25 bg-black/40">
          {tiles.map((t) => {
            const def = TILES.find((x) => x.id === t.tid)!
            const isSel = selected === t.uid
            return (
              <button
                key={t.uid}
                type="button"
                aria-label={`${def.name}${def.dependent ? ', app-dependent' : ''}`}
                aria-pressed={isSel}
                onPointerDown={(e) => {
                  setSelected(t.uid)
                  setDrag({ uid: t.uid, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false })
                }}
                className={`absolute flex w-[18%] touch-none select-none flex-col items-center justify-center rounded-md border px-1 py-2 text-center text-[11px] leading-tight font-medium ${
                  isSel ? 'border-amber bg-amber/25 text-white' : 'border-cyan/50 bg-intel/40 text-phosphor'
                } ${drag?.uid === t.uid && drag.moved ? 'opacity-30' : ''}`}
                style={{ left: `${t.lane * 20 + 1}%`, top: `${t.y * 88}%` }}
              >
                {def.name}
                {def.dependent && <span className="mt-0.5 font-pixel text-[6px] text-amber">APP-DEPENDENT</span>}
              </button>
            )
          })}
        </div>
        {contention && (
          <p className="flex items-center gap-1 rounded border border-rose-400/60 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-200" role="status">
            <AlertTriangle className="size-3" aria-hidden="true" />
            Contention warning: {contention[0]} is overloaded while the other engines are idle.
          </p>
        )}
        <div className="grid grid-cols-3 gap-2">
          {BAYS.map((b) => (
            <button
              key={b.id}
              type="button"
              data-bay={b.id}
              onClick={() => selected !== null && route(selected, b.id)}
              className="min-h-11 rounded-md border-2 px-2 py-1 text-center transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-amber"
              style={{ borderColor: b.color, background: `${b.color}22` }}
            >
              <span className="flex items-center justify-center gap-1 font-pixel text-[10px] text-white">
                {b.id === 'CPU' ? <Cpu className="size-3" aria-hidden="true" /> : <Gauge className="size-3" aria-hidden="true" />}
                {b.id}
              </span>
              <span className="block truncate text-[9px] text-phosphor/80">{b.sub}</span>
              <span className="mx-auto mt-0.5 block h-1 w-3/4 overflow-hidden rounded bg-black/40">
                <span className="block h-full" style={{ width: `${Math.min(100, loads[b.id] * 25)}%`, background: b.color }} />
              </span>
            </button>
          ))}
        </div>
      </div>
      {drag?.moved && draggedTile && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-md border border-amber bg-amber/30 px-3 py-2 text-xs text-white"
          style={{ left: drag.x, top: drag.y }}
        >
          {TILES.find((x) => x.id === draggedTile.tid)!.name}
        </div>
      )}
    </GameFrame>
  )
}
