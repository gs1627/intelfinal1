'use client'

import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

export type TagKind = 'SIMULATED' | 'SAMPLE DATA' | 'RECORDED DEMO' | 'NOT VERIFIED' | 'ILLUSTRATIVE' | 'LIVE SESSION' | 'HISTORICAL VERIFIED' | 'ESTIMATED' | 'HONEST RESULT'

const TAG_STYLE: Record<TagKind, string> = {
  SIMULATED: 'border-amber text-amber',
  'SAMPLE DATA': 'border-amber text-amber',
  'RECORDED DEMO': 'border-amber text-amber',
  'NOT VERIFIED': 'border-emerald-400 text-emerald-300 bg-emerald-400/10',
  'HONEST RESULT': 'border-emerald-400 text-emerald-300 bg-emerald-400/10',
  ILLUSTRATIVE: 'border-amber text-amber',
  'LIVE SESSION': 'border-cyan text-cyan',
  'HISTORICAL VERIFIED': 'border-sky-400 text-sky-300',
  ESTIMATED: 'border-slate-400 text-slate-300',
}

export function Tag({ kind, children }: { kind: TagKind; children?: ReactNode }) {
  return (
    <span className={`inline-block rounded-sm border px-1.5 py-0.5 font-pixel text-[7px] leading-tight tracking-wide ${TAG_STYLE[kind]}`}>
      {children ?? kind}
    </span>
  )
}

export function PBtn({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'amber' }) {
  const v =
    variant === 'primary'
      ? 'bg-intel text-white hover:bg-cyan hover:text-navy'
      : variant === 'amber'
        ? 'bg-amber text-navy hover:bg-white'
        : 'border border-cyan/50 text-phosphor hover:bg-cyan/15'
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 rounded-md px-4 py-2 font-pixel text-[10px] leading-snug tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber disabled:cursor-not-allowed disabled:opacity-40 ${v} ${className}`}
    />
  )
}

export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-3">
      <h2 className="font-pixel text-xs leading-relaxed text-amber md:text-sm">{children}</h2>
      {sub && <p className="mt-1 text-xs text-phosphor/80 md:text-sm">{sub}</p>}
    </header>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-cyan/25 bg-navy-2/80 p-3 ${className}`}>{children}</div>
}

let audio: AudioContext | null = null
export function beep(on: boolean, freq = 660, ms = 80) {
  if (!on || typeof window === 'undefined') return
  try {
    audio ??= new AudioContext()
    const o = audio.createOscillator()
    const g = audio.createGain()
    o.type = 'square'
    o.frequency.value = freq
    g.gain.value = 0.04
    o.connect(g)
    g.connect(audio.destination)
    o.start()
    o.stop(audio.currentTime + ms / 1000)
  } catch {
    /* audio unavailable */
  }
}

export function useGameClock(duration = 30, intro = 4) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro')
  const [left, setLeft] = useState(duration)
  const [introLeft, setIntroLeft] = useState(intro)
  const [run, setRun] = useState(0)
  const endAt = useRef(0)

  useEffect(() => {
    if (phase !== 'intro') return
    const id = setInterval(() => {
      setIntroLeft((n) => {
        if (n <= 1) {
          setPhase('play')
          return 0
        }
        return n - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [phase, run])

  useEffect(() => {
    if (phase !== 'play') return
    endAt.current = Date.now() + duration * 1000
    const id = setInterval(() => {
      const l = Math.max(0, (endAt.current - Date.now()) / 1000)
      setLeft(l)
      if (l <= 0) setPhase('done')
    }, 100)
    return () => clearInterval(id)
  }, [phase, duration, run])

  const start = useCallback(() => setPhase('play'), [])
  const restart = useCallback(() => {
    setLeft(duration)
    setIntroLeft(0)
    setPhase('play')
    setRun((r) => r + 1)
  }, [duration])
  return { phase, left, introLeft, start, restart, run }
}

export function GameFrame({
  title,
  clock,
  score,
  teaches,
  tag,
  summary,
  onExit,
  children,
  tutorial,
}: {
  title: string
  clock: ReturnType<typeof useGameClock>
  score: number
  teaches: string
  tag?: TagKind
  summary?: ReactNode
  onExit: () => void
  tutorial: string
  children: ReactNode
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-pixel text-[10px] text-amber md:text-xs">{title}</h2>
        <div className="flex items-center gap-2 text-xs">
          {tag && <Tag kind={tag} />}
          <span className="rounded bg-navy-2 px-2 py-1 font-pixel text-[9px] text-cyan" aria-live="polite">
            SCORE {score}
          </span>
          <span className="rounded bg-navy-2 px-2 py-1 font-pixel text-[9px] text-phosphor">{Math.ceil(clock.left)}s</span>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        {children}
        {clock.phase === 'intro' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-lg bg-navy/90 p-4 text-center">
            <p className="font-pixel text-[10px] leading-relaxed text-amber">HOW TO PLAY</p>
            <p className="max-w-sm text-sm text-phosphor">{tutorial}</p>
            <p className="font-pixel text-[9px] text-cyan">Starting in {clock.introLeft}...</p>
            <PBtn onClick={clock.start}>START NOW</PBtn>
          </div>
        )}
        {clock.phase === 'done' && (
          <div className="absolute inset-0 z-20 overflow-y-auto rounded-lg bg-navy/95 p-4 scroll-thin">
            <p className="font-pixel text-[10px] text-amber">TIME! SCORE {score}</p>
            {summary}
            <div className="mt-3 rounded-md border border-emerald-400/50 bg-emerald-400/10 p-3">
              <p className="font-pixel text-[8px] text-emerald-300">WHAT THIS TEACHES</p>
              <p className="mt-1 text-sm text-phosphor">{teaches}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <PBtn onClick={clock.restart}>PLAY AGAIN</PBtn>
              <PBtn variant="ghost" onClick={onExit}>
                BACK TO GAMES
              </PBtn>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
