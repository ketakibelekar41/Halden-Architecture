import { setUI } from './state'
// Drag-to-look: yaw/pitch offsets that sit on top of the scroll-driven camera path. Mouse / pen drag; double-click resets.
export const look = { yaw: 0, pitch: 0, ty: 0, tp: 0, drag: false }
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const resetLook = () => { look.ty = look.tp = 0; look.tz = 1 }
export function bindLook() {
  let id = null, lx = 0, ly = 0, told = false
  const down = (e) => {
    if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('button,a,input,select,textarea,nav,[data-nodrag]')) return
    id = e.pointerId; lx = e.clientX; ly = e.clientY; look.drag = true
    document.body.style.cursor = 'grabbing'; document.body.style.userSelect = 'none'
  }
  const move = (e) => {
    if (!look.drag || e.pointerId !== id) return
    look.ty = clamp(look.ty + (e.clientX - lx) * 0.005, -2.4, 2.4); look.tp = clamp(look.tp + (e.clientY - ly) * 0.004, -1.0, 1.0)
    lx = e.clientX; ly = e.clientY
    if (!told) { told = true; setUI({ dragged: true }) }
  }
  const up = () => { look.drag = false; document.body.style.cursor = ''; document.body.style.userSelect = '' }
  const dbl = (e) => { if (!e.target.closest('button,a,input,nav,[data-nodrag]')) resetLook() }
  addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('dblclick', dbl)
  return () => { removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('dblclick', dbl); up() }
}

// Zoom (camera.zoom 1x to 3.5x): Ctrl/Shift + scroll, trackpad pinch, + / - keys or the on-screen buttons.
look.z = 1; look.tz = 1
export const zoomBy = (f) => { look.tz = clamp(look.tz * f, 1, 3.5) }
export function bindZoom() {
  const wheel = (e) => { if (!(e.ctrlKey || e.shiftKey)) return; e.preventDefault(); e.stopPropagation(); zoomBy(Math.exp(-(e.deltaY || e.deltaX) * 0.003)) }
  const key = (e) => { if (e.target.closest?.('input,textarea')) return
    if (e.key === '+' || e.key === '=') { e.stopPropagation(); zoomBy(1.25) } else if (e.key === '-' || e.key === '_') { e.stopPropagation(); zoomBy(0.8) } else if (e.key === '0') { e.stopPropagation(); look.tz = 1 } }
  addEventListener('wheel', wheel, { passive: false, capture: true }); addEventListener('keydown', key, true)
  return () => { removeEventListener('wheel', wheel, { capture: true }); removeEventListener('keydown', key, true) }
}
