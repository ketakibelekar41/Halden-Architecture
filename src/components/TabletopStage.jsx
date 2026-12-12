import { Component, Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { anim } from '../lib/state'
import { E, S, stag } from '../lib/timing'
import { R, H as WALL_H, CONC, EXT_WALLS, INT_WALLS, GLASS, PLATES } from '../animations/constructionTimeline'
import { FURNITURE } from '../animations/furnitureData'

// World units. The table is scaled to this footprint; the paper and props are placed on it.
const TABLE_W = 26
const TABLE_D = 14
const TABLE_TOP = 2.6
const PAPER_W = 12
const PAPER_L = 8
const PAPER_Y = TABLE_TOP + 0.01
const PROP_Y = TABLE_TOP + 0.02
const ROLL_R = 0.26

// Timeline in global scroll progress (anim.p), so the table and the 3D model stay in sync.
const ROLL = S(0, 0.2, 0.85)
const PROP_IN = [S(0, 0.9)[0], S(1, 0.3)[0]]
const PROP_STAGGER = 0.002
const DRAW = S(1, 0.25, 0.9)
const PLAN_TEXTURE_IN = S(1, 0.5, 0.85)

const MODEL = {
  table: '/models/Oak%20table.glb',
  plan: '/models/Floor%20Plan%20On%20Draft%20Paper.glb',
  planTexture: '/models/Blueprint%20plan%20on%20paper.png',
  cup: '/models/Coffee%20Cup%20Realistic.glb',
  ruler: '/models/Ruler%20scale.glb',
  pen: '/models/File%20line%20pen.glb',
  eraser: '/models/Eraser.glb',
  compass: '/models/Compass.glb',
  pencil: '/models/mechanical-pencil.glb',
}

// len: longest side (world units). at: [x, z] on the table. yaw: rotation.
// flat: lay it flat. noEraser: drop the pink eraser mesh. steam: rising steam.
const PROPS = [
  { src: MODEL.cup, len: 2.6, at: [-9.4, -4.4], yaw: 0, steam: true, drop: 5.0, drift: [1.4, -0.6] },
  { src: MODEL.ruler, len: 6.4, at: [-9.2, 1.4], yaw: -Math.PI / 2, drop: 3.2, drift: [-1.8, 0.4] },
  { src: MODEL.eraser, len: 1.1, at: [-9.6, 5.0], yaw: 0.3, drop: 4.0, drift: [-1.0, 0.8] },
  { src: MODEL.pen, len: 3.8, at: [9.2, -3.6], yaw: -0.5, flat: true, noEraser: true, drop: 4.4, drift: [1.6, 0.9] },
  { src: MODEL.pen, len: 3.8, at: [9.7, -2.0], yaw: -0.35, flat: true, noEraser: true, drop: 4.8, drift: [2.0, 0.5] },
  { src: MODEL.compass, len: 2.8, at: [9.4, 2.8], yaw: Math.PI, flat: true, drop: 6.0, drift: [1.0, -1.2] },
  { src: MODEL.pencil, len: 3.4, at: [7.4, 5.3], yaw: Math.PI / 4, flat: true, drop: 5.6, drift: [-1.2, 1.4] },
]

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smooth = (v, a, b) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const easeOut = (u) => 1 - Math.pow(1 - u, 3)

function softenShadows(root) {
  root.traverse((n) => {
    if (n.isMesh) { n.castShadow = true; n.receiveShadow = true }
  })
}

// Measure a detached model. Bounds include the root's own transform.
function measure(root) {
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  return { box, size: box.getSize(new THREE.Vector3()), centre: box.getCenter(new THREE.Vector3()) }
}

// Blue strokes from the GLB's own wall and glass edges, in paper space.
function sheetLines(meshes) {
  const segs = []
  meshes.forEach((mesh) => {
    mesh.updateWorldMatrix(true, false)
    const edges = new THREE.EdgesGeometry(mesh.geometry, 1)
    const pos = edges.attributes.position
    const a = new THREE.Vector3(), b = new THREE.Vector3()
    for (let i = 0; i < pos.count; i += 2) {
      a.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      b.fromBufferAttribute(pos, i + 1).applyMatrix4(mesh.matrixWorld)
      segs.push([a.clone(), b.clone()])
    }
    edges.dispose()
  })
  segs.sort((p, q) => (p[0].z + p[1].z) - (q[0].z + q[1].z))
  const lines = new Float32Array(segs.length * 6)
  const tips = new Float32Array(segs.length * 3)
  segs.forEach(([a, b], i) => {
    lines.set([a.x, 0, a.z, b.x, 0, b.z], i * 6)
    tips.set([(a.x + b.x) / 2, 0, (a.z + b.z) / 2], i * 3)
  })
  return { lines, tips, segments: segs.length }
}

// Plan: plan_surface fitted to the paper. Returns the walls' footprint in paper space.
function buildSheet(scene, texture) {
  texture.colorSpace = THREE.SRGBColorSpace
  texture.flipY = false
  texture.needsUpdate = true

  const root = new THREE.Group(), model = scene.clone(true)
  softenShadows(model)
  root.add(model)

  const surf = model.getObjectByName('plan_surface')
  const surfBox = new THREE.Box3().setFromObject(surf ?? model)
  const size = surfBox.getSize(new THREE.Vector3())
  const centre = surfBox.getCenter(new THREE.Vector3())
  const k = Math.min(PAPER_W / (size.x || 1), PAPER_L / (size.z || 1))
  model.position.set(-centre.x, -surfBox.min.y, -centre.z)
  root.scale.setScalar(k)
  root.updateMatrixWorld(true)

  const surfaceMats = []
  if (surf?.isMesh) {
    const src = Array.isArray(surf.material) ? surf.material : [surf.material]
    const mats = src.map((s) => {
      const m = s.clone()
      m.map = texture
      m.transparent = true
      m.opacity = 0
      m.depthWrite = false
      m.needsUpdate = true
      surfaceMats.push(m)
      return m
    })
    surf.material = Array.isArray(surf.material) ? mats : mats[0]
  } else {
    console.error('The floor-plan GLB is missing its plan_surface mesh.')
  }

  const layers = ['walls', 'furniture', 'window_glass']
    .map((n) => model.getObjectByName(n))
    .filter(Boolean)
  layers.forEach((l) => { l.visible = false })

  const walls = model.getObjectByName('walls')
  const footprint = new THREE.Box3().setFromObject(walls ?? surf ?? model)

  const meshes = ['walls', 'window_glass']
    .map((n) => model.getObjectByName(n))
    .filter((m) => m?.isMesh)
  const { lines, tips, segments } = sheetLines(meshes)

  return { root, layers, surfaceMats, lines, tips, segments, footprint }
}

// Ink: a dark core line plus a wider soft halo.
function buildInk(lines) {
  const geo = new LineSegmentsGeometry().setPositions(lines)
  const core = new LineMaterial({ color: 0x1d7fc4, linewidth: 2, transparent: true, depthTest: false })
  const halo = new LineMaterial({ color: 0x55c9ff, linewidth: 7, transparent: true, opacity: 0.2, depthTest: false })
  const coreObj = new LineSegments2(geo, core)
  const haloObj = new LineSegments2(geo, halo)
  coreObj.frustumCulled = false
  haloObj.frustumCulled = false
  return { geo, core, halo, coreObj, haloObj }
}

function makeGlowTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const x = c.getContext('2d')
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(29,127,196,0.95)')
  g.addColorStop(0.35, 'rgba(85,201,255,0.5)')
  g.addColorStop(1, 'rgba(85,201,255,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

function makeSteamTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const x = c.getContext('2d')
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.35)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  x.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 12; i++) {
    x.beginPath()
    x.arc(20 + Math.random() * 88, 20 + Math.random() * 88, 6 + Math.random() * 14, 0, Math.PI * 2)
    x.fillStyle = 'rgba(0,0,0,0.5)'
    x.fill()
  }
  return new THREE.CanvasTexture(c)
}

