'use client'

import { useState, type Dispatch } from 'react'
import { ChevronDown, Trophy, Lock } from 'lucide-react'
import { Card, PBtn, Tag, Title } from './bits'
import { DISCS, ZONE_INFO, type DiscId, type Zone } from './data'
import { ACHIEVEMENTS, type Action, type ArenaState } from './state'
import { StoryPanel } from './story-layer'

export function HomeScreen({ s, load, go }: { s: ArenaState; load: (id: DiscId) => void; go: (v: ArenaState['view']) => void }) {
  return (
    <div className="flex h-full flex-col justify-center gap-4">
      <div>
        <p className="font-pixel text-[9px] text-cyan">CMRIT × INTEL | 1 MILLION MINDS</p>
        <h1 className="mt-2 font-pixel text-sm leading-relaxed text-amber md:text-lg">INTEL AI PC ARENA</h1>
        <p className="font-pixel text-[10px] leading-relaxed text-white md:text-xs">The Real-Day Proof Test</p>
        <p className="mt-3 max-w-md text-sm text-phosphor/90">
          Test-drive what the CPU, GPU and NPU are each good at, with every simulated number clearly labelled. No sign-up, no personal data.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <PBtn variant="amber" onClick={() => load('arena')}>
          *RUN ARENA (150 SEC)
        </PBtn>
        <PBtn onClick={() => go('games')}>GAMES</PBtn>
        <PBtn variant="amber" onClick={() => load('missions')}>
          MISSIONS
        </PBtn>
        <PBtn variant="ghost" onClick={() => go('how')}>
          HOW IT WORKS
        </PBtn>
        <PBtn variant="ghost" onClick={() => go('trust')}>
          TRUST CENTER
        </PBtn>
        <PBtn variant="ghost" onClick={() => go('hall')}>
          HALL OF FAME
        </PBtn>
      </div>
      <p className="text-[11px] text-phosphor/60">
        Tip: drag a disc into the drive, or tap one. Persona: <span className="uppercase text-cyan">{s.persona}</span>
      </p>
    </div>
  )
}

