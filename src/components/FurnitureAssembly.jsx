import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, Group, Vector3 } from 'three'
import { hoverables, kindFor, splitBooks } from '../lib/hover'
import { anim, getUI, setUI } from '../lib/state'
import { E, stag } from '../lib/timing'
import { R, activeLightT } from '../animations/constructionTimeline'
import { FURNITURE } from '../animations/furnitureData'
import { Glow } from './MaterialTransition'

const FLOOR = 0.035 // top of the finished floor plates
const MODEL_LOAD_LEAD = 0.008
export function useModelGate(start) {
  const [enabled, setEnabled] = useState(false), opened = useRef(false)
  useFrame(() => {
    if (!opened.current && anim.p >= Math.max(0, start - MODEL_LOAD_LEAD)) {
      opened.current = true
      setEnabled(true)
    }
  })
  return enabled
}
// If a model fails (missing file, bad name, corrupt GLB) the box version stays and the reason is shown on screen.
export class Boundary extends Component {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  componentDidCatch(e) {
    const why = (e && e.message) || String(e)
    console.error('[GLB] could not load', this.props.name, '-', why)
    setUI({ modelErrors: { ...getUI().modelErrors, [this.props.name]: why.slice(0, 140) } })
  }
  render() { return this.state.err ? (this.props.fallback ?? null) : this.props.children }
}
// Models arrive normalised to ~1 m and centred on the origin, so scale to a real-world size
// and sit the base on the floor (or hang the top from the ceiling when align:'top').
function Glb({ m, k, onOk }) {
  const { scene } = useGLTF('/models/' + encodeURI(m.file))
  const glow = useRef([])
  const obj = useMemo(() => {
    const o = scene.clone(true), box = new Box3().setFromObject(o), size = box.getSize(new Vector3()), c = box.getCenter(new Vector3())
    const s = m.fit.size / (size[m.fit.axis] || 1)
    o.position.set(-c.x, m.align === 'top' ? -box.max.y : -box.min.y, -c.z)
    const inner = new Group(); inner.add(o); inner.scale.setScalar(s)
    if (m.hover === 'books' || (m.hover === undefined && kindFor(m.file) === 'books')) splitBooks(o, m.books || ['Cover', 'Pages'], Math.max(size.x, size.y, size.z))
    glow.current = []
    o.traverse((n) => { if (!n.isMesh) return
      n.castShadow = !n.userData.bookP; n.receiveShadow = true
      if (m.emissive && m.emissive.some((k) => (n.material.name || '').startsWith(k))) {
        n.material = n.material.clone(); n.material.emissive.set('#ffb86b'); glow.current.push(n.material) } })
    const wrap = new Group(); wrap.add(inner)
    return wrap
  }, [scene, m])
  useEffect(() => {
    const kind = m.hover === undefined ? kindFor(m.file) : m.hover
    if (!kind) return
    const e = { root: obj, kind, amt: 0, target: 0, seed: Math.random() * 6.28 }; obj.userData.hv = e; hoverables.add(e)
    return () => { hoverables.delete(e) }
  }, [obj, m])
  useEffect(() => { onOk(k); console.info('[GLB] loaded', m.file) }, [])
  useFrame(() => { const v = activeLightT(anim.p, anim.room, anim.night) * (0.5 + 1.1 * anim.night); glow.current.forEach((x) => (x.emissiveIntensity = v)) })
  const at = m.at || [0, 0, 0]
  return <group position={[at[0], at[1] + (m.align === 'top' || m.at ? 0 : FLOOR), at[2]]} rotation={[0, m.rot || 0, 0]}><primitive object={obj} /></group>
}
export function Slot({ m, k, onOk }) {
  return <Boundary name={m.file}><Suspense fallback={null}><Glb m={m} k={k} onOk={onOk} /></Suspense></Boundary>
}
function Piece({ item, rng }) {
  const g = useRef(), [loaded, setLoaded] = useState({}), loadModels = useModelGate(rng[0])
  useFrame(() => {
    const k = E(anim.p, rng)
    g.current.visible = k > 0.002; g.current.position.y = (1 - k) * 3.6; g.current.rotation.y = item.rot + (1 - k) * 0.6
    if (item.decor) g.current.scale.setScalar(0.2 + 0.8 * k)
  })
  return (
    <group ref={g} position={[item.at[0], 0, item.at[1]]} rotation={[0, item.rot, 0]}>
      {loadModels && (item.glbs || []).map((m, k) => <Slot key={m.file + k} m={m} k={k} onOk={(i) => setLoaded((l) => (l[i] ? l : { ...l, [i]: true }))} />)}
      {item.parts.map((p, i) => {
        if (p.g !== undefined && loaded[p.g]) return null
        if (p.t === 'glow') return <mesh key={i} position={p.p}><sphereGeometry args={[p.rad, 16, 12]} /><Glow k={p.k} /></mesh>
        if (p.t === 'ico') return <mesh key={i} position={p.p} castShadow><icosahedronGeometry args={[p.rad, 1]} /><meshStandardMaterial color={p.c} roughness={0.9} /></mesh>
        return <mesh key={i} position={p.p} castShadow receiveShadow><boxGeometry args={p.s} /><meshStandardMaterial color={p.c} roughness={p.r} metalness={p.m} /></mesh>
      })}
    </group>
  )
}
export default function FurnitureAssembly() {
  const main = FURNITURE.filter((f) => !f.decor).length
  let mi = 0
  return <group>{FURNITURE.map((f) => <Piece key={f.id} item={f} rng={f.decor ? R.decor : stag(R.furn, mi++, main, 0.45)} />)}</group>
}
