import { S, E } from '../lib/timing'
// Every construction stage is a [from, to] scroll-progress window.
export const R = {
  slab: S(2, 0, 0.35), ext: S(2, 0.35, 1), int: S(3, 0.05, 0.9),
  glass: S(4, 0, 0.45), door: S(4, 0.3, 0.7),
  ceilDown: S(4, 0.55, 0.95), ceilUp: S(5, 0, 0.2), ceilBack: S(6, 0.55, 1),
  finish: S(5, 0, 0.5), furn: S(5, 0.12, 0.95), decor: S(6, 0, 0.4), light: S(6, 0.1, 0.7),
  blueDraw: S(1, 0.05, 0.8), blueFade: S(3, 0.2, 0.7), gridFade: S(2, 0.3, 0.9),
  extG: S(8, 0.1, 0.3), extB: S(8, 0.22, 0.62), extT: S(8, 0.5, 0.95)
}
export const H = 2.8, CONC = '#8d9096'
export const EXT_WALLS = [[-6, -4, -4.5, -4], [4.5, -4, 6, -4], [-6, 4, 2, 4], [-6, -4, -6, 4], [6, -4, 6, 0.5]]
export const INT_WALLS = [[-6, 0.5, -3, 0.5], [-2, 0.5, 0, 0.5], [1, 0.5, 3, 0.5], [4.5, 0.5, 6, 0.5], [-1, 0.5, -1, 4], [2, 0.5, 2, 4]]
// [center x, width, y-centre, height, alongX, slide offset, order]
export const GLASS = [
  { x: 0, y: H / 2, z: -4, w: 9, h: H, alongX: true, off: -5, i: 0 },
  { x: -6, y: H / 2, z: 2.55, w: 1.5, h: H, alongX: false, off: -3, i: 1 },
  { x: 4, y: 0.55, z: 4, w: 4, h: 1.1, alongX: true, off: 4, i: 2 },
  { x: 6, y: 0.55, z: 2.25, w: 3.5, h: 1.1, alongX: false, off: -4, i: 2 },
  { x: 3.75, y: 1.05, z: 0.5, w: 1.5, h: 2.1, alongX: true, off: 3, i: 2, door: true }
]
export const DOORS = [{ x: -3, z: 0.5 }, { x: 0, z: 0.5 }]
export const HEADERS = [[-3, -2], [0, 1], [3, 4.5]]
// [x1,x2,z1,z2, final colour, key]
export const PLATES = [[-6, 1, -4, 0.5, '#9b7448'], [1, 6, -4, 0.5, '#e4e1db'], [-6, -1, 0.5, 4, '#9b7448'], [-1, 2, 0.5, 4, '#e4e1db'], [2, 6, 0.5, 4, '#6e6a64']]
export const lightT = (p) => E(p, R.light)
export const activeLightT = (p, room, night) => Math.max(lightT(p), room ? night : 0)
