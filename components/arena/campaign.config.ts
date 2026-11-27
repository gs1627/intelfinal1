import type { Mood } from './story.config'
import type { MissionId } from './missions.config'

/**
 * Story Mode campaign: one chapter per mission, in a fixed order.
 * Edit titles, VEGA lines, interludes and ranks here. All real-world claims stay governed by the Proof Receipt.
 */
export type Interlude = 'npu' | 'gpu'

export type ChapterDef = {
  id: MissionId
  code: string
  title: string
  tagline: string
  color: string
  level: 1 | 2 | 3 | 4 | 5
  mood: Mood
  /** VEGA briefing, three short lines. `{persona}` and `{laptop}` are filled in at runtime. */
  brief: string[]
  /** Short line spoken when the chapter is cleared. */
  clear: string
  /** Optional explainer before the mission. */
  pre?: Interlude
  /** Optional challenge after the mission. */
  post?: Interlude
  badge: { id: string; name: string; hint: string }
}

export const CHAPTERS: ChapterDef[] = [
  {
    id: 'awakening',
    code: 'CHAPTER 01',
    title: 'AWAKENING',
    tagline: 'A dark reactor. One operator. One chance to wake the core.',
    color: '#00c7fd',
    level: 1,
    mood: 'calm',
    brief: [
      'I am VEGA. CORE has been dark for a long time.',
      '{persona} on {laptop}: you are the operator I have been waiting for.',
      'Charge the reactor, then install CPU, GPU and NPU.',
    ],
    clear: 'CORE is awake. The arena is beginning to light up.',
    badge: { id: 'awake', name: 'Core Awakened', hint: 'Clear chapter 1' },
  },
  {
    id: 'mayhem',
    code: 'CHAPTER 02',
    title: 'MULTITASKING MAYHEM',
    tagline: 'Four workloads. One city of windows. Nothing can stall.',
    color: '#ffb000',
    level: 2,
    mood: 'alert',
    brief: [
      'The city is waking and every window wants attention.',
      'Spread the work. Distribution beats one fast engine.',
      'Keep all four workloads alive. Use Thread Director.',
    ],
    clear: 'Workloads balanced. The city hums.',
    badge: { id: 'multi', name: 'Multitask Master', hint: 'Clear chapter 2' },
  },
  {
    id: 'blackout',
    code: 'CHAPTER 03',
    title: 'BLACKOUT',
    tagline: 'Power fails. Find the light. Bring the display back.',
    color: '#ff5a36',
    level: 3,
    mood: 'alert',
    brief: [
      'Power just dropped. Emergency lamps only.',
      'Light the nodes before the grid collapses.',
      'Then we render the scene. The GPU does this best.',
    ],
    clear: 'Lights back on. Visual lanes restored.',
    post: 'gpu',
    badge: { id: 'lights', name: 'Lights Back On', hint: 'Clear chapter 3' },
  },
  {
    id: 'neural',
    code: 'CHAPTER 04',
    title: 'NEURAL OVERLOAD',
    tagline: 'Always-on AI is flooding the CPU. Route it to the NPU lane.',
    color: '#a78bfa',
    level: 4,
    mood: 'urgent',
    brief: [
      'Neural storm. Background AI is flooding the CPU lane.',
      'Route AI jobs to the NPU lane. Prove it. Do not assume it.',
      'Anything I cannot verify, I will mark honestly.',
    ],
    clear: 'Routing complete. NPU path simulated, not verified.',
    pre: 'npu',
    badge: { id: 'neural', name: 'Neural Link', hint: 'Clear chapter 4' },
  },
  {
    id: 'showdown',
    code: 'CHAPTER 05',
    title: 'FINAL SHOWDOWN',
    tagline: 'Every engine at once. Restart the reactor.',
    color: '#ffd24a',
    level: 5,
    mood: 'urgent',
    brief: [
      'Final surge. Every ability you earned is on the line.',
      'CPU, GPU and NPU together. No single engine wins this.',
      'Restart CORE, operator.',
    ],
    clear: 'Reactor stable. CORE is online.',
    badge: { id: 'reactor', name: 'Reactor Restored', hint: 'Win chapter 5' },
  },
]

export const HONEST_BADGE = { id: 'honest', name: 'Honest Result', hint: 'Open the Proof Receipt' }

export const RANKS = [
  { min: 1800, name: 'ARCHITECT', note: 'You balanced every engine and kept the evidence honest.' },
  { min: 900, name: 'OPERATOR', note: 'You restored CORE. Replay chapters to earn more stars.' },
  { min: 0, name: 'RECRUIT', note: 'CORE is online. Replay chapters to rank up.' },
] as const

export const rankFor = (xp: number) => RANKS.find((r) => xp >= r.min) ?? RANKS[RANKS.length - 1]
export const nextRank = (xp: number) => [...RANKS].reverse().find((r) => r.min > xp) ?? null

export const GPU_BONUS_XP = 150
export const TITLE_MS = 2200
export const COMPLETE_LOCK_MS = 1000
export const FINALE_MS = 4500
export const RECAP: Record<MissionId, (stars: number) => string> = {
  awakening: (n) => `Reactor charge ${n >= 2 ? 'held steady' : 'flickered'}; CORE lit ${n >= 3 ? 'fully' : 'partly'}.`,
  mayhem: (n) => `Workloads ${n >= 2 ? 'stayed balanced' : 'wobbled'}; the city ${n >= 3 ? 'never stalled' : 'stalled at times'}.`,
  blackout: (n) => `Power grid ${n >= 2 ? 'restored quickly' : 'restored late'}; display ${n >= 3 ? 'fully rendered' : 'partly rendered'}.`,
  neural: (n) => `AI routing ${n >= 2 ? 'mostly landed on the NPU lane' : 'left work on the CPU lane'} (simulated, not verified).`,
  showdown: (n) => `Final surge ${n >= 3 ? 'stable at full power' : n >= 2 ? 'held with some strain' : 'narrowly restarted'}.`,
}
