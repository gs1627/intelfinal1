'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { useStory } from './story-provider'

const STREAKS = Array.from({ length: 18 }, (_, i) => i * 20)

/** Always pointer-events-none and <= 0.8 s, so it can never block input. */
export function Transition() {
  const { transition, mode } = useStory()
  if (mode !== 'on') return null
  return (
    <AnimatePresence>
      {transition && (
        <motion.div
          key={transition.n}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
        >
          {transition.variant === 'fade' && (
            <motion.div className="absolute inset-0 bg-[#03101f]" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.15 }} />
          )}

          {transition.variant === 'sweep' && (
            <>
              <motion.div
                className="absolute inset-y-0 w-10 -translate-x-1/2"
                style={{ background: 'linear-gradient(90deg,transparent,#7fe8ff,#fff,#7fe8ff,transparent)', boxShadow: '0 0 40px 14px rgba(0,199,253,0.6)' }}
                initial={{ left: '-6%' }}
                animate={{ left: '106%' }}
                transition={{ duration: 0.6, ease: 'easeInOut' }}
              />
              <motion.div className="absolute inset-0 bg-cyan/20" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.6, 0] }} transition={{ duration: 0.6 }} />
            </>
          )}

          {transition.variant === 'tunnel' && (
            <>
              <motion.div className="absolute inset-0 bg-[#03101f]" initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />
              {STREAKS.map((deg, i) => (
                <div key={deg} className="absolute left-1/2 top-1/2 h-0 w-0" style={{ transform: `rotate(${deg}deg)` }}>
                  <motion.span
                    className="absolute block h-px w-24 origin-left"
                    style={{ background: 'linear-gradient(90deg,transparent,#8bf0ff,#fff)' }}
                    initial={{ x: 260, opacity: 0 }}
                    animate={{ x: 12, opacity: [0, 1, 0], scaleX: [1, 1.4, 0.2] }}
                    transition={{ duration: 0.65, delay: (i % 6) * 0.03, ease: 'easeIn' }}
                  />
                </div>
              ))}
            </>
          )}

          {transition.variant === 'glitch' && (
            <>
              <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 0.5 }} animate={{ opacity: 0 }} transition={{ duration: 0.12 }} />
              <motion.div className="absolute inset-0 bg-red-500/35 mix-blend-screen" animate={{ x: [0, -10, 7, -4, 0], opacity: [0, 0.9, 0.5, 0.8, 0] }} transition={{ duration: 0.55 }} />
              <motion.div className="absolute inset-0 bg-cyan/35 mix-blend-screen" animate={{ x: [0, 10, -7, 4, 0], opacity: [0, 0.9, 0.5, 0.8, 0] }} transition={{ duration: 0.55 }} />
              <motion.div
                className="absolute left-0 h-7 w-full bg-white/25"
                initial={{ top: '25%' }}
                animate={{ top: ['25%', '48%', '71%', '40%'], x: [-40, 50, -20, 0] }}
                transition={{ duration: 0.5 }}
              />
            </>
          )}

          {transition.variant !== 'fade' && (
            <motion.p
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-pixel text-[8px] tracking-widest text-white md:text-[10px]"
              style={{ textShadow: '0 0 10px #00c7fd' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.7, times: [0, 0.2, 0.7, 1] }}
            >
              {transition.code}
            </motion.p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
