import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { anim } from '../lib/state'
import { E, stag } from '../lib/timing'
import { R, H, EXT_WALLS, INT_WALLS, GLASS, DOORS, HEADERS } from '../animations/constructionTimeline'
import { Finish } from './MaterialTransition'
import { Slot } from './FurnitureAssembly'
const DOOR = { file: 'Door.glb', fit: { axis: 'y', size: 2.1 }, at: [0, 0, 0] }

function Wall({ a, t, rng, color }) {
  const g = useRef(), [x1, z1, x2, z2] = a, len = Math.hypot(x2 - x1, z2 - z1)
  useFrame(() => { const k = E(anim.p, rng); g.current.scale.y = Math.max(k, 0.001); g.current.visible = k > 0.002 })
  return (
    <group ref={g} position={[(x1 + x2) / 2, 0, (z1 + z2) / 2]} rotation={[0, -Math.atan2(z2 - z1, x2 - x1), 0]}>
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow><boxGeometry args={[len, H, t]} /><Finish to={color} roughness={0.9} /></mesh>
    </group>
  )
}
function Glass({ x, y, z, w, h, alongX, off, rng }) {
  const g = useRef(), n = Math.max(1, Math.round(w / 1.5))
  useFrame(() => {
    const k = E(anim.p, rng); g.current.visible = k > 0.002
    const d = (1 - k) * off; g.current.position.set(alongX ? x + d : x, y, alongX ? z : z + d)
  })
  return (
    <group ref={g} position={[x, y, z]}>
      <mesh><boxGeometry args={[alongX ? w : 0.04, h, alongX ? 0.04 : w]} />
        <meshStandardMaterial color="#bfd8e6" roughness={0.05} metalness={0.1} transparent opacity={0.26} depthWrite={false} /></mesh>
      {Array.from({ length: n + 1 }, (_, i) => { const o = -w / 2 + (i * w) / n
        return <mesh key={i} position={alongX ? [o, 0, 0] : [0, 0, o]} castShadow><boxGeometry args={[alongX ? 0.07 : 0.09, h, alongX ? 0.09 : 0.07]} /><meshStandardMaterial color="#1d1f23" roughness={0.5} metalness={0.6} /></mesh> })}
    </group>
  )
}
function Door({ x, z, rng }) {
  const g = useRef(), leaf = useRef(), [ok, setOk] = useState(false)
  useFrame(() => { const k = E(anim.p, rng); g.current.visible = k > 0.002; leaf.current.scale.y = Math.max(0.001, k); leaf.current.rotation.y = -1.35 * E(anim.p, [rng[1], rng[1] + 0.03]) })
  return (
    <group ref={g} position={[x, 0, z]}>
      <group ref={leaf}><group position={[0.5, 0, 0]}><Slot m={DOOR} k={0} onOk={() => setOk(true)} /></group><mesh visible={!ok} position={[0.48, 1.05, 0]} castShadow><boxGeometry args={[0.96, 2.1, 0.05]} /><meshStandardMaterial color="#b9935f" roughness={0.55} /></mesh></group>
    </group>
  )
}
function Header({ a, b, rng }) {
  const m = useRef()
  useFrame(() => { m.current.visible = E(anim.p, rng) > 0.5 })
  return <mesh ref={m} position={[(a + b) / 2, 2.1 + (H - 2.1) / 2, 0.5]} castShadow><boxGeometry args={[b - a, H - 2.1, 0.14]} /><Finish to="#eeebe5" roughness={0.9} /></mesh>
}
export default function WallAssembly() {
  return (
    <group>
      {EXT_WALLS.map((a, i) => <Wall key={'e' + i} a={a} t={0.24} color="#eeebe5" rng={stag(R.ext, i, EXT_WALLS.length, 0.6)} />)}
      {INT_WALLS.map((a, i) => <Wall key={'i' + i} a={a} t={0.14} color={i % 2 ? '#d9d3c8' : '#eeebe5'} rng={stag(R.int, i, INT_WALLS.length, 0.55)} />)}
      {HEADERS.map(([a, b], i) => <Header key={i} a={a} b={b} rng={stag(R.int, i + 2, 6, 0.5)} />)}
      {GLASS.map((g, i) => <Glass key={i} {...g} rng={g.door ? stag(R.door, 2, 3, 0.6) : stag(R.glass, g.i, 3, 0.6)} />)}
      {DOORS.map((d, i) => <Door key={i} {...d} rng={stag(R.door, i, 3, 0.6)} />)}
    </group>
  )
}
