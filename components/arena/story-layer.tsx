'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ScrollText } from 'lucide-react'
import { PBtn, Tag } from './bits'
import { DISCS } from './data'
import type { ArenaState } from './state'
import { BriefingOverlay, useTypewriter } from './briefing-overlay'
import { HoloGuide } from './holo-guide'
import { ObjectiveToast } from './objective-toast'
import { ReactorHUD } from './reactor-hud'
import { Transition } from './transition'
import { STORY_MODE_LABEL, type StoryMode } from './story.config'
import { useStory } from './story-provider'

const DISC_IDS: string[] = DISCS.map((d) => d.id)

/** Watches existing arena state and fires story beats. Renders nothing. */
export function StoryDirector({ s }: { s: ArenaState }) {
  const st = useStory()
  const { setSoundOn, say, complete, stage } = st
  const priSnap = useRef('')

  useEffect(() => setSoundOn(s.sound), [s.sound, setSoundOn])

  useEffect(() => {
    if (s.booted && DISC_IDS.includes(s.view) && s.view !== 'arena') say(`disc:${s.view}`)
  }, [s.view, s.booted, say])

  useEffect(() => {
    if (s.firstPick && stage !== null) complete('vessel')
  }, [s.firstPick, stage, complete])

  const sig = `${s.persona}|${s.priority}|${s.budget}`
  useEffect(() => {
    if (stage === 1 && !priSnap.current) priSnap.current = sig
    else if (stage === 1 && priSnap.current !== sig) complete('priority')
    else if (stage !== null && stage >= 2) complete('priority')
    if (stage === 0) priSnap.current = ''
  }, [stage, sig, complete])

  useEffect(() => {
    if (s.relay.done && stage !== null) complete('relay')
  }, [s.relay.done, stage, complete])

  useEffect(() => {
    if (s.typing && stage !== null) complete('typing')
  }, [s.typing, stage, complete])

  return null
}

const PARTICLES = Array.from({ length: 8 }, (_, i) => i)

