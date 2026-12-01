import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, CanvasTexture, Color, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three'
import { Boundary, useModelGate } from './FurnitureAssembly'
import { anim } from '../lib/state'
import { E } from '../lib/timing'
import { R } from '../animations/constructionTimeline'
import { Glow } from './MaterialTransition'
import SiteContext from './SiteContext'
const GY = -9.3
const Box = ({ s, p, c, r = 0.8, m = 0, glow }) => (
  <mesh position={p} castShadow receiveShadow><boxGeometry args={s} />{glow ? <Glow nightOnly /> : <meshStandardMaterial color={c} roughness={r} metalness={m} />}</mesh>)
// --- Windows: shared glass materials, so the whole facade follows the day/night switch with two material updates per frame ---
const gradTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#a9b4c0'); x.fillStyle = g; x.fillRect(0, 0, 64, 128)
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(8, 128); x.lineTo(30, 128); x.lineTo(56, 0); x.lineTo(34, 0); x.fill()
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t })()
const FRAME = new MeshStandardMaterial({ color: '#2a2d33', roughness: 0.45, metalness: 0.6 })
const G_ON = new MeshStandardMaterial({ map: gradTex, roughness: 0.06, metalness: 0.25 }), G_OFF = new MeshStandardMaterial({ map: gradTex, roughness: 0.06, metalness: 0.25 })
const SKY_G = new Color('#9cc2de'), DARK_G = new Color('#0f1724'), WARM_G = new Color('#ffc98a')
function WindowMats() {
  useFrame(() => { const n = anim.night
    G_OFF.color.copy(SKY_G).lerp(DARK_G, n); G_OFF.emissive.copy(SKY_G).lerp(DARK_G, n); G_OFF.emissiveIntensity = 0.3 * (1 - n) + 0.1 * n
    G_ON.color.copy(SKY_G).lerp(WARM_G, n); G_ON.emissive.copy(SKY_G).lerp(WARM_G, n); G_ON.emissiveIntensity = 0.3 + 1.5 * n })
  return null
}
function Pane({ p, ry, w, mulls, seed }) {
  const e = [-w / 2, ...mulls, w / 2]
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh material={FRAME}><boxGeometry args={[w + 0.16, 1.84, 0.1]} /></mesh>
      {e.slice(1).map((r, i) => <mesh key={i} material={(seed + i * 3) % 7 < 3 ? G_ON : G_OFF} position={[(e[i] + r) / 2, 0, 0.04]}><boxGeometry args={[r - e[i] - 0.07, 1.68, 0.04]} /></mesh>)}
      <mesh material={FRAME} position={[0, -0.95, 0.08]}><boxGeometry args={[w + 0.35, 0.07, 0.22]} /></mesh>
    </group>)
}
// Ribbon windows: one long band of glass per face, split into bays by thin mullions. Entries: [offset, rotation, [[centre, width, mullions]]]
const faces = (door) => [
  [[0, 4.15], 0, door ? [[-3.4, 4.4, []], [3.4, 4.4, []]] : [[0, 11.2, [-1, 2]]]],
  [[0, -4.15], Math.PI, [[0, 11.2, [-2.8, 0, 2.8]]]],
  [[6.15, 0], Math.PI / 2, [[0, 7.4, [0]]]],
  [[-6.15, 0], -Math.PI / 2, [[0, 7.4, [0.5]]]]]
function Floor({ top, fi, door }) {
  return (<>
    <Box s={[12.3, 3, 8.3]} p={[0, top + 1.5, 0]} c="#d8d3ca" />
    <Box s={[12.72, 0.16, 8.72]} p={[0, top + 0.03, 0]} c="#c49a5a" r={0.4} m={0.4} />
    {faces(door).map(([[ox, oz], ry, list], f) => list.map(([u, w, m], i) => (
      <Pane key={f + '_' + i} p={oz ? [u, top + 1.65, oz] : [ox, top + 1.65, u]} ry={ry} w={w} mulls={m} seed={fi * 31 + f * 17 + i * 11} />)))}
  </>)
}

