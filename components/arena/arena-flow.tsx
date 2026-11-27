'use client'

import { useCallback, useEffect, useMemo, useState, type Dispatch } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PBtn, Tag, Title } from './bits'
import { BLIND_PICKS, LOW_TEXT, ATTR_ORDER, PERSONAS, PRIORITIES, inr, rankLoadout } from './data'
import { LoadoutCards } from './loadout'
import { ComparisonWindow } from './comparison'
import { PowerRelay, ProofReceipt } from './relay-receipt'
import { TypingPad } from './game-others'
import type { Action, ArenaState } from './state'
import { useStory } from './story-provider'
import { StoryEndActions } from './story-layer'

const STAGES = ['BLIND PICK', 'BUILD YOUR DAY', 'POWER RELAY', 'KEEP WORKING', 'PROOF RECEIPT', 'REALITY REVEAL', 'NEXT-DAY LOADOUT', 'STORE HANDOFF']
const ENDS = [8, 23, 53, 68, 88, 110, 140, 150]
const TOTAL = 150

function Laptopsil({ color, size }: { color: string; size: number }) {
  const w = 40 + (size - 13) * 8
  return (
    <div className="mx-auto" style={{ width: w + 24 }} aria-hidden="true">
      <div className="mx-auto rounded-t-md border-2" style={{ background: color, borderColor: color, width: w + 8, height: 30 + (size - 13) * 4 }}>
        <div className="m-1 h-[calc(100%-8px)] rounded-sm bg-black/50" />
      </div>
      <div className="h-2 rounded-b-md" style={{ background: color, width: w + 24 }} />
    </div>
  )
}

export function tradeoffs(s: ArenaState) {
  const pick = BLIND_PICKS.find((p) => p.id === s.firstPick)
  if (!pick) return []
  const out: string[] = []
  if (pick.price > s.budget) out.push(`Its price snapshot is ${inr(pick.price)}, which is ${inr(pick.price - s.budget)} over your budget.`)
  const priIdx = ATTR_ORDER.indexOf(s.priority)
  if (priIdx >= 0 && pick.attrs[priIdx] <= 1) out.push(`You said ${PRIORITIES.find((p) => p.id === s.priority)!.label} matters most, but ${LOW_TEXT[s.priority]}.`)
  pick.attrs.forEach((a, i) => {
    if (out.length < 2 && a <= 1 && i !== priIdx) out.push(`Also, ${LOW_TEXT[ATTR_ORDER[i]]}.`)
  })
  return out.slice(0, 2)
}

const hashStr = (str: string) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return h >>> 0
}

function FakeQR({ seed }: { seed: string }) {
  const n = 21
  const cells: boolean[] = []
  let x = hashStr(seed) || 1
  for (let i = 0; i < n * n; i++) {
    x ^= x << 13
    x >>>= 0
    x ^= x >>> 17
    x ^= x << 5
    x >>>= 0
    cells.push((x & 1) === 1)
  }
  const finder = (r: number, c: number) => {
    const inF = (fr: number, fc: number) => r >= fr && r < fr + 7 && c >= fc && c < fc + 7
    const f = inF(0, 0) ? [0, 0] : inF(0, 14) ? [0, 14] : inF(14, 0) ? [14, 0] : null
    if (!f) return null
    const rr = r - f[0]
    const cc = c - f[1]
    return rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4)
  }
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="size-32 rounded bg-white p-1" role="img" aria-label="Demo graphic styled like a QR code, not scannable">
      {cells.map((on, i) => {
        const r = Math.floor(i / n)
        const c = i % n
        const fd = finder(r, c)
        const fill = fd === null ? on : fd
        return fill ? <rect key={i} x={c} y={r} width={1} height={1} fill="#050b1a" /> : null
      })}
    </svg>
  )
}

export function Handoff({ s, secondsLeft, onRestart }: { s: ArenaState; secondsLeft?: number; onRestart: () => void }) {
  const persona = PERSONAS.find((p) => p.id === s.persona)!
  const best = rankLoadout(s.priority, s.budget, s.persona)[0].laptop
  const brief = `${persona.name} (${persona.role}) · Budget ${inr(s.budget)} · Priority ${PRIORITIES.find((p) => p.id === s.priority)!.label} · Best match ${best.brand} ${best.model}`
  return (
    <div>
      <Title sub="Anonymous: no name, phone or email anywhere.">STORE HANDOFF</Title>
      <div className="flex flex-wrap items-center gap-4">
        <div className="text-center">
          <FakeQR seed={brief} />
          <p className="mt-1 text-[10px] text-phosphor/70">Demo graphic, not a scannable code</p>
        </div>
        <div className="min-w-[200px] flex-1 space-y-2">
          <p className="font-pixel text-[9px] leading-relaxed text-amber">SHOW THIS TO AN ASSOCIATE</p>
          <p className="rounded-md border border-cyan/30 bg-black/30 p-2 text-sm">{brief}</p>
          <Tag kind="HONEST RESULT">Execution not verified in demo mode</Tag>
          <p className="text-xs text-phosphor/80">
            {secondsLeft !== undefined ? `Auto-reset in ${Math.max(0, secondsLeft)}s.` : 'This screen resets itself after 60 seconds of no activity.'}
          </p>
          <PBtn onClick={onRestart}>START OVER</PBtn>
          <StoryEndActions />
        </div>
      </div>
    </div>
  )
}

