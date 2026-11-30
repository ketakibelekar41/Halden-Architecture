import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, Vector3 } from 'three'
import { Boundary } from './FurnitureAssembly'
import { anim } from '../lib/state'
import { E } from '../lib/timing'
import { R } from '../animations/constructionTimeline'
import { Glow } from './MaterialTransition'
const GY = -9.3
const Box = ({ s, p, c, r = 0.8, m = 0, glow }) => (
  <mesh position={p} castShadow receiveShadow><boxGeometry args={s} />{glow ? <Glow nightOnly /> : <meshStandardMaterial color={c} roughness={r} metalness={m} />}</mesh>)
function Floor({ top }) {
  return (<>
    <Box s={[12.3, 2.75, 8.3]} p={[0, top + 1.4, 0]} c="#d8d3ca" />
    <Box s={[12.6, 0.14, 8.6]} p={[0, top + 0.05, 0]} c="#c49a5a" r={0.4} m={0.4} />
    <Box s={[10, 1.7, 0.05]} p={[0, top + 1.4, -4.17]} glow /><Box s={[6, 1.7, 0.05]} p={[-3, top + 1.4, 4.17]} glow />
  </>)
}

// Flowering shrubs planted around the building: [x, z, height (m), rotation]. Uses public/models/Tropical_Flowering_Plant.glb.
const SHRUBS = [
  [-5.5, 5.0, 1.3, 0.4], [-4, 5.1, 1.0, 2.1], [-2.6, 5.0, 1.4, 4.0], [2.6, 5.0, 1.2, 1.1], [4, 5.1, 1.5, 3.3], [5.5, 5.0, 1.1, 5.2],
  [-7.0, -2, 1.3, 0.9], [-7.0, 2, 1.0, 2.8], [7.0, -2, 1.2, 4.4], [7.0, 2, 1.4, 0.2],
  [-4, -5.0, 1.2, 1.7], [0, -5.1, 1.5, 3.6], [4, -5.0, 1.1, 5.5],
  [-1.9, 8, 1.0, 2.2], [1.9, 8, 1.2, 4.1], [-1.9, 12, 1.1, 0.6], [1.9, 12, 1.3, 3.0]
]
function Shrubs() {
  const { scene } = useGLTF('/models/Tropical_Flowering_Plant.glb')
  const refs = useRef([])
  const base = useMemo(() => { const box = new Box3().setFromObject(scene), size = box.getSize(new Vector3()), c = box.getCenter(new Vector3())
    scene.traverse((n) => { if (n.isMesh) { n.castShadow = n.receiveShadow = true } })
    return { sy: size.y || 1, c, minY: box.min.y } }, [scene])
  const clones = useMemo(() => SHRUBS.map(() => scene.clone(true)), [scene])
  useFrame(() => { refs.current.forEach((g, i) => { if (!g) return
    const k = E(anim.p, [R.extT[0] + i * 0.004, R.extT[0] + i * 0.004 + 0.06]); g.scale.setScalar(Math.max(0.001, k)) }) })
  return SHRUBS.map(([x, z, h, r], i) => { const s = h / base.sy
    return (
      <group key={i} ref={(el) => (refs.current[i] = el)} position={[x, GY, z]} rotation={[0, r, 0]}>
        <group scale={s}><primitive object={clones[i]} position={[-base.c.x, -base.minY, -base.c.z]} /></group>
      </group>) })
}
const TREES = [[-14, 10], [-9, 13], [9, 13], [14, 9], [-18, 2], [18, 3], [-12, -9], [12, -10], [-4, 16], [5, 17], [-20, -6], [21, -4]]
// Exterior: ground, the four storeys below, two above, entrance canopy, path and trees grow in after the tour.
export default function FinalReveal() {
  const root = useRef(), ground = useRef(), low = useRef(), up = useRef(), trees = useRef([])
  useFrame(() => {
    const p = anim.p, a = E(p, R.extG), b = E(p, R.extB)
    root.current.visible = a > 0.002; ground.current.scale.setScalar(Math.max(0.01, a))
    low.current.visible = up.current.visible = b > 0.002; low.current.scale.y = up.current.scale.y = Math.max(0.001, b)
    trees.current.forEach((g, i) => { const k = E(p, [R.extT[0] + i * 0.004, R.extT[0] + i * 0.004 + 0.06]); g.scale.setScalar(Math.max(0.001, k)) })
  })
  return (
    <group ref={root} visible={false}>
      <mesh ref={ground} rotation={[-Math.PI / 2, 0, 0]} position={[0, GY, 0]} receiveShadow><circleGeometry args={[70, 48]} /><meshStandardMaterial color="#58634b" roughness={1} /></mesh>
      <group ref={low} position={[0, GY, 0]}>
        {[0, 1, 2].map((i) => <Floor key={i} top={0.3 + i * 3} />)}
        <Box s={[3.2, 0.12, 1.8]} p={[0, 2.85, 5]} c="#c49a5a" m={0.4} /><Box s={[1.6, 2.3, 0.08]} p={[0, 1.45, 4.2]} c="#26231f" />
        <Box s={[2.2, 0.04, 10]} p={[0, 0.03, 9.3]} c="#b9b2a6" />
      </group>
      <group ref={up} position={[0, 3, 0]}><Floor top={0} /><Floor top={3} /><Box s={[12.8, 0.3, 8.8]} p={[0, 5.9, 0]} c="#3a3d42" /></group>
      <Boundary name="Tropical_Flowering_Plant.glb"><Suspense fallback={null}><Shrubs /></Suspense></Boundary>
      {TREES.map(([x, z], i) => (
        <group key={i} ref={(el) => (trees.current[i] = el)} position={[x, GY, z]}>
          <Box s={[0.25, 1.6, 0.25]} p={[0, 0.8, 0]} c="#4a3626" />
          <mesh position={[0, 2.9, 0]} castShadow><icosahedronGeometry args={[1.5 + (i % 3) * 0.25, 1]} /><meshStandardMaterial color="#35623f" roughness={0.95} /></mesh>
        </group>))}
    </group>
  )
}
