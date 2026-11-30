import { Suspense, useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { anim } from '../lib/state'
import { E, stag } from '../lib/timing'
import { R } from '../animations/constructionTimeline'
import { FURNITURE } from '../animations/furnitureData'
import { Glow } from './MaterialTransition'

// A GLB in /public/models/<name> replaces the procedural boxes for that piece (lamps stay procedural).
function useExists(url) {
  const [ok, setOk] = useState(false)
  useEffect(() => { if (!url) return; let live = true
    fetch(url, { method: 'HEAD' }).then((r) => { if (live && r.ok && !(r.headers.get('content-type') || '').includes('html')) setOk(true) }).catch(() => {})
    return () => { live = false } }, [url])
  return ok
}
function Glb({ url }) { const { scene } = useGLTF(url); return <primitive object={scene.clone()} /> }
function Piece({ item, rng }) {
  const g = useRef(), url = item.glb ? `/models/${item.glb}` : null, hasGlb = useExists(url)
  useFrame(() => {
    const k = E(anim.p, rng)
    g.current.visible = k > 0.002; g.current.position.y = (1 - k) * 3.6; g.current.rotation.y = item.rot + (1 - k) * 0.6
    if (item.decor) g.current.scale.setScalar(0.2 + 0.8 * k)
  })
  return (
    <group ref={g} position={[item.at[0], 0, item.at[1]]} rotation={[0, item.rot, 0]}>
      {hasGlb && <Suspense fallback={null}><Glb url={url} /></Suspense>}
      {item.parts.map((p, i) => {
        if (p.t === 'glow') return <mesh key={i} position={p.p}><sphereGeometry args={[p.rad, 16, 12]} /><Glow k={p.k} /></mesh>
        if (hasGlb) return null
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
