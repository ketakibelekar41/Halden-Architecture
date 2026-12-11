import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Moon, Sun, Play, Pause, RotateCcw, PenTool, Home } from 'lucide-react'
import { useProgress } from '@react-three/drei'
import { anim, setUI, useUI } from '../lib/state'
import { zoomBy, resetLook } from '../lib/look'
import { goTo, release, playTour } from '../lib/scroll'
import { selectRoom } from '../lib/rooms'
import { ROOMS } from '../data/rooms'
import { S, CUM, TOT, VH } from '../lib/timing'

export function ControlBar() {
  const ui = useUI()
  const Btn = ({ children, ...p }) => <button className="pill flex items-center gap-1.5" {...p}>{children}</button>
  return (
    <div className="fixed right-4 top-[max(14px,env(safe-area-inset-top))] z-20 flex max-w-[70vw] flex-wrap justify-end gap-1.5">
      <Btn onClick={() => { release(); goTo(S(1, 0.85)[0]) }}><PenTool size={13} />Blueprint</Btn>
      <Btn onClick={() => { release(); goTo(S(6, 0.98)[0], 2) }}><Home size={13} />Completed</Btn>
      {/* <Btn aria-pressed={ui.night} onClick={() => { anim.nightT = anim.nightT ? 0 : 1; setUI({ night: !!anim.nightT }) }}>{ui.night ? <Sun size={13} /> : <Moon size={13} />}{ui.night ? 'Day' : 'Night'}</Btn> */}
      <Btn aria-pressed={ui.touring} onClick={playTour}>{ui.touring ? <Pause size={13} /> : <Play size={13} />}{ui.touring ? 'Pause tour' : 'Play tour'}</Btn>
      <Btn onClick={() => { release(); goTo(0, 1.4) }}><RotateCcw size={13} />Restart</Btn>
    </div>
  )
}
export function RoomNav() {
  const [show, setShow] = useState(false), ui = useUI()
  useEffect(() => { const t = setInterval(() => setShow(anim.p > S(5, 0.9)[0]), 200); return () => clearInterval(t) }, [])
  return (
    <>
      <AnimatePresence>
        {ui.room && <motion.div key={ui.room} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
          className="glass fixed bottom-[calc(70px+env(safe-area-inset-bottom))] left-4 z-20 w-[min(320px,calc(100vw-32px))] rounded-2xl p-4" role="status">
          <div className="font-mono text-[11px] tracking-widest text-bronze">{ROOMS[ui.room].size}</div>
          <h3 className="font-display text-3xl font-normal">{ROOMS[ui.room].name}</h3>
          <p className="mt-1 text-sm text-white/65">{ROOMS[ui.room].text}</p>
        </motion.div>}
      </AnimatePresence>
      <motion.nav animate={{ opacity: show ? 1 : 0 }} style={{ pointerEvents: show ? 'auto' : 'none' }} aria-label="Rooms"
        className="fixed bottom-[calc(14px+env(safe-area-inset-bottom))] left-1/2 z-20 flex max-w-[94vw] -translate-x-1/2 flex-wrap justify-center gap-1.5">
        {Object.entries(ROOMS).map(([k, r]) => <button key={k} className={`pill ${ui.room === k ? 'border-bronze text-bronze' : ''}`} onClick={() => selectRoom(k)}>{r.name}</button>)}
      </motion.nav>
    </>
  )
}
export function SectionDots() {
  const [idx, setIdx] = useState(0)
  useEffect(() => { const f = () => { const v = (scrollY / innerHeight) * 100 + 50; let i = 0; CUM.forEach((c, j) => { if (v >= c) i = j }); setIdx(i) }
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  return (
    <nav className="fixed right-2.5 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2.5 md:flex" aria-label="Sections">
      {/* {VH.map((_, i) => <button key={i} aria-label={`Section ${i + 1}`} onClick={() => { release(); goTo(Math.min(1, (CUM[i] + (VH[i] > 100 ? 20 : 0)) / TOT), 1.4) }} */}
            {VH.slice(0, 7).map((_, i) => <button key={i} aria-label={`Section ${i + 1}`} onClick={() => { release(); goTo(Math.min(1, (CUM[i] + (VH[i] > 100 ? 20 : 0)) / TOT), 1.4) }}
        className={`h-2.5 w-2.5 rounded-full border border-ink ${i === idx ? 'border-bronze bg-bronze' : 'opacity-50'}`} />)}
    </nav>
  )
}
// Full-screen loader: stays until the 3D scene exists AND every GLB has finished (or failed), then lifts. A 40 s cap stops it hanging on a bad connection.
export function Loader({ ready }) {
  const { progress, active, loaded, total } = useProgress(), [gone, setGone] = useState(false), [force, setForce] = useState(false)
  const ok = ready && !active && (total === 0 || progress >= 99.9)
  useEffect(() => { const t = setTimeout(() => setForce(true), 40000); return () => clearTimeout(t) }, [])
  useEffect(() => {
    if (gone) return
    document.documentElement.style.overflow = 'hidden'
    if (!(ok || force)) return
    const t = setTimeout(() => { document.documentElement.style.overflow = ''; window.scrollTo(0, 0); setGone(true); window.dispatchEvent(new Event('resize')) }, force ? 0 : 900)
    return () => clearTimeout(t)
  }, [ok, force, gone])
  const pct = ok ? 100 : Math.min(99, Math.round(progress))
  const status = !ready ? 'STARTING 3D' : active ? `LOADING MODELS ${loaded}/${total} · ${pct}%` : 'PREPARING SCENE'
  return <AnimatePresence>{!gone && <motion.div exit={{ opacity: 0 }} transition={{ duration: 0.7 }} className="fixed inset-0 z-[100] grid place-items-center bg-night font-mono text-[11px] tracking-[.2em] text-white/60">
    <div className="text-center">HALDEN ROW<div className="mx-auto mt-3 h-px w-40 bg-white/15"><div className="h-full bg-bronze transition-all duration-300" style={{ width: `${Math.max(4, pct)}%` }} /></div>
      <div className="mt-3 text-[10px] tracking-[.18em] text-white/40">{status}</div></div></motion.div>}</AnimatePresence>
}

export function ModelLoadStatus() {
  const { active, loaded, total } = useProgress()
  if (!active || total === 0) return null
  return <div className="glass fixed left-4 top-[calc(58px+env(safe-area-inset-top))] z-30 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-widest text-white/65" role="status" aria-live="polite">LOADING 3D ASSETS {loaded}/{total}</div>
}

export function ModelErrors() {
  const { modelErrors } = useUI(), names = Object.keys(modelErrors)
  if (!names.length) return null
  return (
    <div className="glass fixed bottom-16 right-4 mb-2 z-30 max-w-xs rounded-xl p-3 font-mono text-[11px] text-red-300" role="alert">
      <div className="mb-1 text-red-200">3D models that did not load (boxes shown instead):</div>
      {names.map((n) => <div key={n}>{n}: {modelErrors[n]}</div>)}
    </div>
  )
}

// Small hint that fades away after the first drag.
export function DragHint() {
  const { dragged } = useUI()
  return <div className="pointer-events-none fixed bottom-4 left-4 z-30 hidden font-mono text-[10px] uppercase tracking-[.16em] text-white/45 transition-opacity duration-700 md:block" style={{ opacity: dragged ? 0 : 1 }}>Drag to look · Ctrl + scroll to zoom · hover furniture</div>
}

export function ZoomControls() {
  const b = 'glass grid h-9 w-9 place-items-center rounded-full font-mono text-base text-ink/90 hover:text-bronze'
  return (
    <div className="fixed bottom-4 right-4 z-30 flex gap-2" data-nodrag>
      <button className={b} aria-label="Zoom out" onClick={() => zoomBy(0.8)}>−</button>
      <button className={b} aria-label="Zoom in" onClick={() => zoomBy(1.25)}>+</button>
      <button className={b + ' text-[10px]'} aria-label="Reset view" onClick={() => resetLook()}>1×</button>
    </div>)
}
