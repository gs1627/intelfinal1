'use client'

import { useMemo, useState, type Dispatch } from 'react'
import { BRANDS, CATALOGUE, inr, laptopById, laptopName, type Laptop } from './data'
import { Tag, Title, type TagKind } from './bits'
import type { Action, ArenaState } from './state'

export type Metric = { key: string; label: string; unit: string; higher: boolean; lo: number; hi: number }

export const METRICS: Metric[] = [
  { key: 'cpu', label: 'CPU Multitasking', unit: 'pts', higher: true, lo: 70, hi: 130 },
  { key: 'npu', label: 'NPU AI Relay', unit: 's', higher: false, lo: 20, hi: 45 },
  { key: 'gpu', label: 'GPU Visual Performance', unit: 'fps', higher: true, lo: 25, hi: 90 },
  { key: 'fg', label: 'Foreground Productivity', unit: 'ms lag', higher: false, lo: 8, hi: 30 },
  { key: 'all', label: 'Overall Mission', unit: 'pts', higher: true, lo: 60, hi: 100 },
]

const hash = (str: string) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return ((h >>> 0) % 1000) / 1000
}

type Cell = { value: number | null; badge?: TagKind; n?: number; date?: string; model: string }

export function cellFor(l: Laptop, m: Metric, s: ArenaState, isCurrent: boolean): Cell {
  if (isCurrent && m.key === 'fg' && s.typing && s.typing.lagMs > 0) {
    return { value: s.typing.lagMs, badge: 'LIVE SESSION', n: s.typing.chars, date: 'this session', model: laptopName(l) }
  }
  if (!s.showSample) return { value: null, model: laptopName(l) }
  const r = hash(l.id + m.key)
  return {
    value: Math.round((m.lo + r * (m.hi - m.lo)) * 10) / 10,
    badge: 'SAMPLE DATA',
    n: 5 + Math.floor(hash(m.key + l.id) * 10),
    date: 'sample, not dated',
    model: laptopName(l),
  }
}

export function CellView({ c, m }: { c: Cell; m: Metric }) {
  if (c.value === null) {
    return <p className="text-[11px] text-phosphor/70">Not enough comparable data yet.</p>
  }
  return (
    <div className="space-y-0.5">
      <p className="text-sm font-semibold text-white">
        {c.value} <span className="text-[10px] font-normal text-phosphor/70">{m.unit}</span>
      </p>
      <p className="text-[10px] text-phosphor/70">
        {m.higher ? 'higher is better' : 'lower is better'} · n={c.n} · {c.date}
      </p>
      <p className="text-[10px] text-phosphor/70">{c.model}</p>
      {c.badge && <Tag kind={c.badge} />}
    </div>
  )
}

export function VerifyChip({ l }: { l: Laptop }) {
  return l.series === 3 ? (
    <span className="rounded-sm border border-amber/70 px-1 py-0.5 text-[9px] text-amber">Verify exact configuration</span>
  ) : null
}

