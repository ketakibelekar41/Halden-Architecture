import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { anim } from '../lib/state'
import { E, S, seg } from '../lib/timing'
import { R } from '../animations/constructionTimeline'
import { BLUEPRINT_POSITIONS, BLUEPRINT_SEGMENTS, BLUEPRINT_LABELS } from '../lib/blueprint'
// Phase 01: top-down CAD drawing. Lines are revealed with drawRange so they draw themselves in order.
export default function BlueprintLayer() {
  const root = useRef(), geo = useRef(), mat = useRef(), grid = useRef(), scan = useRef(), labels = useRef([])
  useFrame(() => {
    const p = anim.p, d = E(p, R.blueDraw), fade = 1 - E(p, R.blueFade)
    geo.current.setDrawRange(0, Math.floor(BLUEPRINT_SEGMENTS * d) * 2)
    // mat.current.opacity = fade; root.current.visible = fade > 0.01
        mat.current.opacity = fade; root.current.visible = true
    // grid.current.material.opacity = Math.min(1, 0.15 + seg(p, 0, 0.01) * 0.5) * (1 - E(p, R.gridFade))
        grid.current.material.opacity = Math.min(1, 0.15 + seg(p, 0, 0.01) * 0.5)
    scan.current.visible = d > 0.01 && d < 0.995; scan.current.position.z = -4 + 8 * d
    const lo = E(p, S(1, 0.4, 0.9)) * (1 - E(p, S(2, 0.3, 0.7)))
    labels.current.forEach((el) => el && (el.style.opacity = lo))
  })
  return (
    <group ref={root}>
      {/* <gridHelper ref={grid} args={[44, 88, '#2a6a8e', '#16354d']} material-transparent /> */}
            <gridHelper ref={grid} args={[600, 1200, '#2a6a8e', '#16354d']} material-transparent />
      <lineSegments frustumCulled={false}>
        <bufferGeometry ref={geo}><bufferAttribute attach="attributes-position" array={BLUEPRINT_POSITIONS} count={BLUEPRINT_POSITIONS.length / 3} itemSize={3} /></bufferGeometry>
        <lineBasicMaterial ref={mat} color="#8fdcff" transparent />
      </lineSegments>
      <mesh ref={scan} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <planeGeometry args={[13, 0.06]} /><meshBasicMaterial color="#7fd6ff" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {BLUEPRINT_LABELS.map(([t, x, z], i) => (
        <Html key={t} position={[x, 0, z]} center style={{ pointerEvents: 'none' }}>
          <div ref={(el) => (labels.current[i] = el)} className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[.14em] text-blue-cad" style={{ opacity: 0 }}>{t}</div>
        </Html>
      ))}
    </group>
  )
}