// Table: fitted to TABLE_W x TABLE_D x TABLE_TOP, standing on y = 0.
function fitTable(scene) {
  const root = new THREE.Group(), m = scene.clone(true)
  softenShadows(m)
  root.add(m)
  const r = measure(root)
  m.position.set(-r.centre.x, -r.box.min.y, -r.centre.z)
  const longX = r.size.x >= r.size.z
  root.scale.set(
    (longX ? TABLE_W : TABLE_D) / (r.size.x || 1),
    TABLE_TOP / (r.size.y || 1),
    (longX ? TABLE_D : TABLE_W) / (r.size.z || 1)
  )
  return root
}

// Drop pink eraser meshes from the pens.
function removeEraser(root) {
  const pinkMeshes = []
  root.traverse((n) => {
    if (!n.isMesh) return
    const mats = Array.isArray(n.material) ? n.material : [n.material]
    const isEraser = mats.some((m) => {
      const c = m.color
      return /eras/i.test(m.name || '') || (c && c.r > 0.45 && c.r > c.g * 1.6 && c.r > c.b * 1.25)
    })
    if (isEraser) pinkMeshes.push(n)
  })
  pinkMeshes.forEach((n) => n.parent?.remove(n))
}

// Prop: fitted so its longest side equals def.len, standing on its base at y = 0.
// flat props try three lays and keep the lowest. userData.top is the height after scaling.
function fitProp(scene, { len, flat, noEraser }) {
  const root = new THREE.Group(), m = scene.clone(true)
  softenShadows(m)
  if (noEraser) removeEraser(m)
  root.add(m)

  if (flat) {
    let best = null
    for (const rot of [[0, 0, 0], [0, 0, Math.PI / 2], [Math.PI / 2, 0, 0]]) {
      m.rotation.set(...rot)
      const h = measure(root).size.y
      if (!best || h < best.h) best = { h, rot }
    }
    m.rotation.set(...best.rot)
  }

  const r = measure(root)
  m.position.set(-r.centre.x, -r.box.min.y, -r.centre.z)
  const s = len / (Math.max(r.size.x, r.size.y, r.size.z) || 1)
  root.scale.setScalar(s)
  root.userData.top = r.size.y * s
  return root
}

