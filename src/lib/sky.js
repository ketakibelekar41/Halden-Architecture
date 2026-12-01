import * as THREE from 'three'
// One shared sky palette for day (n=0), dusk (n~0.5) and night (n=1); the dome, the fog and the background all read from it.
const DT = new THREE.Color('#3f80d0'), DH = new THREE.Color('#d3e1ee'), NT = new THREE.Color('#02050f'), NH = new THREE.Color('#101c33')
const UT = new THREE.Color('#5a4a7a'), UH = new THREE.Color('#f2a06a')
export const sky = { top: new THREE.Color(), hor: new THREE.Color() }
export function skyColors(n) {
  const d = Math.sin(Math.PI * Math.min(1, Math.max(0, n)))
  sky.top.copy(DT).lerp(NT, n).lerp(UT, d * 0.35)
  sky.hor.copy(DH).lerp(NH, n).lerp(UH, d * 0.55)
  return sky
}
