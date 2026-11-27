'use client'

import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Box, Contrast, Maximize, SkipForward, Tv } from 'lucide-react'
import { DeskBackdrop, useSceneDecision } from './desk-backdrop'
import { DISCS, FKEYS, discById, type DiscId, type View } from './data'
import { initialState, reducer } from './state'
import { PBtn, beep } from './bits'
import { ArenaFlow, Handoff } from './arena-flow'
import { ProofReceipt, PowerRelay } from './relay-receipt'
import { ComparisonWindow } from './comparison'
import { LoadoutQuiz } from './loadout'
import { DispatchGame } from './game-dispatch'
import { BatteryGame, FramesGame, StudyGame, TypingGame } from './game-others'
import { GamesMenu, HallOfFame, HomeScreen, HowItWorks, OperatorPanel, TrustCenter } from './screens'
import { StoryProvider, useStory } from './story-provider'
import { StoryControls, StoryDirector, StoryLayer, StoryModeToggle } from './story-layer'
import { DeskVega } from './holo-guide'
import { MissionsHub } from './missions-hub'
import { CampaignShell } from './campaign-shell'
import { useCampaign } from './campaign-state'
import { ExtrasMenu } from './extras-menu'

const BOOT_LINES = ['INTEL AI PC ARENA OS 1.0', 'CPU... OK', 'GPU... OK', 'NPU... OK', 'Searching disc... ARENA.SSD', '*RUN ARENA']
const DISC_IDS = DISCS.map((d) => d.id)

