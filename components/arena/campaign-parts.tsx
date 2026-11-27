'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Cpu, Laptop, Lock, Star, X } from 'lucide-react'
import { PBtn, Tag } from './bits'
import { CHAPTERS, COMPLETE_LOCK_MS, FINALE_MS, TITLE_MS, nextRank, rankFor, type ChapterDef } from './campaign.config'
import { chapterXp, type Campaign } from './campaign-state'
import { VerifyChip } from './comparison'
import { inr, laptopName, type Laptop as LaptopT } from './data'
import { HoloGuide } from './holo-guide'
import type { MissionResult } from './mission-shell'
import { useStory } from './story-provider'

export const fill = (t: string, persona: string, laptop: string) => t.replace('{persona}', persona).replace('{laptop}', laptop)

/** Read-only laptop configuration. RAM and storage are not in the catalogue, so they are never invented. */
export function LaptopConfig({ l }: { l: LaptopT }) {
  const rows: [string, ReactNode][] = [
    ['Brand', l.brand],
    ['Model', l.model],
    ['Processor', l.cpu],
    ['RAM', <span key="ram" className="text-amber">Varies by configuration. Verify before buying.</span>],
    ['GPU', 'Integrated Intel Arc graphics (exact class varies by processor)'],
    ['NPU', 'Intel AI Boost NPU (used only by apps that support it)'],
    ['Storage', <span key="st" className="text-amber">Varies by configuration. Verify before buying.</span>],
    [
      'Price snapshot',
      <span key="pr">
        {inr(l.price)} <span className="text-phosphor/70">(snapshot, not a live quote)</span> <VerifyChip l={l} />
      </span>,
    ],
  ]
  return (
    <dl className="grid grid-cols-[88px_1fr] gap-x-3 gap-y-1.5 text-xs">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="font-pixel text-[7px] leading-5 text-cyan">{k.toUpperCase()}</dt>
          <dd className="text-white">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function LaptopPopup({ l, onClose }: { l: LaptopT; onClose: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label="Selected laptop configuration">
      <div className="w-full max-w-md rounded-lg border-2 border-cyan/60 bg-[#03101f] p-3 shadow-xl">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-pixel text-[9px] text-cyan">YOUR LAPTOP</p>
          <button ref={ref} type="button" onClick={onClose} aria-label="Close laptop configuration" className="flex size-9 items-center justify-center rounded border border-cyan/40 text-cyan focus-visible:outline-2 focus-visible:outline-amber">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <LaptopConfig l={l} />
        <p className="mt-2 text-[11px] text-phosphor/70">User-selected, not detected. Configuration details are not read from your device.</p>
      </div>
    </div>
  )
}

/** Chapter identity: each chapter has its own palette, shapes and light. `lit` (0..1) follows score. */
export function ChapterBackdrop({ ch, lit, children }: { ch: ChapterDef; lit: number; children: ReactNode }) {
  const { reduce } = useStory()
  const [spot, setSpot] = useState({ x: 50, y: 50 })
  const dark = ch.id === 'blackout'
  return (
    <div
      className="relative h-full overflow-hidden"
      onPointerMove={dark ? (e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setSpot({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
      } : undefined}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse at 50% 40%, ${ch.color}${Math.round(18 + lit * 40).toString(16).padStart(2, '0')} 0%, #020b17 70%)` }} />
      <svg aria-hidden="true" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full" style={{ opacity: 0.25 + lit * 0.35 }}>
        {ch.id === 'awakening' &&
          [30, 60, 90, 120].map((r, i) => (
            <circle key={r} cx="200" cy="120" r={r} fill="none" stroke={ch.color} strokeWidth="1.2" strokeDasharray={`${6 + i * 4} 8`} className={reduce ? '' : i % 2 ? 'holo-spin-rev' : 'holo-spin-slow'} style={{ transformOrigin: '200px 120px' }} />
          ))}
        {ch.id === 'mayhem' &&
          Array.from({ length: 28 }, (_, i) => (
            <rect key={i} x={20 + (i % 7) * 52} y={24 + Math.floor(i / 7) * 52} width="38" height="38" rx="3" fill="none" stroke={ch.color} strokeWidth="1" opacity={0.35 + ((i * 7) % 5) / 8} />
          ))}
        {ch.id === 'blackout' && (
          <>
            <path d="M0 200 L40 150 L70 175 L110 120 L150 170 L190 110 L240 180 L290 130 L340 175 L400 140 L400 240 L0 240Z" fill={ch.color} opacity="0.2" />
            <circle cx="60" cy="40" r="5" fill={ch.color} className={reduce ? '' : 'animate-pulse'} />
            <circle cx="340" cy="40" r="5" fill={ch.color} className={reduce ? '' : 'animate-pulse'} />
          </>
        )}
        {ch.id === 'neural' && (
          <>
            {Array.from({ length: 14 }, (_, i) => {
              const x = 30 + (i % 7) * 56
              const y = 40 + Math.floor(i / 7) * 120 + ((i * 13) % 30)
              return (
                <g key={i}>
                  <line x1={x} y1={y} x2={30 + ((i + 1) % 7) * 56} y2={40 + Math.floor((i + 8) / 7 % 2) * 120 + 20} stroke={ch.color} strokeWidth="0.8" opacity="0.5" />
                  <circle cx={x} cy={y} r="4" fill={ch.color} />
                </g>
              )
            })}
          </>
        )}
        {ch.id === 'showdown' && (
          <>
            <polyline points="40,0 20,60 50,100 10,170 40,240" fill="none" stroke="#fff6d0" strokeWidth="1.4" />
            <polyline points="360,0 380,70 345,110 390,170 360,240" fill="none" stroke={ch.color} strokeWidth="1.4" />
            <circle cx="200" cy="120" r="70" fill="none" stroke={ch.color} strokeWidth="1.5" strokeDasharray="16 8" className={reduce ? '' : 'holo-spin-fast'} style={{ transformOrigin: '200px 120px' }} />
          </>
        )}
      </svg>
      {dark && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle 110px at ${spot.x}% ${spot.y}%, transparent 0%, rgba(0,0,0,${0.78 - lit * 0.4}) 100%)` }} />
      )}
      <div className="relative h-full">{children}</div>
    </div>
  )
}

export function TitleCard({ ch, onDone }: { ch: ChapterDef; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, TITLE_MS)
    return () => clearTimeout(t)
  }, [onDone])
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
      <motion.p initial={{ opacity: 0, letterSpacing: '0.6em' }} animate={{ opacity: 1, letterSpacing: '0.25em' }} transition={{ duration: 0.6 }} className="font-pixel text-[9px]" style={{ color: ch.color }}>
        {ch.code}
      </motion.p>
      <motion.h2 initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15 }} className="font-pixel text-lg leading-snug text-white md:text-2xl" style={{ textShadow: `0 0 18px ${ch.color}` }}>
        {ch.title}
      </motion.h2>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 0.6 }} className="max-w-md text-xs text-phosphor">
        {ch.tagline}
      </motion.p>
      <PBtn variant="ghost" onClick={onDone} className="mt-2">
        SKIP
      </PBtn>
    </div>
  )
}

export function VegaBrief({ ch, lines, objective, onDone }: { ch: ChapterDef; lines: string[]; objective: string; onDone: () => void }) {
  const { reduce } = useStory()
  const [shown, setShown] = useState(reduce ? lines.length : 1)
  useEffect(() => {
    if (shown >= lines.length) return
    const t = setTimeout(() => setShown((n) => n + 1), 1500)
    return () => clearTimeout(t)
  }, [shown, lines.length])
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-4">
      <div className="flex w-full max-w-xl items-start gap-3 rounded-lg border border-cyan/40 bg-[#03101f]/85 p-3 backdrop-blur-sm" role="region" aria-label="VEGA briefing">
        <HoloGuide mood={ch.mood} speaking={shown < lines.length} size={72} />
        <div className="min-w-0 flex-1">
          <p className="font-pixel text-[7px] text-cyan">VEGA // BRIEFING</p>
          <ul className="mt-1 space-y-1.5" aria-live="polite">
            {lines.slice(0, shown).map((l) => (
              <motion.li key={l} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-sm leading-snug text-white">
                {l}
              </motion.li>
            ))}
          </ul>
          <p className="mt-2 rounded border border-amber/50 bg-amber/10 px-2 py-1 text-[11px] text-amber">OBJECTIVE: {objective}</p>
        </div>
      </div>
      <PBtn onClick={onDone}>{shown < lines.length ? 'SKIP BRIEFING' : 'BEGIN MISSION'}</PBtn>
    </div>
  )
}

export function ChapterComplete({
  ch,
  res,
  bonus,
  total,
  badgeEarned,
  last,
  onContinue,
}: {
  ch: ChapterDef
  res: MissionResult
  bonus: number
  total: number
  badgeEarned: boolean
  last: boolean
  onContinue: () => void
}) {
  const [locked, setLocked] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setLocked(false), COMPLETE_LOCK_MS)
    return () => clearTimeout(t)
  }, [])
  const gained = chapterXp(res, bonus)
  const rank = rankFor(total)
  const next = nextRank(total)
  const pct = next ? Math.min(100, ((total - rank.min) / (next.min - rank.min)) * 100) : 100
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
      <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-pixel text-[9px]" style={{ color: ch.color }}>
        {ch.code} CLEARED
      </motion.p>
      <h2 className="font-pixel text-base text-white" style={{ textShadow: `0 0 14px ${ch.color}` }}>
        {ch.title}
      </h2>
      <div className="flex gap-1" role="img" aria-label={`${res.stars} of 3 stars`}>
        {[1, 2, 3].map((n) => (
          <motion.span key={n} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.15 * n, type: 'spring' }}>
            <Star className={`size-7 ${n <= res.stars ? 'fill-amber text-amber' : 'text-slate-600'}`} aria-hidden="true" />
          </motion.span>
        ))}
      </div>
      <p className="text-sm text-white">
        +{gained} XP{bonus > 0 && <span className="text-phosphor/80"> (includes +{bonus} GPU render bonus)</span>}
      </p>
      {badgeEarned && (
        <motion.p initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="rounded-full border border-amber bg-amber/15 px-3 py-1 text-xs text-amber">
          BADGE: {ch.badge.name}
        </motion.p>
      )}
      <p className="max-w-md text-xs text-phosphor">{ch.clear}</p>
      <div className="w-full max-w-xs">
        <div className="h-2 overflow-hidden rounded-full bg-navy-2" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Rank progress">
          <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} className="h-full bg-cyan" />
        </div>
        <p className="mt-1 text-[11px] text-phosphor/80">
          {rank.name} · {total} XP{next ? ` · next: ${next.name} at ${next.min}` : ''}
        </p>
      </div>
      <PBtn onClick={onContinue} disabled={locked}>
        {last ? 'RESTART THE REACTOR' : 'NEXT CHAPTER'}
      </PBtn>
    </div>
  )
}

export function ReactorFinale({ onDone }: { onDone: () => void }) {
  const { reduce, narrate, setCampaign } = useStory()
  useEffect(() => {
    setCampaign({ level: 5, mood: 'triumphant', glow: true })
    narrate('CORE online. Reactor restored. Well done, operator.', 'triumphant', 2500)
    const t = setTimeout(onDone, FINALE_MS)
    return () => clearTimeout(t)
  }, [onDone, narrate, setCampaign])
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 overflow-hidden bg-[radial-gradient(circle,#fff6d0_0%,#ffd24a33_30%,#020b17_75%)] text-center">
      <svg aria-hidden="true" viewBox="0 0 200 200" className="pointer-events-none absolute inset-0 m-auto size-72 opacity-70">
        {[90, 66, 42].map((r, i) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke={i === 1 ? '#7fe8ff' : '#ffd24a'} strokeWidth="2.5" strokeDasharray={`${18 - i * 4} 8`} className={reduce ? '' : i % 2 ? 'holo-spin-rev' : 'holo-spin-fast'} style={{ transformOrigin: '100px 100px' }} />
        ))}
        <circle cx="100" cy="100" r="22" fill="#fff6d0" />
      </svg>
      {!reduce && (
        <motion.div aria-hidden="true" initial={{ scale: 0.2, opacity: 0.9 }} animate={{ scale: 3.2, opacity: 0 }} transition={{ duration: 1.6, repeat: Infinity }} className="pointer-events-none absolute inset-0 m-auto size-40 rounded-full border-4 border-[#fff6d0]" />
      )}
      <motion.h2 initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4, duration: 0.8 }} className="relative font-pixel text-xl text-navy md:text-2xl" style={{ textShadow: '0 0 16px #ffd24a' }}>
        CORE ONLINE
      </motion.h2>
      <p className="relative text-xs font-semibold text-navy">The reactor is restored.</p>
      <PBtn onClick={onDone} className="relative">
        CONTINUE
      </PBtn>
    </div>
  )
}

export function ChapterSelect({ c, onPlay, onRestart, onClose }: { c: Campaign; onPlay: (i: number) => void; onRestart: () => void; onClose: () => void }) {
  const [confirm, setConfirm] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-3" role="dialog" aria-modal="true" aria-label="Chapter select">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-lg border-2 border-cyan/60 bg-[#03101f] p-3 scroll-thin">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-pixel text-[9px] text-cyan">CHAPTERS</p>
          <button ref={ref} type="button" onClick={onClose} aria-label="Close chapter select" className="flex size-9 items-center justify-center rounded border border-cyan/40 text-cyan focus-visible:outline-2 focus-visible:outline-amber">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <ul className="space-y-1.5">
          {CHAPTERS.map((ch, i) => {
            const r = c.results[ch.id]
            const open = c.unlocked(i)
            return (
              <li key={ch.id} className="flex items-center gap-2 rounded-md border border-cyan/25 p-2">
                <span className="font-pixel text-[8px]" style={{ color: ch.color }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-white">{ch.title}</span>
                  <span className="block text-[10px] text-phosphor/70">{r ? `Best ${r.stars} of 3 stars · ${r.score} pts` : open ? 'Not played yet' : 'Locked: earn 1 star in the previous chapter'}</span>
                </span>
                {open ? (
                  <PBtn variant="ghost" onClick={() => onPlay(i)}>
                    {r ? 'REPLAY' : 'PLAY'}
                  </PBtn>
                ) : (
                  <Lock className="size-4 text-slate-500" aria-label="Locked" />
                )}
              </li>
            )
          })}
        </ul>
        <p className="mt-2 text-[11px] text-phosphor/70">Leaving a chapter mid-attempt restarts that attempt. Your stars, XP and badges are kept.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {confirm ? (
            <>
              <span className="self-center text-xs text-amber">Restart the whole campaign and pick again?</span>
              <PBtn onClick={onRestart}>YES, RESTART</PBtn>
              <PBtn variant="ghost" onClick={() => setConfirm(false)}>
                CANCEL
              </PBtn>
            </>
          ) : (
            <PBtn variant="ghost" onClick={() => setConfirm(true)}>
              RESTART CAMPAIGN
            </PBtn>
          )}
        </div>
      </div>
    </div>
  )
}

export function Hud({ c, ch, persona, laptop, onLaptop, onChapters }: { c: Campaign; ch: ChapterDef; persona: string; laptop: LaptopT; onLaptop: () => void; onChapters: () => void }) {
  const earned = c.badges.filter((b) => b.earned)
  const status = c.step === 'mission' ? 'LIVE' : c.step === 'complete' ? 'CLEARED' : 'STANDBY'
  return (
    <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-cyan/20 bg-[#020b17]/90 px-2 py-1" role="region" aria-label="Campaign status">
      <button type="button" onClick={onChapters} aria-label="Open chapter select" className="flex min-h-8 items-center gap-1 rounded border border-cyan/40 px-1.5 font-pixel text-[7px] text-cyan focus-visible:outline-2 focus-visible:outline-amber">
        <span style={{ color: ch.color }}>{ch.code.replace('CHAPTER ', 'CH ')}</span> {ch.title}
      </button>
      <ol className="flex items-center gap-1" aria-label="Chapter progress">
        {CHAPTERS.map((x, i) => {
          const done = (c.starsById[x.id] ?? 0) > 0
          return <li key={x.id} aria-label={`Chapter ${i + 1} ${done ? 'cleared' : i === c.chapter ? 'current' : 'pending'}`} className="size-2.5 rounded-full border" style={{ borderColor: x.color, background: done ? x.color : i === c.chapter ? `${x.color}55` : 'transparent' }} />
        })}
      </ol>
      <span className="rounded border border-cyan/30 px-1.5 py-0.5 font-pixel text-[7px] text-white">{persona}</span>
      <button type="button" onClick={onLaptop} aria-label={`Selected laptop: ${laptopName(laptop)}. Open configuration.`} className="flex min-h-8 max-w-[150px] items-center gap-1 rounded border border-cyan/30 px-1.5 text-[10px] text-white focus-visible:outline-2 focus-visible:outline-amber">
        <Laptop className="size-3 shrink-0 text-cyan" aria-hidden="true" />
        <span className="truncate">{laptop.model}</span>
      </button>
      <span className="ml-auto flex items-center gap-2 text-[10px] text-phosphor">
        <span className="flex items-center gap-1">
          <Cpu className="size-3 text-amber" aria-hidden="true" /> {c.xp} XP · {c.rankName}
        </span>
        <span aria-label={`${earned.length} of ${c.badges.length} badges`} className="text-amber">
          {earned.length}/{c.badges.length} badges
        </span>
        <span className={`rounded px-1 font-pixel text-[6px] ${c.step === 'mission' ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-700/60 text-slate-300'}`}>{status}</span>
      </span>
    </div>
  )
}

export function SimTag() {
  return <Tag kind="SIMULATED" />
}

export { AnimatePresence }