export function StoryFX() {
  const { mode, level, afterglow, reduce, paused, finale } = useStory()
  if (mode !== 'on') return null
  const hot = !afterglow
  const stable = finale !== 'idle'
  return (
    <div
      aria-hidden="true"
      className={`story-fx pointer-events-none absolute inset-0 z-10 overflow-hidden ${afterglow ? 'story-lvl-glow' : `story-lvl-${level}`} ${reduce ? 'story-reduce' : ''} ${paused ? 'story-paused' : ''}`}
    >
      <div className="story-edge" />
      <div className="story-scan" />
      {!reduce &&
        PARTICLES.map((i) => (
          <span key={i} className="story-particle" style={{ left: `${(i * 37 + 9) % 96}%`, animationDelay: `${-i * 0.9}s`, width: 2 + (i % 3), height: 2 + (i % 3) }} />
        ))}
      {hot && level === 3 && (
        <>
          <span className="story-lamp left-0" />
          <span className="story-lamp right-0" />
        </>
      )}
      {hot && level >= 4 && !reduce && (
        <>
          <span className="story-strobe left-0" />
          <span className="story-strobe right-0" style={{ animationDelay: '0.25s' }} />
        </>
      )}
      {hot && level >= 4 && (
        <svg viewBox="0 0 120 120" className="absolute right-0 top-0 size-24 opacity-40">
          <path d="M120 10 A 100 100 0 0 0 20 120" fill="none" stroke="#ff7a50" strokeWidth="3" strokeDasharray="30 6 12 8" />
          <path d="M96 22 L88 40 L98 52 L84 72 M70 58 L58 62 L52 80" fill="none" stroke="#ffb090" strokeWidth="1.2" />
        </svg>
      )}
      {hot && level >= 5 && !reduce && (
        <>
          <svg viewBox="0 0 200 200" className="absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 opacity-[0.16]">
            <circle cx="100" cy="100" r="92" fill="none" stroke="#ff7a50" strokeWidth="2" strokeDasharray="14 8" className={stable ? 'holo-spin-fast' : 'holo-spin-slow'} />
            <circle cx="100" cy="100" r="70" fill="none" stroke="#7fe8ff" strokeWidth="2" strokeDasharray="4 10" className="holo-spin-rev" />
            <circle cx="100" cy="100" r="48" fill="none" stroke="#ffd24a" strokeWidth="1.5" strokeDasharray="20 6" className="holo-spin-fast" />
          </svg>
          {(['left-1', 'right-1'] as const).map((side, k) => (
            <svg key={side} viewBox="0 0 20 120" className={`story-lightning absolute top-4 h-[70%] w-5 ${side} ${stable ? 'story-stable' : ''}`} style={{ animationDelay: `${k * 0.37}s` }}>
              <polyline points="10,0 4,24 14,44 3,68 13,90 6,120" fill="none" stroke="#bff3ff" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
      {finale === 'burst' && !reduce && (
        <>
          <div className="story-burst-flash" />
          <div className="story-burst-ring" />
        </>
      )}
    </div>
  )
}

function StoryLog() {
  const { log } = useStory()
  return (
    <div className="absolute bottom-full right-2 z-40 mb-1 w-56 rounded-md border border-cyan/40 bg-[#03101f]/95 p-2 text-[11px] shadow-lg" role="dialog" aria-label="Mission log">
      <p className="font-pixel text-[7px] text-cyan">MISSION LOG</p>
      <ol className="mt-1 max-h-28 space-y-0.5 overflow-y-auto scroll-thin">
        {log.length === 0 && <li className="text-phosphor/60">No objectives completed yet.</li>}
        {log.map((l) => (
          <li key={l.id}>
            <span className="text-cyan">{l.t}</span> {l.text}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function StoryStrip({ desk3D }: { desk3D: boolean }) {
  const st = useStory()
  const [showLog, setShowLog] = useState(false)
  const inline = !!st.brief && (st.brief.keepClear || st.mode === 'lite')
  const typed = useTypewriter(st.brief?.text ?? '', inline, st.reduce)
  if (st.mode === 'off') return null

  const finaleLine =
    st.finale === 'spin' ? 'Power cell inserted. Reactor spinning up...' : st.finale === 'count' ? `REACTOR RESTART // ${st.count}` : null
  const line = finaleLine ?? (inline ? typed : st.brief ? 'VEGA // incoming transmission...' : st.caption || 'VEGA standing by.')

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 flex h-11 items-center gap-2 border-t border-cyan/25 bg-[#020b17]/95 px-2" role="region" aria-label="VEGA mission guide">
      {st.mode === 'on' ? (
        <div className={desk3D ? 'md:hidden' : ''}>
          <HoloGuide mood={st.mood} speaking={st.speaking} size={38} />
        </div>
      ) : (
        <span className="shrink-0 font-pixel text-[7px] text-cyan">VEGA</span>
      )}
      <p className="line-clamp-2 min-w-0 flex-1 text-[11px] leading-tight text-phosphor" aria-live="polite">
        {line}
        {st.caption.startsWith('NPU path') && !st.brief && (
          <span className="ml-1 align-middle">
            <Tag kind="HONEST RESULT" />
          </span>
        )}
        {st.brief?.honest && (
          <span className="ml-1 align-middle">
            <Tag kind="HONEST RESULT" />
          </span>
        )}
      </p>
      <button
        type="button"
        onClick={() => setShowLog((v) => !v)}
        aria-expanded={showLog}
        className="flex min-h-8 shrink-0 items-center gap-1 rounded border border-cyan/40 px-1.5 font-pixel text-[6px] text-cyan focus-visible:outline-2 focus-visible:outline-amber"
      >
        <ScrollText className="size-3" aria-hidden="true" /> LOG
      </button>
      {st.mode === 'on' && <ReactorHUD />}
      {showLog && <StoryLog />}
    </div>
  )
}

/** Everything the story adds inside the CRT. Evidence content is never rendered here. */
export function StoryLayer({ desk3D }: { desk3D: boolean }) {
  const { mode } = useStory()
  if (mode === 'off') return null
  return (
    <>
      <StoryFX />
      <StoryStrip desk3D={desk3D} />
      <ObjectiveToast />
      {mode === 'on' && <BriefingOverlay desk3D={desk3D} />}
      <Transition />
    </>
  )
}

const MODES: StoryMode[] = ['on', 'lite', 'off']

export function StoryModeToggle() {
  const { mode, setMode } = useStory()
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Story mode">
      <span className="font-pixel text-[7px] text-slate-400">STORY:</span>
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => setMode(m)}
          className={`min-h-9 rounded border px-2 font-pixel text-[7px] focus-visible:outline-2 focus-visible:outline-amber ${mode === m ? 'border-cyan bg-cyan/20 text-cyan' : 'border-slate-600 text-slate-300'}`}
        >
          {STORY_MODE_LABEL[m]}
        </button>
      ))}
    </div>
  )
}

const chip = (on: boolean) =>
  `flex min-h-9 items-center gap-1 rounded border px-2 font-pixel text-[7px] focus-visible:outline-2 focus-visible:outline-amber ${on ? 'border-cyan bg-cyan/20 text-cyan' : 'border-slate-600 text-slate-300'}`

export function StoryControls() {
  const { mode, cycleMode, voice, toggleVoice, reduce, toggleReduce } = useStory()
  return (
    <>
      <button type="button" onClick={cycleMode} className={chip(mode !== 'off')} aria-label={`Story mode ${STORY_MODE_LABEL[mode]}. Press to change.`}>
        STORY: {STORY_MODE_LABEL[mode]}
      </button>
      {mode !== 'off' && (
        <>
          <button type="button" onClick={toggleVoice} aria-pressed={voice} className={chip(voice)}>
            VEGA VOICE: {voice ? 'ON' : 'OFF'}
          </button>
          <button type="button" onClick={toggleReduce} aria-pressed={reduce} className={chip(reduce)}>
            REDUCE CINEMATICS
          </button>
        </>
      )}
    </>
  )
}

export function StoryPanel() {
  const { mode, log, voice, toggleVoice, reduce, toggleReduce } = useStory()
  return (
    <section aria-label="Story layer settings" className="mt-3 rounded-md border border-cyan/25 bg-black/30 p-2">
      <h3 className="font-pixel text-[9px] text-cyan">STORY LAYER</h3>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <StoryModeToggle />
        {mode !== 'off' && (
          <>
            <label className="flex min-h-9 items-center gap-2 text-xs">
              <input type="checkbox" className="size-5 accent-amber" checked={voice} onChange={toggleVoice} /> VEGA voice
            </label>
            <label className="flex min-h-9 items-center gap-2 text-xs">
              <input type="checkbox" className="size-5 accent-amber" checked={reduce} onChange={toggleReduce} /> Reduce cinematics
            </label>
          </>
        )}
      </div>
      <p className="mt-1 text-[11px] text-phosphor/70">ON = full cinematics. LITE = captions and objectives only. OFF = original experience. The story is fiction; the Proof Receipt decides what is verified.</p>
      <h4 className="mt-2 font-pixel text-[7px] text-amber">MISSION LOG</h4>
      <ol className="mt-1 max-h-24 overflow-y-auto font-mono text-[11px] scroll-thin">
        {log.length === 0 && <li className="text-phosphor/60">No objectives completed yet.</li>}
        {log.map((l) => (
          <li key={l.id}>
            <span className="text-cyan">{l.t}</span> {l.text}
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Replay and skip buttons for after the finale. Not part of the 150 s timer. */
export function StoryEndActions({ onSkip }: { onSkip?: () => void }) {
  const { mode, stage, finale, replay } = useStory()
  if (mode === 'off') return null
  const showSkip = !!onSkip && stage === 6 && finale === 'done'
  const showReplay = finale === 'done' || stage === 7
  if (!showSkip && !showReplay) return null
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex flex-wrap items-center gap-2">
      {showReplay && (
        <PBtn variant="ghost" onClick={replay}>
          REPLAY THE STORY
        </PBtn>
      )}
      {showSkip && (
        <PBtn variant="ghost" onClick={onSkip}>
          SKIP TO RESULTS
        </PBtn>
      )}
    </motion.div>
  )
}
