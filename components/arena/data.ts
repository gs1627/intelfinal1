export type DiscId =
  | 'arena'
  | 'dispatch'
  | 'battery'
  | 'study'
  | 'relay'
  | 'frames'
  | 'typing'
  | 'loadout'
  | 'missions'

export type View =
  | 'story'
  | 'extras'
  | 'home'
  | 'games'
  | 'proof'
  | 'compare'
  | 'handoff'
  | 'how'
  | 'trust'
  | 'hall'
  | 'operator'
  | DiscId

export type Zone = 'cpu' | 'gpu' | 'npu'
export type Bay = 'CPU' | 'GPU' | 'NPU'
export type PersonaId = 'nova' | 'pixel' | 'cipher' | 'volt' | 'orbit'
export type PriorityId = 'battery' | 'gpu' | 'multi' | 'port' | 'display' | 'price'

export const DISCS: {
  id: DiscId
  label: string
  title: string
  color: string
  blurb: string
}[] = [
  { id: 'arena', label: 'ARENA.SSD', title: 'The 150-second journey', color: '#00c7fd', blurb: 'Blind pick to store handoff in 150 seconds.' },
  { id: 'dispatch', label: 'DISPATCH.SSD', title: 'Engine Dispatch', color: '#ffb000', blurb: 'Route falling tasks to CPU, GPU or NPU.' },
  { id: 'battery', label: 'BATTERY.SSD', title: 'Battery Boss', color: '#4ade80', blurb: 'Keep the battery alive with an always-on AI task.' },
  { id: 'study', label: 'STUDY.SSD', title: 'Offline Study Sprint', color: '#c084fc', blurb: 'Throw sticky notes into a local AI cloud.' },
  { id: 'relay', label: 'RELAY.SSD', title: 'Power Relay', color: '#38bdf8', blurb: 'CPU lane vs NPU lane, simulated and honest.' },
  { id: 'frames', label: 'FRAMES.SSD', title: 'Frame Forge', color: '#fb7185', blurb: 'Measure real browser FPS. GPU matters here.' },
  { id: 'typing', label: 'TYPING.SSD', title: 'Keep Working', color: '#facc15', blurb: 'Type while a background AI task runs.' },
  { id: 'loadout', label: 'LOADOUT.SSD', title: 'Laptop Loadout', color: '#f97316', blurb: 'Six use cases, one honest recommendation.' },
  { id: 'missions', label: 'MISSIONS.SSD', title: 'Missions', color: '#e879f9', blurb: 'Five playable missions. Simulated, never a measurement.' },
]

export const discById = (id: DiscId) => DISCS.find((d) => d.id === id)!

export const FKEYS: { key: string; label: string; action: string }[] = [
  { key: 'f0', label: 'Story', action: 'story' },
  { key: 'f1', label: 'Extras', action: 'extras' },
  { key: 'f2', label: 'Proof', action: 'proof' },
  { key: 'f3', label: 'Compare', action: 'compare' },
  { key: 'f4', label: 'Loadout', action: 'loadout' },
  { key: 'f5', label: 'Handoff', action: 'handoff' },
  { key: 'f6', label: 'Sound', action: 'sound' },
  { key: 'f7', label: 'Reset', action: 'reset' },
  { key: 'f8', label: 'Missions', action: 'missions' },
]

export const ZONE_INFO: Record<Zone, { name: string; role: string; fact: string; color: string }> = {
  cpu: { name: 'CPU', role: 'Everyday compute', fact: 'Runs your browser, documents and the operating system. Hybrid cores share the load.', color: '#3b82f6' },
  gpu: { name: 'GPU', role: 'Graphics + parallel work', fact: 'Draws games and video, and speeds up parallel jobs such as exports and upscaling.', color: '#f59e0b' },
  npu: { name: 'NPU', role: 'Supported AI workloads, low power', fact: 'Efficient for supported sustained AI tasks. It does not raise gaming frame rates.', color: '#22d3ee' },
}

