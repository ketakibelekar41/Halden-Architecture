import { Component, Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'

const PAPER_W = 6.0
const PAPER_L = 4.0
const GROUND = 0.02
const DRAW_LINES = false // set true to bring back the blue line draw on the paper

const MODEL = {
  plan: '/models/Floor%20Plan%20On%20Draft%20Paper.glb',
  planTexture: '/models/Blueprint%20plan%20on%20paper.png',
  eraser: '/models/Eraser.glb',
  compass: '/models/Compass.glb',
  pencil: '/models/mechanical-pencil.glb',
}

// Desk items: eraser, compass and pencil.
// Fixed landing spots, drop heights and spins, so every load looks the same.
const PROPS = [
  { key: 'eraser', src: MODEL.eraser, len: 0.8, at: [1.9, 4.3], yaw: 0.4, spin: 1.2, height: 6, tilt: 0.25 },
  { key: 'compass', src: MODEL.compass, len: 1.9, flat: true, at: [-4.4, 0.6], yaw: 1.2, spin: -0.8, height: 6.5, tilt: -0.2 },
  { key: 'pencil', src: MODEL.pencil, len: 1.9, flat: true, at: [3.0, -3.6], yaw: -0.5, spin: 0.9, height: 7, tilt: 0.15 },
]

// Load-time timeline, in seconds from mount.
const PAPER_AT = 0.3
const PAPER_DUR = 1.4
const TOOL_AT = 0.9
const TOOL_STAGGER = 0.14
const TOOL_DUR = 1.1
const LINES_AT = 2.0
const LINES_DUR = 1.6

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const easeOut = (u) => 1 - Math.pow(1 - u, 3)

class Safe extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e) { console.error('[hero desk] model failed to load', e) }
  render() { return this.state.failed ? null : this.props.children }
}

function measure(root) {
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  return { box, size: box.getSize(new THREE.Vector3()), centre: box.getCenter(new THREE.Vector3()) }
}

function softenShadows(root) {
  root.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true } })
}

// Fit a tool so its longest side equals def.len, with its base on y = 0.
function fitProp(scene, { len, flat }) {
  const root = new THREE.Group(), m = scene.clone(true)
  softenShadows(m)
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
  root.scale.setScalar(len / (Math.max(r.size.x, r.size.y, r.size.z) || 1))
  return root
}

// Blue strokes from the GLB's wall and glass edges (only used when DRAW_LINES is true).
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
  segs.forEach(([a, b], i) => lines.set([a.x, 0, a.z, b.x, 0, b.z], i * 6))
  return { lines, segments: segs.length }
}

// Uses the GLB as it is. The PNG is only applied if the GLB's paper material has no map of its own.
function buildPaper(scene, texture) {
  texture.colorSpace = THREE.SRGBColorSpace
  texture.flipY = false
  texture.needsUpdate = true

  const root = new THREE.Group(), model = scene.clone(true)
  model.traverse((n) => { if (n.isMesh) { n.receiveShadow = true; n.castShadow = true } })
  root.add(model)

  const surf = model.getObjectByName('plan_surface')
  const box = new THREE.Box3().setFromObject(surf ?? model)
  const size = box.getSize(new THREE.Vector3())
  const c = box.getCenter(new THREE.Vector3())
  const k = Math.min(PAPER_W / (size.x || 1), PAPER_L / (size.z || 1))
  model.position.set(-c.x, -box.min.y, -c.z)
  root.scale.setScalar(k)
  root.updateMatrixWorld(true)

  if (surf?.isMesh) {
    const src = Array.isArray(surf.material) ? surf.material[0] : surf.material
    if (!src.map) {
      const m = src.clone()
      m.map = texture
      m.needsUpdate = true
      surf.material = m
    }
  }

  if (!DRAW_LINES) return { root, lines: null, segments: 0 }
  const meshes = ['walls', 'window_glass'].map((n) => model.getObjectByName(n)).filter((m) => m?.isMesh)
  return { root, ...sheetLines(meshes) }
}