export function DevicePicker({ s, d, onChange }: { s: ArenaState; d: Dispatch<Action>; onChange?: () => void }) {
  const brandModels = CATALOGUE.filter((l) => l.brand === s.device.brand)
  return (
    <div className="mb-3 grid gap-2 md:grid-cols-2">
      <label className="text-xs">
        Current device brand
        <select
          value={s.device.brand}
          onChange={(e) => {
            const brand = e.target.value as (typeof BRANDS)[number]
            d({ type: 'patch', patch: { device: { brand, id: CATALOGUE.find((l) => l.brand === brand)!.id } } })
            onChange?.()
          }}
          className="mt-1 block min-h-11 w-full rounded-md border border-cyan/40 bg-navy px-2 text-sm text-white"
        >
          {BRANDS.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </label>
      <label className="text-xs">
        Current device model (simulates local runner identification)
        <select
          value={s.device.id}
          onChange={(e) => {
            d({ type: 'patch', patch: { device: { brand: s.device.brand, id: e.target.value } } })
            onChange?.()
          }}
          className="mt-1 block min-h-11 w-full rounded-md border border-cyan/40 bg-navy px-2 text-sm text-white"
        >
          {brandModels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.model} · {l.cpu}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

export function ComparisonWindow({ s, d }: { s: ArenaState; d: Dispatch<Action> }) {
  const current = laptopById(s.device.id)
  const sameBrand = useMemo(() => CATALOGUE.filter((l) => l.brand === s.device.brand && l.id !== s.device.id), [s.device])
  const [pickId, setPickId] = useState<string | null>(null)
  const compared = sameBrand.find((l) => l.id === pickId) ?? sameBrand[0]

  return (
    <div>
      <Title sub="Same-brand laptops only, across Core Ultra 5, 7 and 9, Series 2 and 3.">PERFORMANCE COMPARISON</Title>
      <DevicePicker s={s} d={d} onChange={() => setPickId(null)} />
      <p className="mb-2 text-[11px] text-phosphor/80">Brand matching is a filter, not proof that all models behave alike.</p>

      <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Choose a same-brand laptop to compare">
        {sameBrand.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={compared?.id === l.id}
            onClick={() => setPickId(l.id)}
            className={`min-h-9 rounded-md border px-2 text-[11px] ${compared?.id === l.id ? 'border-amber bg-amber/20 text-white' : 'border-cyan/30 text-phosphor'}`}
          >
            {l.model} · U{l.tier} S{l.series}
          </button>
        ))}
      </div>

      <label className="mb-3 flex min-h-11 items-center gap-2 text-xs">
        <input type="checkbox" checked={s.showSample} onChange={(e) => d({ type: 'patch', patch: { showSample: e.target.checked } })} className="size-5 accent-amber" />
        Show SAMPLE data (illustrative values, clearly badged)
      </label>

      <div className="overflow-x-auto rounded-md border border-cyan/25 scroll-thin">
        <table className="w-full min-w-[560px] text-left">
          <caption className="sr-only">Comparison of the current device and a same-brand laptop</caption>
          <thead className="bg-navy-2 font-pixel text-[7px] text-cyan">
            <tr>
              <th className="p-2">METRIC</th>
              <th className="p-2">CURRENT: {current.model}</th>
              <th className="p-2">COMPARED: {compared?.model}</th>
              <th className="p-2">DIFFERENCE (vs current)</th>
            </tr>
          </thead>
          <tbody>
            {METRICS.map((m) => {
              const a = cellFor(current, m, s, true)
              const b = compared ? cellFor(compared, m, s, false) : { value: null, model: '' }
              const diff = a.value !== null && b.value !== null && a.value !== 0 ? ((b.value - a.value) / a.value) * 100 : null
              const good = diff !== null && (m.higher ? diff > 0 : diff < 0)
              return (
                <tr key={m.key} className="border-t border-cyan/10 align-top">
                  <th scope="row" className="p-2 text-xs font-semibold text-white">
                    {m.label}
                  </th>
                  <td className="p-2">
                    <CellView c={a} m={m} />
                  </td>
                  <td className="p-2">
                    <CellView c={b} m={m} />
                  </td>
                  <td className="p-2 text-[11px]">
                    {diff === null ? (
                      <span className="text-phosphor/70">n/a</span>
                    ) : (
                      <span className={good ? 'text-emerald-300' : 'text-rose-300'}>
                        {diff > 0 ? '+' : ''}
                        {diff.toFixed(1)}% vs current ({m.higher ? 'higher is better' : 'lower is better'})
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-phosphor/80">One physical laptop played this game. Other results are historical, not live.</p>
      {s.showSample && <p className="mt-1 text-[11px] text-amber">Sample values include rounds where the higher tier is not faster: tier names do not decide the winner.</p>}
      <p className="mt-2 text-[11px] text-phosphor/70">
        Prices are snapshots, not live quotes or inventory. {current.model}: {inr(current.price)}
        {compared ? ` · ${compared.model}: ${inr(compared.price)}` : ''} <VerifyChip l={compared ?? current} />
      </p>
    </div>
  )
}