// Building coordinates -> paper coordinates. The building spans x -6..6, z -4..4.5.
function mapFor(fp) {
  const sx = (fp.max.x - fp.min.x) / 12
  const sz = (fp.max.z - fp.min.z) / 8.5
  return {
    s: (sx + sz) / 2,
    bx: (x) => fp.min.x + ((x + 6) / 12) * (fp.max.x - fp.min.x),
    bz: (z) => fp.min.z + ((z + 4) / 8.5) * (fp.max.z - fp.min.z),
  }
}

// A box that rises from the paper, with its base on the plane.
function RiseWall({ x1, z1, x2, z2, t, h, rng, color, map }) {
  const g = useRef(), mat = useRef()
  const target = useMemo(() => new THREE.Color(color), [color])
  const p1 = [map.bx(x1), map.bz(z1)], p2 = [map.bx(x2), map.bz(z2)]
  const dx = p2[0] - p1[0], dz = p2[1] - p1[1]
  const len = Math.hypot(dx, dz)
  useFrame(() => {
    const k = E(anim.p, rng)
    g.current.visible = k > 0.002
    g.current.scale.y = Math.max(0.001, k)
    mat.current.color.set(CONC).lerp(target, E(anim.p, R.finish))
  })
  return (
    <group ref={g} position={[(p1[0] + p2[0]) / 2, 0, (p1[1] + p2[1]) / 2]} rotation={[0, -Math.atan2(dz, dx), 0]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[len, h, t]} />
        <meshStandardMaterial ref={mat} color={CONC} roughness={0.9} />
      </mesh>
    </group>
  )
}

// Glass panes fade and grow in with the same windows as the 3D model.
function GlassPane({ g, map }) {
  const grp = useRef()
  const rng = g.door ? stag(R.door, 2, 3, 0.6) : stag(R.glass, g.i, 3, 0.6)
  const w = g.alongX ? g.w * map.s : 0.04 * map.s
  const d = g.alongX ? 0.04 * map.s : g.w * map.s
  const h = g.h * map.s
  useFrame(() => {
    const k = E(anim.p, rng)
    grp.current.visible = k > 0.002
    grp.current.scale.y = Math.max(0.001, k)
  })
  return (
    <group ref={grp} position={[map.bx(g.x), g.y * map.s, map.bz(g.z)]}>
      <mesh castShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#bfd8e6" roughness={0.05} metalness={0.1} transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </group>
  )
}

// Floor plates grow with the slab, then take their finish colour.
function Plate({ p, map }) {
  const [x1, x2, z1, z2, c] = p
  const cx = (map.bx(x1) + map.bx(x2)) / 2
  const cz = (map.bz(z1) + map.bz(z2)) / 2
  const w = Math.abs(map.bx(x2) - map.bx(x1)) - 0.05
  const d = Math.abs(map.bz(z2) - map.bz(z1)) - 0.05
  const target = useMemo(() => new THREE.Color(c), [c])
  const g = useRef(), mat = useRef()
  useFrame(() => {
    const k = E(anim.p, R.slab)
    g.current.visible = k > 0.002
    g.current.scale.y = Math.max(0.001, k)
    mat.current.color.set(CONC).lerp(target, E(anim.p, R.finish))
  })
  return (
    <group ref={g} position={[cx, 0.03, cz]}>
      <mesh receiveShadow>
        <boxGeometry args={[w, 0.03, d]} />
        <meshStandardMaterial ref={mat} color={CONC} roughness={0.35} />
      </mesh>
    </group>
  )
}

