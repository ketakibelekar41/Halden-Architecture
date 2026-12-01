import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { anim } from '../lib/state'
import { E, S } from '../lib/timing'
import { R } from '../animations/constructionTimeline'
import { skyColors } from '../lib/sky'
const GY = -9.3
const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function glowTex(stops) {
  const c = canvas(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c)
}
function cloudTex() {
  const c = canvas(256, 128), x = c.getContext('2d'), r = rnd(9)
  for (let i = 0; i < 16; i++) { const cx = 40 + r() * 176, cy = 52 + r() * 30, rad = 20 + r() * 26, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad)
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128) }
  return tex(c)
}
// Tileable facade: daytime glass grid + a second map holding only the lit windows (used as the emissive map at night).
function facade() {
  const N = 16, C = 32, rand = rnd(7), d = canvas(N * C, N * C), e = canvas(N * C, N * C), a = d.getContext('2d'), b = e.getContext('2d')
  a.fillStyle = '#b4bcc6'; a.fillRect(0, 0, N * C, N * C); b.fillStyle = '#000'; b.fillRect(0, 0, N * C, N * C)
  const warm = ['#ffd9a0', '#ffc27a', '#fff0d0', '#cfe3ff', '#ffb870']
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const lit = rand() < 0.4, g = a.createLinearGradient(0, y * C, 0, y * C + C)
    g.addColorStop(0, lit ? '#8fb0cc' : '#7694b0'); g.addColorStop(1, lit ? '#5f7f9c' : '#4a6580'); a.fillStyle = g; a.fillRect(x * C + 4, y * C + 6, C - 8, C - 12)
    if (lit) { b.globalAlpha = 0.6 + rand() * 0.4; b.fillStyle = warm[(rand() * warm.length) | 0]; b.fillRect(x * C + 4, y * C + 6, C - 8, C - 12); b.globalAlpha = 1 } }
  return [tex(d), tex(e)]
}
const Dome = {
  vs: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fs: `
    uniform vec3 uTop;
    uniform vec3 uHor;
    uniform float uA;
    varying vec3 vP;
    void main() {
      float t = pow(clamp(vP.y, 0.0, 1.0), 0.55);
      gl_FragColor = vec4(mix(uHor, uTop, t), uA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
}
const CLOUD_N = new THREE.Color('#2a3550'), ROAD_D = new THREE.Color('#14171d')
const CARS = [[0.5, 0], [0.5, 2.1], [-0.4, 1.0], [-0.4, 3.6], [0.5, 4.4], [-0.4, 5.5]]
// Everything beyond the plot: sky dome, sun/moon, stars, clouds, a ring road with lamps and cars, and a skyline of towers. Reacts to anim.night.
export default function Skyline() {
  const camera = useThree((s) => s.camera)
  const root = useRef(), sky = useRef(), dome = useRef(), sun = useRef(), moon = useRef(), stars = useRef(), clouds = useRef(), city = useRef(), cars = useRef(), asphalt = useRef(), redRefs = useRef([]), cloudMats = useRef([])
  const { blds, mats, geos, domeMat, lampM, sunT, moonT, cloudT, starGeo, lamps, clouds3 } = useMemo(() => {
    const [dayT, emT] = facade(), r = rnd(4242), blds = [], n = 78
    for (let i = 0; i < n; i++) { const ang = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.06, rad = 100 + r() * 70 + (i % 3) * 14, w = 12 + r() * 16, d = 12 + r() * 16
      blds.push({ x: Math.cos(ang) * rad, z: Math.sin(ang) * rad, w, d, h: 20 + Math.pow(r(), 1.8) * 80 + ((rad - 100) / 90) * 18, ry: -ang + r() * 0.5, tint: 0.8 + r() * 0.35, red: r() < 0.22, ox: r(), oy: r() }) }
    const geos = blds.map((b) => { const g = new THREE.BoxGeometry(b.w, b.h, b.d), uv = g.attributes.uv, rx = (b.w + b.d) / 2 / 57.6, ry = b.h / 51.2
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * rx + b.ox, uv.getY(k) * ry + b.oy); return g })
    const mats = blds.map(() => new THREE.MeshStandardMaterial({ map: dayT, emissiveMap: emT, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.55, metalness: 0.15 }))
    const domeMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, fog: false, vertexShader: Dome.vs, fragmentShader: Dome.fs,
      uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uA: { value: 0 } } })
    const sp = new Float32Array(1600 * 3), rr = rnd(99)
    for (let i = 0; i < 1600; i++) { const th = rr() * Math.PI * 2, ph = Math.acos(0.08 + rr() * 0.92), R0 = 230; sp.set([R0 * Math.sin(ph) * Math.cos(th), R0 * Math.cos(ph), R0 * Math.sin(ph) * Math.sin(th)], i * 3) }
    const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3))
    const lamps = Array.from({ length: 28 }, (_, i) => [Math.cos((i / 28) * 6.2832) * 72, Math.sin((i / 28) * 6.2832) * 72])
    const cr = rnd(31), clouds3 = Array.from({ length: 16 }, () => { const a = cr() * 6.2832, d = 110 + cr() * 100; return { p: [Math.cos(a) * d, 50 + cr() * 50, Math.sin(a) * d], s: [70 + cr() * 80, 24 + cr() * 18] } })
    const lampM = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, fog: false })
    return { blds, mats, geos, domeMat, lampM, clouds3, starGeo, lamps,
      sunT: glowTex([[0, '#fffbe8'], [0.18, '#fff1c4'], [0.4, 'rgba(255,200,120,.35)'], [1, 'rgba(255,170,90,0)']]),
      moonT: glowTex([[0, '#ffffff'], [0.22, '#eef3ff'], [0.3, 'rgba(190,210,255,.35)'], [1, 'rgba(160,190,255,0)']]), cloudT: cloudTex() }
  }, [])
  useFrame((st, dt) => {
    const n = anim.night, e = E(anim.p, S(8, 0.1, 0.5)), grow = Math.max(0.001, E(anim.p, [R.extB[0], R.extT[1]])), k = skyColors(n)
    root.current.visible = e > 0.002; if (!root.current.visible) return
    sky.current.position.copy(camera.position)
    domeMat.uniforms.uTop.value.copy(k.top); domeMat.uniforms.uHor.value.copy(k.hor); domeMat.uniforms.uA.value = e
    const el = 0.62 - 0.52 * Math.min(1, n * 1.6); sun.current.position.set(0.5 * 210, el * 210, 0.56 * 210); sun.current.material.opacity = (1 - n) * e
    moon.current.material.opacity = n * n * e; stars.current.material.opacity = Math.max(0, n - 0.35) * 1.5 * e; stars.current.visible = n > 0.36
    clouds.current.rotation.y += dt * 0.004
    cloudMats.current.forEach((m) => { if (!m) return; m.color.setRGB(1, 1, 1).lerp(CLOUD_N, n); m.opacity = (0.62 * (1 - n) + 0.16 * n) * e })
    city.current.scale.y = grow
    const lit = Math.max(0, (n - 0.25) / 0.75)
    mats.forEach((m, i) => { const t = blds[i].tint * (1 - 0.84 * n); m.color.setRGB(t * 0.97, t, t * 1.06); m.emissiveIntensity = 2.2 * lit })
    lampM.opacity = 0.15 + 0.85 * lit
    asphalt.current.color.set('#4a4f57').lerp(ROAD_D, n)
    cars.current.rotation.y -= dt * 0.04
    const tm = st.clock.elapsedTime; redRefs.current.forEach((m, i) => m && (m.visible = lit > 0.3 && Math.sin(tm * 3 + i) > -0.3))
  })
  return (
    <group ref={root} visible={false}>
      <group ref={sky}>
        <mesh ref={dome} material={domeMat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[240, 32, 16]} /></mesh>
        <sprite ref={sun} scale={[70, 70, 1]} renderOrder={-9}><spriteMaterial map={sunT} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} /></sprite>
        <sprite ref={moon} position={[-120, 110, -150]} scale={[34, 34, 1]} renderOrder={-9}><spriteMaterial map={moonT} transparent depthWrite={false} fog={false} /></sprite>
        <points ref={stars} geometry={starGeo} renderOrder={-9} frustumCulled={false}><pointsMaterial color="#dfe8ff" size={1.7} sizeAttenuation={false} transparent depthWrite={false} fog={false} /></points>
        <group ref={clouds}>{clouds3.map((c, i) => <sprite key={i} position={c.p} scale={[c.s[0], c.s[1], 1]} renderOrder={-8}>
          <spriteMaterial ref={(el) => (cloudMats.current[i] = el)} map={cloudT} transparent depthWrite={false} fog={false} /></sprite>)}</group>
      </group>
      <group position={[0, GY, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow><circleGeometry args={[320, 48]} /><meshStandardMaterial ref={asphalt} color="#4a4f57" roughness={1} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}><ringGeometry args={[70, 73, 64]} /><meshStandardMaterial color="#b9b2a6" roughness={0.9} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}><ringGeometry args={[73, 84, 64]} /><meshStandardMaterial color="#24272c" roughness={0.95} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><ringGeometry args={[78.3, 78.6, 64]} /><meshBasicMaterial color="#d9c27a" /></mesh>
        {lamps.map(([x, z], i) => (<group key={i} position={[x, 0, z]}>
          <mesh position={[0, 3, 0]}><boxGeometry args={[0.12, 6, 0.12]} /><meshStandardMaterial color="#2b2e33" /></mesh>
          <mesh position={[0, 6.1, 0]}><sphereGeometry args={[0.4, 8, 8]} /><primitive object={lampM} attach="material" /></mesh></group>))}
        <group ref={cars}>{CARS.map(([o, a], i) => (<group key={i} rotation={[0, a, 0]}><group position={[78.5 + o * 4, 0.55, 0]}>
          <mesh><boxGeometry args={[1.8, 0.9, 4.2]} /><meshStandardMaterial color={['#a33','#dde','#335','#aa8','#555','#2a6'][i]} roughness={0.4} metalness={0.5} /></mesh>
          <mesh position={[0, 0.7, -0.2]}><boxGeometry args={[1.6, 0.6, 2.2]} /><meshStandardMaterial color="#1c2430" roughness={0.2} /></mesh>
          <mesh position={[0, 0, 2.15]}><boxGeometry args={[1.5, 0.25, 0.1]} /><meshBasicMaterial color="#fff3cf" /></mesh>
          <mesh position={[0, 0, -2.15]}><boxGeometry args={[1.5, 0.2, 0.1]} /><meshBasicMaterial color="#e22" /></mesh></group></group>))}</group>
        <group ref={city}>
          {blds.map((b, i) => (<group key={i} position={[b.x, 0, b.z]} rotation={[0, b.ry, 0]}>
            <mesh geometry={geos[i]} material={mats[i]} position={[0, b.h / 2, 0]} />
            {b.red && <mesh ref={(el) => (redRefs.current[i] = el)} position={[0, b.h + 1.2, 0]}><sphereGeometry args={[0.9, 8, 8]} /><meshBasicMaterial color="#ff2a2a" fog={false} /></mesh>}
          </group>))}
        </group>
      </group>
    </group>
  )
}
