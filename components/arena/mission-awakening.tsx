'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ZONE_INFO, type Zone } from './data'
import { MissionShell, type MissionCtx, type ShellProps } from './mission-shell'
import { MISSION_BY_ID, TUNING } from './missions.config'

const T = TUNING.awakening
const ZONES: Zone[] = ['cpu', 'gpu', 'npu']
const SOCKET_POS: Record<Zone, string> = {
  cpu: 'left-0 top-1/2 -translate-y-1/2',
  gpu: 'right-0 top-1/2 -translate-y-1/2',
  npu: 'bottom-0 left-1/2 -translate-x-1/2',
}
const R = 62
const C = 2 * Math.PI * R

export function MissionAwakening(p: ShellProps) {
  return (
    <MissionShell cfg={MISSION_BY_ID.awakening} {...p}>
      {(ctx) => <Play ctx={ctx} />}
    </MissionShell>
  )
}

function Play({ ctx }: { ctx: MissionCtx }) {
  const [stage, setStage] = useState(0)
  const [sub, setSub] = useState<'charge' | 'node'>('charge')
  const [charge, setCharge] = useState(0)
  const [holding, setHolding] = useState(false)
  const [placed, setPlaced] = useState<Zone[]>([])
  const [selected, setSelected] = useState(false)
  const [sparks, setSparks] = useState(0)
  const live = useRef({ charge: 0, locked: 0, placed: 0 })
  const sockets = useRef<Partial<Record<Zone, HTMLDivElement | null>>>({})
  const st = T.stages[Math.min(stage, 2)]
  const zone = ZONES[stage]

  useEffect(() => {
    ctx.setPower(30)
    ctx.audio.sweep(60, 120, 600, 'sine')
  }, [ctx])

  ctx.onTimeUp.current = () => {
    const { locked, placed: n } = live.current
    ctx.finish({
      result: locked >= 2 ? 'partial' : 'failed',
      bonus: n * 20,
      recap: [
        `You locked ${locked} of 3 charge stages and installed ${n} of 3 engines.`,
        'Each engine woke up only when its own role was placed.',
        'CPU, GPU and NPU each have a role; all three wake together.',
      ],
    })
  }

  const release = useCallback(() => {
    setHolding(false)
    ctx.audio.hum(null)
    const c = live.current.charge
    if (c < 8) {
      live.current.charge = 0
      setCharge(0)
      return
    }
    const cfg = T.stages[Math.min(live.current.locked, 2)]
    const off = Math.abs(c - cfg.center)
    if (off <= cfg.width / 2) {
      const precision = 1 - off / (cfg.width / 2)
      ctx.add(T.lockPts + Math.round(T.precisionPts * precision), null, `LOCK +${T.lockPts + Math.round(T.precisionPts * precision)}`)
      ctx.audio.chord([523, 659, 784], 380)
      live.current.locked += 1
      ctx.objective(`stage${live.current.locked}`)
      ctx.setPower(30 + live.current.locked * 20)
      setSub('node')
      setSelected(false)
    } else {
      ctx.miss('SPARKS')
      ctx.audio.noise(160, { freq: 3000 })
      setSparks((n) => n + 1)
      ctx.setPower((v) => v - 3)
    }
    live.current.charge = 0
    setCharge(0)
  }, [ctx])

  const releaseRef = useRef(release)
  releaseRef.current = release

  const press = useCallback(() => {
    if (sub !== 'charge' || holding) return
    setHolding(true)
  }, [sub, holding])

  useEffect(() => {
    if (!holding) return
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cfg = T.stages[Math.min(live.current.locked, 2)]
      live.current.charge = Math.min(100, live.current.charge + cfg.rate * dt)
      setCharge(live.current.charge)
      ctx.audio.hum(90 + live.current.charge * 3.4)
      if (live.current.charge >= 100) {
        releaseRef.current()
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [holding, ctx])

  const place = useCallback(
    (z: Zone) => {
      const want = ZONES[live.current.placed]
      if (z !== want) {
        ctx.miss('WRONG SOCKET')
        return false
      }
      live.current.placed += 1
      const n = live.current.placed
      setPlaced((l) => [...l, z])
      ctx.add(T.nodePts, null, `${ZONE_INFO[z].name} ONLINE`)
      ctx.zone(z)
      ctx.audio.tone(660 + n * 120, 160, { type: 'triangle', vol: 0.06 })
      ctx.setPower(30 + live.current.locked * 20 + n * 6)
      setTimeout(() => ctx.zone(null), 900)
      setSelected(false)
      if (n >= 3) {
        ctx.objective('nodes')
        ctx.audio.chord([110, 165, 220, 330], 1400, 0.05)
        ctx.finish({
          result: 'success',
          bonus: Math.round(ctx.getTimeLeft() * T.speedPtsPerSec),
          perfect: ctx.stats().misses <= 1,
          recap: [
            `The core charged in 3 stages, each with a narrower window (${sparks} spark${sparks === 1 ? '' : 's'} on the way).`,
            'CPU, then GPU, then NPU lit up, each labelled with its own role.',
            'The arena lights came on in sequence as every engine joined in.',
          ],
        })
      } else {
        setStage((s) => s + 1)
        setSub('charge')
      }
      return true
    },
    [ctx, sparks],
  )

  const dropAt = (x: number, y: number) => {
    for (const z of ZONES) {
      const b = sockets.current[z]?.getBoundingClientRect()
      if (b && x >= b.left - 18 && x <= b.right + 18 && y >= b.top - 18 && y <= b.bottom + 18) return place(z)
    }
    return false
  }

  const sweetStart = (st.center - st.width / 2) / 100
  const sweetLen = st.width / 100
  const inSweet = Math.abs(charge - st.center) <= st.width / 2

  return (
    <div className="relative mx-auto flex h-full max-h-[330px] w-full max-w-[420px] items-center justify-center">
      <div className="relative size-[250px]">
        {ZONES.map((z) => {
          const on = placed.includes(z)
          const active = sub === 'node' && z === zone
          return (
            <button
              key={z}
              type="button"
              ref={(el) => {
                sockets.current[z] = el as unknown as HTMLDivElement | null
              }}
              onClick={() => selected && sub === 'node' && place(z)}
              aria-label={`${ZONE_INFO[z].name} socket, ${ZONE_INFO[z].role}`}
              className={`absolute flex size-16 flex-col items-center justify-center rounded-full border-2 text-center ${SOCKET_POS[z]} ${active ? 'animate-pulse' : ''}`}
              style={{
                borderColor: ZONE_INFO[z].color,
                borderStyle: on ? 'solid' : 'dashed',
                background: on ? `${ZONE_INFO[z].color}55` : 'rgba(5,11,26,0.7)',
                boxShadow: on ? `0 0 18px ${ZONE_INFO[z].color}` : undefined,
              }}
            >
              <span className="font-pixel text-[8px] text-white">{ZONE_INFO[z].name}</span>
              <span className="text-[7px] leading-tight text-phosphor/80">{ZONE_INFO[z].role.split(' ').slice(0, 2).join(' ')}</span>
            </button>
          )
        })}

        <button
          type="button"
          disabled={sub !== 'charge'}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            press()
          }}
          onPointerUp={() => holding && release()}
          onPointerCancel={() => holding && release()}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
              e.preventDefault()
              press()
            }
          }}
          onKeyUp={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && holding) release()
          }}
          aria-label={`Energy core. Stage ${Math.min(stage + 1, 3)} of 3. Hold, then release inside the green window.`}
          className="absolute left-1/2 top-1/2 size-[150px] -translate-x-1/2 -translate-y-1/2 touch-none rounded-full focus-visible:outline-2 focus-visible:outline-amber disabled:opacity-80"
        >
          <svg viewBox="0 0 150 150" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
            <circle cx="75" cy="75" r={R} fill="none" stroke="#12304a" strokeWidth="9" />
            <circle
              cx="75"
              cy="75"
              r={R}
              fill="none"
              stroke="#4ade80"
              strokeWidth="9"
              strokeOpacity={sub === 'charge' ? 0.55 : 0.15}
              strokeDasharray={`${sweetLen * C} ${C}`}
              strokeDashoffset={-sweetStart * C}
            />
            <circle
              cx="75"
              cy="75"
              r={R}
              fill="none"
              stroke={inSweet && holding ? '#ffffff' : '#00c7fd'}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${(charge / 100) * C} ${C}`}
            />
          </svg>
          <motion.span
            className="absolute left-1/2 top-1/2 size-[96px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background: `radial-gradient(circle at 35% 30%, #fff, #00c7fd ${40 + ctx.power / 3}%, #04305a)`,
              boxShadow: `0 0 ${12 + ctx.power}px #00c7fd`,
            }}
            animate={ctx.reduce || sub !== 'charge' ? { scale: 1 } : { scale: [1, 1.07, 0.95, 1] }}
            transition={{ duration: st.wobble, repeat: Infinity }}
          />
          <span className="absolute inset-0 flex items-center justify-center font-pixel text-[9px] text-navy">
            {sub === 'charge' ? (holding ? `${Math.round(charge)}%` : 'HOLD') : 'LOCKED'}
          </span>
        </button>

        {sub === 'node' && (
          <motion.button
            key={zone}
            type="button"
            drag
            dragSnapToOrigin
            dragMomentum={false}
            whileDrag={{ scale: 1.15 }}
            onTap={() => setSelected((v) => !v)}
            onDragEnd={(e, info) => {
              if (!dropAt(info.point.x - window.scrollX, info.point.y - window.scrollY)) setSelected(false)
            }}
            animate={ctx.reduce || selected ? {} : { y: [0, -6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            aria-label={`${ZONE_INFO[zone].name} power node. Drag to its socket, or press then choose the socket.`}
            aria-pressed={selected}
            className="absolute right-2 top-2 z-20 flex size-14 touch-none flex-col items-center justify-center rounded-lg border-2 font-pixel text-[8px] text-white"
            style={{ borderColor: ZONE_INFO[zone].color, background: `${ZONE_INFO[zone].color}66`, outline: selected ? '2px solid #ffb000' : undefined }}
          >
            {ZONE_INFO[zone].name}
            <span className="text-[6px]">NODE</span>
          </motion.button>
        )}
      </div>
      <p className="absolute bottom-1 left-2 right-2 text-center text-[10px] text-phosphor/80" aria-live="polite">
        {sub === 'charge'
          ? `Stage ${stage + 1}: hold the core, release inside the green window.`
          : `Install the ${ZONE_INFO[zone].name}: ${ZONE_INFO[zone].role}. Drag, or tap the node then its socket.`}{' '}
        <span className="text-amber">ILLUSTRATIVE MODEL</span>
      </p>
    </div>
  )
}