// Furniture: each item's boxes rise in at its own stagger.
function FurnitureItem({ item, rng, map }) {
  const g = useRef()
  useFrame(() => {
    const k = E(anim.p, rng)
    g.current.visible = k > 0.002
    g.current.scale.y = Math.max(0.001, k)
  })
  return (
    <group ref={g} position={[map.bx(item.at[0]), 0, map.bz(item.at[1])]} rotation={[0, item.rot || 0, 0]}>
      {(item.parts || []).map((p, i) => {
        if (p.t === 'glow' || p.t === 'ico') return null
        return (
          <mesh key={i} position={[p.p[0] * map.s, p.p[1] * map.s, p.p[2] * map.s]} castShadow receiveShadow>
            <boxGeometry args={p.s.map((v) => v * map.s)} />
            <meshStandardMaterial color={p.c} roughness={p.r ?? 0.8} metalness={p.m ?? 0} />
          </mesh>
        )
      })}
    </group>
  )
}

// The whole building, built on the paper plan in the same order as the 3D model.
function PaperBuild({ footprint }) {
  const map = useMemo(() => mapFor(footprint), [footprint])
  const hWall = WALL_H * map.s
  const fw = footprint.max.x - footprint.min.x
  const fd = footprint.max.z - footprint.min.z
  const ceil = useRef(), slab = useRef()

  const furnRngs = useMemo(() => {
    const main = FURNITURE.filter((f) => !f.decor).length
    let mi = 0
    return FURNITURE.map((f) => (f.decor ? R.decor : stag(R.furn, mi++, main, 0.45)))
  }, [])

  useFrame(() => {
    const p = anim.p
    const lift = 1 - E(p, R.ceilDown) + E(p, R.ceilUp) - E(p, R.ceilBack)
    ceil.current.position.y = hWall * (1 + 2.2 * lift)
    ceil.current.visible = p > R.ceilDown[0]
    slab.current.scale.y = Math.max(0.001, E(p, R.slab))
    slab.current.visible = p > R.slab[0]
  })

  return (
    <group>
      <mesh ref={slab} position={[0, 0.05, 0]} receiveShadow castShadow>
        <boxGeometry args={[fw, 0.1, fd]} />
        <meshStandardMaterial color={CONC} roughness={0.95} />
      </mesh>

      {PLATES.map((p, i) => <Plate key={'pl' + i} p={p} map={map} />)}

      {EXT_WALLS.map((a, i) => (
        <RiseWall key={'e' + i} x1={a[0]} z1={a[1]} x2={a[2]} z2={a[3]} t={0.24 * map.s} h={hWall}
          rng={stag(R.ext, i, EXT_WALLS.length, 0.6)} color="#eeebe5" map={map} />
      ))}
      {INT_WALLS.map((a, i) => (
        <RiseWall key={'i' + i} x1={a[0]} z1={a[1]} x2={a[2]} z2={a[3]} t={0.14 * map.s} h={hWall}
          rng={stag(R.int, i, INT_WALLS.length, 0.55)} color={i % 2 ? '#d9d3c8' : '#eeebe5'} map={map} />
      ))}

      {GLASS.filter((g) => g.x !== -6).map((g, i) => <GlassPane key={'g' + i} g={g} map={map} />)}

      <mesh ref={ceil} position={[0, hWall, 0]} receiveShadow>
        <boxGeometry args={[fw * 0.98, 0.05, fd * 0.98]} />
        <meshStandardMaterial color="#f1eee9" roughness={0.9} transparent opacity={0.85} />
      </mesh>

      {FURNITURE.map((f, i) => <FurnitureItem key={f.id} item={f} rng={furnRngs[i]} map={map} />)}
    </group>
  )
}

function Table() {
  const { scene } = useGLTF(MODEL.table)
  const obj = useMemo(() => fitTable(scene), [scene])
  return <primitive object={obj} />
}

