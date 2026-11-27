'use client'

import { Gamepad2, Home, Info, Rocket, ShieldCheck, Trophy, Scale, Boxes, Wrench } from 'lucide-react'
import { Title } from './bits'
import type { View } from './data'

const ITEMS: { view: View; label: string; blurb: string; icon: typeof Home }[] = [
  { view: 'home', label: 'Home', blurb: 'The original arena home screen.', icon: Home },
  { view: 'games', label: 'Mini-games', blurb: 'Dispatch, Battery, Study, Relay, Frames, Typing.', icon: Gamepad2 },
  { view: 'arena', label: '150-second journey', blurb: 'Blind pick to store handoff.', icon: Rocket },
  { view: 'missions', label: 'Missions (free play)', blurb: 'Play any mission outside the story.', icon: Boxes },
  { view: 'proof', label: 'Proof Receipt', blurb: 'What is measured, simulated or unverified.', icon: ShieldCheck },
  { view: 'compare', label: 'Compare laptops', blurb: 'Sourced catalogue, pick your device.', icon: Scale },
  { view: 'loadout', label: 'Laptop Loadout', blurb: 'Six use cases, one honest answer.', icon: Wrench },
  { view: 'how', label: 'How it works', blurb: 'CPU, GPU and NPU explained.', icon: Info },
  { view: 'trust', label: 'Trust Center', blurb: 'Claims policy and sources.', icon: ShieldCheck },
  { view: 'hall', label: 'Hall of Fame', blurb: 'Scores and achievements.', icon: Trophy },
]

/** Everything that used to be the front door now lives here, one tap away from the story. */
export function ExtrasMenu({ go }: { go: (v: View) => void }) {
  return (
    <div>
      <Title sub="Story Mode is the main experience. These are the original screens, still fully available.">EXTRAS</Title>
      <ul className="grid gap-2 sm:grid-cols-2">
        {ITEMS.map(({ view, label, blurb, icon: Icon }) => (
          <li key={view}>
            <button type="button" onClick={() => go(view)} className="flex min-h-14 w-full items-center gap-2 rounded-lg border-2 border-cyan/30 bg-navy-2/70 p-2 text-left hover:border-amber focus-visible:outline-2 focus-visible:outline-amber">
              <Icon className="size-5 shrink-0 text-cyan" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white">{label}</span>
                <span className="block text-[11px] text-phosphor/80">{blurb}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
