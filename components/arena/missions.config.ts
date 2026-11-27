export type MissionId = 'awakening' | 'mayhem' | 'blackout' | 'neural' | 'showdown'

export type MissionDef = {
  id: MissionId
  n: 1 | 2 | 3 | 4 | 5
  name: string
  objective: string
  seconds: number
  color: string
  controls: { kind: 'mouse' | 'touch' | 'keys'; text: string }[]
  objectives: { id: string; text: string }[]
  /** score needed for 2 stars and for 3 stars (3 stars also needs a perfect objective) */
  stars: [number, number]
  learn: string
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'awakening',
    n: 1,
    name: 'AWAKENING',
    objective: 'Charge the energy core and install CPU, GPU and NPU.',
    seconds: 45,
    color: '#00c7fd',
    controls: [
      { kind: 'mouse', text: 'Hold the core, release in the green' },
      { kind: 'touch', text: 'Drag nodes to sockets' },
      { kind: 'keys', text: 'Space = hold, Tab + Enter = place' },
    ],
    objectives: [
      { id: 'stage1', text: 'Lock stage 1' },
      { id: 'stage2', text: 'Lock stage 2' },
      { id: 'stage3', text: 'Lock stage 3' },
      { id: 'nodes', text: 'Install all 3 engines' },
    ],
    stars: [520, 700],
    learn: 'CPU, GPU and NPU each have a role. In a balanced AI PC all three wake together.',
  },
  {
    id: 'mayhem',
    n: 2,
    name: 'MULTITASKING MAYHEM',
    objective: 'Keep four live workloads above zero at once.',
    seconds: 60,
    color: '#ffb000',
    controls: [
      { kind: 'mouse', text: 'Tap each window to feed it' },
      { kind: 'touch', text: 'Swipe jammed icons away' },
      { kind: 'keys', text: 'Tab + Enter on any button' },
    ],
    objectives: [
      { id: 'tabs', text: 'Clear 5 tabs' },
      { id: 'director', text: 'Use Thread Director' },
      { id: 'alive', text: 'All four alive for 15 s' },
    ],
    stars: [520, 760],
    learn: 'Multitasking is about distribution, not one fast engine. Spread the work and keep every window alive.',
  },
  {
    id: 'blackout',
    n: 3,
    name: 'BLACKOUT',
    objective: 'Restore six systems while the live feed stays up.',
    seconds: 60,
    color: '#4ade80',
    controls: [
      { kind: 'mouse', text: 'Move the flashlight, open panels' },
      { kind: 'touch', text: 'Drag dials, tap wires' },
      { kind: 'keys', text: 'Arrows turn dials, Enter confirms' },
    ],
    objectives: [
      { id: 'first', text: 'Restore 1 panel' },
      { id: 'half', text: 'Restore 3 panels' },
      { id: 'all', text: 'Restore all 6' },
    ],
    stars: [560, 780],
    learn: 'Efficiency and responsiveness both matter in real work. Saving power has a price in speed.',
  },
  {
    id: 'neural',
    n: 4,
    name: 'NEURAL REACTOR',
    objective: 'Route AI jobs to the right engine and complete the network.',
    seconds: 75,
    color: '#c084fc',
    controls: [
      { kind: 'mouse', text: 'Drag a job onto an engine' },
      { kind: 'touch', text: 'Tap a job, then tap an engine' },
      { kind: 'keys', text: 'Tab to jobs, Enter, then an engine' },
    ],
    objectives: [
      { id: 'route', text: 'Best-fit 5 jobs' },
      { id: 'check', text: 'Check app support once' },
      { id: 'half', text: 'Network 50%' },
    ],
    stars: [380, 560],
    learn: 'The right engine for the right job beats maximum power everywhere. Supported AI work is where an NPU can help.',
  },
  {
    id: 'showdown',
    n: 5,
    name: 'FINAL SHOWDOWN',
    objective: 'Beat SYSTEM OVERLOAD in three phases and restart CORE.',
    seconds: 90,
    color: '#fb7185',
    controls: [
      { kind: 'mouse', text: 'Hold, release, tap, route' },
      { kind: 'touch', text: 'Big buttons for every phase' },
      { kind: 'keys', text: 'Space = shield, 1 2 3 = engines' },
    ],
    objectives: [
      { id: 'p1', text: 'Phase 1 shield' },
      { id: 'p2', text: 'Phase 2 balance' },
      { id: 'p3', text: 'Phase 3 restart' },
    ],
    stars: [700, 950],
    learn: 'Real days mix everything: precision, balance, recovery and routing. No single engine wins every task.',
  },
]

