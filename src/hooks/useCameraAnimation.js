import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { cameraAt } from '../animations/cameraTimeline'
import { anim } from '../lib/state'
import { ROOMS } from '../data/rooms'
export function useCameraAnimation() {
  const { camera, size } = useThree()
  const v = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), [])
  useFrame(() => {
    cameraAt(anim.p, v.p, v.l)
    const r = anim.room && ROOMS[anim.room]
    if (r && anim.blend > 0.001) {
      let t = anim.blend; t = t * t * (3 - 2 * t)
      v.p.lerp(v.a.set(...r.cam), t); v.l.lerp(v.b.set(...r.look), t)
    }
    camera.position.copy(v.p); camera.lookAt(v.l)
    const fov = size.width / size.height < 0.9 ? 60 : 42
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
  })
}
