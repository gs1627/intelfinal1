'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Copy, Info } from 'lucide-react'
import { PBtn, Tag, Title } from './bits'
import { PERSONAS, laptopById, laptopName } from './data'
import type { ArenaState } from './state'

const SUMMARY =
  'Lecture summary: the cell cycle has four phases, checkpoints control division, and errors can trigger repair or cell death. Q1: Which phase copies DNA? S phase. Q2: What guards division? Checkpoints. Q3: What happens on damage? Repair or apoptosis.'
const WORDS = SUMMARY.split(' ')

function Lane({ name, progress, running }: { name: string; progress: number; running: boolean }) {
  const shown = WORDS.slice(0, Math.floor((progress / 100) * WORDS.length)).join(' ')
  return (
    <div className="rounded-lg border border-cyan/30 bg-black/30 p-3">
      <div className="flex items-center justify-between">
        <span className="font-pixel text-[9px] text-cyan">{name} LANE</span>
        <Tag kind="SIMULATED" />
      </div>
      <div
        className="mt-2 h-3 overflow-hidden rounded bg-navy-2"
        role="progressbar"
        aria-label={`${name} lane progress`}
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full bg-intel" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-2 min-h-16 text-xs leading-relaxed text-phosphor/90">
        {shown || (running ? '...' : 'Waiting')}
        {running && progress < 100 && <span className="animate-pulse">▌</span>}
      </p>
    </div>
  )
}

export function PowerRelay({ onDone, onHonest }: { onDone: (ms: number) => void; onHonest: () => void }) {
  const [cpu, setCpu] = useState(0)
  const [npu, setNpu] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'cpu' | 'npu' | 'done'>('idle')
  const t0 = useRef(0)

  useEffect(() => {
    if (phase !== 'cpu' && phase !== 'npu') return
    const set = phase === 'cpu' ? setCpu : setNpu
    const id = setInterval(() => {
      set((p) => {
        if (p >= 100) return p
        return Math.min(100, p + 2.5)
      })
    }, 100)
    return () => clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase === 'cpu' && cpu >= 100) setPhase('npu')
    if (phase === 'npu' && npu >= 100) {
      setPhase('done')
      onDone(Math.round(performance.now() - t0.current))
      onHonest()
    }
  }, [cpu, npu, phase, onDone, onHonest])

  const start = () => {
    setCpu(0)
    setNpu(0)
    t0.current = performance.now()
    setPhase('cpu')
  }

  return (
    <div>
      <Title sub="Task: summarise a synthetic lecture PDF and answer 3 questions.">POWER RELAY</Title>
      <div className="mb-3 flex gap-2 rounded-md border border-amber bg-amber/10 p-2 text-xs text-amber" role="note">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <strong>DEMO MODE — NPU PATH NOT VERIFIED.</strong> A hosted browser cannot inspect the NPU. Real execution needs the local runner.
        </p>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-intel px-2 py-1 font-pixel text-[8px] text-white">SEQUENTIAL (CONTROLLED BENCHMARK)</span>
        <span
          className="cursor-not-allowed rounded border border-slate-500 px-2 py-1 font-pixel text-[8px] text-slate-400"
          title="Side-by-side is disabled: running both lanes at once makes them compete for the same resources (contention), so results would not be comparable."
          aria-disabled="true"
        >
          SIDE-BY-SIDE (ONLY IF VALIDATED)
        </span>
        <span className="flex items-center gap-1 text-phosphor/70">
          <Info className="size-3" aria-hidden="true" /> Side-by-side is disabled: contention would make results unfair.
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Lane name="CPU-ONLY" progress={cpu} running={phase === 'cpu'} />
        <Lane name="NPU" progress={npu} running={phase === 'npu'} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <PBtn onClick={start} disabled={phase === 'cpu' || phase === 'npu'}>
          {phase === 'done' ? 'RUN AGAIN' : 'RUN SEQUENTIAL DEMO'}
        </PBtn>
        {phase === 'done' && (
          <p className="text-xs text-emerald-300" role="status">
            Simulated run complete. No winner declared: both lanes use the same fixed animation pace and nothing here was measured on real hardware.
          </p>
        )}
      </div>
    </div>
  )
}