export const PERSONAS: {
  id: PersonaId
  name: string
  role: string
  blurb: string
  priority: PriorityId
  w: number[]
  tiles: string[]
}[] = [
  { id: 'nova', name: 'NOVA', role: 'Student', blurb: 'Lectures, notes, offline study.', priority: 'battery', w: [1, 0, 1, 1, 0], tiles: ['captions', 'summary', 'voice', 'browser', 'sheet'] },
  { id: 'pixel', name: 'PIXEL', role: 'Creator', blurb: 'Photo, video and colour work.', priority: 'display', w: [0, 1, 1, 0, 1], tiles: ['photo', 'upscale', 'game', 'summary'] },
  { id: 'cipher', name: 'CIPHER', role: 'Professional', blurb: 'Calls, sheets, always-on tools.', priority: 'multi', w: [1, 0, 1, 1, 0], tiles: ['blur', 'sheet', 'sync', 'voice', 'browser'] },
  { id: 'volt', name: 'VOLT', role: 'Gamer', blurb: 'Frames, effects, big scenes.', priority: 'gpu', w: [0, 2, 1, 0, 0], tiles: ['game', 'upscale', 'photo', 'sync'] },
  { id: 'orbit', name: 'ORBIT', role: 'Everyday', blurb: 'A bit of everything.', priority: 'port', w: [1, 0, 0, 1, 1], tiles: [] },
]

export const PRIORITIES: { id: PriorityId; label: string }[] = [
  { id: 'battery', label: 'Battery' },
  { id: 'gpu', label: 'GPU performance' },
  { id: 'multi', label: 'Multitasking' },
  { id: 'port', label: 'Portability' },
  { id: 'display', label: 'Display' },
  { id: 'price', label: 'Price' },
]

export const ATTR_ORDER: PriorityId[] = ['battery', 'gpu', 'multi', 'port', 'display']
export const ATTR_LABEL: Record<string, string> = {
  battery: 'Battery',
  gpu: 'GPU class',
  multi: 'Multitasking',
  port: 'Portability',
  display: 'Display',
  price: 'Price',
}

export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

export type Laptop = {
  id: string
  brand: 'ASUS' | 'Lenovo' | 'HP'
  model: string
  cpu: string
  tier: 5 | 7 | 9
  series: 2 | 3
  price: number
  attrs: number[]
}

const L = (
  id: string,
  brand: Laptop['brand'],
  model: string,
  cpu: string,
  tier: 5 | 7 | 9,
  series: 2 | 3,
  price: number,
  attrs: number[],
): Laptop => ({ id, brand, model, cpu, tier, series, price, attrs })

export const CATALOGUE: Laptop[] = [
  L('a1', 'ASUS', 'Vivobook S 14 OLED', 'Core Ultra 5 228V', 5, 2, 74900, [3, 1, 1, 3, 3]),
  L('a2', 'ASUS', 'Zenbook S 14', 'Core Ultra 7 258V', 7, 2, 109900, [3, 2, 2, 3, 3]),
  L('a3', 'ASUS', 'ProArt P16', 'Core Ultra 9 285H', 9, 2, 159900, [2, 3, 3, 1, 3]),
  L('a4', 'ASUS', 'Vivobook S 14 Series 3', 'Core Ultra 5 322', 5, 3, 89900, [3, 1, 2, 3, 2]),
  L('a5', 'ASUS', 'Zenbook Series 3 14', 'Core Ultra 7 366H', 7, 3, 129900, [3, 2, 3, 3, 3]),
  L('a6', 'ASUS', 'Zenbook Series 3 16', 'Core Ultra 9 386H', 9, 3, 179900, [2, 3, 3, 1, 3]),
  L('l1', 'Lenovo', 'Yoga 7i 2-in-1', 'Core Ultra 5 228V', 5, 2, 69900, [3, 1, 1, 2, 2]),
  L('l2', 'Lenovo', 'Yoga Pro 7i', 'Core Ultra 7 258V', 7, 2, 119900, [3, 2, 2, 2, 3]),
  L('l3', 'Lenovo', 'ThinkPad X1 Carbon', 'Core Ultra 9 285H', 9, 2, 149900, [3, 2, 3, 3, 2]),
  L('l4', 'Lenovo', 'Yoga Series 3 14', 'Core Ultra 5 322', 5, 3, 99900, [3, 1, 2, 2, 2]),
  L('l5', 'Lenovo', 'Yoga Pro Series 3', 'Core Ultra 7 366H', 7, 3, 139900, [2, 3, 3, 2, 3]),
  L('l6', 'Lenovo', 'Yoga Pro Series 3 16', 'Core Ultra 9 386H', 9, 3, 189900, [2, 3, 3, 1, 3]),
  L('h1', 'HP', 'OmniBook Ultra Flip', 'Core Ultra 5 228V', 5, 2, 84900, [3, 1, 1, 2, 3]),
  L('h2', 'HP', 'OmniBook Ultra 14', 'Core Ultra 7 258V', 7, 2, 119900, [3, 2, 2, 3, 3]),
  L('h3', 'HP', 'Spectre x360 16', 'Core Ultra 9 285H', 9, 2, 159900, [2, 3, 3, 1, 3]),
  L('h4', 'HP', 'OmniBook Series 3 14', 'Core Ultra 5 322', 5, 3, 99900, [3, 1, 2, 3, 2]),
  L('h5', 'HP', 'OmniBook Series 3 14', 'Core Ultra 7 366H', 7, 3, 139900, [3, 2, 3, 3, 2]),
  L('h6', 'HP', 'OmniBook Series 3 16', 'Core Ultra 9 386H', 9, 3, 189900, [2, 3, 3, 1, 3]),
]

