import gsap from 'gsap'
import { anim, setUI } from './state'
import { S } from './timing'
let tw = null, tour = null
export const maxY = () => Math.max(1, document.documentElement.scrollHeight - innerHeight)
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function goTo(p, dur = 1.6, done) {
  tw?.kill()
  const o = { y: scrollY }
  tw = gsap.to(o, { y: p * maxY(), duration: reduce() ? 0.01 : dur, ease: 'power2.inOut',
    onUpdate: () => scrollTo(0, o.y), onComplete: () => { tw = null; done?.() } })
}
export function stopTour() { tour?.kill(); tour = null; setUI({ touring: false }) }
export function release() { tw?.kill(); tw = null; stopTour(); anim.blendT = 0; anim.room = null; setUI({ room: null }) }
export function playTour() {
  if (tour) return stopTour()
  anim.blendT = 0; setUI({ room: null, touring: true }); tw?.kill()
  const a = S(7, 0)[0] * maxY(), b = S(8, 0.3)[0] * maxY()
  if (scrollY < a - 5 || scrollY > b - 50) scrollTo(0, a)
  const o = { y: scrollY }
  tour = gsap.to(o, { y: b, duration: ((b - o.y) / maxY()) * 160, ease: 'none',
    onUpdate: () => scrollTo(0, o.y), onComplete: stopTour })
}
export function bindUserRelease() {
  const f = () => release()
  ;['wheel', 'touchstart', 'keydown'].forEach((e) => addEventListener(e, f, { passive: true }))
  return () => ['wheel', 'touchstart', 'keydown'].forEach((e) => removeEventListener(e, f))
}