// Flowering shrubs planted around the building: [x, z, height (m), rotation]. Uses public/models/Tropical_Flowering_Plant.glb.
const SHRUBS = [
  [-5.5, 5.0, 1.3, 0.4], [-4, 5.1, 1.0, 2.1], [-2.6, 5.0, 1.4, 4.0], [2.6, 5.0, 1.2, 1.1], [4, 5.1, 1.5, 3.3], [5.5, 5.0, 1.1, 5.2],
  [-7.0, -2, 1.3, 0.9], [-7.0, 2, 1.0, 2.8], [7.0, -2, 1.2, 4.4], [7.0, 2, 1.4, 0.2],
  [-4, -5.0, 1.2, 1.7], [0, -5.1, 1.5, 3.6], [4, -5.0, 1.1, 5.5],
  [-1.9, 8, 1.0, 2.2], [1.9, 8, 1.2, 4.1], [-1.9, 12, 1.1, 0.6], [1.9, 12, 1.3, 3.0]
]
function Shrubs({ list }) {
  const { scene } = useGLTF('/models/Tropical_Flowering_Plant.glb')
  const refs = useRef([])
  const base = useMemo(() => { const box = new Box3().setFromObject(scene), size = box.getSize(new Vector3()), c = box.getCenter(new Vector3())
    scene.traverse((n) => { if (n.isMesh) { n.castShadow = n.receiveShadow = true } })
    return { sy: size.y || 1, c, minY: box.min.y } }, [scene])
  const clones = useMemo(() => list.map(() => scene.clone(true)), [scene, list])
  useFrame(() => { refs.current.forEach((g, i) => { if (!g) return
    const k = E(anim.p, [R.extT[0] + i * 0.004, R.extT[0] + i * 0.004 + 0.06]); g.scale.setScalar(Math.max(0.001, k)) }) })
  return list.map(([x, z, h, r], i) => { const s = h / base.sy
    return (
      <group key={i} ref={(el) => (refs.current[i] = el)} position={[x, GY, z]} rotation={[0, r, 0]}>
        <group scale={s}><primitive object={clones[i]} position={[-base.c.x, -base.minY, -base.c.z]} /></group>
      </group>) })
}
const TREES = [[-14, 10], [-9, 13], [9, 13], [14, 9], [-18, 2], [18, 3], [-12, -9], [12, -10], [-4, 16], [5, 17], [-20, -6], [21, -4]]
// The big round trees are now the flowering plant at tree scale: [x, z, height (m), rotation]
const BIG = TREES.map(([x, z], i) => [x, z, [3.0, 2.6, 2.8, 3.2, 2.4, 2.9, 2.7, 3.1, 2.5, 3.0, 2.6, 2.8][i], i * 0.9])
const SMALL = SHRUBS
// Fallback used only if the plant model cannot load.
function RoundTrees() {
  const refs = useRef([])
  useFrame(() => refs.current.forEach((g, i) => { if (!g) return; const k = E(anim.p, [R.extT[0] + i * 0.004, R.extT[0] + i * 0.004 + 0.06]); g.scale.setScalar(Math.max(0.001, k)) }))
  return TREES.map(([x, z], i) => (
    <group key={i} ref={(el) => (refs.current[i] = el)} position={[x, GY, z]}>
      <Box s={[0.25, 1.6, 0.25]} p={[0, 0.8, 0]} c="#4a3626" />
      <mesh position={[0, 2.9, 0]} castShadow><icosahedronGeometry args={[1.5 + (i % 3) * 0.25, 1]} /><meshStandardMaterial color="#35623f" roughness={0.95} /></mesh>
    </group>))
}
// Exterior: ground, the four storeys below, two above, entrance canopy, path and trees grow in after the tour.
export default function FinalReveal() {
  const root = useRef(), ground = useRef(), low = useRef(), up = useRef()
  const loadPlants = useModelGate(R.extT[0])
  useFrame(() => {
    const p = anim.p, a = E(p, R.extG), b = E(p, R.extB)
    root.current.visible = a > 0.002; ground.current.scale.setScalar(Math.max(0.01, a))
    low.current.visible = up.current.visible = b > 0.002; low.current.scale.y = up.current.scale.y = Math.max(0.001, b)
  })
  return (
    <group ref={root} visible={false}>
      <WindowMats />
      <mesh ref={ground} rotation={[-Math.PI / 2, 0, 0]} position={[0, GY, 0]} receiveShadow><circleGeometry args={[70, 48]} /><meshStandardMaterial color="#58634b" roughness={1} /></mesh>
      <group ref={low} position={[0, GY, 0]}>
        {[0, 1, 2].map((i) => <Floor key={i} top={i * 3} fi={i} door={i === 0} />)}
        <Box s={[3.2, 0.12, 1.8]} p={[0, 2.55, 5]} c="#c49a5a" m={0.4} /><Box s={[1.6, 2.3, 0.08]} p={[0, 1.15, 4.2]} c="#26231f" />
        <Box s={[2.2, 0.04, 10]} p={[0, 0.03, 9.3]} c="#b9b2a6" />
      </group>
      <group ref={up} position={[0, 3, 0]}><Floor top={0} fi={3} /><Floor top={3} fi={4} /><Box s={[12.8, 0.3, 8.8]} p={[0, 6.15, 0]} c="#3a3d42" /><Box s={[3, 0.9, 2.4]} p={[-3, 6.75, 1]} c="#6d7178" /></group>
      {loadPlants && <Boundary name="Tropical_Flowering_Plant.glb" fallback={<RoundTrees />}>
        <Suspense fallback={<RoundTrees />}><Shrubs list={SMALL} /><Shrubs list={BIG} /></Suspense>
      </Boundary>}
      <SiteContext />
    </group>
  )
}
