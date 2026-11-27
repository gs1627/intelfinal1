/**
 * Single source of truth for the cinematic story layer.
 * Edit scripts, moods, intensity levels and objectives here without touching components.
 * The story is fiction. Every real-world claim stays governed by the Proof Receipt.
 */

export type StoryMode = 'on' | 'lite' | 'off'
export type Mood = 'calm' | 'alert' | 'urgent' | 'triumphant'
export type TransitionVariant = 'sweep' | 'tunnel' | 'glitch'

export const MOODS: Record<Mood, { label: string; core: string; accent: string; glow: string }> = {
  calm: { label: 'CALM', core: '#00c7fd', accent: '#8bf0ff', glow: 'rgba(0,199,253,0.55)' },
  alert: { label: 'ALERT', core: '#ffb000', accent: '#ffd980', glow: 'rgba(255,176,0,0.55)' },
  urgent: { label: 'URGENT', core: '#ff5a36', accent: '#ffa58f', glow: 'rgba(255,90,54,0.6)' },
  triumphant: { label: 'TRIUMPHANT', core: '#d4ebff', accent: '#ffd24a', glow: 'rgba(255,226,140,0.6)' },
}

export const TRANSITION_ORDER: TransitionVariant[] = ['sweep', 'tunnel', 'glitch']

export type StageInfo = {
  name: string
  code: string
  level: 1 | 2 | 3 | 4 | 5
  mood: Mood
  /** Story meter never sits below this once the stage is reached. */
  floor: number
  brief: string
  objective?: string
}

/** Index matches the stages in arena-flow.tsx. */
export const STAGES: StageInfo[] = [
  { name: 'BLIND PICK', code: 'SECTOR 01 // BLIND PICK', level: 1, mood: 'calm', floor: 5, brief: 'blind', objective: 'vessel' },
  { name: 'BUILD YOUR DAY', code: 'SECTOR 02 // BUILD YOUR DAY', level: 1, mood: 'calm', floor: 15, brief: 'build', objective: 'priority' },
  { name: 'POWER RELAY', code: 'SECTOR 03 // POWER RELAY', level: 2, mood: 'alert', floor: 30, brief: 'relay', objective: 'relay' },
  { name: 'KEEP WORKING', code: 'SECTOR 04 // KEEP WORKING', level: 3, mood: 'alert', floor: 50, brief: 'keep', objective: 'typing' },
  { name: 'PROOF RECEIPT', code: 'SECTOR 05 // PROOF RECEIPT', level: 4, mood: 'alert', floor: 65, brief: 'proof', objective: 'proof' },
  { name: 'REALITY REVEAL', code: 'SECTOR 06 // REALITY REVEAL', level: 4, mood: 'urgent', floor: 80, brief: 'reveal', objective: 'reveal' },
  { name: 'NEXT-DAY LOADOUT', code: 'SECTOR 07 // FINAL SHOWDOWN', level: 5, mood: 'urgent', floor: 90, brief: 'finale', objective: 'loadout' },
  { name: 'STORE HANDOFF', code: 'SECTOR 08 // STORE HANDOFF', level: 1, mood: 'calm', floor: 100, brief: 'handoff' },
]

export type BriefDef = {
  /** Max 12 words. */
  text: string
  mood: Mood
  /** Auto-dismiss, always <= 2500 ms. */
  ms: number
  /** Keep VEGA docked and out of the way so evidence stays unobscured. */
  keepClear?: boolean
  /** Waits for the current briefing to finish instead of replacing it. */
  queue?: boolean
  honest?: boolean
}

