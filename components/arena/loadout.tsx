'use client'

import { useState, type Dispatch } from 'react'
import { motion } from 'framer-motion'
import { ATTR_LABEL, ATTR_ORDER, CATALOGUE, PRIORITIES, inr, rankLoadout, type Laptop } from './data'
import { PBtn, Title } from './bits'
import { VerifyChip } from './comparison'
import type { Action, ArenaState } from './state'
import { useStory } from './story-provider'

export function LoadoutCards({ s, d }: { s: ArenaState; d: Dispatch<Action> }) {
  const picks = rankLoadout(s.priority, s.budget, s.persona)
  const story = useStory()
  const cellMode = story.mode !== 'off' && story.stage === 6
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Non-negotiable priority">
        {PRIORITIES.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={s.priority === p.id}
            onClick={() => d({ type: 'patch', patch: { priority: p.id } })}
            className={`min-h-11 rounded-full border px-3 text-xs ${s.priority === p.id ? 'border-amber bg-amber text-navy' : 'border-cyan/40 text-phosphor'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {picks.map((p) => (
          <motion.article
            layout
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            key={p.laptop.id + p.slot}
            onClick={cellMode ? (e) => !(e.target as HTMLElement).closest('button') && story.insertCell(p.slot) : undefined}
            className={`rounded-lg border border-cyan/30 bg-navy-2/80 p-3 ${cellMode ? 'cursor-pointer' : ''} ${cellMode && story.cell === p.slot ? 'story-cell-on' : ''}`}
          >
            <p className="font-pixel text-[8px] text-amber">
              {p.slot}
              {cellMode && <span className="ml-2 text-cyan">· POWER CELL</span>}
            </p>
            <h3 className="mt-1 text-sm font-semibold text-white">
              {p.laptop.brand} {p.laptop.model}
            </h3>
            <p className="text-[11px] text-phosphor/80">
              {p.laptop.cpu} · Series {p.laptop.series}
            </p>
            <p className="mt-1 text-base font-bold text-cyan">{inr(p.laptop.price)}</p>
            <ul className="mt-2 flex flex-wrap gap-1" aria-label="Reason codes">
              {p.reasons.map((r) => (
                <li key={r} className="rounded-sm bg-intel/30 px-1.5 py-0.5 font-mono text-[9px] text-phosphor">
                  {r}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-phosphor/90">Compromise: {p.compromise}</p>
            <div className="mt-1">
              <VerifyChip l={p.laptop} />
            </div>
            {cellMode && (
              <PBtn variant={story.cell === p.slot ? 'amber' : 'primary'} className="mt-2 w-full !text-[8px]" onClick={() => story.insertCell(p.slot)}>
                {story.cell === p.slot ? 'CELL INSERTED' : 'INSERT POWER CELL'}
              </PBtn>
            )}
            <PBtn
              variant="ghost"
              className="mt-2 w-full !text-[8px]"
              onClick={() => d({ type: 'patch', patch: { device: { brand: p.laptop.brand, id: p.laptop.id }, view: 'compare' } })}
            >
              COMPARE WITH MY CURRENT DEVICE
            </PBtn>
          </motion.article>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-phosphor/70">Rules are deterministic with reason codes. No opaque match percentages. Prices are snapshots, not live quotes or inventory.</p>
    </div>
  )
}

const USE_CASES: { id: string; label: string; tier: 5 | 7 | 9; everyday: boolean }[] = [
  { id: 'study', label: 'Studying', tier: 5, everyday: true },
  { id: 'work', label: 'Work', tier: 7, everyday: true },
  { id: 'ent', label: 'Entertainment', tier: 7, everyday: true },
  { id: 'game', label: 'Gaming', tier: 9, everyday: false },
  { id: 'create', label: 'Content Creation', tier: 9, everyday: false },
  { id: 'browse', label: 'Everyday Browsing', tier: 5, everyday: true },
]
const TIER_NAME = { 5: 'Everyday (Core Ultra 5)', 7: 'Pro (Core Ultra 7)', 9: 'Max (Core Ultra 9)' } as const

export function LoadoutQuiz() {
  const [picked, setPicked] = useState<string[]>([])
  const [done, setDone] = useState(false)
  const [specs, setSpecs] = useState(false)
  const [cmp, setCmp] = useState<string[]>([])

  const chosen = USE_CASES.filter((u) => picked.includes(u.id))
  const base = Math.max(5, ...chosen.map((u) => u.tier)) as 5 | 7 | 9
  const everydayCount = chosen.filter((u) => u.everyday).length
  const bumped = everydayCount >= 3 && base < 7
  const tier = (bumped ? 7 : base) as 5 | 7 | 9
  const options = CATALOGUE.filter((l) => l.tier === tier)
  const pair = cmp.map((id) => CATALOGUE.find((l) => l.id === id)!).filter(Boolean) as Laptop[]

  if (!done) {
    return (
      <div>
        <Title sub="Pick every use case that applies. The highest tier among them wins; 3 or more everyday picks bump you to Pro.">LAPTOP LOADOUT</Title>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {USE_CASES.map((u) => (
            <button
              key={u.id}
              type="button"
              aria-pressed={picked.includes(u.id)}
              onClick={() => setPicked((p) => (p.includes(u.id) ? p.filter((x) => x !== u.id) : [...p, u.id]))}
              className={`min-h-14 rounded-lg border-2 p-2 text-sm ${picked.includes(u.id) ? 'border-amber bg-amber/20 text-white' : 'border-cyan/30 text-phosphor'}`}
            >
              {u.label}
            </button>
          ))}
        </div>
        <PBtn className="mt-3" disabled={!picked.length} onClick={() => setDone(true)}>
          SHOW MY LOADOUT
        </PBtn>
      </div>
    )
  }

  return (
    <div>
      <Title sub={bumped ? `You picked ${everydayCount} everyday uses, so the tier is bumped to Pro.` : 'Highest tier among your picks.'}>
        YOUR TIER: {TIER_NAME[tier]}
      </Title>
      <p className="mb-2 text-xs">Select up to two laptops to compare side by side.</p>
      <div className="grid gap-2 md:grid-cols-2">
        {options.map((l) => {
          const on = cmp.includes(l.id)
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={on}
              onClick={() => setCmp((c) => (on ? c.filter((x) => x !== l.id) : [...c, l.id].slice(-2)))}
              className={`rounded-lg border p-2 text-left ${on ? 'border-amber bg-amber/10' : 'border-cyan/30'}`}
            >
              <span className="block text-sm font-semibold text-white">
                {l.brand} {l.model}
              </span>
              <span className="block text-[11px] text-phosphor/80">
                {l.cpu} · {inr(l.price)}
              </span>
              <VerifyChip l={l} />
            </button>
          )
        })}
      </div>
      {pair.length === 2 && (
        <div className="mt-3 overflow-x-auto rounded-md border border-cyan/25 scroll-thin">
          <table className="w-full min-w-[420px] text-left text-xs">
            <caption className="sr-only">Side-by-side comparison</caption>
            <thead className="bg-navy-2 font-pixel text-[7px] text-cyan">
              <tr>
                <th className="p-2">FEATURE</th>
                {pair.map((l) => (
                  <th key={l.id} className="p-2">
                    {l.brand} {l.model}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-cyan/10">
                <th className="p-2" scope="row">Price snapshot</th>
                {pair.map((l) => <td key={l.id} className="p-2">{inr(l.price)}</td>)}
              </tr>
              {specs && (
                <>
                  <tr className="border-t border-cyan/10">
                    <th className="p-2" scope="row">Processor</th>
                    {pair.map((l) => <td key={l.id} className="p-2">{l.cpu}</td>)}
                  </tr>
                  <tr className="border-t border-cyan/10">
                    <th className="p-2" scope="row">Series</th>
                    {pair.map((l) => <td key={l.id} className="p-2">Series {l.series}</td>)}
                  </tr>
                  {ATTR_ORDER.map((a, i) => (
                    <tr key={a} className="border-t border-cyan/10">
                      <th className="p-2" scope="row">{ATTR_LABEL[a]} class (1-3)</th>
                      {pair.map((l) => <td key={l.id} className="p-2">{l.attrs[i]} / 3</td>)}
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <label className="flex min-h-11 items-center gap-2 text-xs">
          <input type="checkbox" checked={specs} onChange={(e) => setSpecs(e.target.checked)} className="size-5 accent-amber" /> Tech specs
        </label>
        <PBtn variant="ghost" onClick={() => { setDone(false); setCmp([]) }}>
          START OVER
        </PBtn>
      </div>
      <p className="mt-2 text-[11px] text-phosphor/70">Class ratings are qualitative, not benchmark results. Prices are snapshots, not live quotes or inventory.</p>
    </div>
  )
}
