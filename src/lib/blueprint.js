// Builds the CAD line list (pairs of xyz) in drawing order: boundary, partitions, doors, windows, furniture, dimensions.
const pos = []
const L = (a, b, c, d) => pos.push(a, 0.04, b, c, 0.04, d)
const R = (x, z, w, d) => { L(x - w / 2, z - d / 2, x + w / 2, z - d / 2); L(x + w / 2, z - d / 2, x + w / 2, z + d / 2); L(x + w / 2, z + d / 2, x - w / 2, z + d / 2); L(x - w / 2, z + d / 2, x - w / 2, z - d / 2) }
const WL = (x1, z1, x2, z2, t) => { const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz), nx = (-dz / l) * t / 2, nz = (dx / l) * t / 2
  L(x1 + nx, z1 + nz, x2 + nx, z2 + nz); L(x1 - nx, z1 - nz, x2 - nx, z2 - nz); L(x1 + nx, z1 + nz, x1 - nx, z1 - nz); L(x2 + nx, z2 + nz, x2 - nx, z2 - nz) }
const arc = (cx, cz, r, a0, a1) => { for (let i = 0; i < 8; i++) { const u = a0 + ((a1 - a0) * i) / 8, v = a0 + ((a1 - a0) * (i + 1)) / 8; L(cx + Math.cos(u) * r, cz + Math.sin(u) * r, cx + Math.cos(v) * r, cz + Math.sin(v) * r) } }
WL(-6, -4, 6, -4, 0.24); WL(6, -4, 6, 0.5, 0.24); WL(-6, 4, 2, 4, 0.24); WL(-6, -4, -6, 4, 0.24)
L(2, 4, 6, 4); L(6, 4, 6, 0.5); L(2, 3.9, 6, 3.9); L(5.9, 3.9, 5.9, 0.5)
;[[-6, 0.5, -3, 0.5], [-2, 0.5, 0, 0.5], [1, 0.5, 3, 0.5], [4.5, 0.5, 6, 0.5], [-1, 0.5, -1, 4], [2, 0.5, 2, 4]].forEach((w) => WL(...w, 0.14))
L(-3, 0.5, -3, 1.46); arc(-3, 0.5, 0.96, Math.PI / 2, 0); L(0, 0.5, 0, 1.46); arc(0, 0.5, 0.96, Math.PI / 2, 0); L(3, 0.5, 4.5, 0.5); L(3, 0.56, 4.5, 0.56)
L(-4.5, -3.92, 4.5, -3.92); L(-5.92, 1.8, -5.92, 3.3)
;[[-4.5, -2.7, 2.4, 1], [-4.5, -1.5, 1.2, 0.7], [-4.5, 0.15, 2.6, 0.4], [-2.3, -1.8, 0.8, 0.8], [0, -1.8, 1.9, 0.9], [3.5, 0.2, 4.4, 0.6], [3.5, -1.6, 2.5, 1], [5.35, 0.1, 0.8, 0.7], [-3.6, 2.9, 1.9, 2.1], [-1.4, 2.4, 0.6, 2.2], [-5, 3.6, 0.5, 0.4], [-2.2, 3.6, 0.5, 0.4], [1.2, 2.5, 0.85, 1.7], [0.1, 3.6, 1, 0.5], [-0.45, 2.6, 0.4, 0.6], [3.4, 2.4, 0.7, 1.7], [4.6, 2.4, 0.7, 1.7]].forEach((r) => R(...r))
L(-6, -5.3, 6, -5.3); L(-6, -5.1, -6, -5.5); L(6, -5.1, 6, -5.5); L(-7.3, -4, -7.3, 4); L(-7.1, -4, -7.5, -4); L(-7.1, 4, -7.5, 4)
L(-6, -4.2, -6, -5.2); L(6, -4.2, 6, -5.2); L(-6.1, -4, -7.2, -4); L(-6.1, 4, -7.2, 4)
export const BLUEPRINT_POSITIONS = new Float32Array(pos)
export const BLUEPRINT_SEGMENTS = pos.length / 6
export const BLUEPRINT_LABELS = [['LIVING · DINING', -3.5, -2], ['KITCHEN', 3.5, -2.4], ['BEDROOM', -3.5, 2.4], ['BATH', 0.5, 1.4], ['BALCONY', 4, 1.9], ['12.00 m', 0, -5.7], ['8.00 m', -7.9, 0]]