function BootScreen({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const [text, setText] = useState('')
  const full = BOOT_LINES.join('\n')
  useEffect(() => {
    let i = 0
    const id = setInterval(() => {
      i += 1
      setText(full.slice(0, i))
      if (i >= full.length) {
        clearInterval(id)
        setTimeout(onDone, 500)
      }
    }, 28)
    return () => clearInterval(id)
  }, [full, onDone])
  return (
    <div className="flex h-full flex-col justify-between">
      <pre className="whitespace-pre-wrap font-pixel text-[9px] leading-loose text-amber md:text-[10px]" aria-live="polite">
        {text}
        <span className="animate-pulse">█</span>
      </pre>
      <div className="flex flex-wrap items-center gap-3">
        <PBtn variant="ghost" onClick={onSkip}>
          SKIP BOOT
        </PBtn>
        <StoryModeToggle />
      </div>
    </div>
  )
}

export function Arena() {
  return (
    <StoryProvider>
      <ArenaInner />
    </StoryProvider>
  )
}

function ArenaInner() {
  const story = useStory()
  const [s, d] = useReducer(reducer, initialState)
  const [loading, setLoading] = useState<{ id: DiscId; p: number } | null>(null)
  const [inserted, setInserted] = useState<DiscId | null>(null)
  const [run, setRun] = useState(0)
  const [idle, setIdle] = useState(0)
  const bootTarget = useRef<DiscId | 'home'>('home')
  const campaign = useCampaign()
  const driveRef = useRef<HTMLDivElement>(null)
  const decision = useSceneDecision(s.scene)

  const go = useCallback(
    (v: View) => {
      if ((DISC_IDS as string[]).includes(v)) setInserted(v as DiscId)
      if (v === 'arena') setRun((r) => r + 1)
      d({ type: 'patch', patch: { view: v } })
      d({ type: 'visit', id: v })
      d({ type: 'log', msg: `View: ${v}` })
    },
    [d],
  )

  const replayRef = useRef(story.replayTick)
  useEffect(() => {
    if (story.replayTick === replayRef.current) return
    replayRef.current = story.replayTick
    d({ type: 'patch', patch: { firstPick: null, relay: { done: false, ms: null }, typing: null } })
    go('arena')
  }, [story.replayTick, go])

  const load = useCallback(
    (id: DiscId) => {
      if (loading) return
      setLoading({ id, p: 0 })
      d({ type: 'log', msg: `Disc inserted: ${discById(id).label}` })
      beep(s.sound, 330, 120)
    },
    [loading, s.sound],
  )

  useEffect(() => {
    if (!loading) return
    const id = setInterval(() => {
      setLoading((l) => (l && l.p < 100 ? { ...l, p: Math.min(100, l.p + 8) } : l))
    }, 100)
    return () => clearInterval(id)
  }, [loading?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (loading && loading.p >= 100) {
      const id = loading.id
      const t = setTimeout(() => {
        setLoading(null)
        go(id)
      }, 150)
      return () => clearTimeout(t)
    }
  }, [loading, go])

  const finishBoot = useCallback(() => {
    d({ type: 'patch', patch: { booted: true } })
    const t = bootTarget.current
    bootTarget.current = 'home'
    if (t === 'home') go('story')
    else {
      d({ type: 'patch', patch: { view: 'home' } })
      setLoading({ id: t, p: 0 })
    }
  }, [go])

  useEffect(() => {
    const m = window.location.hash.match(/disc=([a-z]+)(?:\.ssd)?/i)
    if (m) {
      const key = m[1].toLowerCase() === 'race' ? 'dispatch' : (m[1].toLowerCase() as DiscId)
      if ((DISC_IDS as string[]).includes(key)) bootTarget.current = key
      if (/autoboot/.test(window.location.hash)) {
        d({ type: 'patch', patch: { booted: true } })
        setLoading({ id: bootTarget.current as DiscId, p: 0 })
        bootTarget.current = 'home'
      }
    }
  }, [])

  const fullReset = useCallback(
    (target: DiscId | 'home' = 'home') => {
      bootTarget.current = target
      setInserted(null)
      setLoading(null)
      setIdle(0)
      d({ type: 'reset' })
      campaign.d({ type: 'reset' })
    },
    [d, campaign.d],
  )

  useEffect(() => {
    const bump = () => setIdle(0)
    const keys = ['pointerdown', 'keydown', 'pointermove', 'touchstart'] as const
    keys.forEach((k) => window.addEventListener(k, bump, { passive: true }))
    const id = setInterval(() => setIdle((n) => n + 1), 1000)
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key.toLowerCase() === 'o' && !(e.target instanceof HTMLTextAreaElement)) go('operator')
    }
    window.addEventListener('keydown', onKey)
    return () => {
      keys.forEach((k) => window.removeEventListener(k, bump))
      window.removeEventListener('keydown', onKey)
      clearInterval(id)
    }
  }, [go])

  const idleActive = s.booted && s.view !== 'home' && s.view !== 'story'

  useEffect(() => {
    if (s.view === 'proof') campaign.d({ type: 'honest' })
  }, [s.view, campaign.d])
  useEffect(() => {
    if (idleActive && idle >= 60) fullReset('home')
  }, [idle, idleActive, fullReset])

  useEffect(() => {
    if (Object.keys(s.scores).length >= 3) d({ type: 'achieve', id: 'hands' })
  }, [s.scores])

  const onKey = (action: string) => {
    beep(s.sound, 520, 50)
    if (action === 'sound') d({ type: 'patch', patch: { sound: !s.sound } })
    else if (action === 'reset') fullReset('home')
    else go(action as View)
  }

  const score = (disc: DiscId) => (n: number) => d({ type: 'score', disc, score: n })
  const achieve = useCallback((id: string) => d({ type: 'achieve', id }), [])
  const back = () => go('games')

  const laptopOpen = inserted !== null
  const screenColor = inserted ? discById(inserted).color : '#00c7fd'

  const content = () => {
    if (!s.booted) return <BootScreen onDone={finishBoot} onSkip={finishBoot} />
    if (loading) {
      const disc = discById(loading.id)
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4" role="status" aria-live="polite">
          <div className="disc-spin size-20 rounded-full border-8" style={{ borderColor: disc.color, background: 'radial-gradient(circle,#050b1a 20%,#0a1530 21%)' }} />
          <p className="font-pixel text-[10px] text-amber">LOADING {disc.label}...</p>
          <div className="h-3 w-56 overflow-hidden rounded border border-cyan/50">
            <div className="h-full bg-cyan" style={{ width: `${loading.p}%` }} />
          </div>
        </div>
      )
    }
    switch (s.view) {
      case 'story':
        return <CampaignShell c={campaign} s={s} d={d} go={go} onExtras={() => go('extras')} />
      case 'extras':
        return <ExtrasMenu go={go} />
      case 'home':
        return <HomeScreen s={s} load={load} go={go} />
      case 'games':
        return <GamesMenu load={load} />
      case 'arena':
        return <ArenaFlow key={run} s={s} d={d} onFinish={() => fullReset('home')} />
      case 'dispatch':
        return <DispatchGame persona={s.persona} round={(s.plays.dispatch ?? 0) + 1} soundOn={s.sound} onScore={score('dispatch')} onAchieve={achieve} onExit={back} />
      case 'battery':
        return <BatteryGame soundOn={s.sound} onScore={score('battery')} onExit={back} />
      case 'study':
        return <StudyGame soundOn={s.sound} onScore={score('study')} onExit={back} />
      case 'frames':
        return <FramesGame onScore={score('frames')} onExit={back} />
      case 'typing':
        return <TypingGame onScore={score('typing')} onExit={back} />
      case 'relay':
        return (
          <PowerRelay
            onDone={(ms) => d({ type: 'patch', patch: { relay: { done: true, ms } } })}
            onHonest={() => achieve('honest')}
          />
        )
      case 'loadout':
        return <LoadoutQuiz />
      case 'proof':
        return <ProofReceipt s={s} />
      case 'compare':
        return <ComparisonWindow s={s} d={d} />
      case 'handoff':
        return <Handoff s={s} onRestart={() => fullReset('home')} />
      case 'how':
        return <HowItWorks d={d} hover={s.hover} />
      case 'trust':
        return <TrustCenter onRead={() => achieve('honest')} />
      case 'hall':
        return <HallOfFame s={s} />
      case 'operator':
        return <OperatorPanel s={s} d={d} />
      case 'missions':
        return (
          <MissionsHub
            soundOn={s.sound}
            go={go}
            onZone={(z) => d({ type: 'patch', patch: { hover: z } })}
            contrast={s.contrast}
            onToggleContrast={() => d({ type: 'patch', patch: { contrast: !s.contrast } })}
          />
        )
    }
  }

  const activeKey = FKEYS.find((k) => k.action === s.view)?.key

  return (
    <main className={`relative h-dvh overflow-hidden ${s.contrast ? 'hc' : ''}`}>
      <DeskBackdrop
        mode={s.scene}
        hover={s.hover}
        onHover={(z) => d({ type: 'patch', patch: { hover: z } })}
        laptopOpen={laptopOpen}
        screenColor={screenColor}
        decision={decision}
      />
      <StoryDirector s={s} />
      {decision.use3D && s.booted && story.mode === 'on' && <DeskVega />}
      <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-center gap-2 px-2 pb-[72px] pt-2 md:pb-2">
        <h1 className="sr-only">INTEL AI PC ARENA, The Real-Day Proof Test</h1>
        <section
          aria-label="Virtual computer monitor"
          className="pointer-events-auto flex min-h-0 w-full flex-1 flex-col rounded-2xl border-4 border-[#2a3347] bg-[#171c28] p-2 shadow-[0_20px_60px_rgba(0,0,0,0.6)] md:w-[min(720px,calc(100vw-300px))] md:flex-none"
        >
          <div
            style={story.shellStyle}
            className="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-[#03101f] shadow-[inset_0_0_40px_rgba(0,199,253,0.15)] md:h-[clamp(320px,56vh,500px)] md:flex-none"
          >
            <div
              id="crt-content"
              className={`h-[calc(100%-var(--story-strip,0px))] overflow-y-auto p-3 text-phosphor scroll-thin md:p-4 ${s.flicker ? 'crt-flicker' : ''}`}
            >
              {content()}
            </div>
            <div className="crt-scanlines pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="crt-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
            {s.booted && <StoryLayer desk3D={decision.use3D} />}
            {idleActive && idle >= 50 && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-navy/90 text-center" role="alertdialog" aria-label="Still there?">
                <p className="font-pixel text-xs text-amber">STILL THERE?</p>
                <p className="text-sm">Resetting in {Math.max(0, 60 - idle)}s</p>
                <PBtn onClick={() => setIdle(0)}>I&apos;M HERE</PBtn>
              </div>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
            <span className="mr-auto hidden font-pixel text-[7px] text-slate-500 sm:inline">INTEL AI PC ARENA</span>
            {!s.booted && (
              <button type="button" onClick={finishBoot} className="flex min-h-9 items-center gap-1 rounded bg-intel px-2 font-pixel text-[7px] text-white">
                <SkipForward className="size-3" aria-hidden="true" /> SKIP BOOT
              </button>
            )}
            <ToolBtn on={false} onClick={() => document.documentElement.requestFullscreen?.()} icon={<Maximize className="size-3" aria-hidden="true" />} label="FULLSCREEN" />
            <ToolBtn on={s.flicker} onClick={() => d({ type: 'patch', patch: { flicker: !s.flicker } })} icon={<Tv className="size-3" aria-hidden="true" />} label="FLICKER" />
            <ToolBtn on={s.contrast} onClick={() => d({ type: 'patch', patch: { contrast: !s.contrast } })} icon={<Contrast className="size-3" aria-hidden="true" />} label="HI-CONTRAST" />
            <ToolBtn
              on={decision.use3D}
              disabled={!decision.webgl}
              onClick={() => d({ type: 'patch', patch: { scene: decision.use3D ? 'off' : 'on' } })}
              icon={<Box className="size-3" aria-hidden="true" />}
              label={decision.use3D ? '3D DESK: ON' : '3D DESK: OFF'}
            />
            <StoryControls />
          </div>
        </section>

        <div className="pointer-events-auto flex w-full items-stretch gap-2 md:w-[min(720px,calc(100vw-300px))]">
          <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-1 scroll-thin" role="group" aria-label="Disc stack">
            {DISCS.map((disc) => (
              <motion.button
                key={disc.id}
                type="button"
                drag
                dragSnapToOrigin
                dragMomentum={false}
                whileDrag={{ scale: 1.1, zIndex: 40 }}
                onTap={() => load(disc.id)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && load(disc.id)}
                onDragEnd={(_, info) => {
                  const r = driveRef.current?.getBoundingClientRect()
                  if (r && info.point.x >= r.left && info.point.x <= r.right && info.point.y >= r.top && info.point.y <= r.bottom) load(disc.id)
                }}
                aria-label={`Load ${disc.label}`}
                className="flex h-14 w-[58px] shrink-0 touch-none flex-col items-center justify-center rounded-md border-2 bg-[#e8e4d6] text-slate-800 shadow"
                style={{ borderColor: disc.color }}
              >
                <span className="size-4 rounded-full border-4" style={{ borderColor: disc.color, background: '#222' }} aria-hidden="true" />
                <span className="mt-0.5 font-pixel text-[6px] leading-none">{disc.label.replace('.SSD', '')}</span>
              </motion.button>
            ))}
          </div>
          <div ref={driveRef} className="flex w-24 shrink-0 flex-col items-center justify-center rounded-md border-2 border-[#2a3347] bg-[#0e1320] p-1 text-center" aria-label="Disc drive">
            <div className="h-1.5 w-full rounded bg-black" />
            <span className={`mt-1 size-5 rounded-full border-4 ${loading ? 'disc-spin' : ''}`} style={{ borderColor: inserted ? screenColor : '#334', background: '#111' }} aria-hidden="true" />
            <span className="mt-0.5 font-pixel text-[6px] text-slate-400">{inserted ? discById(inserted).label : 'DRIVE EMPTY'}</span>
          </div>
        </div>

        <nav
          aria-label="Function keys"
          className="pointer-events-auto fixed inset-x-0 bottom-0 z-20 grid grid-cols-9 gap-1 border-t-2 border-[#2a3347] bg-[#171c28] p-1.5 md:static md:w-[min(720px,calc(100vw-300px))] md:rounded-lg md:border-2 md:p-1.5"
        >
          {FKEYS.map((k) => (
            <button
              key={k.key}
              type="button"
              onClick={() => onKey(k.action)}
              aria-label={`${k.key} ${k.label}`}
              aria-pressed={k.action === 'sound' ? s.sound : activeKey === k.key}
              className={`flex h-14 min-w-0 flex-col items-center justify-center rounded-md border-b-4 text-white transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber md:h-12 ${
                activeKey === k.key || (k.action === 'sound' && s.sound) ? 'border-amber bg-amber text-navy' : 'border-red-900 bg-gradient-to-b from-red-500 to-orange-600'
              }`}
            >
              <span className="font-pixel text-[8px]">{k.key}</span>
              <span className="mt-0.5 truncate text-[9px] font-semibold">{k.action === 'sound' ? (s.sound ? 'Snd ON' : 'Snd OFF') : k.label}</span>
            </button>
          ))}
        </nav>
        
      </div>
    </main>
  )
}

function ToolBtn({ on, onClick, icon, label, disabled }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      className={`flex min-h-9 items-center gap-1 rounded border px-2 font-pixel text-[7px] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-amber ${on ? 'border-cyan bg-cyan/20 text-cyan' : 'border-slate-600 text-slate-300'}`}
    >
      {icon}
      {label}
    </button>
  )
}