function TableFallback() {
  return (
    <mesh position={[0, TABLE_TOP / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[TABLE_W, TABLE_TOP, TABLE_D]} />
      <meshStandardMaterial color="#6b4a2e" roughness={0.6} />
    </mesh>
  )
}

function PlanSheet() {
  const { scene } = useGLTF(MODEL.plan)
  const texture = useTexture(MODEL.planTexture)
  const sheet = useMemo(() => buildSheet(scene, texture), [scene, texture])
  const ink = useMemo(() => buildInk(sheet.lines), [sheet])
  const glow = useMemo(makeGlowTexture, [])
  const roll = useRef(), rollEdge = useRef(), rollSpin = useRef()
  const draw = useRef(), scan = useRef(), tip = useRef()

  useFrame((state) => {
    const p = anim.p
    const rp = smooth(p, ...ROLL)
    const dp = smooth(p, ...DRAW)
    const fade = 1 - smooth(p, ...R.slab)
    const t = state.clock.elapsedTime
    const canvas = state.gl.domElement

    roll.current.scale.z = Math.max(0.001, rp)
    roll.current.position.z = (-PAPER_L / 2) * (1 - rp)
    rollEdge.current.position.z = -PAPER_L / 2 + PAPER_L * rp
    rollEdge.current.visible = rp > 0.001 && rp < 0.995
    rollSpin.current.rotation.x = -(PAPER_L * rp) / ROLL_R

    // The GLB's flat walls are only needed while the blueprint is drawn.
    sheet.layers.forEach((node) => { node.visible = p > DRAW[0] && p < R.slab[0] })

    const tex = smooth(p, ...PLAN_TEXTURE_IN)
    sheet.surfaceMats.forEach((m) => { m.opacity = tex; m.depthWrite = tex >= 0.99 })

    const drawing = dp > 0.001 && dp < 0.995
    ink.geo.instanceCount = Math.floor(sheet.segments * dp)
    ink.core.resolution.set(canvas.width, canvas.height)
    ink.halo.resolution.set(canvas.width, canvas.height)
    ink.core.opacity = 0.95 * fade
    ink.halo.opacity = (drawing ? 0.35 : 0.14 + 0.06 * Math.sin(t * 1.6)) * fade

    draw.current.visible = p > DRAW[0] && fade > 0.01
    const idx = Math.min(sheet.segments - 1, Math.max(0, Math.floor(sheet.segments * dp) - 1))
    tip.current.visible = drawing
    tip.current.position.set(sheet.tips[idx * 3], 0.04, sheet.tips[idx * 3 + 2])
    tip.current.material.opacity = 0.7 + 0.3 * Math.sin(t * 8)
    scan.current.visible = drawing
    scan.current.position.z = -PAPER_L / 2 + PAPER_L * dp
  })

  return (
    <>
      <group ref={roll} position={[0, PAPER_Y, -PAPER_L / 2]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
          <planeGeometry args={[PAPER_W, PAPER_L]} />
          <meshStandardMaterial color="#eee5d4" roughness={0.92} side={THREE.DoubleSide} />
        </mesh>
        <primitive object={sheet.root} />
        <group ref={draw} position={[0, 0.03, 0]} visible={false}>
          <primitive object={ink.haloObj} />
          <primitive object={ink.coreObj} />
          <sprite ref={tip} scale={[1.4, 1.4, 1]} renderOrder={5}>
            <spriteMaterial map={glow} transparent depthTest={false} />
          </sprite>
          <mesh ref={scan} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[PAPER_W, 0.05]} />
            <meshBasicMaterial color="#1d7fc4" transparent opacity={0.35} depthWrite={false} />
          </mesh>
        </group>
        <PaperBuild footprint={sheet.footprint} />
      </group>

      <group ref={rollEdge} position={[0, PAPER_Y + ROLL_R, -PAPER_L / 2]}>
        <group ref={rollSpin}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[ROLL_R, ROLL_R, PAPER_W, 24]} />
            <meshStandardMaterial color="#eee3d0" roughness={0.88} />
          </mesh>
        </group>
      </group>
    </>
  )
}

