import { useSyncExternalStore } from 'react'
// Mutable animation state read every frame (no React re-render).
export const anim = { p: 0, target: 0, night: 1, nightT: 1, blend: 0, blendT: 0, room: null }
// Small reactive store for UI (framer-motion panels, buttons).
let ui = { room: null, night: true, touring: false, modelErrors: {} }
export const getUI = () => ui
const subs = new Set()
export const setUI = (patch) => { ui = { ...ui, ...patch }; subs.forEach((f) => f()) }
export const useUI = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ui)
