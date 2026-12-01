import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { anim } from '../lib/state'
import { E, stag } from '../lib/timing'
import { R, H, EXT_WALLS, INT_WALLS, GLASS, DOORS, HEADERS } from '../animations/constructionTimeline'
import { Finish } from './MaterialTransition'
import { Slot, useModelGate } from './FurnitureAssembly'
// The model has its handle on its -x edge; turning it 180deg puts the handle on the free edge, away from the hinge.
const DOOR = { file: 'Door.glb', fit: { axis: 'y', size: 2.1 }, at: [0, 0, 0], rot: Math.PI }

// Window openings along a wall: [start, end] measured from the wall's first point. Same sizes as the windows on the floors above and below
// (glass 0.81 to 2.49 m, 2.5 m wide on the long face, 2.2 m on the short faces).
const SILL = 0.81, HEAD = 2.49
// [start, end, mullion offsets from the window centre]. South: one bedroom ribbon (bed head is on the door wall now; bathroom wall solid; balcony open). West: one long ribbon, mullion at the room partition.
const HOLES = { 2: [[0.4, 4.7, [0]]], 3: [[0.3, 7.7, [0.5]]] }
const FR = <meshStandardMaterial color="#2a2d33" roughness={0.45} metalness={0.6} />
function Win({ u, w, t, mulls = [] }) {
  const h = HEAD - SILL, f = t / 2, bar = (args, pos, k) => <mesh key={k} position={pos}><boxGeometry args={args} />{FR}</mesh>
  return (
    <group position={[u, (SILL + HEAD) / 2, 0]}>
      <mesh position={[0, 0, f - 0.08]}><boxGeometry args={[w, h, 0.04]} /><meshStandardMaterial color="#a9cbe0" roughness={0.04} metalness={0.2} transparent opacity={0.3} depthWrite={false} /></mesh>
      {[bar([w + 0.16, 0.09, 0.1], [0, h / 2 + 0.035, f], 'a'), bar([w + 0.16, 0.09, 0.1], [0, -h / 2 - 0.035, f], 'b'),
        bar([0.08, h + 0.1, 0.1], [-w / 2 - 0.03, 0, f], 'c'), bar([0.08, h + 0.1, 0.1], [w / 2 + 0.03, 0, f], 'd'), ...mulls.map((m, k) => bar([0.07, h, 0.06], [m, 0, f - 0.04], 'm' + k)),
        bar([w + 0.35, 0.07, 0.22], [0, -h / 2 - 0.1, f + 0.08], 'f')]}
    </group>
  )
}
function Wall({ a, t, rng, color, holes = [] }) {
  const g = useRef(), [x1, z1, x2, z2] = a, len = Math.hypot(x2 - x1, z2 - z1)
  useFrame(() => { const k = E(anim.p, rng); g.current.scale.y = Math.max(k, 0.001); g.current.visible = k > 0.002 })
  const solid = (from, to, y0, y1, key) => to - from > 0.01 && (
    <mesh key={key} position={[(from + to) / 2 - len / 2, (y0 + y1) / 2, 0]} castShadow receiveShadow><boxGeometry args={[to - from, y1 - y0, t]} /><Finish to={color} roughness={0.9} /></mesh>)
  return (
    <group ref={g} position={[(x1 + x2) / 2, 0, (z1 + z2) / 2]} rotation={[0, -Math.atan2(z2 - z1, x2 - x1), 0]}>
      {holes.length === 0 ? solid(0, len, 0, H, 'w') : <>
        {Array.from({ length: holes.length + 1 }, (_, i) => solid(i ? holes[i - 1][1] : 0, i < holes.length ? holes[i][0] : len, 0, H, 'p' + i))}
        {holes.map(([s0, s1, m], i) => <group key={'h' + i}>{solid(s0, s1, 0, SILL, 's')}{solid(s0, s1, HEAD, H, 'h')}<Win u={(s0 + s1) / 2 - len / 2} w={s1 - s0} t={t} mulls={m} /></group>)}
      </>}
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
  const loadModel = useModelGate(rng[0])
  useFrame(() => { const k = E(anim.p, rng); g.current.visible = k > 0.002; leaf.current.scale.y = Math.max(0.001, k); leaf.current.rotation.y = -1.35 * E(anim.p, [rng[1], rng[1] + 0.03]) })
  return (
    <group ref={g} position={[x, 0, z]}>
      <group ref={leaf}>{loadModel && <group position={[0.5, 0, 0]}><Slot m={DOOR} k={0} onOk={() => setOk(true)} /></group>}<mesh visible={!ok} position={[0.48, 1.05, 0]} castShadow><boxGeometry args={[0.96, 2.1, 0.05]} /><meshStandardMaterial color="#b9935f" roughness={0.55} /></mesh></group>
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
      {EXT_WALLS.map((a, i) => <Wall key={'e' + i} a={a} t={0.24} color="#eeebe5" holes={HOLES[i]} rng={stag(R.ext, i, EXT_WALLS.length, 0.6)} />)}
      {INT_WALLS.map((a, i) => <Wall key={'i' + i} a={a} t={0.14} color={i % 2 ? '#d9d3c8' : '#eeebe5'} rng={stag(R.int, i, INT_WALLS.length, 0.55)} />)}
      {HEADERS.map(([a, b], i) => <Header key={i} a={a} b={b} rng={stag(R.int, i + 2, 6, 0.5)} />)}
      {GLASS.filter((g) => g.x !== -6).map((g, i) => <Glass key={i} {...g} rng={g.door ? stag(R.door, 2, 3, 0.6) : stag(R.glass, g.i, 3, 0.6)} />)}
      {DOORS.map((d, i) => <Door key={i} {...d} rng={stag(R.door, i, 3, 0.6)} />)}
    </group>
  )
}