// Rising steam from the cup.
function Steam({ top, start }) {
  const tex = useMemo(makeSteamTexture, [])
  const PUFFS = 8
  const sprites = useRef([])

  useFrame((state) => {
    const on = anim.p > start + 0.02
    const t = state.clock.elapsedTime
    sprites.current.forEach((sp, i) => {
      if (!sp) return
      sp.visible = on
      const life = (t * 0.12 + i / PUFFS) % 1
      const env = Math.sin(life * Math.PI)
      const size = 0.35 + (i % 3) * 0.15
      sp.position.set(
        Math.sin(t * 0.6 + i * 1.7) * 0.08 * life,
        top + 0.05 + life * 1.6,
        Math.cos(t * 0.5 + i) * 0.06 * life
      )
      sp.scale.setScalar(size + life * 1.2)
      sp.material.opacity = env * 0.4
    })
  })

  return (
    <group>
      {Array.from({ length: PUFFS }, (_, i) => (
        <sprite key={i} ref={(el) => (sprites.current[i] = el)}>
          <spriteMaterial map={tex} transparent depthWrite={false} opacity={0} color="#ffffff" />
        </sprite>
      ))}
    </group>
  )
}

// Prop lands from above; each falls a different height and drifts a different distance (parallax).
function Prop({ def, index }) {
  const { scene } = useGLTF(def.src)
  const obj = useMemo(() => fitProp(scene, def), [scene, def])
  const g = useRef()
  const start = PROP_IN[0] + index * PROP_STAGGER
  const dur = PROP_IN[1] - PROP_IN[0]

  useFrame(() => {
    const e = easeOut(clamp01((anim.p - start) / dur))
    const left = 1 - e
    g.current.visible = anim.p > start
    g.current.position.set(
      def.at[0] + def.drift[0] * left,
      PROP_Y + def.drop * left,
      def.at[1] + def.drift[1] * left
    )
    g.current.scale.setScalar(0.8 + 0.2 * e)
  })

  return (
    <group ref={g} rotation={[0, def.yaw, 0]}>
      <primitive object={obj} />
      {def.steam && <Steam top={obj.userData.top} start={start} />}
    </group>
  )
}

// Top-down camera: wide over the table, then closes on the paper and follows the pen.
// A slight sideways slide during the landing gives depth parallax between items.
function TopCamera() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  useEffect(() => {
    camera.up.set(0, 0, -1)
    camera.fov = 22
    camera.near = 0.5
    camera.far = 200
    camera.updateProjectionMatrix()
  }, [camera])

  useFrame(() => {
    const p = anim.p
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)
    const aspect = size.width / size.height
    const fit = (hw, hh) => Math.max(hh / t, hw / (t * aspect))
    const wide = fit(TABLE_W / 2 + 0.5, TABLE_D / 2 + 0.5)
    const close = fit((PAPER_W / 2) * 1.12, (PAPER_L / 2) * 1.2)
    const z = smooth(p, S(0, 0.6)[0], S(1, 0.2)[0])
    const d = THREE.MathUtils.lerp(wide, close, z)
    const scanZ = -PAPER_L / 2 + PAPER_L * smooth(p, ...DRAW)
    const slide = (1 - smooth(p, PROP_IN[0], PROP_IN[1] + 0.02)) * 1.2
    camera.position.set(slide, TABLE_TOP + d, 0)
    camera.lookAt(0, TABLE_TOP, scanZ * 0.5 * z)
  })

  return null
}

// Keeps the stage alive if a GLB fails to load.
class Safe extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e) { console.error('[tabletop] model failed to load', e) }
  render() { return this.state.failed ? (this.props.fallback ?? null) : this.props.children }
}

function Scene() {
  return (
    <group rotation-y={-0.14}>
      <Safe fallback={<TableFallback />}>
        <Suspense fallback={null}><Table /></Suspense>
      </Safe>
      <Safe>
        <Suspense fallback={null}><PlanSheet /></Suspense>
      </Safe>
      {PROPS.map((def, i) => (
        <Safe key={i}>
          <Suspense fallback={null}><Prop def={def} index={i} /></Suspense>
        </Safe>
      ))}
    </group>
  )
}

export default function TabletopStage() {
  return (
    <Canvas
      frameloop="always"
      shadows
      dpr={[1, 1.5]}
      camera={{ fov: 22, near: 0.5, far: 200, position: [0, TABLE_TOP + 30, 0] }}
      gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
      aria-label="Top view of an architectural drafting table"
    >
      <TopCamera />
      <ambientLight intensity={1.1} />
      <directionalLight
        position={[6, 30, 10]}
        intensity={2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={80}
      />
      <directionalLight position={[-10, 14, -6]} intensity={0.7} color="#f0c891" />
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  )
}