// The paper flies down, tilted, and settles flat. Hover spins it 360°, and dragging turns it by hand.
function Paper() {
  const { scene } = useGLTF(MODEL.plan)
  const texture = useTexture(MODEL.planTexture)
  const sheet = useMemo(() => buildPaper(scene, texture), [scene, texture])
  const wrap = useRef()
  const spin = useRef()
  const geo = useRef()
  const t0 = useRef(-1)
  const yaw = useRef(0)
  const yawVel = useRef(0)
  const hover = useRef(false)
  const drag = useRef(null)

  useEffect(() => {
    const move = (e) => {
      if (!drag.current) return
      yaw.current += (e.clientX - drag.current.x) * 0.012
      drag.current.x = e.clientX
    }
    const up = () => {
      drag.current = null
      document.body.style.cursor = hover.current ? 'grab' : ''
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [])

  useFrame((state, dt) => {
    if (!wrap.current) return
    if (t0.current < 0) t0.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - t0.current

    // Landing
    const u = clamp01((t - PAPER_AT) / PAPER_DUR)
    const air = 1 - easeOut(u)
    const flutter = Math.sin(t * 9) * 0.12 * air
    wrap.current.position.set(0, 4.5 * air, -2 * air)
    wrap.current.rotation.set(1.0 * air + flutter, 0, 0.35 * air)

    // Hover spin, eased in and out. Drag adds to the yaw directly.
    const target = hover.current && !drag.current ? 1.1 : 0
    yawVel.current += (target - yawVel.current) * Math.min(1, dt * 4)
    yaw.current += yawVel.current * dt
    if (spin.current) spin.current.rotation.y = yaw.current

    if (DRAW_LINES && geo.current) {
      const d = clamp01((t - LINES_AT) / LINES_DUR)
      geo.current.setDrawRange(0, Math.floor(sheet.segments * easeOut(d)) * 2)
    }
  })

  return (
    <group ref={wrap}>
      <group
        ref={spin}
        onPointerOver={(e) => {
          e.stopPropagation()
          hover.current = true
          if (!drag.current) document.body.style.cursor = 'grab'
        }}
        onPointerOut={() => {
          hover.current = false
          if (!drag.current) document.body.style.cursor = ''
        }}
        onPointerDown={(e) => {
          e.stopPropagation()
          drag.current = { x: e.nativeEvent.clientX }
          document.body.style.cursor = 'grabbing'
        }}
      >
        <primitive object={sheet.root} />
        {DRAW_LINES && sheet.lines && (
          <lineSegments position={[0, 0.03, 0]} frustumCulled={false}>
            <bufferGeometry ref={geo}>
              <bufferAttribute attach="attributes-position" array={sheet.lines} count={sheet.lines.length / 3} itemSize={3} />
            </bufferGeometry>
            <lineBasicMaterial color="#1d7fc4" transparent opacity={0.9} depthTest={false} />
          </lineSegments>
        )}
      </group>
    </group>
  )
}

// Soft radial blob used as a contact shadow under each tool.
let blobTex = null
function getBlob() {
  if (blobTex) return blobTex
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, 'rgba(0,0,0,0.9)')
  gr.addColorStop(0.5, 'rgba(0,0,0,0.35)')
  gr.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = gr
  x.fillRect(0, 0, 128, 128)
  blobTex = new THREE.CanvasTexture(c)
  return blobTex
}

// Each tool drops in from above with a shadow that tightens as it lands, then lifts and tilts on hover.
function Tool({ def, pos, index }) {
  const { scene } = useGLTF(def.src)
  const obj = useMemo(() => fitProp(scene, def), [scene, def])
  const g = useRef()
  const sh = useRef()
  const t0 = useRef(-1)
  const hover = useRef(false)
  const hovT = useRef(0)
   const r = useMemo(() => ({
    at: TOOL_AT + index * TOOL_STAGGER,
    yaw: def.yaw,
    spin: def.spin,
    height: def.height,
    tilt: def.tilt,
    drift: [0, 0],
  }), [def, index])
  const shadowSize = def.len * 0.9

  useFrame((state, dt) => {
    if (!g.current || !sh.current) return
    if (t0.current < 0) t0.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - t0.current
    const u = clamp01((t - r.at) / TOOL_DUR)
    const visible = u > 0
    g.current.visible = visible
    sh.current.visible = visible
    const air = 1 - easeOut(u)

    // Smooth damped approach to the hover target, then smoothstep.
    const target = hover.current ? 1 : 0
    hovT.current += (target - hovT.current) * (1 - Math.exp(-dt * 6))
    const k = hovT.current
    const h = k * k * (3 - 2 * k)

    const bob = Math.sin(state.clock.elapsedTime * 2.2) * 0.06 * h
    const wig = Math.sin(state.clock.elapsedTime * 3) * 0.12 * h

    const gx = pos[0] + r.drift[0] * air + Math.sign(pos[0] || 1) * 0.3 * h
    const gz = pos[1] + r.drift[1] * air + Math.sign(pos[1] || 1) * 0.3 * h

    g.current.position.set(gx, GROUND + r.height * air + 0.9 * h + bob, gz)
    g.current.rotation.set(r.tilt * air + 0.35 * h + wig, r.yaw + r.spin * air + 0.9 * h, wig)
    g.current.scale.setScalar(1 + 0.08 * h)

    // Shadow stays on the desk. It is faint in the air and deepens as the tool lands.
    sh.current.position.set(gx, 0.006, gz)
    sh.current.scale.setScalar(1 + 0.4 * h)
    sh.current.material.opacity = (0.6 - 0.35 * h) * (1 - 0.7 * air)
  })

  return (
    <>
      <mesh ref={sh} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
        <planeGeometry args={[shadowSize, shadowSize]} />
        <meshBasicMaterial map={getBlob()} transparent depthWrite={false} opacity={0.5} />
      </mesh>
      <group
        ref={g}
        onPointerOver={(e) => {
          e.stopPropagation()
          hover.current = true
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          hover.current = false
          document.body.style.cursor = ''
        }}
      >
        <primitive object={obj} />
      </group>
    </>
  )
}

// The paper's corners sweep a circle when it spins, so tools sit outside that circle.
const SAFE_R = Math.hypot(PAPER_W, PAPER_L) / 2 + 0.5

function layout(n) {
  const spots = []
  let tries = 0
  while (spots.length < n && tries < 2000) {
    tries++
    const a = Math.random() * Math.PI * 2
    const rad = SAFE_R + Math.random() * 0.7
    const x = Math.cos(a) * rad
    const z = Math.sin(a) * rad
    if (spots.some(([p, q]) => Math.hypot(p - x, q - z) < 1.6)) continue
    spots.push([x, z])
  }
  while (spots.length < n) spots.push([SAFE_R + 0.4, 0])
  return spots
}

function Camera() {
  const camera = useThree((s) => s.camera)
  useEffect(() => { camera.lookAt(0, 0, 0) }, [camera])
  return null
}

export default function HeroDesk() {
  const spots = useMemo(() => layout(PROPS.length), [])
  return (
    <div className="pointer-events-auto relative h-full w-full overflow-hidden" style={{ touchAction: 'none' }}>
      <Canvas
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ position: [0, 13, 8], fov: 30, near: 0.1, far: 100 }}
        gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
        aria-label="Floor plan on a draft sheet, with drafting tools landing around it"
      >
        <Camera />
        <ambientLight intensity={1.0} />
        <hemisphereLight args={['#ffffff', '#9a8a70', 1.1]} />
        <directionalLight
          position={[3, 12, 6]}
          intensity={1.8}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-7.5}
          shadow-camera-right={7.5}
          shadow-camera-top={7.5}
          shadow-camera-bottom={-7.5}
          shadow-camera-near={1}
          shadow-camera-far={40}
          shadow-bias={-0.0004}
        />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <shadowMaterial opacity={0.4} />
        </mesh>
        <Suspense fallback={null}>
          <Paper />
        </Suspense>
        {PROPS.map((def, i) => (
          <Safe key={def.key}>
            <Suspense fallback={null}>
              <Tool def={def} pos={spots[i]} index={i} />
            </Suspense>
          </Safe>
        ))}
      </Canvas>
    </div>
  )
}