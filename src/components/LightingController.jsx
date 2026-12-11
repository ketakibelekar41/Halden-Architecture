import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { anim } from '../lib/state'
import { E, S } from '../lib/timing'
import { activeLightT } from '../animations/constructionTimeline'
import { PENDANT_LIGHTS } from '../animations/furnitureData'
import { skyColors } from '../lib/sky'
const BLUE = new THREE.Color('#0a1020'), CHAR = new THREE.Color('#14171c')
// Sun/hemisphere, interior point lights, day-night blend and the background colour of each phase.
export default function LightingController() {
  const scene = useThree((s) => s.scene), gl = useThree((s) => s.gl)
  const sun = useRef(), hemi = useRef(), pts = useRef([]), tmp = useRef({ bg: new THREE.Color() })
  useEffect(() => { scene.background = new THREE.Color(BLUE); scene.fog = new THREE.Fog(BLUE, 60, 300) }, [scene])
  useFrame(() => {
    const p = anim.p, n = anim.night, lt = activeLightT(p, anim.room, n), { bg } = tmp.current
        bg.copy(BLUE).lerp(CHAR, E(p, S(2, 0.1, 0.5)))
    // bg.copy(BLUE).lerp(CHAR, E(p, S(2, 0.1, 0.5))).lerp(skyColors(n).hor, E(p, S(8, 0.1, 0.5)))
    scene.background?.copy(bg); scene.fog?.color.copy(bg)
    sun.current.intensity = (1.25 - 1.15 * n) * E(p, S(1, 0.5, 1))
    sun.current.color.set(n > 0.5 ? '#9fb4ff' : '#ffd9a8')
    hemi.current.intensity = 0.65 - 0.5 * n
    pts.current.forEach((l) => l && (l.intensity = lt * (1 + 1.5 * n)))
    gl.toneMappingExposure = 1.05 + 0.25 * n
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#dfe8f5', '#3a3530', 0.6]} />
      <directionalLight ref={sun} position={[16, 20, 18]} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.05}
        shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-camera-near={1} shadow-camera-far={70} />
      {PENDANT_LIGHTS.map((p, i) => <pointLight key={i} ref={(el) => (pts.current[i] = el)} position={p} color="#ffc98a" intensity={0} distance={8} decay={2} />)}
    </>
  )
}
