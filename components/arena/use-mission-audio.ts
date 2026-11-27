'use client'

import { useEffect, useMemo, useRef } from 'react'

let shared: AudioContext | null = null
function context() {
  if (typeof window === 'undefined') return null
  try {
    shared ??= new AudioContext()
    if (shared.state === 'suspended') void shared.resume()
    return shared
  } catch {
    return null
  }
}

export type ToneOptions = { type?: OscillatorType; vol?: number; to?: number; delay?: number }

export type MissionAudio = {
  tone: (freq: number, ms?: number, o?: ToneOptions) => void
  noise: (ms?: number, o?: { vol?: number; freq?: number }) => void
  chord: (freqs: number[], ms?: number, vol?: number) => void
  sweep: (from: number, to: number, ms: number, type?: OscillatorType) => void
  hum: (freq: number | null) => void
  loop: (level: number | null) => void
  stopAll: () => void
}

/** Pure WebAudio synthesis. Nothing plays unless `enabled` is true. */
export function useMissionAudio(enabled: boolean): MissionAudio {
  const on = useRef(enabled)
  on.current = enabled
  const humNode = useRef<{ osc: OscillatorNode; gain: GainNode } | null>(null)
  const loopTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const loopLevel = useRef(0)

  const api = useMemo<MissionAudio>(() => {
    const tone: MissionAudio['tone'] = (freq, ms = 120, o = {}) => {
      const ac = on.current ? context() : null
      if (!ac) return
      const t0 = ac.currentTime + (o.delay ?? 0)
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.type = o.type ?? 'square'
      osc.frequency.setValueAtTime(freq, t0)
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + ms / 1000)
      gain.gain.setValueAtTime(o.vol ?? 0.05, t0)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000)
      osc.connect(gain)
      gain.connect(ac.destination)
      osc.start(t0)
      osc.stop(t0 + ms / 1000 + 0.02)
    }
    const noise: MissionAudio['noise'] = (ms = 120, o = {}) => {
      const ac = on.current ? context() : null
      if (!ac) return
      const len = Math.max(1, Math.floor((ac.sampleRate * ms) / 1000))
      const buf = ac.createBuffer(1, len, ac.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
      const src = ac.createBufferSource()
      const filter = ac.createBiquadFilter()
      const gain = ac.createGain()
      filter.type = 'bandpass'
      filter.frequency.value = o.freq ?? 1800
      gain.gain.value = o.vol ?? 0.06
      src.buffer = buf
      src.connect(filter)
      filter.connect(gain)
      gain.connect(ac.destination)
      src.start()
    }
    const hum: MissionAudio['hum'] = (freq) => {
      const ac = on.current ? context() : null
      if (!ac) return
      if (freq === null) {
        const h = humNode.current
        if (h) {
          h.gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05)
          h.osc.stop(ac.currentTime + 0.3)
          humNode.current = null
        }
        return
      }
      if (!humNode.current) {
        const osc = ac.createOscillator()
        const gain = ac.createGain()
        osc.type = 'sawtooth'
        gain.gain.value = 0.0001
        gain.gain.setTargetAtTime(0.035, ac.currentTime, 0.05)
        osc.connect(gain)
        gain.connect(ac.destination)
        osc.start()
        humNode.current = { osc, gain }
      }
      humNode.current.osc.frequency.setTargetAtTime(freq, ac.currentTime, 0.04)
    }
    const stopLoop = () => {
      if (loopTimer.current) clearInterval(loopTimer.current)
      loopTimer.current = null
    }
    return {
      tone,
      noise,
      hum,
      chord: (freqs, ms = 700, vol = 0.04) => freqs.forEach((f, i) => tone(f, ms, { type: 'triangle', vol, delay: i * 0.03 })),
      sweep: (from, to, ms, type = 'sawtooth') => tone(from, ms, { type, to, vol: 0.05 }),
      loop: (level) => {
        loopLevel.current = level ?? 0
        if (level === null) return stopLoop()
        if (loopTimer.current) return
        let step = 0
        loopTimer.current = setInterval(() => {
          const l = loopLevel.current
          const root = [55, 55, 65.4, 49][Math.floor(step / 4) % 4]
          if (step % 2 === 0) tone(root, 220, { type: 'sawtooth', vol: 0.03 })
          if (l >= 2 && step % 2 === 1) tone(root * 8, 110, { type: 'square', vol: 0.018 })
          if (l >= 3 && step % 4 === 2) tone(root * 12, 180, { type: 'triangle', vol: 0.02 })
          step += 1
        }, 240)
      },
      stopAll: () => {
        hum(null)
        stopLoop()
      },
    }
  }, [])

  useEffect(() => () => api.stopAll(), [api])
  useEffect(() => {
    if (!enabled) api.stopAll()
  }, [enabled, api])

  return api
}
