import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { anim } from '../lib/state'
import { E } from '../lib/timing'
import { R } from '../animations/constructionTimeline'

const GY = -9.3
const ROAD_Z = 32
const ROAD_X = 30
const ROAD = new THREE.MeshStandardMaterial({ color: '#383b3d', roughness: 0.96 })
const WALK = new THREE.MeshStandardMaterial({ color: '#aaa89f', roughness: 0.9 })
const ROAD_MARK = new THREE.MeshBasicMaterial({ color: '#e5dec9' })
const TRIM = new THREE.MeshStandardMaterial({ color: '#a9aaa5', roughness: 0.8 })
const HVAC = new THREE.MeshStandardMaterial({ color: '#596064', roughness: 0.86 })
const TREE_BARK = new THREE.MeshStandardMaterial({ color: '#594331', roughness: 1 })
const TREE_LEAVES = new THREE.MeshStandardMaterial({ color: '#416345', roughness: 1 })
const WALLS = [
  new THREE.MeshStandardMaterial({ color: '#b7b2a8', roughness: 0.86 }),
  new THREE.MeshStandardMaterial({ color: '#8e999b', roughness: 0.72, metalness: 0.12 }),
  new THREE.MeshStandardMaterial({ color: '#c3c0b7', roughness: 0.82 }),
  new THREE.MeshStandardMaterial({ color: '#828d92', roughness: 0.68, metalness: 0.16 })
]
const GLASS = new THREE.MeshStandardMaterial({ color: '#7897a5', roughness: 0.22, metalness: 0.42 })
const LIT_GLASS = new THREE.MeshStandardMaterial({
  color: '#f5cb91',
  emissive: '#ffb86a',
  emissiveIntensity: 0.05,
  roughness: 0.28,
  metalness: 0.18
})
const WINDOW_GEO = new THREE.BoxGeometry(1.25, 1.38, 0.08)
const TREE_TRUNK = new THREE.CylinderGeometry(0.14, 0.25, 2, 7)
const TREE_CROWN = new THREE.IcosahedronGeometry(1.25, 1)

const BUILDINGS = [
  { x: -43, z: 43, w: 14, d: 12, h: 10.8, tone: 0, seed: 1 },
  { x: 43, z: 43, w: 14, d: 12, h: 13.2, tone: 1, seed: 2 },
  { x: -43, z: -42, w: 14, d: 13, h: 9.6, tone: 2, seed: 3 },
  { x: 43, z: -42, w: 14, d: 13, h: 12, tone: 3, seed: 4 }
]

const TREES = [
  [-25, 24, 0.9], [-18, 26, 1], [-10, 24, 0.85], [10, 24, 0.9], [18, 26, 1], [25, 24, 0.9],
  [-25, -22, 0.95], [-17, -25, 0.85], [-8, -23, 1], [9, -23, 0.9], [18, -25, 1], [25, -21, 0.85],
  [-25, 8, 0.9], [-24, -8, 1], [24, 8, 0.85], [24, -8, 0.95],
  [-24, 42, 0.8], [-18, 45, 0.9], [18, 45, 0.9], [24, 42, 0.8]
]

function Surface({ position, size, material, receiveShadow = false }) {
  return (
    <mesh position={position} receiveShadow={receiveShadow}>
      <boxGeometry args={size} />
      <primitive object={material} attach="material" />
    </mesh>
  )
}

function Roads() {
  const marks = useMemo(() => {
    const horizontal = []
    const vertical = []
    for (let x = -66; x <= 66; x += 6) {
      if (Math.abs(x - ROAD_X) > 8 && Math.abs(x) > 5) horizontal.push(x)
    }
    for (let z = -66; z <= 66; z += 6) {
      if (Math.abs(z - ROAD_Z) > 8 && Math.abs(z) > 5) vertical.push(z)
    }
    return { horizontal, vertical }
  }, [])

  return (
    <group>
      <Surface position={[0, 0.035, ROAD_Z]} size={[136, 0.08, 7]} material={ROAD} receiveShadow />
      <Surface position={[ROAD_X, 0.04, 0]} size={[7, 0.08, 136]} material={ROAD} receiveShadow />
      {[ROAD_Z - 4.15, ROAD_Z + 4.15].map((z) => (
        <Surface key={`h${z}`} position={[0, 0.06, z]} size={[136, 0.12, 0.9]} material={WALK} receiveShadow />
      ))}
      {[ROAD_X - 4.15, ROAD_X + 4.15].map((x) => (
        <Surface key={`v${x}`} position={[x, 0.065, 0]} size={[0.9, 0.12, 136]} material={WALK} receiveShadow />
      ))}
      <Surface position={[0, 0.055, 21]} size={[2.6, 0.1, 13]} material={WALK} receiveShadow />
      {marks.horizontal.map((x) => (
        <Surface key={`hm${x}`} position={[x, 0.085, ROAD_Z]} size={[2.4, 0.015, 0.12]} material={ROAD_MARK} />
      ))}
      {marks.vertical.map((z) => (
        <Surface key={`vm${z}`} position={[ROAD_X, 0.09, z]} size={[0.12, 0.015, 2.4]} material={ROAD_MARK} />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <Surface key={`hc${i}`} position={[-2.7 + i * 0.9, 0.09, ROAD_Z]} size={[0.42, 0.02, 5.2]} material={ROAD_MARK} />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <Surface key={`vc${i}`} position={[ROAD_X, 0.095, -2.7 + i * 0.9]} size={[5.2, 0.02, 0.42]} material={ROAD_MARK} />
      ))}
    </group>
  )
}

