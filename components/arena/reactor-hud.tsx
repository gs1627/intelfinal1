'use client'

import { MOODS, STORY_METER_LABEL } from './story.config'
import { useStory } from './story-provider'

const R = 15
const C = 2 * Math.PI * R

export function ReactorHUD() {
  const { power, mood, level, finale, count, afterglow, reduce } = useStory()
  const color = afterglow ? '#9fd8ff' : level >= 5 ? '#ff5a36' : MOODS[mood].core
  const surging = finale === 'spin' || finale === 'count'
  const burst = finale === 'burst'
  const cracked = level >= 4 && !afterglow
  return (
    <div className="flex shrink-0 items-center gap-1.5" title={STORY_METER_LABEL}>
      <div
        className="relative size-9"
        role="meter"
        aria-label={`CORE POWER. ${STORY_METER_LABEL}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(power)}
      >
        <svg viewBox="0 0 40 40" className="size-full overflow-visible">
          <circle cx="20" cy="20" r="18.5" fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 4" opacity="0.7" className={reduce ? '' : surging ? 'holo-spin-fast' : 'holo-spin-slow'} />
          <circle cx="20" cy="20" r={R} fill="none" stroke="#0a1f3a" strokeWidth="3.5" />
          <circle
            cx="20"
            cy="20"
            r={R}
            fill="none"
            stroke={burst ? '#fff' : color}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - power / 100)}
            transform="rotate(-90 20 20)"
            style={{ transition: 'stroke-dashoffset .6s ease, stroke .3s', filter: `drop-shadow(0 0 3px ${color})` }}
          />
          {cracked && <path d="M33 8 L30 13 L33 16 L29 21" fill="none" stroke="#ff9a7a" strokeWidth="0.9" opacity="0.8" />}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-pixel text-[7px] text-white">{surging && count ? count : `${Math.round(power)}`}</span>
      </div>
      <div className="leading-tight">
        <p className="font-pixel text-[6px] text-cyan">CORE POWER</p>
        <p className="max-w-[92px] text-[8px] text-phosphor/70">STORY METER, not a hardware reading</p>
      </div>
    </div>
  )
}
