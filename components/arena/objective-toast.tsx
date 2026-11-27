'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useStory } from './story-provider'

export function ObjectiveToast() {
  const { toasts, stage, reduce } = useStory()
  const clearReceipt = stage === 4
  return (
    <div
      className={`pointer-events-none absolute right-2 z-30 flex w-48 flex-col gap-1.5 ${clearReceipt ? 'bottom-[52px]' : 'top-14'}`}
      role="status"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 48, skewX: -10, filter: 'blur(3px)' }}
            animate={reduce ? { opacity: 1 } : { opacity: [0, 1, 0.4, 1], x: 0, skewX: [-10, 4, -2, 0], filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: 24, transition: { duration: 0.2 } }}
            transition={{ duration: 0.35 }}
            className="relative overflow-hidden rounded-sm border border-cyan/30 bg-[#03101f]/85 px-2.5 py-1.5 backdrop-blur-sm"
          >
            {['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2', 'bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-b-2 border-r-2'].map((c) => (
              <span key={c} className={`absolute size-2 border-cyan ${c}`} aria-hidden="true" />
            ))}
            {!reduce && <span className="story-toast-scan absolute inset-x-0 h-px bg-cyan/70" aria-hidden="true" />}
            <div className="flex items-start gap-2">
              <span
                className={`relative mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[3px] border ${t.done ? 'border-emerald-300 bg-emerald-300/20' : 'border-cyan/70'}`}
                aria-hidden="true"
              >
                {t.done && (
                  <>
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>
                      <Check className="size-3 text-emerald-300" strokeWidth={3} />
                    </motion.span>
                    {!reduce && <motion.span className="absolute inset-0 rounded-[3px] border border-emerald-300" initial={{ scale: 1, opacity: 0.9 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 0.6 }} />}
                  </>
                )}
              </span>
              <div className="min-w-0">
                <p className="font-pixel text-[6px] tracking-wider text-cyan">{t.done ? 'OBJECTIVE COMPLETE' : 'OBJECTIVE'}</p>
                <p className="text-[11px] leading-tight text-white">{t.text}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
