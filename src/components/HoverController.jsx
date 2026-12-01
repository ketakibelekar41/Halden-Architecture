import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Raycaster } from 'three'
import { anim } from '../lib/state'
import { S } from '../lib/timing'
import { R } from '../animations/constructionTimeline'
import { look } from '../lib/look'
import { hoverables, activeBooks, visibleChain } from '../lib/hover'
const FROM = R.furn[1], TO = S(8, 0.12)[0]
// Hover reactions for the 3D models. The page text sits above the canvas, so the pointer is tracked on the window and ray-cast by hand.
export default function HoverController() {
  const camera = useThree((s) => s.camera), ray = useMemo(() => new Raycaster(), []), st = useRef({ x: 0, y: 0, over: false, last: 0, hov: null, book: null, cur: false })
  useEffect(() => {
    const mv = (e) => { const s = st.current; s.x = (e.clientX / innerWidth) * 2 - 1; s.y = -(e.clientY / innerHeight) * 2 + 1; s.over = !e.target.closest('button,a,nav,[data-nodrag]') }
    const out = () => { st.current.over = false }
    addEventListener('pointermove', mv); document.addEventListener('pointerleave', out)
    return () => { removeEventListener('pointermove', mv); document.removeEventListener('pointerleave', out) }
  }, [])
  useFrame((state, dt) => {
    const s = st.current, t = state.clock.elapsedTime, on = anim.p > FROM && anim.p < TO && !look.drag && s.over
    if (t - s.last > 0.033) {
      s.last = t; let hov = null, book = null
      if (on) {
        const roots = []; hoverables.forEach((e) => visibleChain(e.root) && roots.push(e.root))
        ray.setFromCamera({ x: s.x, y: s.y }, camera)
        const hit = ray.intersectObjects(roots, true).find((h) => h.object.visible)
        if (hit) { let o = hit.object; while (o && !o.userData.hv) o = o.parent
          const e = o && o.userData.hv
          if (e && e.kind === 'books') { const P = hit.object.userData.bookP; book = P ? P.userData.book : null } else if (e) hov = e }
      }
      if (s.hov !== hov) { if (s.hov) s.hov.target = 0; if (hov) hov.target = 1; s.hov = hov }
      if (s.book !== book) { if (s.book) s.book.target = 0; if (book) { book.target = 1; activeBooks.add(book) } s.book = book }
      const want = !!(hov || book)
      if (want !== s.cur && !look.drag) { document.body.style.cursor = want ? 'pointer' : ''; s.cur = want }
    }
    hoverables.forEach((e) => {
      if (!e.amt && !e.target) return
      e.amt += (e.target - e.amt) * (1 - Math.exp(-dt * (e.target ? 14 : 7)))
      const a = e.amt, r = e.root, w = Math.sin(t * 20 + e.seed)
      if (!e.target && a < 0.003) { e.amt = 0; r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); r.scale.setScalar(1); return }
      if (e.kind === 'swivel') { r.rotation.y = a * (0.6 + 0.12 * Math.sin(t * 5 + e.seed)); r.position.y = 0.012 * a }
      else if (e.kind === 'sway') { r.rotation.z = Math.sin(t * 8 + e.seed) * 0.06 * a; r.rotation.x = Math.cos(t * 6.5 + e.seed) * 0.03 * a }
      else { r.position.y = 0.012 * a; r.rotation.z = w * 0.012 * a; r.scale.setScalar(1 + 0.012 * a) }
    })
    activeBooks.forEach((b) => {
      b.amt += (b.target - b.amt) * (1 - Math.exp(-dt * (b.target ? 16 : 8)))
      const a = b.amt, P = b.P
      if (!b.target && a < 0.003) { b.amt = 0; P.position.copy(b.base); P.rotation.set(0, 0, 0); activeBooks.delete(b); return }
      P.position.set(b.base.x, b.base.y, b.base.z + b.pull * a); P.rotation.x = 0.16 * a + Math.sin(t * 18 + b.seed) * 0.025 * a; P.rotation.z = Math.sin(t * 14 + b.seed) * 0.02 * a
    })
  })
  return null
}
