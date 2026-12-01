import { BufferGeometry, Float32BufferAttribute, Box3, Group, Mesh, Vector3 } from 'three'
// Hover registry: every loaded GLB registers one entry; the shelf also registers its books individually.
export const hoverables = new Set()
export const activeBooks = new Set()
// Which model reacts how. 'shake' is the default; false switches it off.
const KINDS = { 'Dining_Chair.glb': 'swivel', 'armchair.glb': 'swivel', 'Rest_Chairs.glb': 'swivel',
  'floorLamp.glb': 'sway', 'Fancy_lamp.glb': 'sway', 'wall_lamp.glb': 'sway', 'plant.glb': 'sway', 'art.glb': 'sway', 'WallMirror.glb': 'sway',
  'shelf.glb': 'books', 'pendants.glb': false, 'rug.glb': false, 'Door.glb': false }
export const kindFor = (file) => (file in KINDS ? KINDS[file] : 'shake')
export const visibleChain = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true }

// Cuts the Cover* / Pages meshes of a model into loose pieces (connected triangle islands) and groups them into books:
// every cover strip whose centre lies inside a page block (plus a small margin) belongs to that book. Each book gets its own pivot.
export function splitBooks(root, prefixes, big) {
  const meshes = []
  root.traverse((n) => { if (n.isMesh && n.geometry.index && prefixes.some((p) => (n.material.name || '').startsWith(p))) meshes.push(n) })
  const isl = []
  for (const mesh of meshes) {
    const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, idx = g.index.array, n = pos.count, q = big * 1e-5
    const key = new Map(), vid = new Int32Array(n)
    for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) / q) + ',' + Math.round(pos.getY(i) / q) + ',' + Math.round(pos.getZ(i) / q); let v = key.get(k); if (v === undefined) { v = key.size; key.set(k, v) } vid[i] = v }
    const par = new Int32Array(key.size); for (let i = 0; i < par.length; i++) par[i] = i
    const find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x] } return x }
    const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b }
    for (let t = 0; t < idx.length; t += 3) { uni(vid[idx[t]], vid[idx[t + 1]]); uni(vid[idx[t + 1]], vid[idx[t + 2]]) }
    const comp = new Map()
    for (let t = 0; t < idx.length; t += 3) { const r = find(vid[idx[t]]); if (!comp.has(r)) comp.set(r, []); comp.get(r).push(t) }
    comp.forEach((tris) => {
      const remap = new Map(), P = [], N = [], U = [], ind = []
      for (const t of tris) for (let k = 0; k < 3; k++) {
        const vi = idx[t + k]; let nv = remap.get(vi)
        if (nv === undefined) { nv = remap.size; remap.set(vi, nv); P.push(pos.getX(vi), pos.getY(vi), pos.getZ(vi)); if (nor) N.push(nor.getX(vi), nor.getY(vi), nor.getZ(vi)); if (uv) U.push(uv.getX(vi), uv.getY(vi)) }
        ind.push(nv) }
      const ng = new BufferGeometry(); ng.setAttribute('position', new Float32BufferAttribute(P, 3)); if (nor) ng.setAttribute('normal', new Float32BufferAttribute(N, 3)); if (uv) ng.setAttribute('uv', new Float32BufferAttribute(U, 2))
      ng.setIndex(ind); ng.computeBoundingBox()
      isl.push({ mesh, ng, box: ng.boundingBox, c: ng.boundingBox.getCenter(new Vector3()), pages: mesh.material.name === 'Pages' })
    })
    mesh.visible = false; mesh.raycast = () => {}
  }
  const margin = big * 0.004, pages = isl.filter((i) => i.pages), clusters = pages.map((p) => [p]), taken = new Set(pages)
  for (const it of isl) { if (taken.has(it)) continue
    let best = -1, bd = 1e9
    pages.forEach((p, j) => { const b = p.box.clone().expandByScalar(margin); if (b.containsPoint(it.c)) { const d = it.c.distanceTo(p.c); if (d < bd) { bd = d; best = j } } })
    if (best >= 0) clusters[best].push(it); else clusters.push([it]) }
  const books = []
  for (const cl of clusters) {
    const bb = new Box3(); cl.forEach((i) => bb.union(i.box)); const c = bb.getCenter(new Vector3()), P = new Group()
    P.position.copy(c); cl[0].mesh.parent.add(P)
    const book = { P, base: c.clone(), amt: 0, target: 0, seed: Math.random() * 6.28, pull: big * 0.035 }; P.userData.book = book
    for (const i of cl) { const m = new Mesh(i.ng, i.mesh.material); m.position.copy(c).multiplyScalar(-1); m.userData.bookP = P; m.receiveShadow = true; P.add(m) }
    books.push(book)
  }
  return books
}
