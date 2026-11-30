// Procedural furniture used when no GLB is supplied. Each part: box [w,h,d] at [x,y,z].
// type 'glow' = emissive lamp, 'ico' = foliage. `glb` is the optional file in /public/models/.
const b = (w, h, d, c, x, y, z, r = 0.7, m = 0, g) => ({ t: 'box', s: [w, h, d], c, p: [x, y, z], r, m, g })
const g = (rad, x, y, z, k = 1, gi) => ({ t: 'glow', rad, p: [x, y, z], k, g: gi })
const ico = (rad, c, x, y, z, gi) => ({ t: 'ico', rad, c, p: [x, y, z], g: gi })
const oak = '#7a5a37', dark = '#2c2a28', fab = '#4a5058'
const chair = (x, z, rot, c, gi) => [
  b(0.44, 0.06, 0.44, c, x, 0.45, z, .7, 0, gi), b(0.44, 0.5, 0.06, c, x, 0.72, z + (rot ? 0.2 : -0.2), .7, 0, gi),
  ...[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map((l) => b(0.04, 0.43, 0.04, '#222', x + l[0], 0.215, z + l[1], .7, 0, gi))
]
// glbs: optional models from /public/models. fit = [axis, metres] sets real-world size (models are normalised to 1 m);
// at = [x,y,z] offset inside the item (y = height of the model's base, or of its top when align:'top');
// emissive = material-name prefixes that glow with the room lights. Parts tagged g:k hide when glbs[k] loads.
const F = (axis, size) => ({ axis, size })
export const FURNITURE = [
  { id: 'sofa', at: [-4.5, -2.7], rot: 0, glbs: [{ file: 'sofa.glb', fit: F('x', 2.3) }], parts: [b(2.4, 0.42, 1, fab, 0, 0.21, 0, .7, 0, 0), b(2.4, 0.5, 0.24, fab, 0, 0.62, -0.38, .7, 0, 0), b(0.22, 0.3, 1, fab, -1.09, 0.55, 0, .7, 0, 0), b(0.22, 0.3, 1, fab, 1.09, 0.55, 0, .7, 0, 0), b(0.6, 0.14, 0.6, '#8a8f96', -0.6, 0.49, 0.05, .7, 0, 0), b(0.6, 0.14, 0.6, '#8a8f96', 0.6, 0.49, 0.05, .7, 0, 0)] },
  { id: 'coffee', at: [-4.5, -1.5], rot: 0, glbs: [{ file: 'coffeeTable.glb', fit: F('x', 1.2) }], parts: [b(1.2, 0.06, 0.7, oak, 0, 0.38, 0, .7, 0, 0), b(1.1, 0.3, 0.6, dark, 0, 0.2, 0, .7, 0, 0)] },
  { id: 'tv', at: [-4.5, 0.15], rot: Math.PI, glbs: [{ file: 'Contemporary_Integrated_LED_TV_Stand.glb', fit: F('x', 2.6) }], parts: [b(2.6, 0.45, 0.4, oak, 0, 0.25, 0, .7, 0, 0), b(1.7, 0.8, 0.05, '#0d0d0f', 0, 1.3, 0.12, 0.2, 0, 0), b(2.6, 2.3, 0.04, '#5b4630', 0, 1.15, 0.19, 0.9, 0, 0)] },
  { id: 'armchair', at: [-2.3, -1.8], rot: -Math.PI / 2, glbs: [{ file: 'armchair.glb', fit: F('y', 0.9) }], parts: [b(0.8, 0.4, 0.8, '#b08a5a', 0, 0.25, 0, .7, 0, 0), b(0.8, 0.6, 0.15, '#b08a5a', 0, 0.65, -0.32, .7, 0, 0)] },
  { id: 'floorlamp', at: [-2.3, -3.4], rot: 0, glbs: [{ file: 'floorLamp.glb', fit: F('y', 1.6), emissive: ['White'] }], parts: [b(0.3, 0.03, 0.3, dark, 0, 0.02, 0, .7, 0, 0), b(0.02, 1.5, 0.02, dark, 0, 0.75, 0, .7, 0, 0), g(0.17, 0, 1.62, 0, 0.8, 0)] },
  { id: 'shelf', at: [-5.75, -0.9], rot: Math.PI / 2, glbs: [{ file: 'shelf.glb', fit: F('y', 2.2) }], parts: [] },
  { id: 'dining', at: [0, -1.8], rot: 0, glbs: [{ file: 'Dining_table.glb', fit: F('y', 0.75) }, { file: 'pendants.glb', fit: F('x', 0.9), at: [0, 2.8, 0], align: 'top', emissive: ['Light.'] }, { file: 'Dining_Chair.glb', fit: F('y', 0.9), at: [-0.6, 0, -0.78], rot: 0 }, { file: 'Dining_Chair.glb', fit: F('y', 0.9), at: [0.6, 0, -0.78], rot: 0 }, { file: 'Dining_Chair.glb', fit: F('y', 0.9), at: [-0.6, 0, 0.78], rot: Math.PI }, { file: 'Dining_Chair.glb', fit: F('y', 0.9), at: [0.6, 0, 0.78], rot: Math.PI }],
    parts: [b(1.9, 0.06, 0.9, oak, 0, 0.75, 0, .7, 0, 0), ...[[-0.85, -0.38], [0.85, -0.38], [-0.85, 0.38], [0.85, 0.38]].map((l) => b(0.06, 0.72, 0.06, dark, l[0], 0.36, l[1], .7, 0, 0)), ...chair(-0.6, -0.78, 0, '#cbb99a', 2), ...chair(0.6, -0.78, 0, '#cbb99a', 3), ...chair(-0.6, 0.78, 1, '#cbb99a', 4), ...chair(0.6, 0.78, 1, '#cbb99a', 5), b(0.01, 0.9, 0.01, dark, 0, 2.35, 0, .7, 0, 1), g(0.2, 0, 1.85, 0, 1, 1)] },
  { id: 'counter', at: [5.7, -1.7], rot: Math.PI / 2, parts: [b(2.6, 0.9, 0.6, '#dcd8d0', 0, 0.45, 0), b(2.6, 0.04, 0.64, '#f1efea', 0, 0.92, 0, 0.2), b(0.7, 0.02, 0.5, '#151515', -0.3, 0.95, 0, 0.2), b(2.6, 0.75, 0.36, '#cfc9bc', 0, 2.0, 0.12)] },
  { id: 'fridge', at: [5.6, -3.5], rot: Math.PI / 2, parts: [b(0.8, 2.1, 0.7, '#b9bdc2', 0, 1.05, 0, 0.3, 0.8)] },
  { id: 'island', at: [3.0, -1.9], rot: 0, glbs: [{ file: 'Marble_Wood_Kitchen_Island.glb', fit: F('x', 2.2) }, { file: 'pendants.glb', fit: F('x', 1.0), at: [0, 2.8, 0], align: 'top', emissive: ['Light.'] }],
    parts: [b(2.5, 0.88, 1, '#cfc9bc', 0, 0.44, 0, .7, 0, 0), b(2.6, 0.05, 1.1, '#f1efea', 0, 0.9, 0, 0.15, 0, 0), ...[-0.8, 0, 0.8].flatMap((x) => [b(0.34, 0.05, 0.34, dark, x, 0.68, 0.85, .7, 0, 0), b(0.05, 0.65, 0.05, dark, x, 0.33, 0.85, .7, 0, 0)]), g(0.17, -0.6, 2.0, 0, 1, 1), g(0.17, 0.6, 2.0, 0, 1, 1), b(0.01, 0.8, 0.01, dark, -0.6, 2.4, 0, .7, 0, 1), b(0.01, 0.8, 0.01, dark, 0.6, 2.4, 0, .7, 0, 1)] },
  { id: 'bed', at: [-3.6, 2.9], rot: 0, glbs: [{ file: 'Master_Bed.glb', fit: F('x', 2.0) }], parts: [b(1.9, 0.3, 2.1, '#3a3d42', 0, 0.2, 0, .7, 0, 0), b(1.8, 0.22, 2.0, '#eeece6', 0, 0.46, 0, 1, 0, 0), b(1.8, 0.04, 0.9, '#8a7152', 0, 0.6, 0.5, 1, 0, 0), b(2.1, 1.1, 0.12, '#6a553b', 0, 0.7, 1.0, .7, 0, 0), b(0.6, 0.15, 0.4, '#fff', -0.4, 0.62, -0.7, 1, 0, 0), b(0.6, 0.15, 0.4, '#fff', 0.4, 0.62, -0.7, 1, 0, 0)] },
  { id: 'night1', at: [-5, 3.6], rot: 0, glbs: [{ file: 'Fancy_lamp.glb', fit: F('y', 0.45), at: [0, 0.55, 0] }, { file: 'Bedroom_sidetables.glb', fit: F('y', 0.55) }], parts: [b(0.5, 0.45, 0.4, oak, 0, 0.22, 0, .7, 0, 1), g(0.1, 0, 0.65, 0, 0.7, 0)] },
  { id: 'night2', at: [-2.2, 3.6], rot: 0, glbs: [{ file: 'Fancy_lamp.glb', fit: F('y', 0.45), at: [0, 0.55, 0] }, { file: 'Bedroom_sidetables.glb', fit: F('y', 0.55) }], parts: [b(0.5, 0.45, 0.4, oak, 0, 0.22, 0, .7, 0, 1), g(0.1, 0, 0.65, 0, 0.7, 0)] },
  { id: 'wardrobe', at: [-1.2, 2.4], rot: -Math.PI / 2, glbs: [{ file: 'Cabinet.glb', fit: F('y', 2.2), at: [-0.56, 0, 0] }, { file: 'Cabinet.glb', fit: F('y', 2.2), at: [0.56, 0, 0] }], parts: [b(0.6, 2.2, 2.2, '#b8a78a', 0, 1.1, 0, .7, 0, 0)] },
  { id: 'tub', at: [1.2, 2.5], rot: 0, glbs: [{ file: 'Bathtub.glb', fit: F('x', 1.7), rot: Math.PI / 2 }], parts: [b(0.85, 0.55, 1.7, '#f5f5f3', 0, 0.28, 0, 0.25, 0, 0), b(0.65, 0.05, 1.5, '#cfe3ee', 0, 0.54, 0, 0.1, 0, 0)] },
  { id: 'vanity', at: [0.1, 3.6], rot: Math.PI, glbs: [{ file: 'Light_Wood_Vanity_sinc.glb', fit: F('y', 0.9), at: [0, 0, -0.1] }, { file: 'WallMirror.glb', fit: F('y', 0.9), at: [0, 1.2, -0.25] }],
    parts: [b(1, 0.82, 0.5, '#cfc9bc', 0, 0.41, 0, .7, 0, 0), b(1.1, 0.04, 0.55, '#f1efea', 0, 0.84, 0, 0.15, 0, 0), b(0.4, 0.06, 0.34, '#fff', 0, 0.88, 0, 0.2, 0, 0), b(1, 0.9, 0.03, '#dfe9ee', 0, 1.65, -0.22, 0.05, 0.9, 1)] },
  { id: 'wc', at: [-0.45, 2.6], rot: Math.PI / 2, glbs: [{ file: 'Toilet.glb', fit: F('y', 0.75) }], parts: [b(0.4, 0.4, 0.6, '#fff', 0, 0.2, 0, 0.2, 0, 0), b(0.4, 0.5, 0.18, '#fff', 0, 0.65, -0.25, 0.2, 0, 0)] },
  { id: 'lounge1', at: [3.4, 2.4], rot: 0.3, glbs: [{ file: 'Rest_Chairs.glb', fit: F('z', 1.7) }], parts: [b(0.7, 0.12, 1.7, '#cab08a', 0, 0.3, 0, .7, 0, 0), b(0.7, 0.5, 0.1, '#cab08a', 0, 0.62, -0.8, .7, 0, 0), b(0.6, 0.3, 0.1, dark, 0, 0.15, 0.5, .7, 0, 0)] },
  { id: 'lounge2', at: [4.6, 2.4], rot: -0.3, glbs: [{ file: 'Rest_Chairs.glb', fit: F('z', 1.7) }], parts: [b(0.7, 0.12, 1.7, '#cab08a', 0, 0.3, 0, .7, 0, 0), b(0.7, 0.5, 0.1, '#cab08a', 0, 0.62, -0.8, .7, 0, 0), b(0.6, 0.3, 0.1, dark, 0, 0.15, 0.5, .7, 0, 0)] },
  // decor appears later (rugs, plants, curtains, art)
  { id: 'rug1', decor: true, at: [-4.5, -1.7], rot: 0, glbs: [{ file: 'rug.glb', fit: F('x', 3.6), at: [0, 0.04, 0] }], parts: [b(3.6, 0.02, 2.6, '#2b2a2a', 0, 0.045, 0, 1, 0, 0)] },
  { id: 'rug2', decor: true, at: [-3.6, 1.9], rot: 0, parts: [b(2.6, 0.02, 2, '#b7b0a2', 0, 0.045, 0, 1)] },
  { id: 'plant1', decor: true, at: [-5.5, -3.5], rot: 0, glbs: [{ file: 'plant.glb', fit: F('y', 1.3) }], parts: [b(0.4, 0.35, 0.4, '#b8b2a6', 0, 0.18, 0, .7, 0, 0), ico(0.45, '#2f5a38', 0, 1, 0, 0)] },
  { id: 'planters', decor: true, at: [4, 3.5], rot: 0,
    glbs: [-1.2, -0.4, 0.4, 1.2].map((x, i) => ({ file: 'plant.glb', fit: F('y', [0.8, 1.0, 0.85, 1.0][i]), at: [x, 0.35, 0], rot: i * 1.3 })),
    parts: [b(3.2, 0.35, 0.35, '#b8b2a6', 0, 0.18, 0), ...[-1.2, -0.4, 0.4, 1.2].map((x, i) => ico(0.3, '#3f7a47', x, 0.55, 0, i))] },
  { id: 'art', decor: true, at: [-3.6, 3.86], rot: Math.PI, glbs: [{ file: 'art.glb', fit: F('x', 1.4), at: [0, 1.45, 0] }], parts: [] },
  { id: 'lamp_coffee', decor: true, at: [-4.9, -1.5], rot: 0, glbs: [{ file: 'Fancy_lamp.glb', fit: F('y', 0.38), at: [0, 0.43, 0] }], parts: [] },
  { id: 'wall_lamp1', decor: true, at: [-0.7, 3.73], rot: Math.PI, glbs: [{ file: 'wall_lamp.glb', fit: F('y', 0.35), at: [0, 1.25, 0] }], parts: [g(0.08, 0, 1.4, 0, 0.8, 0)] },
  { id: 'wall_lamp2', decor: true, at: [0.9, 3.73], rot: Math.PI, glbs: [{ file: 'wall_lamp.glb', fit: F('y', 0.35), at: [0, 1.25, 0] }], parts: [g(0.08, 0, 1.4, 0, 0.8, 0)] },
  { id: 'curtains', decor: true, at: [-3.4, -3.85], rot: 0, parts: [b(1.4, 2.6, 0.08, '#d6cdbd', 0, 1.3, 0, 1), b(1.4, 2.6, 0.08, '#d6cdbd', 5.2, 1.3, 0, 1)] }
]
// Interior point lights. The last two sit next to the bathroom wall lamps.
export const PENDANT_LIGHTS = [[-3.2, 2.35, -1.5], [3.5, 2.35, -1.2], [-3.5, 2.35, 2.4], [0.5, 2.35, 2.4], [-0.7, 1.5, 3.4], [0.9, 1.5, 3.4]]
