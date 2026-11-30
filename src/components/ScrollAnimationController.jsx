import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { anim } from '../lib/state'
import { bindUserRelease } from '../lib/scroll'
gsap.registerPlugin(ScrollTrigger)
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// ScrollTrigger on #track provides raw progress; useFrame damps it so flicks glide.
export default function ScrollAnimationController() {
  useEffect(() => {
    const st = ScrollTrigger.create({ trigger: '#track', start: 'top top', end: 'bottom bottom', onUpdate: (s) => (anim.target = s.progress), onRefresh: (s) => (anim.target = s.progress) })
    anim.target = st.progress
    const off = bindUserRelease()
    return () => { st.kill(); off() }
  }, [])
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    anim.p = reduce() ? anim.target : anim.p + (anim.target - anim.p) * (1 - Math.exp(-dt * 6))
    anim.night += (anim.nightT - anim.night) * (1 - Math.exp(-dt * 3))
    anim.blend += (anim.blendT - anim.blend) * (1 - Math.exp(-dt * (anim.blendT ? 2.4 : 4)))
  }, -1)
  return null
}