export const BRIEFINGS: Record<string, BriefDef> = {
  blind: { text: 'Operator detected. CORE is failing. Choose your vessel.', mood: 'calm', ms: 2500 },
  build: { text: 'Define your mission. CORE needs a purpose.', mood: 'calm', ms: 2300 },
  relay: { text: "Route AI to the NPU lane. Prove it. Don't assume it.", mood: 'alert', ms: 2500 },
  keep: { text: 'Stay productive. CORE must not stall.', mood: 'alert', ms: 2200 },
  proof: { text: 'Evidence secured. Verified, or honestly unverified.', mood: 'alert', ms: 2500, keepClear: true },
  honest: { text: 'NPU path not verified. Honest result logged.', mood: 'calm', ms: 2500, keepClear: true, queue: true, honest: true },
  reveal: { text: 'Your first instinct versus the evidence.', mood: 'urgent', ms: 2400 },
  finale: { text: 'Final surge. Restart CORE. Choose your loadout.', mood: 'urgent', ms: 2500, keepClear: true },
  coreOnline: { text: 'CORE online. Mission complete.', mood: 'triumphant', ms: 2500, keepClear: true },
  handoff: { text: 'Handoff ready. Show this to an associate.', mood: 'calm', ms: 2000, keepClear: true },
  'disc:dispatch': { text: 'Traffic control. Right engine, right task.', mood: 'alert', ms: 1900 },
  'disc:battery': { text: 'Keep CORE cool. Always-on AI, low power.', mood: 'alert', ms: 1900 },
  'disc:study': { text: 'Study sprint. Local AI, illustrative only.', mood: 'calm', ms: 1900 },
  'disc:relay': { text: "Route AI to the NPU lane. Prove it. Don't assume it.", mood: 'alert', ms: 1900 },
  'disc:frames': { text: 'Frame Forge. Measure real browser frames.', mood: 'alert', ms: 1900 },
  'disc:typing': { text: 'Stay productive. CORE must not stall.', mood: 'alert', ms: 1900 },
  'disc:loadout': { text: 'Choose your loadout. Honest picks only.', mood: 'calm', ms: 1900 },
}

export const OBJECTIVES: Record<string, { text: string; power: number; silent?: boolean }> = {
  vessel: { text: 'Pick your vessel', power: 8 },
  priority: { text: 'Set your priority', power: 10 },
  relay: { text: 'Run the CPU lane, then the NPU lane', power: 12 },
  typing: { text: 'Type a line while AI runs', power: 10 },
  proof: { text: 'Open your proof receipt', power: 10 },
  reveal: { text: 'Compare instinct with evidence', power: 5, silent: true },
  loadout: { text: 'Choose a loadout', power: 10 },
}

export const MAX_TOASTS = 2
export const TOAST_MS = 4000
export const TOAST_DONE_MS = 1800

/**
 * Mirrors the Proof Receipt. The local runner is not connected, so no NPU run is ever verified.
 * VEGA only says "verified" if this becomes true.
 */
export const NPU_PATH_VERIFIED = false

export const FINALE = {
  spinMs: 500,
  countStepMs: 500,
  /** spin + 3 steps + burst = 3 s total. */
  burstMs: 1000,
  steps: [3, 2, 1],
} as const

export type Intensity = {
  label: string
  edge: string
  glow: number
  pulse: number
  scan: number
  particle: number
}

export const INTENSITY: Record<1 | 2 | 3 | 4 | 5, Intensity> = {
  1: { label: 'DIM // LOW POWER', edge: 'rgba(30,120,255,0.5)', glow: 26, pulse: 5.5, scan: 0, particle: 10 },
  2: { label: 'ELEVATED // HEARTBEAT', edge: 'rgba(0,199,253,0.65)', glow: 34, pulse: 2.4, scan: 0.1, particle: 6.5 },
  3: { label: 'WARNING // AMBER', edge: 'rgba(255,176,0,0.6)', glow: 40, pulse: 1.6, scan: 0.14, particle: 3.2 },
  4: { label: 'ALERT // RED', edge: 'rgba(255,90,54,0.7)', glow: 46, pulse: 0.9, scan: 0.18, particle: 2.2 },
  5: { label: 'CRITICAL // SURGE', edge: 'rgba(255,60,30,0.85)', glow: 56, pulse: 0.45, scan: 0.22, particle: 1.4 },
}

export const AFTERGLOW: Intensity = {
  label: 'AFTERGLOW // ONLINE',
  edge: 'rgba(130,205,255,0.6)',
  glow: 60,
  pulse: 6,
  scan: 0,
  particle: 8,
}

export const STORY_MODE_LABEL: Record<StoryMode, string> = { on: 'ON', lite: 'LITE', off: 'OFF' }
export const STORY_METER_LABEL = 'STORY METER, not a hardware reading'
