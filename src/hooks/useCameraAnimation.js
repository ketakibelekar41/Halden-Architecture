import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { cameraAt } from '../animations/cameraTimeline'
import { anim } from '../lib/state'
import { look } from '../lib/look'
import { ROOMS } from '../data/rooms'
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export function useCameraAnimation() {
  const { camera, size, gl } = useThree()
  const v = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), o: new THREE.Vector3(), d: new THREE.Vector3() }), [])
  // Cut-away: removes everything above roof height during the interior stages.
  // const clip = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.9), [])
    const clip = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.5), [])
  const prev = useRef({ p: 0, room: null })
  useFrame((_, dt) => {
    cameraAt(anim.p, v.p, v.l)

    // Dolly the camera in on the apartment for the interior stages (about 0.24–0.63 of the scroll).
    // const dolly = 1 - 0.3 * sm(0.2, 0.25, anim.p) + 0.3 * sm(0.6, 0.63, anim.p)
        const dolly = 1 - 0.38 * sm(0.2, 0.25, anim.p) + 0.38 * sm(0.7, 0.75, anim.p)
    v.p.sub(v.l).multiplyScalar(dolly).add(v.l)
    const r = anim.room && ROOMS[anim.room]
    if (r && anim.blend > 0.001) {
      let t = anim.blend; t = t * t * (3 - 2 * t)
      v.p.lerp(v.a.set(...r.cam), t); v.l.lerp(v.b.set(...r.look), t)
    }
    // Drag offset fades out as the page scrolls on, or a room is picked, so the path always resumes cleanly.
    const pv = prev.current, dp = Math.abs(anim.p - pv.p)
    if (anim.room !== pv.room) { look.ty = look.tp = 0; look.tz = 1; pv.room = anim.room }
    if (dp > 1e-5 && !look.drag) { const k = Math.exp(-dp * 70); look.ty *= k; look.tp *= k; look.tz = 1 + (look.tz - 1) * k }
    pv.p = anim.p
    const f = 1 - Math.exp(-dt * 10); look.yaw += (look.ty - look.yaw) * f; look.pitch += (look.tp - look.pitch) * f
    if (Math.abs(look.yaw) > 1e-4 || Math.abs(look.pitch) > 1e-4) {
      const dist = v.p.distanceTo(v.l), w = sm(7, 13, dist)
      // far away (exterior): orbit around the target; close (inside rooms): turn the head
      v.o.copy(v.p).sub(v.l); const R = v.o.length() || 1, el = Math.asin(THREE.MathUtils.clamp(v.o.y / R, -1, 1)), az = Math.atan2(v.o.x, v.o.z)
      const el2 = THREE.MathUtils.clamp(el + look.pitch, -0.15, 1.45), az2 = az - look.yaw
      v.a.set(R * Math.cos(el2) * Math.sin(az2), R * Math.sin(el2), R * Math.cos(el2) * Math.cos(az2)).add(v.l)
      v.d.copy(v.l).sub(v.p); const D = v.d.length() || 1, e1 = Math.asin(THREE.MathUtils.clamp(v.d.y / D, -1, 1)), a1 = Math.atan2(v.d.x, v.d.z)
      const e2 = THREE.MathUtils.clamp(e1 + look.pitch, -1.2, 1.2), a2 = a1 + look.yaw
      v.b.set(D * Math.cos(e2) * Math.sin(a2), D * Math.sin(e2), D * Math.cos(e2) * Math.cos(a2)).add(v.p)
      v.p.lerp(v.a, w); v.l.lerp(v.b, 1 - w)
    }
    look.z += (look.tz - look.z) * f

    camera.position.copy(v.p); camera.lookAt(v.l)
    // gl.clippingPlanes = anim.p > 0.2 && anim.p < 0.75 ? [clip] : []
    gl.clippingPlanes = look.roof && anim.p > 0.2 && anim.p < 0.75 ? [clip] : []
    // Move the apartment down the screen for the interior stages (same range as the dolly).
    const drop = 0.25 * sm(0.2, 0.25, anim.p) * (1 - sm(0.7, 0.75, anim.p))
    const h = size.height
    if (drop > 0.001) camera.setViewOffset(size.width, h, 0, drop * h, size.width, h)
    else camera.clearViewOffset()
    if (Math.abs(camera.zoom - look.z) > 1e-3) { camera.zoom = look.z; camera.updateProjectionMatrix() }

    // Wider lens through the fly-through so the whole apartment fits.
    const wide = 18 * sm(0.2, 0.25, anim.p) * (1 - sm(0.7, 0.75, anim.p))
    const fov = (size.width / size.height < 0.9 ? 60 : 42) + wide
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
  })
}
// import { useMemo, useRef } from 'react'
// import { useFrame, useThree } from '@react-three/fiber'
// import * as THREE from 'three'
// import { cameraAt } from '../animations/cameraTimeline'
// import { anim } from '../lib/state'
// import { look } from '../lib/look'
// import { ROOMS } from '../data/rooms'
// const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// export function useCameraAnimation() {
//   const { camera, size } = useThree()
//   const v = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), o: new THREE.Vector3(), d: new THREE.Vector3() }), [])
//   const prev = useRef({ p: 0, room: null })
//   useFrame((_, dt) => {
//     cameraAt(anim.p, v.p, v.l)

