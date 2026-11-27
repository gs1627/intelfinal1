'use client'

import { Component, useEffect, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { ZONE_INFO, type Zone } from './data'

const DeskScene = dynamic(() => import('./desk-scene'), { ssr: false })

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

function lowPowerDevice() {
  const nav = navigator as Navigator & { deviceMemory?: number }
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    window.innerWidth < 768 ||
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) ||
    (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2)
  )
}

export type SceneMode = 'auto' | 'on' | 'off'

export function useSceneDecision(mode: SceneMode) {
  const [state, setState] = useState<{ ready: boolean; webgl: boolean; low: boolean }>({ ready: false, webgl: false, low: false })
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setState({ ready: true, webgl: webglAvailable(), low: lowPowerDevice() })
  }, [])
  const use3D = state.ready && state.webgl && !failed && (mode === 'on' || (mode === 'auto' && !state.low))
  return { use3D, ready: state.ready, webgl: state.webgl, low: state.low, markFailed: () => setFailed(true) }
}

function StaticDesk({ hover, onHover, laptopOpen, screenColor }: Pick<Props, 'hover' | 'onHover' | 'laptopOpen' | 'screenColor'>) {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-x-0 bottom-0 h-1/2"
        style={{
          background: 'linear-gradient(to top, #071127, transparent)',
          backgroundImage:
            'linear-gradient(rgba(0,104,181,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(0,104,181,0.35) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          transform: 'perspective(500px) rotateX(60deg)',
          transformOrigin: 'bottom',
        }}
      />
      <div className="absolute left-[2%] top-[18%] hidden w-36 flex-col items-center gap-1 md:flex">
        <div className="grid h-24 w-24 grid-cols-2 gap-1 rounded-md border border-cyan/60 bg-cyan/10 p-2">
          {(['cpu', 'gpu', 'npu'] as Zone[]).map((z) => (
            <button
              key={z}
              type="button"
              onMouseEnter={() => onHover(z)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(z)}
              onBlur={() => onHover(null)}
              className="pointer-events-auto rounded-sm font-pixel text-[7px] text-white transition-all"
              style={{
                background: ZONE_INFO[z].color,
                opacity: hover === z ? 1 : 0.55,
                boxShadow: hover === z ? `0 0 16px ${ZONE_INFO[z].color}` : 'none',
                gridColumn: z === 'cpu' ? '1' : '2',
                gridRow: z === 'cpu' ? '1 / span 2' : undefined,
              }}
            >
              {ZONE_INFO[z].name}
            </button>
          ))}
        </div>
        <p className="text-center font-pixel text-[7px] text-amber">ILLUSTRATIVE MODEL</p>
        <p className="max-w-[140px] text-center text-[10px] text-phosphor/80">
          {hover ? ZONE_INFO[hover].role : 'Hover a zone'}
        </p>
      </div>
      <div className="absolute right-[2%] top-[34%] hidden w-36 flex-col items-center gap-1 md:flex">
        <div className="relative h-20 w-28" style={{ perspective: 300 }}>
          <div
            className="absolute inset-x-1 bottom-6 top-0 origin-bottom rounded-sm border border-slate-500 transition-all duration-700"
            style={{
              background: laptopOpen ? screenColor : '#02060f',
              opacity: laptopOpen ? 0.85 : 0.5,
              transform: laptopOpen ? 'rotateX(-8deg)' : 'rotateX(80deg) scaleY(0.6)',
            }}
          />
          <div className="absolute inset-x-0 bottom-3 h-3 rounded-sm bg-slate-600" />
        </div>
        <p className="text-center font-pixel text-[7px] text-amber">ILLUSTRATIVE MODEL</p>
        <p className="text-center text-[10px] text-phosphor/80">{laptopOpen ? 'Disc loaded: lid open' : 'Insert a disc to open'}</p>
      </div>
    </div>
  )
}

type Props = {
  mode: SceneMode
  hover: Zone | null
  onHover: (z: Zone | null) => void
  laptopOpen: boolean
  screenColor: string
  decision: ReturnType<typeof useSceneDecision>
}

export function DeskBackdrop({ hover, onHover, laptopOpen, screenColor, decision }: Props) {
  return (
    <div className="absolute inset-0 bg-gradient-to-b from-navy via-navy-2 to-navy">
      {decision.use3D ? (
        <>
        <SceneBoundary onError={decision.markFailed}>
          <DeskScene
            hover={hover}
            onHover={onHover}
            laptopOpen={laptopOpen}
            screenColor={screenColor}
            onLowPerf={decision.markFailed}
            onFail={decision.markFailed}
          />
        </SceneBoundary>
        <div className="pointer-events-none absolute left-[1%] top-[38%] hidden w-32 flex-col items-center gap-1 md:flex">
          <p className="text-center font-pixel text-[7px] tracking-wider text-amber">ILLUSTRATIVE MODEL</p>
          <p className="text-center text-[10px] leading-tight text-phosphor/80">
            {hover ? `${ZONE_INFO[hover].name}: ${ZONE_INFO[hover].role}` : 'Hover a zone: CPU, GPU, NPU'}
          </p>
        </div>
        <div className="pointer-events-none absolute bottom-[25%] right-[1%] hidden w-28 flex-col items-center gap-1 md:flex">
          <p className="text-center font-pixel text-[7px] tracking-wider text-amber">ILLUSTRATIVE MODEL</p>
          <p className="text-center text-[10px] text-phosphor/80">{laptopOpen ? 'Disc loaded: lid open' : 'Insert a disc to open'}</p>
        </div>
        </>
      ) : (
        <StaticDesk hover={hover} onHover={onHover} laptopOpen={laptopOpen} screenColor={screenColor} />
      )}
    </div>
  )
}