export function BlindPickStage({ onPick }: { onPick: (id: string) => void }) {
  return (
    <div>
      <Title sub="Only colour, size and price band. No processor information. Tap the one you would pick.">BLIND PICK</Title>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {BLIND_PICKS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p.id)}
            className="min-h-28 rounded-lg border-2 border-cyan/30 bg-navy-2/70 p-3 text-center hover:border-amber focus-visible:outline-2 focus-visible:outline-amber"
          >
            <Laptopsil color={p.color} size={p.size} />
            <span className="mt-2 block text-sm font-semibold text-white">
              {p.name} · {p.size}&quot;
            </span>
            <span className="block text-xs text-phosphor/80">{p.band}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function PersonaStage({ s, d, onNext, cta = 'START THE RELAY' }: { s: ArenaState; d: Dispatch<Action>; onNext: () => void; cta?: string }) {
  return (
    <div>
      <Title sub="Choose who you are, set a budget and one non-negotiable.">BUILD YOUR DAY</Title>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        {PERSONAS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={s.persona === p.id}
            onClick={() => d({ type: 'patch', patch: { persona: p.id, priority: p.priority } })}
            className={`min-h-16 rounded-lg border-2 p-2 text-left ${s.persona === p.id ? 'border-amber bg-amber/15' : 'border-cyan/30'}`}
          >
            <span className="block font-pixel text-[9px] text-white">{p.name}</span>
            <span className="block text-[11px] text-phosphor/80">{p.role}</span>
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-phosphor/80">{PERSONAS.find((p) => p.id === s.persona)!.blurb}</p>
      <label className="mt-3 block text-xs">
        Budget: <strong className="text-amber">{inr(s.budget)}</strong>
        <input
          type="range"
          min={60000}
          max={200000}
          step={5000}
          value={s.budget}
          onChange={(e) => d({ type: 'patch', patch: { budget: +e.target.value } })}
          className="mt-1 block h-8 w-full accent-cyan"
        />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Non-negotiable priority">
        {PRIORITIES.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={s.priority === p.id}
            onClick={() => d({ type: 'patch', patch: { priority: p.id } })}
            className={`min-h-11 rounded-full border px-3 text-xs ${s.priority === p.id ? 'border-amber bg-amber text-navy' : 'border-cyan/40'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <PBtn className="mt-3" onClick={onNext}>
        {cta}
      </PBtn>
    </div>
  )
}

export function ArenaFlow({ s, d, onFinish }: { s: ArenaState; d: Dispatch<Action>; onFinish: () => void }) {
  const [stage, setStage] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [showCompare, setShowCompare] = useState(false)
  const story = useStory()
  const { setStage: reportStage } = story
  const timerHot = story.mode === 'on' && story.level >= 5 && !story.afterglow

  useEffect(() => {
    reportStage(stage)
  }, [stage, reportStage])
  useEffect(() => () => reportStage(null), [reportStage])

  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (elapsed >= TOTAL) onFinish()
    else if (stage < 7 && elapsed >= ENDS[stage]) setStage((x) => x + 1)
  }, [elapsed, stage, onFinish])

  useEffect(() => {
    if (stage === 4) d({ type: 'achieve', id: 'proof' })
    if (stage === 7) d({ type: 'achieve', id: 'journey' })
    d({ type: 'log', msg: `ARENA stage: ${STAGES[stage]}` })
  }, [stage, d])

  const next = () => setStage((x) => Math.min(7, x + 1))
  const onRelayDone = useCallback((ms: number) => d({ type: 'patch', patch: { relay: { done: true, ms } } }), [d])
  const onHonest = useCallback(() => d({ type: 'achieve', id: 'honest' }), [d])
  const onTyping = useCallback((t: ArenaState['typing']) => d({ type: 'patch', patch: { typing: t } }), [d])

  const remaining = TOTAL - elapsed
  const circ = 2 * Math.PI * 14
  const pick = BLIND_PICKS.find((p) => p.id === s.firstPick)
  const reveal = useMemo(() => tradeoffs(s), [s])
  const bestNow = rankLoadout(s.priority, s.budget, s.persona)[0].laptop

  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <div className="relative size-10 shrink-0" role="timer" aria-label={`${remaining} seconds remaining`}>
          <svg viewBox="0 0 32 32" className="size-10 -rotate-90">
            <circle cx="16" cy="16" r="14" fill="none" stroke="#0a1530" strokeWidth="3" />
            <circle cx="16" cy="16" r="14" fill="none" stroke={timerHot ? '#ff4d2e' : '#00c7fd'} strokeWidth="3" strokeDasharray={circ} strokeDashoffset={circ * (elapsed / TOTAL)} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-pixel text-[8px]">{remaining}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex gap-1" aria-hidden="true">
            {STAGES.map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded ${i < stage ? 'bg-cyan' : i === stage ? 'bg-amber' : 'bg-navy-2'}`} />
            ))}
          </div>
          <p className="mt-1 truncate font-pixel text-[8px] text-cyan">
            {stage + 1}/8 · {STAGES[stage]}
          </p>
        </div>
        {stage < 4 && (
          <PBtn variant="ghost" className="!min-h-9 !px-2 !text-[8px]" onClick={() => setStage(4)}>
            SKIP TO RESULT
          </PBtn>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={stage} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
          {stage === 0 && (
            <BlindPickStage
              onPick={(id) => {
                d({ type: 'patch', patch: { firstPick: id } })
                setStage(1)
              }}
            />
          )}

          {stage === 1 && <PersonaStage s={s} d={d} onNext={next} />}

          {stage === 2 && (
            <div>
              <PowerRelay onDone={onRelayDone} onHonest={onHonest} />
              <PBtn className="mt-3" variant={s.relay.done ? 'primary' : 'ghost'} onClick={next}>
                {s.relay.done ? 'CONTINUE' : 'SKIP RELAY'}
              </PBtn>
            </div>
          )}

          {stage === 3 && (
            <div>
              <Title sub="Type while a simulated AI task runs in the background.">KEEP WORKING</Title>
              <TypingPad active onStats={onTyping} taskSeconds={15} />
              <PBtn className="mt-3" onClick={next}>
                PRINT MY RECEIPT
              </PBtn>
            </div>
          )}

          {stage === 4 && (
            <div>
              <ProofReceipt s={s} />
              <div className="mt-3 text-center">
                <PBtn onClick={next}>REALITY REVEAL</PBtn>
              </div>
            </div>
          )}

          {stage === 5 && (
            <div>
              <Title sub="Your first instinct versus your mission.">REALITY REVEAL</Title>
              {pick && (
                <div className="flex items-center gap-3 rounded-lg border border-cyan/30 bg-navy-2/70 p-3">
                  <div className="w-24">
                    <Laptopsil color={pick.color} size={pick.size} />
                  </div>
                  <p className="text-sm">
                    You first picked the <strong className="text-amber">{pick.name} {pick.size}&quot;</strong> ({pick.band}).
                  </p>
                </div>
              )}
              <ul className="mt-3 space-y-2 text-sm">
                {reveal.length ? (
                  reveal.map((t) => (
                    <li key={t} className="rounded-md border border-amber/50 bg-amber/10 p-2">
                      {t}
                    </li>
                  ))
                ) : (
                  <li className="rounded-md border border-emerald-400/50 bg-emerald-400/10 p-2">
                    Your first instinct holds up against the mission you described. Compare it with the loadout next.
                  </li>
                )}
              </ul>
              <PBtn className="mt-3" onClick={next}>
                SEE NEXT-DAY LOADOUT
              </PBtn>
            </div>
          )}

          {stage === 6 && (
            <div>
              <Title sub="Change the priority chip to re-rank live.">NEXT-DAY LOADOUT</Title>
              <LoadoutCards s={s} d={d} />
              <div className="mt-3 flex gap-2">
                <PBtn variant="ghost" onClick={() => setShowCompare((v) => !v)}>
                  {showCompare ? 'HIDE' : 'SHOW'} COMPARISON
                </PBtn>
                <PBtn onClick={next}>STORE HANDOFF</PBtn>
              </div>
              <StoryEndActions onSkip={next} />
              {showCompare && (
                <div className="mt-3 border-t border-cyan/20 pt-3">
                  <ComparisonWindow s={s} d={d} />
                </div>
              )}
            </div>
          )}

          {stage === 7 && <Handoff s={s} secondsLeft={remaining} onRestart={onFinish} />}
        </motion.div>
      </AnimatePresence>
      
    </div>
  )
}
