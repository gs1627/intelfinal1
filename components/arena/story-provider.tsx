'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  AFTERGLOW,
  BRIEFINGS,
  FINALE,
  INTENSITY,
  MAX_TOASTS,
  NPU_PATH_VERIFIED,
  OBJECTIVES,
  STAGES,
  TOAST_DONE_MS,
  TOAST_MS,
  TRANSITION_ORDER,
  type BriefDef,
  type Mood,
  type StoryMode,
  type TransitionVariant,
} from './story.config'

export type ActiveBrief = BriefDef & { id: number; key: string; keepClear: boolean }
export type Toast = { id: string; text: string; done: boolean; shownAt: number; doneAt?: number }
export type LogItem = { id: string; text: string; t: string }
export type TransitionState = { n: number; variant: TransitionVariant | 'fade'; code: string }
export type FinaleState = 'idle' | 'spin' | 'count' | 'burst' | 'done'
export type CampaignFx = { level: 1 | 2 | 3 | 4 | 5; mood: Mood; glow?: boolean }

export type StoryApi = {
  mode: StoryMode
  setMode: (m: StoryMode) => void
  cycleMode: () => void
  voice: boolean
  toggleVoice: () => void
  reduce: boolean
  toggleReduce: () => void
  setSoundOn: (on: boolean) => void
  stage: number | null
  level: 1 | 2 | 3 | 4 | 5
  afterglow: boolean
  power: number
  mood: Mood
  speaking: boolean
  brief: ActiveBrief | null
  caption: string
  toasts: Toast[]
  log: LogItem[]
  transition: TransitionState | null
  finale: FinaleState
  count: number
  cell: string | null
  paused: boolean
  replayTick: number
  shellStyle: CSSProperties
  setStage: (n: number | null) => void
  /** Campaign Story Mode drives intensity and mood directly instead of the 150 s journey stages. */
  setCampaign: (c: CampaignFx | null) => void
  /** Shows a one-off VEGA caption line (campaign narration). */
  narrate: (text: string, mood?: Mood, ms?: number) => void
  say: (key: string) => void
  skipBrief: () => void
  objective: (id: string) => void
  complete: (id: string) => void
  insertCell: (slot: string) => void
  replay: () => void
}

const noop = () => {}
const NOOP_API: StoryApi = {
  mode: 'off',
  setMode: noop,
  cycleMode: noop,
  voice: false,
  toggleVoice: noop,
  reduce: false,
  toggleReduce: noop,
  setSoundOn: noop,
  stage: null,
  level: 1,
  afterglow: false,
  power: 5,
  mood: 'calm',
  speaking: false,
  brief: null,
  caption: '',
  toasts: [],
  log: [],
  transition: null,
  finale: 'idle',
  count: 0,
  cell: null,
  paused: false,
  replayTick: 0,
  shellStyle: {},
  setStage: noop,
  setCampaign: noop,
  narrate: noop,
  say: noop,
  skipBrief: noop,
  objective: noop,
  complete: noop,
  insertCell: noop,
  replay: noop,
}

const StoryContext = createContext<StoryApi>(NOOP_API)
export const useStory = () => useContext(StoryContext)

let audioCtx: AudioContext | null = null
function tone(on: boolean, freq: number, ms: number, o: { type?: OscillatorType; gain?: number; to?: number; delay?: number } = {}) {
  if (!on || typeof window === 'undefined') return
  try {
    audioCtx ??= new AudioContext()
    if (audioCtx.state === 'suspended') void audioCtx.resume()
    const t0 = audioCtx.currentTime + (o.delay ?? 0) / 1000
    const osc = audioCtx.createOscillator()
    const g = audioCtx.createGain()
    osc.type = o.type ?? 'sine'
    osc.frequency.setValueAtTime(freq, t0)
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + ms / 1000)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(o.gain ?? 0.035, t0 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000)
    osc.connect(g)
    g.connect(audioCtx.destination)
    osc.start(t0)
    osc.stop(t0 + ms / 1000 + 0.05)
  } catch {
    /* audio unavailable */
  }
}

