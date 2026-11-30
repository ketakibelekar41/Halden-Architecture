import { motion } from 'framer-motion'
import { VH } from '../lib/timing'
// One scroll chapter. Height comes from lib/timing.js so text and 3D stay aligned.
export default function StorySection({ index, align = 'left', eyebrow, title, big = false, children }) {
  const H = big ? 'h1' : 'h2'
  return (
    <section className={`flex items-center px-4 md:px-12 ${align === 'right' ? 'justify-end' : ''}`} style={{ height: `${VH[index]}vh` }} data-section={index}>
      <motion.div className="w-full max-w-[30rem] py-6 max-sm:bg-gradient-to-r max-sm:from-night/70 max-sm:to-night/20 max-sm:p-4"
        initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ amount: 0.3 }} transition={{ duration: 0.9, ease: 'easeOut' }}>
        <div className="eyebrow">{eyebrow}</div>
        <H className={`mb-3 mt-2 text-balance font-display font-normal leading-[1.02] ${big ? 'text-[clamp(3rem,9vw,7rem)] leading-[.95]' : 'text-[clamp(2.4rem,6vw,4.4rem)]'}`}>{title}</H>
        <div className="space-y-3 text-[15px] leading-relaxed text-ink/90 [text-shadow:0_1px_14px_rgba(0,0,0,.7)]">{children}</div>
      </motion.div>
    </section>
  )
}