const zigzag = `polygon(0 0,100% 0,100% 100%,${Array.from({ length: 20 }, (_, i) => `${100 - (i + 1) * 5}% ${i % 2 ? '100%' : '97%'}`).join(',')},0 97%)`

export function receiptText(s: ArenaState) {
  const l = laptopById(s.device.id)
  const mission = PERSONAS.find((p) => p.id === s.persona)!
  return [
    'INTEL AI PC ARENA — PROOF RECEIPT (RECORDED DEMO / SAMPLE DATA)',
    `Mission: Summarise a synthetic lecture PDF and answer 3 questions (${mission.name})`,
    `Device: ${laptopName(l)} [user-selected, not detected]`,
    `Processor: ${l.cpu}`,
    'Network: CONNECTED',
    'Execution location: NOT VERIFIED',
    'Engine: UNKNOWN',
    `Result: ${s.relay.done ? 'COMPLETED (simulated)' : 'PARTIAL'}`,
    `Measurement: ${s.relay.ms ? `${(s.relay.ms / 1000).toFixed(1)} s browser demo time (not a benchmark)` : 'not run'}; repeated-run median: n/a`,
    'Limit: Applies only to this app, model, file, device configuration and test conditions.',
  ].join('\n')
}

export function ProofReceipt({ s }: { s: ArenaState }) {
  const l = laptopById(s.device.id)
  const mission = PERSONAS.find((p) => p.id === s.persona)!
  const [copied, setCopied] = useState(false)
  const [online, setOnline] = useState(true)
  useEffect(() => setOnline(navigator.onLine), [])
  const rows: [string, string, string?][] = [
    ['Mission', `Summarise a synthetic lecture PDF and answer 3 questions · ${mission.name}`],
    ['Device', `${laptopName(l)} (user-selected, not detected)`],
    ['Processor', l.cpu],
    ['Network', online ? 'CONNECTED' : 'OFFLINE (browser-reported)'],
    ['Execution location', 'NOT VERIFIED', 'fact'],
    ['Engine', 'UNKNOWN', 'fact'],
    ['Result', s.relay.done ? 'COMPLETED (simulated)' : 'PARTIAL', 'fact'],
    ['Measurement', s.relay.ms ? `${(s.relay.ms / 1000).toFixed(1)} s browser demo time. Repeated-run median: n/a` : 'Not run. Repeated-run median: n/a', 'fact'],
    ['Limit', 'Applies only to this app, model, file, device configuration and test conditions.'],
  ]
  return (
    <div>
      <Title sub="Four facts are reported separately and never blended.">PROOF RECEIPT</Title>
      <motion.div
        initial={{ y: -80, opacity: 0, rotate: -2 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14 }}
        className="relative mx-auto max-w-md bg-[#f6f1e3] px-4 pb-8 pt-4 font-mono text-[12px] text-slate-800 shadow-xl"
        style={{ clipPath: zigzag }}
      >
        <p className="text-center font-pixel text-[9px] leading-relaxed">INTEL AI PC ARENA</p>
        <p className="text-center text-[10px] tracking-widest">— PROOF RECEIPT —</p>
        <div className="my-2 flex justify-center">
          <span className="-rotate-6 border-2 border-red-700 px-2 py-0.5 font-pixel text-[8px] text-red-700">RECORDED DEMO / SAMPLE DATA</span>
        </div>
        <dl className="space-y-1.5">
          {rows.map(([k, v, kind]) => (
            <div key={k} className="border-b border-dashed border-slate-400 pb-1">
              <dt className="text-[10px] uppercase tracking-wider text-slate-500">{k}</dt>
              <dd className={kind === 'fact' ? 'font-bold' : ''}>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[10px] text-slate-600">Execution location, Engine, Result and Measurement are four separate facts.</p>
      </motion.div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
        <PBtn
          variant="ghost"
          onClick={() => {
            navigator.clipboard?.writeText(receiptText(s)).then(() => setCopied(true))
            setTimeout(() => setCopied(false), 1500)
          }}
        >
          <Copy className="mr-1 inline size-3" aria-hidden="true" />
          {copied ? 'COPIED' : 'COPY RECEIPT'}
        </PBtn>
        <Tag kind="HONEST RESULT">Not verified = honest result</Tag>
      </div>
    </div>
  )
}
