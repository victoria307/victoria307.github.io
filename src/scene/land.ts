import * as T from 'three'
import { approaches, centre, sites } from './layout'
import {
  box,
  contact,
  drum,
  group,
  hoop,
  mesh,
  oval,
  randomFrom,
  rod,
  type Parent,
  type Tone,
  vec,
} from './stone'

function reliefHeight(a: number, b: number, c: number) {
  return (
    0.52 * Math.sin(5 * a + 1.4) * Math.cos(6 * b + 2 * c) +
    0.21 * Math.sin(13 * a - 7 * c) * Math.cos(8 * b + c) +
    0.063 * Math.cos(17 * c - 22 * b + 15 * a) +
    0.022 * Math.sin(52 * a + 33 * b + 55 * c)
  )
}

export function tree(
  p: Parent,
  x: number,
  y: number,
  z: number,
  h: number,
  type: 'cypress' | 'olive' = 'cypress',
  tone: Tone = 'leaf',
) {
  const t = group(p, type, x, y, z)
  const rnd = randomFrom(53 + Math.floor(150 * Math.abs(x + 3 * z)))
  t.scale.setScalar(h)
  contact(t, 0, 0, 0, 0.24, 0.23, 0.3)
  drum(t, 'bark', 0.041, 0.51, 0, 0.22, 0, 0.028, 10)
  if (type === 'cypress') {
    const geo = new T.SphereGeometry(1, 18, 28),
      v = geo.attributes.position
    for (let i = 0; i < v.count; i++) {
      const y = v.getY(i),
        x = v.getX(i),
        z = v.getZ(i),
        s =
          (1 - y * 0.49) *
          (0.124 + 0.009 * Math.sin(Math.atan2(x, z) * 7) + 0.014 * reliefHeight(x, y, z))
      v.setXYZ(i, s * x, y * 0.431 + 0.567, s * z)
    }
    geo.computeVertexNormals()
    mesh(t, geo, tone)
  } else {
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        r = i < 6 ? 0.2 : 0.065
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r,
        y = 0.665 + rnd() * 0.131 + (i > 5 ? 0.16 : 0)
      rod(t, 'bark', [0, 0.28 + rnd() * 0.123, 0], [x, y, z], 0.026, 0.012)
      const g = new T.DodecahedronGeometry(1, 2),
        v = g.attributes.position
      for (let j = 0; j < v.count; j++) {
        const a = vec(v.getX(j), v.getY(j), v.getZ(j))
        a.multiplyScalar(1 + 0.08 * reliefHeight(a.x, a.y, a.z))
        v.setXYZ(j, a.x, a.y, a.z)
      }
      g.computeVertexNormals()
      mesh(t, g, i % 3 ? tone : 'leafLight', x, y, z).scale.set(0.225, 0.174, 0.214)
    }
  }
}
export function shrub(p: Parent, x: number, y: number, z: number, r: number) {
  const g = group(p, 'Boxwood', x, y, z)
  contact(g, 0, 0, 0, r * 4, r * 3)
  oval(g, 'leafLight', 0, r * 0.47, 0, r, r * 0.86, r * 0.89)
  oval(g, 'leaf', r * 0.94, r * 0.34, 0.017, r * 0.66, r * 0.65, r * 0.62)
  oval(g, 'pale', -0.76 * r, r * 0.31, 0.076, r * 0.71, r * 0.59, r * 0.76)
}

const radius = 6.08
const aspect = 0.87

// A shallow, elliptical relief with a moulded edge. The walking surfaces
// are separate meshes so a foot ray never finds a plant or a roof.
export function grounds(p: Parent) {
  const rim = group(p, 'Oval limestone foundation')
  rim.scale.z = aspect
  const disc = (tone: Tone, r: number, y: number, h: number, top = r) =>
    drum(rim, tone, r, h, 0, y, 0, top, 160)
  disc('warm', radius - 0.28, -0.41, 0.14, radius - 0.08)
  disc('plaster', radius - 0.03, -0.32, 0.062)
  disc('stone', radius - 0.095, -0.21, 0.17)
  disc('gold', radius - 0.074, -0.175, 0.018)
  disc('milk', radius, -0.092, 0.1)
  disc('warm', radius - 0.07, -0.047, 0.065)
  hoop(rim, 'plaster', radius - 0.095, 0.054, 0, -0.013)
  hoop(rim, 'gold', radius - 0.256, 0.013, 0, -0.012)

  const relief = new T.RingGeometry(0, radius - 0.38, 180, 48)
  relief.rotateX(-Math.PI / 2)
  const pos = relief.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const inside = Math.min(1, (radius - 0.38 - Math.hypot(x, z)) * 4)
    pos.setY(
      i,
      -0.017 +
        inside *
          (0.034 +
            0.017 * Math.cos(2.9 * x) * Math.sin(3 * z) +
            0.012 * reliefHeight(x * 0.6, 0, z * 0.5)),
    )
  }
  relief.computeVertexNormals()
  mesh(rim, relief, 'pale')
  contact(p, 0, -0.54, 0.15, 16, 14.4, 0.29)
  contact(p, 0, -0.52, 0.035, 13.6, 12.2, 0.26)
}