function speak(text: string) {
  try {
    const synth = window.speechSynthesis
    if (!synth) return
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.pitch = 0.8
    u.rate = 1.12
    u.volume = 0.9
    u.lang = 'en-US'
    const voices = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'))
    u.voice = voices.find((v) => /daniel|google uk english male|aaron|alex|samantha|serena|natural/i.test(v.name)) ?? voices[0] ?? null
    synth.speak(u)
  } catch {
    /* speech unavailable: captions still show */
  }
}

const stopSpeech = () => {
  try {
    window.speechSynthesis?.cancel()
  } catch {
    /* ignore */
  }
}

export function StoryProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<StoryMode>('on')
  const [voice, setVoice] = useState(false)
  const [reduce, setReduce] = useState(false)
  const [soundOn, setSoundOnState] = useState(false)
  const [stage, setStageState] = useState<number | null>(null)
  const [power, setPower] = useState(5)
  const [brief, setBrief] = useState<ActiveBrief | null>(null)
  const [caption, setCaption] = useState('')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [log, setLog] = useState<LogItem[]>([])
  const [transition, setTransition] = useState<TransitionState | null>(null)
  const [finale, setFinaleState] = useState<FinaleState>('idle')
  const [count, setCount] = useState(0)
  const [cell, setCell] = useState<string | null>(null)
  const [paused, setPaused] = useState(false)
  const [replayTick, setReplayTick] = useState(0)
  const [campaignFx, setCampaign] = useState<CampaignFx | null>(null)

  const modeRef = useRef(mode)
  const reduceRef = useRef(reduce)
  const soundRef = useRef(soundOn)
  const stageRef = useRef<number | null>(null)
  const finaleRef = useRef<FinaleState>('idle')
  const briefRef = useRef<ActiveBrief | null>(null)
  const queueRef = useRef<ActiveBrief | null>(null)
  const idRef = useRef(0)
  const transRef = useRef(0)
  const transTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const finaleTimers = useRef<ReturnType<typeof setTimeout>[]>([])
  const completed = useRef(new Set<string>())
  modeRef.current = mode
  reduceRef.current = reduce
  soundRef.current = soundOn

  const level = (campaignFx ? campaignFx.level : stage === null ? 1 : STAGES[stage].level) as 1 | 2 | 3 | 4 | 5
  const levelRef = useRef(level)
  levelRef.current = level
  const afterglow = finale === 'done' || stage === 7 || !!campaignFx?.glow

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setReduce(true)
    const onVis = () => {
      const hidden = document.hidden
      setPaused(hidden)
      if (hidden) stopSpeech()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const clearFinaleTimers = useCallback(() => {
    finaleTimers.current.forEach(clearTimeout)
    finaleTimers.current = []
  }, [])

  const setFinale = useCallback((f: FinaleState) => {
    finaleRef.current = f
    setFinaleState(f)
  }, [])

  const shake = useCallback(() => {
    if (modeRef.current !== 'on' || reduceRef.current || levelRef.current < 4) return
    document.getElementById('crt-content')?.animate(
      [{ transform: 'translate(0,0)' }, { transform: 'translate(-2px,1px)' }, { transform: 'translate(2px,-1px)' }, { transform: 'translate(-1px,0)' }, { transform: 'translate(0,0)' }],
      { duration: 240 },
    )
  }, [])

  const say = useCallback((key: string) => {
    const def = BRIEFINGS[key]
    if (!def || modeRef.current === 'off') return
    const item: ActiveBrief = { ...def, id: ++idRef.current, key, keepClear: !!def.keepClear }
    if (def.queue && briefRef.current) {
      queueRef.current = item
      return
    }
    queueRef.current = null
    briefRef.current = item
    setBrief(item)
    tone(soundRef.current, 760, 80, { gain: 0.025 })
  }, [])

  const narrate = useCallback((text: string, mood: Mood = 'calm', ms = 2500) => {
    if (modeRef.current === 'off') return
    const item: ActiveBrief = { text, mood, ms: Math.min(ms, 2500), id: ++idRef.current, key: 'campaign', keepClear: true }
    queueRef.current = null
    briefRef.current = item
    setBrief(item)
  }, [])

  const dismissBrief = useCallback(() => {
    const cur = briefRef.current
    if (cur) setCaption(cur.text)
    const next = queueRef.current
    queueRef.current = null
    briefRef.current = next
    setBrief(next)
    if (next) tone(soundRef.current, 760, 80, { gain: 0.025 })
  }, [])

  useEffect(() => {
    if (!brief) return
    const t = setTimeout(dismissBrief, brief.ms)
    return () => clearTimeout(t)
  }, [brief, dismissBrief])

  useEffect(() => {
    if (brief && voice && !paused) speak(brief.text)
  }, [brief, voice, paused])

  useEffect(() => {
    if (!brief) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && /^(BUTTON|INPUT|TEXTAREA|SELECT|A)$/.test(el.tagName)) return
      if (el?.isContentEditable) return
      if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault()
        dismissBrief()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [brief, dismissBrief])

  const objective = useCallback((id: string) => {
    const def = OBJECTIVES[id]
    if (!def || modeRef.current === 'off' || completed.current.has(id)) return
    setToasts((list) => (list.some((t) => t.id === id) ? list : [...list, { id, text: def.text, done: false, shownAt: Date.now() }].slice(-MAX_TOASTS)))
    tone(soundRef.current, 980, 70, { gain: 0.02 })
  }, [])

  const complete = useCallback(
    (id: string) => {
      const def = OBJECTIVES[id]
      if (!def || modeRef.current === 'off' || completed.current.has(id)) return
      completed.current.add(id)
      const now = Date.now()
      setPower((p) => Math.min(100, p + def.power))
      setLog((l) => [...l, { id, text: def.text, t: new Date().toLocaleTimeString('en-GB') }])
      if (def.silent) return
      setToasts((list) => {
        const has = list.some((t) => t.id === id)
        const next = has ? list.map((t) => (t.id === id ? { ...t, done: true, doneAt: now } : t)) : [...list, { id, text: def.text, done: true, shownAt: now, doneAt: now }]
        return next.slice(-MAX_TOASTS)
      })
      tone(soundRef.current, 1320, 140, { gain: 0.03 })
      tone(soundRef.current, 1760, 180, { gain: 0.025, delay: 70 })
      shake()
    },
    [shake],
  )

  useEffect(() => {
    if (!toasts.length) return
    const id = setInterval(() => {
      const now = Date.now()
      setToasts((list) => {
        const next = list.filter((t) => (t.done ? now - (t.doneAt ?? now) < TOAST_DONE_MS : now - t.shownAt < TOAST_MS))
        return next.length === list.length ? list : next
      })
    }, 400)
    return () => clearInterval(id)
  }, [toasts.length])

  const resetJourney = useCallback(() => {
    clearFinaleTimers()
    completed.current.clear()
    setToasts([])
    setLog([])
    setPower(5)
    setCell(null)
    setCount(0)
    setFinale('idle')
  }, [clearFinaleTimers, setFinale])

  const fireTransition = useCallback((code: string) => {
    const n = ++transRef.current
    const variant: TransitionState['variant'] = reduceRef.current ? 'fade' : TRANSITION_ORDER[n % TRANSITION_ORDER.length]
    setTransition({ n, variant, code })
    if (transTimer.current) clearTimeout(transTimer.current)
    transTimer.current = setTimeout(() => setTransition(null), variant === 'fade' ? 160 : 760)
  }, [])

  const setStage = useCallback(
    (n: number | null) => {
      const prev = stageRef.current
      stageRef.current = n
      setStageState(n)
      if (n === null || prev === n) return
      if (prev === null && n === 0) resetJourney()
      const info = STAGES[n]
      setPower((p) => Math.max(p, info.floor))
      if (modeRef.current === 'off') return
      if (modeRef.current === 'on') fireTransition(info.code)
      say(info.brief)
      if (n === 4 && !NPU_PATH_VERIFIED) say('honest')
      if (info.objective && n !== 4 && n !== 5) objective(info.objective)
      if (n === 4) setTimeout(() => complete('proof'), 700)
      if (n === 5) complete('reveal')
      tone(soundRef.current && modeRef.current === 'on', 70 + info.level * 28, 520, { type: 'sawtooth', gain: 0.012, to: 90 + info.level * 40 })
    },
    [complete, fireTransition, objective, resetJourney, say],
  )

  const insertCell = useCallback(
    (slot: string) => {
      setCell(slot)
      if (modeRef.current === 'off' || finaleRef.current !== 'idle') return
      complete('loadout')
      if (modeRef.current === 'lite') {
        setFinale('done')
        setPower(100)
        say('coreOnline')
        return
      }
      const { spinMs, countStepMs, burstMs, steps } = FINALE
      setFinale('spin')
      tone(soundRef.current, 110, spinMs + steps.length * countStepMs, { type: 'sawtooth', gain: 0.018, to: 420 })
      const at = (ms: number, fn: () => void) => finaleTimers.current.push(setTimeout(fn, ms))
      steps.forEach((value, i) =>
        at(spinMs + i * countStepMs, () => {
          setFinale('count')
          setCount(value)
          tone(soundRef.current, 520 + i * 90, 120, { gain: 0.03 })
        }),
      )
      at(spinMs + steps.length * countStepMs, () => {
        setFinale('burst')
        setCount(0)
        setPower(100)
        say('coreOnline')
        ;[261, 329, 392, 523].forEach((f, i) => tone(soundRef.current, f, 900, { gain: 0.03, delay: i * 40, to: f * 1.02 }))
      })
      at(spinMs + steps.length * countStepMs + burstMs, () => setFinale('done'))
    },
    [complete, say, setFinale],
  )

  const replay = useCallback(() => {
    resetJourney()
    briefRef.current = null
    queueRef.current = null
    setBrief(null)
    setReplayTick((n) => n + 1)
  }, [resetJourney])

  const setMode = useCallback(
    (m: StoryMode) => {
      setModeState(m)
      modeRef.current = m
      if (m === 'off') {
        briefRef.current = null
        queueRef.current = null
        setBrief(null)
        setToasts([])
        setTransition(null)
        stopSpeech()
      }
    },
    [],
  )

  const cycleMode = useCallback(() => setMode(modeRef.current === 'on' ? 'lite' : modeRef.current === 'lite' ? 'off' : 'on'), [setMode])

  const toggleVoice = useCallback(() => {
    setVoice((v) => {
      if (v) stopSpeech()
      else speak('VEGA voice online.')
      return !v
    })
  }, [])

  const toggleReduce = useCallback(() => setReduce((r) => !r), [])

  const setSoundOn = useCallback((on: boolean) => {
    if (on === soundRef.current) return
    soundRef.current = on
    setSoundOnState(on)
    setVoice(on)
    if (on) speak('VEGA voice online.')
    else stopSpeech()
  }, [])

  useEffect(() => () => clearFinaleTimers(), [clearFinaleTimers])

  const baseMood: Mood =
    finale === 'burst' || finale === 'done' ? 'triumphant' : finale === 'spin' || finale === 'count' ? 'urgent' : campaignFx ? campaignFx.mood : stage === null ? 'calm' : STAGES[stage].mood
  const mood = brief?.mood ?? baseMood
  const speaking = !!brief || finale === 'spin' || finale === 'count'

  const shellStyle = useMemo<CSSProperties>(() => {
    const strip = mode === 'off' ? '0px' : '44px'
    if (mode !== 'on') return { ['--story-strip' as string]: strip }
    const i = afterglow ? AFTERGLOW : INTENSITY[level]
    return {
      ['--story-strip' as string]: strip,
      ['--story-edge' as string]: i.edge,
      ['--story-glow' as string]: `${i.glow}px`,
      ['--story-pulse' as string]: `${reduce ? 8 : i.pulse}s`,
      ['--story-scan' as string]: i.scan,
      ['--story-particle' as string]: `${i.particle}s`,
    }
  }, [mode, level, afterglow, reduce])

  const value = useMemo<StoryApi>(
    () => ({
      mode, setMode, cycleMode, voice, toggleVoice, reduce, toggleReduce, setSoundOn,
      stage, level, afterglow, power, mood, speaking, brief, caption, toasts, log, transition,
      finale, count, cell, paused, replayTick, shellStyle,
      setStage, setCampaign, narrate, say, skipBrief: dismissBrief, objective, complete, insertCell, replay,
    }),
    [mode, setMode, cycleMode, voice, toggleVoice, reduce, toggleReduce, setSoundOn, stage, level, afterglow, power, mood, speaking, brief, caption, toasts, log, transition, finale, count, cell, paused, replayTick, shellStyle, setStage, setCampaign, narrate, say, dismissBrief, objective, complete, insertCell, replay],
  )

  return <StoryContext.Provider value={value}>{children}</StoryContext.Provider>
}
