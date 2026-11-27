'use client'

import { useCallback, useEffect, useState, type Dispatch } from 'react'
import { PBtn, Title } from './bits'
import { PersonaStage } from './arena-flow'
import { CHAPTERS, RECAP } from './campaign.config'
import { ChapterBackdrop, ChapterComplete, ChapterSelect, Hud, LaptopConfig, LaptopPopup, ReactorFinale, TitleCard, VegaBrief, fill } from './campaign-parts'
import { GpuRender, NpuExplainer } from './campaign-interludes'
import { CampaignResults } from './campaign-results'
import type { Campaign } from './campaign-state'
import { DevicePicker } from './comparison'
import { PERSONAS, laptopById, type View } from './data'
import { MissionAwakening } from './mission-awakening'
import { MissionBlackout } from './mission-blackout'
import { MissionMayhem } from './mission-mayhem'
import { MissionNeural } from './mission-neural'
import type { ShellProps } from './mission-shell'
import { MissionShowdown } from './mission-showdown'
import { MISSIONS, type MissionId } from './missions.config'
import { useStory } from './story-provider'
import type { Action, ArenaState } from './state'

type Props = { c: Campaign; s: ArenaState; d: Dispatch<Action>; go: (v: View) => void; onExtras: () => void }

export function CampaignShell({ c, s, d, go, onExtras }: Props) {
  const story = useStory()
  const { setCampaign, narrate } = story
  const [popup, setPopup] = useState(false)
  const [select, setSelect] = useState(false)
  const laptop = laptopById(s.device.id)
  const persona = PERSONAS.find((p) => p.id === s.persona)!
  const ch = CHAPTERS[c.chapter]
  const inChapter = c.phase === 'chapter'
  const to = c.d

  useEffect(() => {
    if (inChapter) setCampaign({ level: ch.level, mood: ch.mood })
    else if (c.phase === 'results') setCampaign({ level: 3, mood: 'triumphant', glow: true })
    else setCampaign(null)
  }, [inChapter, ch.level, ch.mood, c.phase, setCampaign])
  useEffect(() => () => setCampaign(null), [setCampaign])

  useEffect(() => {
    if (!inChapter) return
    if (c.step === 'brief') narrate(fill(ch.brief[0], persona.name, laptop.model), ch.mood)
    if (c.step === 'complete') narrate(ch.clear, 'triumphant')
  }, [inChapter, c.step, c.run, ch, persona.name, laptop.model, narrate])

  const step = (st: typeof c.step) => to({ type: 'to', patch: { step: st } })
  const afterTitle = useCallback(() => to({ type: 'to', patch: { step: 'brief' } }), [to])

  const res = c.results[ch.id]
  const finishChapter = () => {
    if (c.chapter < CHAPTERS.length - 1) {
      to({ type: 'start', chapter: c.chapter + 1 })
    } else to({ type: 'to', patch: { phase: res?.result === 'success' ? 'finale' : 'results' } })
  }

  const shell: ShellProps = {
    soundOn: s.sound,
    onZone: (z) => d({ type: 'patch', patch: { hover: z } }),
    onResult: (r) => to({ type: 'result', r }),
    onBack: () => setSelect(true),
    onNext: () => {
      if ((c.results[ch.id]?.stars ?? 0) < 1) return narrate('Earn at least one star to continue. Try again, operator.', 'alert')
      step(ch.post ? 'post' : 'complete')
    },
    nextLabel: ch.post ? 'CONTINUE' : 'CHAPTER SUMMARY',
    autoStart: true,
  }

  const mission = () => {
    const key = `${ch.id}-${c.run}`
    switch (ch.id) {
      case 'awakening':
        return <MissionAwakening key={key} {...shell} />
      case 'mayhem':
        return <MissionMayhem key={key} {...shell} />
      case 'blackout':
        return <MissionBlackout key={key} {...shell} />
      case 'neural':
        return <MissionNeural key={key} {...shell} />
      case 'showdown': {
        const stars = (id: MissionId) => c.starsById[id] ?? 0
        return <MissionShowdown key={key} {...shell} stars={{ awakening: stars('awakening'), mayhem: stars('mayhem'), blackout: stars('blackout'), neural: stars('neural') }} />
      }
    }
  }

  const body = () => {
    if (c.step === 'title') return <TitleCard ch={ch} onDone={afterTitle} />
    if (c.step === 'brief') {
      const objective = MISSIONS.find((m) => m.id === ch.id)!.objective
      return <VegaBrief key={c.run} ch={ch} lines={ch.brief.map((l) => fill(l, persona.name, laptop.model))} objective={objective} onDone={() => step(ch.pre ? 'pre' : 'mission')} />
    }
    if (c.step === 'pre') return <NpuExplainer onDone={() => step('mission')} />
    if (c.step === 'mission') return mission()
    if (c.step === 'post') return <GpuRender onDone={() => step('complete')} onBonus={(xp) => to({ type: 'bonus', id: ch.id, xp })} />
    if (!res) return null
    return (
      <ChapterComplete
        ch={ch}
        res={res}
        bonus={c.bonus[ch.id] ?? 0}
        total={c.xp}
        badgeEarned={res.stars > 0}
        last={c.chapter === CHAPTERS.length - 1}
        onContinue={finishChapter}
      />
    )
  }

  const overlays = (
    <>
      {popup && <LaptopPopup l={laptop} onClose={() => setPopup(false)} />}
      {select && (
        <ChapterSelect
          c={c}
          onClose={() => setSelect(false)}
          onPlay={(i) => {
            setSelect(false)
            to({ type: 'start', chapter: i })
          }}
          onRestart={() => {
            setSelect(false)
            to({ type: 'reset' })
          }}
        />
      )}
    </>
  )

  if (c.phase === 'persona')
    return (
      <div className="relative">
        <p className="mb-1 font-pixel text-[8px] text-cyan">STORY MODE // STEP 1 OF 2</p>
        <PersonaStage s={s} d={d} onNext={() => to({ type: 'to', patch: { phase: 'laptop' } })} cta="NEXT: CHOOSE YOUR LAPTOP" />
        <div className="mt-2 flex flex-wrap gap-2">
          <PBtn variant="ghost" onClick={onExtras}>
            OPEN EXTRAS
          </PBtn>
        </div>
      </div>
    )

  if (c.phase === 'laptop')
    return (
      <div className="relative">
        <p className="mb-1 font-pixel text-[8px] text-cyan">STORY MODE // STEP 2 OF 2</p>
        <Title sub="Pick the laptop you use today. This is your choice, not detected from your device.">YOUR LAPTOP</Title>
        <DevicePicker s={s} d={d} />
        <div className="rounded-lg border border-cyan/30 bg-navy-2/60 p-2">
          <LaptopConfig l={laptop} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <PBtn variant="ghost" onClick={() => to({ type: 'to', patch: { phase: 'persona' } })}>
            BACK
          </PBtn>
          <PBtn onClick={() => to({ type: 'start', chapter: 0 })}>BEGIN CHAPTER 1</PBtn>
        </div>
      </div>
    )

  if (c.phase === 'finale') return <ReactorFinale onDone={() => to({ type: 'to', patch: { phase: 'results' } })} />

  if (c.phase === 'results')
    return (
      <div className="relative">
        <CampaignResults
          c={c}
          laptop={laptop}
          persona={persona.name}
          recap={CHAPTERS.map((x) => RECAP[x.id](c.starsById[x.id] ?? 0))}
          onProof={() => go('proof')}
          onCompare={() => go('compare')}
          onChapters={() => setSelect(true)}
          onExtras={onExtras}
        />
        {overlays}
      </div>
    )

  return (
    <div className="relative -m-3 flex h-[calc(100%+1.5rem)] flex-col md:-m-4 md:h-[calc(100%+2rem)]">
      <Hud c={c} ch={ch} persona={persona.name} laptop={laptop} onLaptop={() => setPopup(true)} onChapters={() => setSelect(true)} />
      <div className="min-h-0 flex-1">
        <ChapterBackdrop ch={ch} lit={c.step === 'complete' ? 1 : c.step === 'mission' ? 0.45 : 0.2}>
          <div className="h-full overflow-y-auto scroll-thin">{body()}</div>
        </ChapterBackdrop>
      </div>
      {overlays}
    </div>
  )
}
