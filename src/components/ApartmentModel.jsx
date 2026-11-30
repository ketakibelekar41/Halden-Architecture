import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { anim } from '../lib/state'
import { E } from '../lib/timing'
import { R } from '../animations/constructionTimeline'
import FoundationBuilder from './FoundationBuilder'
import WallAssembly from './WallAssembly'
import FurnitureAssembly from './FurnitureAssembly'
// One apartment, one geometry: blueprint, shell, finishes and furniture all share these coordinates.
export default function ApartmentModel() {
  const ceil = useRef()
  useFrame(() => {
    const p = anim.p
    ceil.current.position.y = 9 - 6.1 * E(p, R.ceilDown) + 6.1 * E(p, R.ceilUp) - 6.1 * E(p, R.ceilBack)
    ceil.current.visible = p > R.ceilDown[0]
  })
  return (
    <group>
      <FoundationBuilder />
      <WallAssembly />
      <mesh ref={ceil} position={[0, 9, 0]} receiveShadow><boxGeometry args={[12.6, 0.18, 8.6]} /><meshStandardMaterial color="#f1eee9" roughness={0.9} /></mesh>
      <FurnitureAssembly />
    </group>
  )
}