export function GamesMenu({ load }: { load: (id: DiscId) => void }) {
  return (
    <div>
      <Title sub="Each disc is a 30-second playable loop.">GAMES</Title>
      <div className="grid gap-2 md:grid-cols-2">
        {DISCS.filter((d) => d.id !== 'arena').map((disc) => (
          <button
            key={disc.id}
            type="button"
            onClick={() => load(disc.id)}
            className="flex min-h-16 items-center gap-3 rounded-lg border border-cyan/30 bg-navy-2/70 p-3 text-left hover:border-amber focus-visible:outline-2 focus-visible:outline-amber"
          >
            <span className="size-8 shrink-0 rounded-full border-4" style={{ borderColor: disc.color, background: '#050b1a' }} aria-hidden="true" />
            <span>
              <span className="block font-pixel text-[9px] text-white">{disc.label}</span>
              <span className="block text-xs text-phosphor/80">{disc.blurb}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function HowItWorks({ d, hover }: { d: Dispatch<Action>; hover: Zone | null }) {
  return (
    <div>
      <Title sub="Hover or focus a card and watch the matching zone glow on the 3D chip beside the monitor.">HOW IT WORKS</Title>
      <div className="grid gap-2 md:grid-cols-3">
        {(Object.keys(ZONE_INFO) as Zone[]).map((z) => (
          <button
            key={z}
            type="button"
            onMouseEnter={() => d({ type: 'patch', patch: { hover: z } })}
            onMouseLeave={() => d({ type: 'patch', patch: { hover: null } })}
            onFocus={() => d({ type: 'patch', patch: { hover: z } })}
            onBlur={() => d({ type: 'patch', patch: { hover: null } })}
            className="rounded-lg border-2 p-3 text-left transition-all"
            style={{
              borderColor: ZONE_INFO[z].color,
              background: hover === z ? `${ZONE_INFO[z].color}33` : '#0a1530',
            }}
          >
            <span className="font-pixel text-sm text-white">{ZONE_INFO[z].name}</span>
            <span className="mt-1 block text-xs font-semibold" style={{ color: ZONE_INFO[z].color }}>
              {ZONE_INFO[z].role}
            </span>
            <span className="mt-2 block text-xs text-phosphor/90">{ZONE_INFO[z].fact}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-phosphor/70">The chip model is illustrative, not a die shot. The NPU is never shown boosting gaming FPS.</p>
    </div>
  )
}

const TRUST = [
  ['Same workload', 'Every comparison uses the same task, file and settings. If it is not the same workload, it is not compared.'],
  ['Repeatability', 'A single run is an anecdote. Real results need repeated runs and a median, which this demo does not claim.'],
  ['Device identity', 'Results are tied to an exact brand, model, SKU and configuration. A hosted browser cannot detect these, so you select them.'],
  ['Execution verification', 'Where the work ran (local or cloud, CPU, GPU or NPU) needs a local runner. Without it the receipt says NOT VERIFIED.'],
  ['Withhold when missing', 'If comparable data is missing, we say "Not enough comparable data yet" instead of inventing a number.'],
]

export function TrustCenter({ onRead }: { onRead: () => void }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div>
      <Title sub="Integrity rules behind every number you see.">TRUST CENTER</Title>
      <div className="space-y-2">
        {TRUST.map(([t, body], i) => (
          <div key={t} className="rounded-lg border border-cyan/25 bg-navy-2/70">
            <button
              type="button"
              aria-expanded={open === i}
              onClick={() => {
                setOpen(open === i ? null : i)
                onRead()
              }}
              className="flex min-h-12 w-full items-center justify-between px-3 text-left text-sm font-semibold text-white"
            >
              {t}
              <ChevronDown className={`size-4 transition-transform ${open === i ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {open === i && <p className="px-3 pb-3 text-sm text-phosphor/90">{body}</p>}
          </div>
        ))}
      </div>
      <Card className="mt-3">
        <p className="flex items-center gap-2 font-pixel text-[9px] text-emerald-300">
          <Lock className="size-3" aria-hidden="true" /> PRIVACY PROMISE
        </p>
        <p className="mt-1 text-sm">No name, phone or email. Anonymous session, nothing stored, and the screen auto-resets when idle.</p>
      </Card>
    </div>
  )
}

export function HallOfFame({ s }: { s: ArenaState }) {
  return (
    <div>
      <Title sub="Session only: it clears when you close this page.">HALL OF FAME</Title>
      <div className="grid gap-2 md:grid-cols-2">
        {DISCS.filter((x) => x.id !== 'arena' && x.id !== 'loadout').map((disc) => (
          <div key={disc.id} className="flex items-center justify-between rounded-lg border border-cyan/25 bg-navy-2/70 p-3">
            <span className="font-pixel text-[9px]">{disc.label}</span>
            <span className="text-sm text-amber">
              {s.scores[disc.id] ?? '—'} <span className="text-[10px] text-phosphor/60">({s.plays[disc.id] ?? 0} plays)</span>
            </span>
          </div>
        ))}
      </div>
      <h3 className="mt-4 flex items-center gap-2 font-pixel text-[9px] text-cyan">
        <Trophy className="size-3" aria-hidden="true" /> BADGES
      </h3>
      <ul className="mt-2 grid gap-2 md:grid-cols-2">
        {ACHIEVEMENTS.map((a) => {
          const got = s.achievements.includes(a.id)
          return (
            <li key={a.id} className={`rounded-lg border p-2 ${got ? 'border-amber bg-amber/10' : 'border-slate-600 opacity-70'}`}>
              <p className="text-sm font-semibold text-white">{got ? '★' : '☆'} {a.name}</p>
              <p className="text-[11px] text-phosphor/80">{a.how}</p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function OperatorPanel({ s, d }: { s: ArenaState; d: Dispatch<Action> }) {
  return (
    <div>
      <Title sub="Hidden panel (Shift+O). In-memory only.">OPERATOR PANEL</Title>
      <div className="flex flex-wrap gap-2">
        {(['public', 'jury'] as const).map((m) => (
          <PBtn key={m} variant={s.mode === m ? 'amber' : 'ghost'} onClick={() => d({ type: 'patch', patch: { mode: m } })}>
            {m === 'public' ? 'PUBLIC WEB DEMO' : 'LIVE STORE / JURY DEVICE'}
          </PBtn>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <Tag kind="NOT VERIFIED">Local runner: not connected</Tag>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className="size-5 accent-amber" checked={s.backup} onChange={(e) => d({ type: 'patch', patch: { backup: e.target.checked } })} />
          Backup demo (recorded)
        </label>
      </div>
      {s.mode === 'jury' && <p className="mt-2 text-xs text-amber">Jury mode needs the local runner to verify execution. Not connected, so receipts stay NOT VERIFIED.</p>}
      <StoryPanel />
      <h3 className="mt-3 font-pixel text-[9px] text-cyan">SESSION EVENT LOG</h3>
      <ol className="mt-1 max-h-44 overflow-y-auto rounded-md border border-cyan/25 bg-black/40 p-2 font-mono text-[11px] scroll-thin">
        {s.log.length === 0 && <li className="text-phosphor/60">No events yet.</li>}
        {s.log.map((l, i) => (
          <li key={i}>
            <span className="text-cyan">{l.t}</span> {l.msg}
          </li>
        ))}
      </ol>
    </div>
  )
}