export const BRANDS = ['ASUS', 'Lenovo', 'HP'] as const
export const laptopById = (id: string) => CATALOGUE.find((l) => l.id === id)!
export const laptopName = (l: Laptop) => `${l.brand} ${l.model} (${l.cpu})`

const priceScore = (p: number) => (p <= 80000 ? 3 : p <= 110000 ? 2 : 1)

export const priorityScore = (l: Laptop, pri: PriorityId) => {
  const i = ATTR_ORDER.indexOf(pri)
  return i >= 0 ? l.attrs[i] : priceScore(l.price)
}

export type Pick = { slot: 'BEST MATCH' | 'SAVE MONEY' | 'STRETCH'; laptop: Laptop; reasons: string[]; compromise: string }

export function rankLoadout(pri: PriorityId, budget: number, persona: PersonaId): Pick[] {
  const w = PERSONAS.find((p) => p.id === persona)!.w
  const total = (l: Laptop) => priorityScore(l, pri) * 3 + l.attrs.reduce((s, a, i) => s + a * (w[i] ?? 0), 0)
  const byTotal = [...CATALOGUE].sort((a, b) => total(b) - total(a) || a.price - b.price)
  const inBudget = byTotal.filter((l) => l.price <= budget)
  const best = inBudget[0] ?? [...CATALOGUE].sort((a, b) => a.price - b.price)[0]
  const rest = (xs: Laptop[], used: Laptop[]) => xs.filter((l) => !used.includes(l))
  const saveCands = rest(inBudget.filter((l) => priorityScore(l, pri) >= 2), [best]).sort((a, b) => a.price - b.price)
  const save =
    saveCands[0] ?? rest([...CATALOGUE].sort((a, b) => a.price - b.price), [best])[0]
  const stretchCands = rest(byTotal.filter((l) => l.price > budget && l.price <= budget * 1.5), [best, save])
  const stretch = stretchCands[0] ?? rest(byTotal, [best, save])[0]

  const reasons = (l: Laptop) => {
    const r = [`PRIORITY:${pri.toUpperCase()}=${priorityScore(l, pri)}/3`]
    r.push(l.price <= budget ? 'WITHIN_BUDGET' : `OVER_BUDGET:${inr(l.price - budget)}`)
    r.push(`PERSONA:${persona.toUpperCase()}`)
    r.push(`SERIES:${l.series}`)
    if (l.series === 3) r.push('VERIFY_CONFIG')
    return r
  }
  const compromise = (l: Laptop) => {
    let lowest = 0
    l.attrs.forEach((a, i) => {
      if (a < l.attrs[lowest]) lowest = i
    })
    const lowName = ATTR_LABEL[ATTR_ORDER[lowest]]
    return l.price > budget
      ? `Costs ${inr(l.price - budget)} over your budget.`
      : `Lower ${lowName.toLowerCase()} rating (${l.attrs[lowest]}/3) than the top tier.`
  }
  return [
    { slot: 'BEST MATCH', laptop: best, reasons: reasons(best), compromise: compromise(best) },
    { slot: 'SAVE MONEY', laptop: save, reasons: reasons(save), compromise: compromise(save) },
    { slot: 'STRETCH', laptop: stretch, reasons: reasons(stretch), compromise: compromise(stretch) },
  ]
}

