'use client'

import { Award, Star } from 'lucide-react'
import { PBtn, Tag } from './bits'
import { CHAPTERS, nextRank } from './campaign.config'
import { LaptopConfig } from './campaign-parts'
import type { Campaign } from './campaign-state'
import type { Laptop } from './data'

export function CampaignResults({
  c,
  laptop,
  persona,
  recap,
  onProof,
  onCompare,
  onChapters,
  onExtras,
}: {
  c: Campaign
  laptop: Laptop
  persona: string
  recap: string[]
  onProof: () => void
  onCompare: () => void
  onChapters: () => void
  onExtras: () => void
}) {
  const next = nextRank(c.xp)
  return (
    <div>
      <p className="font-pixel text-[8px] text-amber">CAMPAIGN COMPLETE // OPERATOR {persona}</p>
      <h2 className="mt-1 font-pixel text-base text-white md:text-lg">
        RANK: <span className="text-cyan">{c.rankName}</span>
      </h2>
      <p className="text-xs text-phosphor">{c.rankNote}</p>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
        {[
          ['XP', c.xp],
          ['STARS', `${c.totalStars}/${CHAPTERS.length * 3}`],
          ['BADGES', `${c.badges.filter((b) => b.earned).length}/${c.badges.length}`],
        ].map(([k, v]) => (
          <div key={k} className="rounded border border-cyan/25 bg-navy-2 p-2">
            <p className="font-pixel text-[7px] text-slate-400">{k}</p>
            <p className="mt-1 font-pixel text-[11px] text-cyan">{v}</p>
          </div>
        ))}
      </div>
      {next && <p className="mt-1 text-[11px] text-phosphor/80">Next rank {next.name} at {next.min} XP. Replay chapters for more stars.</p>}

      <h3 className="mt-3 font-pixel text-[8px] text-cyan">WHAT HAPPENED</h3>
      <ul className="mt-1 space-y-1">
        {CHAPTERS.map((ch, i) => {
          const r = c.results[ch.id]
          return (
            <li key={ch.id} className="rounded border border-cyan/20 p-1.5 text-[11px]">
              <span className="flex items-center gap-1.5">
                <span className="font-pixel text-[7px]" style={{ color: ch.color }}>
                  {String(i + 1).padStart(2, '0')} {ch.title}
                </span>
                <span className="ml-auto flex" role="img" aria-label={`${r?.stars ?? 0} of 3 stars`}>
                  {[1, 2, 3].map((n) => (
                    <Star key={n} className={`size-3.5 ${n <= (r?.stars ?? 0) ? 'fill-amber text-amber' : 'text-slate-600'}`} aria-hidden="true" />
                  ))}
                </span>
              </span>
              <span className="mt-0.5 block text-phosphor/80">{r ? recap[i] : 'Not played yet.'}</span>
            </li>
          )
        })}
      </ul>

      <h3 className="mt-3 font-pixel text-[8px] text-cyan">BADGES</h3>
      <ul className="mt-1 grid grid-cols-2 gap-1.5 md:grid-cols-3">
        {c.badges.map((b) => (
          <li key={b.id} className={`flex items-center gap-1.5 rounded border p-1.5 text-[11px] ${b.earned ? 'border-amber bg-amber/10 text-white' : 'border-slate-700 text-slate-500'}`}>
            <Award className="size-4 shrink-0" aria-hidden="true" />
            <span>
              <span className="block font-semibold">{b.name}</span>
              <span className="block text-[10px] opacity-80">{b.earned ? 'Earned' : b.hint}</span>
            </span>
          </li>
        ))}
      </ul>

      <h3 className="mt-3 font-pixel text-[8px] text-cyan">YOUR LAPTOP</h3>
      <div className="mt-1 rounded border border-cyan/25 bg-navy-2/60 p-2">
        <LaptopConfig l={laptop} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Tag kind="SIMULATED" />
        <p className="text-[11px] text-phosphor/80">The story is a game. Real hardware claims live in the Proof Receipt and the sourced comparison.</p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <PBtn onClick={onProof}>OPEN PROOF RECEIPT</PBtn>
        <PBtn variant="amber" onClick={onCompare}>
          COMPARE REAL LAPTOPS
        </PBtn>
        <PBtn variant="ghost" onClick={onChapters}>
          REPLAY CHAPTERS
        </PBtn>
        <PBtn variant="ghost" onClick={onExtras}>
          OPEN EXTRAS
        </PBtn>
      </div>
    </div>
  )
}
