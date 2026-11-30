import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { anim } from '../lib/state'
import { S } from '../lib/timing'
import { ROOMS } from '../data/rooms'
import { selectRoom } from '../lib/rooms'
// Pulsing pins over each room; visible while the roof is lifted, or while a room is selected.
export default function InteractiveHotspots() {
  const refs = useRef({})
  useFrame(() => {
    const show = (anim.p > S(5, 0.5)[0] && anim.p < S(6, 0.5)[0]) || (anim.blend > 0.5 && anim.room)
    Object.entries(refs.current).forEach(([k, el]) => { if (!el) return
      const on = show && !(anim.room === k && anim.blend > 0.8)
      el.style.opacity = on ? 1 : 0; el.style.pointerEvents = on ? 'auto' : 'none' })
  })
  return Object.entries(ROOMS).map(([k, r]) => (
    <Html key={k} position={r.hot} center>
      <button ref={(el) => (refs.current[k] = el)} aria-label={r.name} onClick={() => selectRoom(k)} style={{ opacity: 0 }}
        className="grid h-8 w-8 place-items-center rounded-full border border-bronze bg-bronze/20 transition-opacity duration-500">
        <span className="h-2.5 w-2.5 rounded-full bg-bronze" />
      </button>
    </Html>
  ))
}