//     // Dolly the camera in on the apartment for the interior stages (about 0.24–0.63 of the scroll).
//     const dolly = 1 - 0.3 * sm(0.2, 0.25, anim.p) + 0.3 * sm(0.6, 0.63, anim.p)
//     v.p.sub(v.l).multiplyScalar(dolly).add(v.l)
//     const r = anim.room && ROOMS[anim.room]
//     if (r && anim.blend > 0.001) {
//       let t = anim.blend; t = t * t * (3 - 2 * t)
//       v.p.lerp(v.a.set(...r.cam), t); v.l.lerp(v.b.set(...r.look), t)
//     }
//     // Drag offset fades out as the page scrolls on, or a room is picked, so the path always resumes cleanly.
//     const pv = prev.current, dp = Math.abs(anim.p - pv.p)
//     if (anim.room !== pv.room) { look.ty = look.tp = 0; look.tz = 1; pv.room = anim.room }
//     if (dp > 1e-5 && !look.drag) { const k = Math.exp(-dp * 70); look.ty *= k; look.tp *= k; look.tz = 1 + (look.tz - 1) * k }
//     pv.p = anim.p
//     const f = 1 - Math.exp(-dt * 10); look.yaw += (look.ty - look.yaw) * f; look.pitch += (look.tp - look.pitch) * f
//     if (Math.abs(look.yaw) > 1e-4 || Math.abs(look.pitch) > 1e-4) {
//       const dist = v.p.distanceTo(v.l), w = sm(7, 13, dist)
//       // far away (exterior): orbit around the target; close (inside rooms): turn the head
//       v.o.copy(v.p).sub(v.l); const R = v.o.length() || 1, el = Math.asin(THREE.MathUtils.clamp(v.o.y / R, -1, 1)), az = Math.atan2(v.o.x, v.o.z)
//       const el2 = THREE.MathUtils.clamp(el + look.pitch, -0.15, 1.45), az2 = az - look.yaw
//       v.a.set(R * Math.cos(el2) * Math.sin(az2), R * Math.sin(el2), R * Math.cos(el2) * Math.cos(az2)).add(v.l)
//       v.d.copy(v.l).sub(v.p); const D = v.d.length() || 1, e1 = Math.asin(THREE.MathUtils.clamp(v.d.y / D, -1, 1)), a1 = Math.atan2(v.d.x, v.d.z)
//       const e2 = THREE.MathUtils.clamp(e1 + look.pitch, -1.2, 1.2), a2 = a1 + look.yaw
//       v.b.set(D * Math.cos(e2) * Math.sin(a2), D * Math.sin(e2), D * Math.cos(e2) * Math.cos(a2)).add(v.p)
//       v.p.lerp(v.a, w); v.l.lerp(v.b, 1 - w)
//     }
//     look.z += (look.tz - look.z) * f
    
//     camera.position.copy(v.p); camera.lookAt(v.l)
//     // Move the apartment down the screen for the interior stages (same range as the dolly).
//     const drop = 0.25 * sm(0.2, 0.25, anim.p) * (1 - sm(0.7, 0.75, anim.p))   
//      const h = size.height
//     if (drop > 0.001) camera.setViewOffset(size.width, h, 0, drop * h, size.width, h)
//           else camera.clearViewOffset()
//     if (Math.abs(camera.zoom - look.z) > 1e-3) { camera.zoom = look.z; camera.updateProjectionMatrix() }
//     // Wider lens through the fly-through so the whole apartment fits.
//     const wide = 18 * sm(0.2, 0.25, anim.p) * (1 - sm(0.7, 0.75, anim.p))
//     const fov = (size.width / size.height < 0.9 ? 60 : 42) + wide   
//      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
//   })
// }