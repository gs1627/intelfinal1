'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Tag } from './bits'
import { HoloGuide } from './holo-guide'
import { OBJECTIVES, STAGES } from './story.config'
import { useStory } from './story-provider'

export function useTypewriter(text: string, active: boolean, instant: boolean) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!active) return
    if (instant) {
      setN(text.length)
      return
    }
    setN(0)
    let i = 0
    const id = setInterval(() => {
      i += 1
      setN(i)
      if (i >= text.length) clearInterval(id)
    }, 22)
    return () => clearInterval(id)
  }, [text, active, instant])
  return active ? text.slice(0, n) : ''
}

/** Non-blocking: pointer-events are off except the small caption card, which skips on tap. */
export function BriefingOverlay({ desk3D }: { desk3D: boolean }) {
  const { brief, mode, reduce, skipBrief, stage } = useStory()
  const centered = !!brief && mode === 'on' && !brief.keepClear
  const typed = useTypewriter(brief?.text ?? '', centered, reduce)
  const objectiveId = stage === null || !brief ? undefined : STAGES[stage].objective
  const objective = objectiveId ? OBJECTIVES[objectiveId]?.text : undefined

  return (
    <AnimatePresence>
      {centered && brief && (
        <motion.div
          key={brief.id}
          className="pointer-events-none absolute inset-x-0 bottom-11 top-0 z-30 flex flex-col items-center justify-center gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <motion.div
            className={desk3D ? 'md:hidden' : ''}
            initial={{ x: -170, y: 130, scale: 0.35, opacity: 0 }}
            animate={{ x: 0, y: 0, scale: 1, opacity: 0.92 }}
            exit={{ x: -170, y: 130, scale: 0.35, opacity: 0, transition: { duration: 0.25 } }}
            transition={{ type: 'spring', stiffness: 160, damping: 18 }}
          >
            <HoloGuide mood={brief.mood} speaking size={104} />
          </motion.div>
          <button
            type="button"
            onClick={skipBrief}
            className="pointer-events-auto max-w-[88%] rounded-md border border-cyan/50 bg-[#03101f]/80 px-3 py-2 text-center backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-amber"
            aria-label={`VEGA says: ${brief.text}. Tap to skip.`}
          >
            <span className="block text-sm text-white">
              {typed}
              <span className="animate-pulse">_</span>
            </span>
            {objective && <span className="mt-1 block font-pixel text-[7px] text-amber">OBJECTIVE · {objective}</span>}
            <span className="mt-1 block font-pixel text-[6px] text-phosphor/60">TAP OR SPACE TO SKIP</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function HonestBadge() {
  const { brief } = useStory()
  if (!brief?.honest) return null
  return <Tag kind="HONEST RESULT" />
}
