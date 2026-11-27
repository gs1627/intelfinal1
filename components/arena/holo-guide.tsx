'use client'

import { useId } from 'react'
import { MOODS, type Mood } from './story.config'
import { useStory } from './story-provider'

type Props = { mood: Mood; speaking?: boolean; size?: number; className?: string }

/** VEGA: CSS/SVG-only hologram. Rings, scanline mask, flicker and chromatic aberration. */
export function HoloGuide({ mood, speaking = false, size = 64, className = '' }: Props) {
  const uid = useId().replace(/:/g, '')
  const m = MOODS[mood]
  const urgent = mood === 'urgent'
  const triumphant = mood === 'triumphant'
  const face = (
    <g>
      <polygon points="50,24 72,37 72,63 50,76 28,63 28,37" fill="none" stroke={m.core} strokeWidth="1.2" />
      <circle cx="50" cy="50" r="19" fill={`url(#orb-${uid})`} />
      <rect x="38" y={urgent ? 44 : 45} width="9" height={urgent ? 2.2 : 3.2} rx="1.2" fill="#fff" transform={urgent ? 'rotate(10 42 46)' : undefined} />
      <rect x="53" y={urgent ? 44 : 45} width="9" height={urgent ? 2.2 : 3.2} rx="1.2" fill="#fff" transform={urgent ? 'rotate(-10 58 46)' : undefined} />
      <path
        d={triumphant ? 'M41 58 Q50 65 59 58' : 'M42 59 H58'}
        fill="none"
        stroke={m.accent}
        strokeWidth="1.6"
        strokeLinecap="round"
        className={speaking ? 'holo-mouth' : ''}
      />
    </g>
  )
  return (
    <div
      className={`holo-wrap relative shrink-0 ${className}`}
      style={{ width: size, height: size, filter: `drop-shadow(0 0 ${Math.round(size / 8)}px ${m.glow})` }}
      role="img"
      aria-label={`VEGA hologram, ${m.label.toLowerCase()} mood${speaking ? ', speaking' : ''}`}
    >
      <svg viewBox="0 0 100 100" className="holo-float holo-flicker holo-mask size-full overflow-visible">
        <defs>
          <radialGradient id={`orb-${uid}`}>
            <stop offset="0%" stopColor={m.accent} stopOpacity="0.95" />
            <stop offset="55%" stopColor={m.core} stopOpacity="0.55" />
            <stop offset="100%" stopColor={m.core} stopOpacity="0.1" />
          </radialGradient>
        </defs>
        {speaking &&
          [0, 1, 2].map((i) => (
            <circle key={i} cx="50" cy="50" r="30" fill="none" stroke={m.accent} strokeWidth="1.2" className="holo-ripple" style={{ animationDelay: `${i * 0.5}s` }} />
          ))}
        <circle cx="50" cy="50" r="46" fill="none" stroke={m.core} strokeWidth="1" strokeDasharray="3 5" opacity="0.8" className="holo-spin-slow" />
        <circle cx="50" cy="50" r="40" fill="none" stroke={m.core} strokeWidth="1.4" opacity="0.55" />
        {mood !== 'calm' && (
          <circle cx="50" cy="50" r="34" fill="none" stroke={m.accent} strokeWidth="2" strokeDasharray={urgent ? '6 9 2 9' : '18 12'} className="holo-spin-rev" />
        )}
        {urgent && <circle cx="50" cy="50" r="43" fill="none" stroke={m.core} strokeWidth="1" strokeDasharray="1 7" className="holo-spin-fast" />}
        {triumphant && (
          <g stroke={m.accent} strokeWidth="1.2" className="holo-spin-slow">
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1="50" y1="2" x2="50" y2="8" transform={`rotate(${i * 30} 50 50)`} />
            ))}
          </g>
        )}
        <g transform="translate(-1.4 0)" opacity="0.55" style={{ mixBlendMode: 'screen', filter: 'hue-rotate(-40deg)' }}>
          {face}
        </g>
        <g transform="translate(1.4 0)" opacity="0.55" style={{ mixBlendMode: 'screen', filter: 'hue-rotate(60deg)' }}>
          {face}
        </g>
        {face}
      </svg>
      <span className="holo-scanband pointer-events-none absolute inset-0 rounded-full" aria-hidden="true" />
    </div>
  )
}

/** In the 3D desk layout VEGA projects above the desk instead of docking inside the screen. */
export function DeskVega() {
  const { mood, speaking } = useStory()
  const m = MOODS[mood]
  return (
    <div className="pointer-events-none absolute bottom-[24%] left-[1.5%] z-10 hidden w-28 flex-col items-center md:flex" aria-hidden="true">
      <HoloGuide mood={mood} speaking={speaking} size={104} />
      <span
        className="-mt-2 h-14 w-20 opacity-60"
        style={{ background: `linear-gradient(to top, ${m.glow}, transparent)`, clipPath: 'polygon(30% 0, 70% 0, 100% 100%, 0 100%)', transform: 'rotate(180deg)' }}
      />
      <span className="h-2.5 w-14 rounded-[50%] border border-cyan/60 bg-navy-2" style={{ boxShadow: `0 0 14px ${m.glow}` }} />
      <span className="mt-1 font-pixel text-[6px] text-cyan">VEGA // PROJECTOR</span>
    </div>
  )
}