export const BLIND_PICKS: {
  id: string
  name: string
  color: string
  size: number
  band: string
  price: number
  attrs: number[]
}[] = [
  { id: 'b1', name: 'Silver', color: '#cbd5e1', size: 14, band: '₹60k–80k', price: 72000, attrs: [3, 1, 1, 3, 2] },
  { id: 'b2', name: 'Midnight', color: '#1e293b', size: 16, band: '₹1.2L–1.6L', price: 145000, attrs: [2, 3, 3, 1, 3] },
  { id: 'b3', name: 'Sky', color: '#7dd3fc', size: 13, band: '₹80k–1L', price: 92000, attrs: [3, 1, 1, 3, 3] },
  { id: 'b4', name: 'Graphite', color: '#64748b', size: 15, band: '₹90k–1.1L', price: 99000, attrs: [2, 2, 2, 2, 2] },
  { id: 'b5', name: 'Copper', color: '#d08a5a', size: 14, band: '₹1L–1.3L', price: 118000, attrs: [2, 2, 2, 2, 3] },
  { id: 'b6', name: 'Pearl', color: '#f1f5f9', size: 16, band: '₹1.6L–2L', price: 178000, attrs: [2, 3, 3, 1, 3] },
]

export const LOW_TEXT: Record<string, string> = {
  battery: 'its battery class is on the lower side for an all-day mission',
  gpu: 'it has an integrated-graphics class GPU, so heavy graphics work will be limited',
  multi: 'it sits in a lower multitasking class, so many open apps may feel tighter',
  port: 'it is on the bulkier side, which matters if you carry it daily',
  display: 'its display class is standard rather than premium',
}

export const TILES: {
  id: string
  name: string
  best: Bay
  ok: Bay[]
  dependent?: boolean
  why: string
}[] = [
  { id: 'blur', name: 'Video call blur', best: 'NPU', ok: ['CPU', 'GPU'], dependent: true, why: 'Depends on whether the call app supports the NPU.' },
  { id: 'captions', name: 'Live captions', best: 'NPU', ok: ['CPU'], why: 'Sustained AI at low power is the NPU role.' },
  { id: 'browser', name: 'Browser tab', best: 'CPU', ok: ['GPU'], why: 'Everyday compute is the CPU role.' },
  { id: 'photo', name: 'Photo export', best: 'GPU', ok: ['CPU'], why: 'Parallel image work suits the GPU.' },
  { id: 'game', name: '3D game scene', best: 'GPU', ok: [], why: 'Graphics rendering is the GPU role. The NPU does not boost game frame rates.' },
  { id: 'sync', name: 'Background sync', best: 'CPU', ok: [], why: 'Light everyday work stays on the CPU.' },
  { id: 'voice', name: 'Voice noise removal', best: 'NPU', ok: ['CPU'], dependent: true, why: 'Depends on app support for the NPU.' },
  { id: 'sheet', name: 'Spreadsheet recalculation', best: 'CPU', ok: [], why: 'Classic CPU work.' },
  { id: 'summary', name: 'Local AI summary', best: 'NPU', ok: ['GPU', 'CPU'], dependent: true, why: 'Depends on the model and app runtime.' },
  { id: 'upscale', name: 'Video upscale', best: 'GPU', ok: ['CPU'], why: 'Parallel pixel work suits the GPU.' },
]

export type LogEntry = { t: string; msg: string }
export type Typing = { wpm: number; lagMs: number; chars: number; seconds: number }
export type Device = { brand: (typeof BRANDS)[number]; id: string }