function windowLayout(building) {
  const clear = []
  const lit = []
  const rows = Math.floor(building.h / 3)
  const frontCount = Math.max(3, Math.floor(building.w / 2.5))
  const sideCount = Math.max(3, Math.floor(building.d / 2.5))
  const add = (x, y, z, rotation, index) => {
    const list = (index + building.seed) % 5 === 0 ? lit : clear
    list.push({ x, y, z, rotation })
  }

  for (let row = 0; row < rows; row++) {
    const y = 1.55 + row * 3
    for (let i = 0; i < frontCount; i++) {
      const x = -building.w / 2 + ((i + 1) * building.w) / (frontCount + 1)
      const z = building.d / 2 + 0.04
      add(x, y, z, 0, row * 31 + i)
      add(x, y, -z, Math.PI, row * 31 + i + 2)
    }
    for (let i = 0; i < sideCount; i++) {
      const z = -building.d / 2 + ((i + 1) * building.d) / (sideCount + 1)
      const x = building.w / 2 + 0.04
      add(x, y, z, Math.PI / 2, row * 37 + i + 1)
      add(-x, y, z, -Math.PI / 2, row * 37 + i + 3)
    }
  }
  return { clear, lit }
}

function WindowInstances({ entries, material }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    entries.forEach(({ x, y, z, rotation }, i) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, rotation, 0)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [entries])
  if (!entries.length) return null
  return <instancedMesh ref={ref} args={[WINDOW_GEO, material, entries.length]} frustumCulled={false} />
}

function CampusBuilding({ building }) {
  const windows = useMemo(() => windowLayout(building), [building])
  const floorCount = Math.floor(building.h / 3)
  return (
    <group position={[building.x, 0, building.z]}>
      <mesh position={[0, building.h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[building.w, building.h, building.d]} />
        <primitive object={WALLS[building.tone]} attach="material" />
      </mesh>
      {Array.from({ length: floorCount }, (_, i) => (
        <mesh key={i} position={[0, i * 3 + 0.08, 0]}>
          <boxGeometry args={[building.w + 0.2, 0.12, building.d + 0.2]} />
          <primitive object={TRIM} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, building.h + 0.13, 0]}>
        <boxGeometry args={[building.w + 0.45, 0.26, building.d + 0.45]} />
        <primitive object={TRIM} attach="material" />
      </mesh>
      <mesh position={[0, 1.2, building.d / 2 + 0.07]}>
        <boxGeometry args={[1.8, 2.25, 0.08]} />
        <primitive object={GLASS} attach="material" />
      </mesh>
      <WindowInstances entries={windows.clear} material={GLASS} />
      <WindowInstances entries={windows.lit} material={LIT_GLASS} />
      {[[-3.4, -2.6], [3.3, -2.5]].map(([x, z], i) => (
        <mesh key={i} position={[x, building.h + 0.8, z]} castShadow>
          <boxGeometry args={[2.2, 1.35, 1.8]} />
          <primitive object={HVAC} attach="material" />
        </mesh>
      ))}
    </group>
  )
}

function TreeBelt() {
  const trunks = useRef()
  const crowns = useRef()
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    TREES.forEach(([x, z, scale], i) => {
      dummy.position.set(x, scale, z)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      trunks.current.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, scale * 2.45, z)
      dummy.scale.set(scale * 1.15, scale, scale * 1.15)
      dummy.updateMatrix()
      crowns.current.setMatrixAt(i, dummy.matrix)
    })
    trunks.current.instanceMatrix.needsUpdate = true
    crowns.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <>
      <instancedMesh ref={trunks} args={[TREE_TRUNK, TREE_BARK, TREES.length]} castShadow receiveShadow />
      <instancedMesh ref={crowns} args={[TREE_CROWN, TREE_LEAVES, TREES.length]} castShadow receiveShadow />
    </>
  )
}

export default function SiteContext() {
  const root = useRef()
  useFrame(() => {
    const reveal = E(anim.p, [R.extB[1], R.extT[1]])
    root.current.visible = reveal > 0.001
    root.current.scale.y = Math.max(0.001, reveal)
    LIT_GLASS.emissiveIntensity = 0.05 + anim.night * 0.8
  })

  return (
    <group ref={root} position={[0, GY, 0]} visible={false}>
      <Roads />
      {BUILDINGS.map((building) => <CampusBuilding key={building.seed} building={building} />)}
      <TreeBelt />
    </group>
  )
}
