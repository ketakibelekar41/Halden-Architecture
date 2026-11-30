import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { anim } from '../lib/state'
import { E } from '../lib/timing'
import { R, CONC, PLATES } from '../animations/constructionTimeline'
import { Finish } from './MaterialTransition'
export default function FoundationBuilder() {
  const slab = useRef(), foot = useRef(), plates = useRef()
  useFrame(() => {
    const k = E(anim.p, R.slab), y = (1 - k) * 3.5
    slab.current.position.y = -0.125 - y; foot.current.position.y = -0.5 - y
    slab.current.visible = foot.current.visible = k > 0.002
    plates.current.visible = k > 0.99
  })
  return (
    <group>
      <mesh ref={slab} receiveShadow castShadow><boxGeometry args={[12.4, 0.25, 8.4]} /><meshStandardMaterial color={CONC} roughness={0.95} /></mesh>
      <mesh ref={foot} receiveShadow><boxGeometry args={[13, 0.5, 9]} /><meshStandardMaterial color="#6b6e73" roughness={1} /></mesh>
      <group ref={plates}>
        {PLATES.map(([x1, x2, z1, z2, c], i) => (
          <mesh key={i} position={[(x1 + x2) / 2, 0.02, (z1 + z2) / 2]} receiveShadow>
            <boxGeometry args={[x2 - x1 - 0.06, 0.03, z2 - z1 - 0.06]} /><Finish to={c} roughness={0.35} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
