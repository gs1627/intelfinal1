import type { SceneMode } from './desk-backdrop'
import { CATALOGUE, type DiscId, type Device, type LogEntry, type PersonaId, type PriorityId, type Typing, type View, type Zone } from './data'

export type ArenaState = {
  view: View
  booted: boolean
  sound: boolean
  flicker: boolean
  contrast: boolean
  mode: 'public' | 'jury'
  backup: boolean
  persona: PersonaId
  budget: number
  priority: PriorityId
  firstPick: string | null
  device: Device
  relay: { done: boolean; ms: number | null }
  typing: Typing | null
  showSample: boolean
  scores: Partial<Record<DiscId, number>>
  plays: Partial<Record<DiscId, number>>
  achievements: string[]
  log: LogEntry[]
  hover: Zone | null
  scene: SceneMode
  visited: string[]
}

export type Action =
  | { type: 'patch'; patch: Partial<ArenaState> }
  | { type: 'log'; msg: string }
  | { type: 'achieve'; id: string }
  | { type: 'score'; disc: DiscId; score: number }
  | { type: 'visit'; id: string }
  | { type: 'reset' }

export const initialState: ArenaState = {
  view: 'home',
  booted: false,
  sound: false,
  flicker: false,
  contrast: false,
  mode: 'public',
  backup: false,
  persona: 'nova',
  budget: 100000,
  priority: 'battery',
  firstPick: null,
  device: { brand: 'ASUS', id: CATALOGUE[0].id },
  relay: { done: false, ms: null },
  typing: null,
  showSample: false,
  scores: {},
  plays: {},
  achievements: [],
  log: [],
  hover: null,
  scene: 'auto',
  visited: [],
}

const stamp = () => new Date().toLocaleTimeString('en-GB')

export function reducer(s: ArenaState, a: Action): ArenaState {
  switch (a.type) {
    case 'patch':
      return { ...s, ...a.patch }
    case 'log':
      return { ...s, log: [...s.log.slice(-79), { t: stamp(), msg: a.msg }] }
    case 'achieve':
      return s.achievements.includes(a.id) ? s : { ...s, achievements: [...s.achievements, a.id] }
    case 'visit':
      return s.visited.includes(a.id) ? s : { ...s, visited: [...s.visited, a.id] }
    case 'score':
      return {
        ...s,
        scores: { ...s.scores, [a.disc]: Math.max(s.scores[a.disc] ?? 0, a.score) },
        plays: { ...s.plays, [a.disc]: (s.plays[a.disc] ?? 0) + 1 },
      }
    case 'reset':
      return {
        ...initialState,
        sound: s.sound,
        contrast: s.contrast,
        flicker: s.flicker,
        scene: s.scene,
        mode: s.mode,
        backup: s.backup,
        scores: s.scores,
        plays: s.plays,
        achievements: s.achievements,
        log: s.log,
      }
  }
}

export const ACHIEVEMENTS: { id: string; name: string; how: string }[] = [
  { id: 'proof', name: 'Proof Hunter', how: 'Open a Proof Receipt.' },
  { id: 'honest', name: 'Honest Labeller', how: 'Use Check support, finish the relay or read the Trust Center.' },
  { id: 'smooth', name: 'Smooth Operator', how: 'Reach a x3 combo in Engine Dispatch.' },
  { id: 'journey', name: 'Full Journey', how: 'Reach the Store Handoff in ARENA.SSD.' },
  { id: 'hands', name: 'Hands-on', how: 'Finish 3 different discs.' },
]