export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m])) as Record<MissionId, MissionDef>

export const TUNING = {
  awakening: {
    stages: [
      { center: 72, width: 26, rate: 42, wobble: 1.4 },
      { center: 80, width: 19, rate: 50, wobble: 0.9 },
      { center: 88, width: 13, rate: 58, wobble: 0.55 },
    ],
    lockPts: 100,
    precisionPts: 50,
    nodePts: 60,
    speedPtsPerSec: 5,
  },
  mayhem: {
    decay: { video: 5, browser: 3, stream: 7, bg: 3 },
    tabEvery: 2.6,
    maxTabs: 5,
    tabDrain: 1.4,
    jamEvery: 3.2,
    maxJams: 4,
    jamDrain: 1.8,
    poolMax: 100,
    poolRegen: 7,
    cost: { video: 6, close: 3, pin: 5, boost: 8, jam: 3 },
    gain: { video: 14, beat: 8, tab: 12, boost: 26, jam: 12 },
    spikeEvery: 9,
    spikeHit: 35,
    spikeSecs: 2.5,
    directorCooldown: 15,
    directorSecs: 4,
    uptimeSuccess: 0.7,
    uptimePartial: 0.4,
    uptimePerfect: 0.9,
    uptimePts: 200,
  },
  blackout: {
    maxActive: 3,
    drainBase: 0.5,
    drainPerActive: 1.1,
    saverDrain: 0.6,
    saverSpeed: 0.6,
    liveDecay: 6,
    liveBoost: 22,
    liveThreshold: 35,
    slowSpeed: 0.5,
    restorePts: 90,
    stepPts: 8,
    livePts: 150,
    batteryPts: 1.5,
  },
  neural: {
    budget: 150,
    goalJobs: 12,
    spawnEvery: 2.2,
    jobTtl: 10,
    queueWarn: 3,
    autoRouteDelay: 1.2,
    engineRate: { CPU: 1.8, GPU: 2.4, NPU: 2.0 },
    heatRate: { CPU: 1, GPU: 1.4, NPU: 0.55 },
    cool: 3.5,
    throttleAt: 100,
    recoverAt: 70,
    fitSpeed: { best: 1, ok: 0.6, wrong: 0.3 },
    fitHeat: { best: 1, ok: 1.4, wrong: 2 },
    fitWeight: { best: 1, ok: 0.7, wrong: 0.4 },
    pts: { best: 10, ok: 3 },
    timePts: 4,
    coolPts: 100,
  },
  showdown: {
    phaseSecs: 30,
    coreHp: 100,
    surgeEvery: 3.2,
    surgeTelegraph: 0.6,
    surgeWindow: 2,
    chargeRate: 55,
    sweet: [65, 92] as [number, number],
    surgeDamage: 8,
    blocksNeeded: 7,
    actionsNeeded: 18,
    decay: { video: 6, stream: 7 },
    boost: 30,
    drainMul: 2,
    spikeHit: 35,
    zeroDrain: 3,
    panelDarkSecs: 6,
    panelPenalty: 6,
    attackEvery: 6,
    telegraphSecs: 1.5,
    jobTtl: 3.5,
    jobGain: 7,
    jobMissCore: 3,
    weights: [0.25, 0.3, 0.45],
    partialHp: 40,
    perfectCore: 70,
  },
} as const

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
