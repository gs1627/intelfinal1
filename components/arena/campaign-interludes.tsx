'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { PBtn, Tag } from './bits'
import { GPU_BONUS_XP } from './campaign.config'
import { useStory } from './story-provider'

const LANE_DOTS = (n: number) => Array.from({ length: n }, (_, i) => i)

/** Chapter 4 explainer. An illustration, never a measurement. */
export function NpuExplainer({ onDone }: { onDone: () => void }) {
  const { reduce } = useStory()
  const lane = (label: string, color: string, dots: number, speed: number, power: number, note: string) => (
    <div className="rounded-md border border-cyan/25 bg-[#03101f]/85 p-2">
      <div className="flex items-center justify-between">
        <p className="font-pixel text-[8px]" style={{ color }}>
          {label}
        </p>
        <span className="text-[10px] text-phosphor/70">power draw (illustrative)</span>
      </div>
      <div className="relative my-2 h-8 overflow-hidden rounded bg-navy-2">
        {LANE_DOTS(dots).map((i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="absolute top-1/2 size-3 -translate-y-1/2 rounded-full"
            style={{ background: color }}
            initial={{ left: reduce ? `${(i / dots) * 90}%` : '-5%' }}
            animate={reduce ? undefined : { left: '105%' }}
            transition={{ duration: speed, repeat: Infinity, ease: 'linear', delay: (i * speed) / dots }}
          />
        ))}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-navy-2" role="img" aria-label={`${label} relative power draw ${power} percent, illustrative`}>
        <div className="h-full" style={{ width: `${power}%`, background: color }} />
      </div>
      <p className="mt-1 text-[11px] text-phosphor">{note}</p>
    </div>
  )
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 overflow-y-auto px-3 py-2 scroll-thin">
      <p className="font-pixel text-[9px] text-cyan">CPU LANE vs NPU LANE</p>
      <div className="grid w-full max-w-2xl gap-2 md:grid-cols-2">
        {lane('CPU', '#3b82f6', 7, 1.6, 85, 'Flexible and fast to start. Doing steady AI work here keeps the CPU busy.')}
        {lane('NPU', '#a78bfa', 3, 3.2, 30, 'Built for steady AI work. Can leave the CPU free, when an app supports it.')}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <Tag kind="SIMULATED" />
        <Tag kind="NOT VERIFIED" />
      </div>
      <p className="max-w-lg text-center text-[11px] text-phosphor/80">
        Illustration only. The NPU is not a frame-rate booster, and whether a given app uses it is not verified here. The Proof Receipt reports what is known.
      </p>
      <PBtn onClick={onDone}>START THE MISSION</PBtn>
    </div>
  )
}

const TILES = 12
const TILE_HUES = [200, 28, 280, 160, 340, 48, 210, 14, 300, 120, 190, 60]

function Tile({ i, state }: { i: number; state: 'dark' | 'busy' | 'lit' }) {
  const hue = TILE_HUES[i]
  return (
    <svg viewBox="0 0 80 60" className="size-full" role="img" aria-label={`Scene tile ${i + 1} ${state === 'lit' ? 'rendered' : state === 'busy' ? 'rendering' : 'not rendered'}`}>
      <rect width="80" height="60" fill={state === 'lit' ? `hsl(${hue} 70% 28%)` : '#04101d'} />
      {state === 'lit' && (
        <>
          <rect y="34" width="80" height="26" fill={`hsl(${hue} 60% 16%)`} />
          <rect x={8 + (i % 3) * 10} y="16" width="18" height="30" fill={`hsl(${hue} 80% 55%)`} />
          <rect x="44" y="24" width="14" height="22" fill={`hsl(${hue + 30} 80% 62%)`} />
          <circle cx="64" cy="12" r="5" fill="#ffe9a8" />
        </>
      )}
      {state === 'busy' && <rect width="80" height="60" fill="#00c7fd" opacity="0.25" className="animate-pulse" />}
      {state === 'dark' && <text x="40" y="34" textAnchor="middle" fontSize="7" fill="#3b5a73">NO SIGNAL</text>}
    </svg>
  )
}

/** Chapter 3 challenge. Render tiles one at a time, or engage the GPU to render them in parallel. */
export function GpuRender({ onDone, onBonus }: { onDone: () => void; onBonus: (xp: number) => void }) {
  const [lit, setLit] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState<Set<number>>(new Set())
  const [engaged, setEngaged] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const finished = lit.size === TILES
  const serialBusy = busy.size > 0 && !engaged

  const renderOne = (i: number) => {
    if (lit.has(i) || busy.has(i) || serialBusy || engaged) return
    setBusy(new Set([i]))
    timers.current.push(
      setTimeout(() => {
        setBusy(new Set())
        setLit((s) => new Set(s).add(i))
      }, 1200),
    )
  }

  const engage = () => {
    if (engaged || finished) return
    setEngaged(true)
    const rest = Array.from({ length: TILES }, (_, i) => i).filter((i) => !lit.has(i))
    setBusy(new Set(rest))
    timers.current.push(
      setTimeout(() => {
        setBusy(new Set())
        setLit(new Set(Array.from({ length: TILES }, (_, i) => i)))
        onBonus(GPU_BONUS_XP)
      }, 900),
    )
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-3 py-2">
      <p className="font-pixel text-[9px] text-amber">RENDER THE SCENE</p>
      <p className="max-w-md text-center text-[11px] text-phosphor">Tap tiles to render them one at a time, then engage the GPU to render the rest in parallel.</p>
      <div className="grid w-full max-w-sm grid-cols-4 gap-1" role="group" aria-label="Scene tiles">
        {Array.from({ length: TILES }, (_, i) => {
          const state = lit.has(i) ? 'lit' : busy.has(i) ? 'busy' : 'dark'
          return (
            <button
              key={i}
              type="button"
              onClick={() => renderOne(i)}
              disabled={state !== 'dark' || serialBusy || engaged}
              aria-label={`Render tile ${i + 1}`}
              className="aspect-[4/3] overflow-hidden rounded border border-cyan/30 focus-visible:outline-2 focus-visible:outline-amber disabled:cursor-default"
            >
              <Tile i={i} state={state} />
            </button>
          )
        })}
      </div>
      <p className="text-[11px] text-phosphor/80" aria-live="polite">
        {finished ? (engaged ? `Parallel render finished. +${GPU_BONUS_XP} XP.` : 'Scene rendered one tile at a time.') : `${lit.size} of ${TILES} tiles rendered`}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {!finished && (
          <PBtn onClick={engage} disabled={engaged}>
            ENGAGE GPU (PARALLEL)
          </PBtn>
        )}
        {finished ? <PBtn onClick={onDone}>CONTINUE</PBtn> : <PBtn variant="ghost" onClick={onDone}>SKIP</PBtn>}
        <Tag kind="SIMULATED" />
      </div>
    </div>
  )
}