export function terraces(p: Parent, customRearBase = false) {
  // Concentric limestone steps carry each court.
  function terrace(x: number, z: number, r: number, top: number) {
    const g = group(p, 'Terrace', x, 0, z)
    drum(g, 'warm', r, top * 0.5 + 0.06, 0, top * 0.25 - 0.03)
    drum(g, 'stone', r - 0.085, top * 0.3, 0, top * 0.65)
    drum(g, 'plaster', r - 0.16, top * 0.2, 0, top * 0.9)
    return g
  }
  for (const id of ['research', 'projects', 'teaching', 'awards', 'service'] as const) {
    if (customRearBase && id === 'service') continue
    const { x, z, height, yaw } = sites[id]
    const main = id === 'research' || id === 'projects'
    const top = id === 'teaching' ? height - 0.21 : id === 'service' ? height - 0.15 : height
    terrace(x, z, main ? 1.72 : id === 'service' ? 1.34 : 1.245, top)
    if (main) {
      const q = group(p, 'Sculpture apron', x, 0, z, yaw)
      const k = id === 'projects' ? 1 : -1
      drum(q, 'stone', 0.59, 0.195, k * 0.72, 0.07, k === 1 ? 1.52 : 1.39)
      drum(q, 'milk', 0.52, 0.06, k * 0.72, 0.19, k === 1 ? 1.52 : 1.39)
    }
  }
  for (const { x, z, width } of approaches) {
    const dx = x - centre.x,
      dz = z - centre.z
    // Tuck each edge underneath the destination's lowest step.
    const length = Math.hypot(dx, dz) + (z > 4 ? 0 : 0.18)
    const lane = group(p, 'Stone walk', centre.x, 0, centre.z, Math.atan2(dx, dz))
    box(lane, 'warm', width, 0.105, length, 0, 0, length / 2)
    // Staggered limestone pavers over a continuous bed. Keep each joint
    // recessed, including the short cut stones at the ends of a course.
    const rows = width > 1 ? 3 : 2
    const size = (width - 0.12) / rows
    const count = Math.ceil(length / 0.51)
    const pitch = length / count
    for (let row = 0; row < rows; row++) {
      const offset = (row % 2) * 0.5
      const lateral = (row - (rows - 1) * 0.5) * size
      for (let j = 0; j < count + offset; j++) {
        const start = Math.max(0, (j - offset) * pitch),
          end = Math.min(length, (j + 1 - offset) * pitch)
        const tone = (row + j * 3) % 7 === 0 ? 'stone' : j % 3 ? 'plaster' : 'milk'
        box(lane, tone, size - 0.007, 0.031, end - start - 0.008, lateral, 0.06, (start + end) / 2)
      }
    }
    for (const k of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const x = k * (width / 2 - 0.026)
        box(lane, 'stone', 0.052, 0.045, pitch - 0.006, x, 0.059, (i + 0.5) * pitch)
        box(lane, 'milk', 0.044, 0.006, pitch - 0.006, x, 0.084, (i + 0.5) * pitch)
      }
    }
  }
  const court = terrace(centre.x, centre.z, 1.35, centre.height)
  hoop(court, 'gold', 1.12, 0.012, 0, centre.height)
  drum(court, 'stone', 1.035, 0.018, 0, centre.height)
  hoop(court, 'warm', 0.84, 0.023, 0, centre.height + 0.009)
  for (let i = 0; i < 16; i++) {
    const ray = group(court, 'Radial paving joint', 0, 0, 0, (i * Math.PI) / 8)
    box(ray, 'clay', 0.009, 0.004, 0.48, 0, centre.height + 0.009, 0.774)
    box(ray, 'clay', 0.009, 0.004, 0.145, 0, centre.height, 1.112)
  }
  return court
}

export function gardens(p: Parent, rearPlanting?: (parent: Parent) => void) {
  const rand = randomFrom(184)
  for (const k of [-1, 1]) {
    const tall = (x: number, z: number, h: number, t: Tone = 'leaf') =>
      tree(p, k * x, 0.02, z, h, 'cypress', t)
    const olive = (x: number, z: number, h: number) => tree(p, k * x, 0.022, z, h, 'olive')
    const hedge = (x: number, z: number, r: number) => shrub(p, k * x, 0.022, z, r)
    // Columnar trees frame the skyline, leaving the three rear entrances clear.
    if (!rearPlanting) {
      tall(1.13, -4.18, 1.65, k > 0 ? 'leafLight' : 'leaf')
      tall(1.48, -3.93, 1.27, 'pale')
    }
    tall(4.28, -2.33, 1.87)
    tall(4.62, -1.97, 1.31, 'leafLight')
    olive(4.82, -1.19, 1.24)
    tall(5.18, -0.79, 1.56, 'pale')
    tall(5.36, -0.37, 1.08, 'leafLight')
    for (let i = 0; i < 7; i++) hedge(3.99 + i * 0.24, -1.44 + i * 0.245, 0.16 + rand() * 0.085)
    for (let i = 0; i < 5; i++) {
      const r = 0.126 + rand() * 0.053
      if (!rearPlanting) hedge(0.65 + i * 0.054, -2.11 + i * 0.339, r)
    }
    olive(2.04, 0.58, 1.05)
    for (let i = 0; i < 3; i++) hedge(1.71 + i * 0.34, 0.94 + 0.1 * Math.sin(i), 0.16 + rand() * 0.05)
    // The low foreground planting keeps the paths and portrait unobstructed.
    olive(3.87, 2.88, 1.01)
    tall(4.38, 2.44, 1.15, 'leafLight')
    tall(4.76, 2.13, 0.97)
    tall(1.05, 4.02, 1.14)
    tall(1.4, 3.84, 0.86, 'leafLight')
    for (let i = 0; i < 11; i++) {
      const a = 0.16 + i * 0.064
      hedge(5.34 * Math.sin(a), 4.61 * Math.cos(a), 0.145 + rand() * 0.071)
    }
    for (let i = 0; i < 5; i++) hedge(1.19 + i * 0.41, 2.87 + 0.024 * i, 0.14 + rand() * 0.062)
  }
  rearPlanting?.(p)
}
