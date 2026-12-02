import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import { anim } from '../lib/state'
import { E, S } from '../lib/timing'
import { R, CONC, activeLightT } from '../animations/constructionTimeline'
// Neutral construction material that turns into the real finish as the "Finishes" section scrolls by.
export function Finish({ to, roughness = 0.85, metalness = 0 }) {
  const ref = useRef()
  const c0 = useMemo(() => new Color(CONC), []), c1 = useMemo(() => new Color(to), [to])
  useFrame(() => ref.current.color.copy(c0).lerp(c1, E(anim.p, R.finish)))
  return <meshStandardMaterial ref={ref} color={CONC} roughness={roughness} metalness={metalness} />
}
// Emissive material for lamps (follows interior lights) or building windows (night only).
export function Glow({ k = 1, nightOnly = false, color = '#fff1d6' }) {
  const ref = useRef()
  useFrame(() => {
    const n = anim.night
    ref.current.emissiveIntensity = nightOnly ? n * 0.9 * E(anim.p, S(8, 0.2, 0.5)) : activeLightT(anim.p, anim.room, n) * (0.5 + 1.1 * n) * k
  })
  return <meshStandardMaterial ref={ref} color={nightOnly ? '#1f2d3b' : color} emissive="#ffb86b" emissiveIntensity={0} roughness={nightOnly ? 0.1 : 0.4} metalness={nightOnly ? 0.6 : 0} />
}
export default function MaterialTransition() { return null }
