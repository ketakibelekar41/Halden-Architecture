// Section heights in vh. Scroll progress p (0..1) maps onto these, so every animation
// is expressed as "section i, fraction a..b" and stays in sync with the story text.
export const VH = [100, 130, 100, 100, 100, 100, 100, 260, 160, 110]
export const CUM = VH.reduce((a, v, i) => (a.push(i ? a[i - 1] + VH[i - 1] : 0), a), [])
export const TOT = VH.reduce((a, b) => a + b, 0) - 100
export const S = (i, a = 0, b = 1) => [(CUM[i] + VH[i] * a) / TOT, (CUM[i] + VH[i] * b) / TOT]
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const seg = (p, a, b) => clamp((p - a) / (b - a))
export const ease = (t) => t * t * (3 - 2 * t)
export const E = (p, r) => ease(seg(p, r[0], r[1]))
// Spread n staggered windows across range r; each window uses fraction w of it.
export const stag = (r, i, n, w = 0.5) => {
  const span = r[1] - r[0], d = (span * (1 - w)) / Math.max(1, n - 1)
  return [r[0] + i * d, r[0] + i * d + span * w]
}
