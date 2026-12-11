import { motion } from 'framer-motion'
import HeroDesk from '../components/HeroDesk'

export default function HeroSection() {
  return (
    <section className="relative flex h-screen min-h-[620px] items-center px-5 md:px-12" data-section={0}>
      <motion.div
        className="relative z-10 max-w-xl text-[#f5efe5]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: 'easeOut' }}
      >
        <div className="font-mono text-[10px] uppercase tracking-[.24em] text-[#e2bd82]">Halden Row · Residence 14B</div>
        <h1 className="mb-3 mt-3 text-balance font-display text-[clamp(2.8rem,6.8vw,5.8rem)] font-normal leading-[.92]">
          Built in<br />front of you.
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-white/85 md:text-base">
          Scroll to watch a 96 m² apartment go from a drawing to a finished home.
        </p>
      </motion.div>

<div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[70%]  overflow-hidden md:block">        <HeroDesk />
      </div>
    </section>
  )
}