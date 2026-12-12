import * as T from 'three'
import { carved, contact, cord, mesh, oval, tau, vec, type Parent } from './stone'

// Two silhouette rails and a half-width at each section. The section planes
// turn with the throat and face, keeping the undercut below the jaw open.
type Section = [number, number, number, number, number]
function sculpt(parent: Parent, sections: Section[], neck: boolean) {
  const rail = (points: T.Vector3[]) => new T.CatmullRomCurve3(points, false, 'catmullrom')
  const back = rail(sections.map(([x, y, , , w]) => vec(x, y, w)))
  const front = rail(sections.map(([, , x, y]) => vec(x, y, 0)))
  const rows = neck ? 142 : 92,
    sides = neck ? 48 : 64
  const vertices: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= rows; i++) {
    const t = i / rows,
      a = back.getPoint(t),
      b = front.getPoint(t)
    for (let j = 0; j < sides; j++) {
      const angle = (j * tau) / sides,
        c = Math.cos(angle),
        s = Math.sin(angle)
      const u = (1 + c) / 2
      let x = T.MathUtils.lerp(a.x, b.x, u),
        y = T.MathUtils.lerp(a.y, b.y, u)
      let z = a.z * s
      if (neck) {
        // Fluted locks turn from the poll down the crest and sweep onto the neck.
        const crest = T.MathUtils.smoothstep(t, 0.08, 0.32) * (1 - T.MathUtils.smoothstep(t, 0.86, 1))
        const flute = Math.abs(Math.cos(Math.PI * (15 * t + 2.1 * u + 6.5 * u * u))) ** 0.65
        const ridge = crest * (0.03 + 0.016 * flute) * Math.exp(-12 * u)
        x -= ridge
        y += ridge * (t - 0.28) * 1.7
        z *= 1 + crest * Math.exp(-8 * u) * (0.86 + 0.74 * flute)
      } else {
        // Hollow the eye sockets, retain a raised cheek and a fine nasal bridge.
        const form = (cx: number, cy: number, w: number, h: number) =>
          Math.exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2))
        z *=
          1 +
          0.15 * form(0.045, 0.66, 0.067, 0.062) -
          0.16 * form(0.135, 0.747, 0.038, 0.024) +
          0.105 * form(0.13, 0.769, 0.055, 0.015) +
          0.09 * form(0.188, 0.694, 0.049, 0.017) +
          0.18 * form(0.284, 0.556, 0.027, 0.028) -
          0.39 * form(0.289, 0.557, 0.012, 0.018)
      }
      vertices.push(x, y, z)
      if (i) {
        const m = i * sides + j,
          n = i * sides + ((j + 1) % sides)
        indices.push(m - sides, m, n - sides, n - sides, m, n)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  mesh(parent, shape, 'milk').name = neck ? 'Arched neck and mane' : 'Head and muzzle'
  if (!neck) {
    // Follow the actual cross-sections so the lip curls under the muzzle.
    for (const k of [-1, 1]) {
      const lip = Array.from({ length: 19 }, (_, i): [number, number, number] => {
        const t = 0.69 + (0.31 * i) / 18,
          u = 0.81 - 0.33 * (i / 18) ** 2
        const a = back.getPoint(t),
          b = front.getPoint(t)
        const depth = k * a.z * 2 * Math.sqrt(u * (1 - u))
        return [T.MathUtils.lerp(a.x, b.x, u), T.MathUtils.lerp(a.y, b.y, u), depth]
      })
      cord(parent, 'warm', lip, 0.003, 22)
    }
  }
}

export function knight(p: Parent) {
  contact(p, 0, 0, 0, 0.635, 0.635, 0.34)
  carved(
    p,
    'plaster',
    [
      [0, 0],
      [0, 0.229],
      [0.008, 0.245],
      [0.022, 0.253],
      [0.042, 0.253],
      [0.055, 0.249],
      [0.063, 0.234],
      [0.071, 0.232],
      [0.08, 0.241],
      [0.098, 0.242],
      [0.116, 0.233],
      [0.134, 0.213],
      [0.152, 0.18],
      [0.163, 0.17],
      [0.174, 0.17],
      [0.182, 0.191],
      [0.19, 0.2],
      [0.204, 0.2],
      [0.212, 0.189],
      [0.214, 0.15],
      [0.214, 0],
    ],
    0,
    0,
    64,
  )
  sculpt(
    p,
    [
      [-0.176, 0.205, 0.166, 0.205, 0.16],
      [-0.191, 0.26, 0.132, 0.245, 0.153],
      [-0.195, 0.354, 0.064, 0.326, 0.14],
      [-0.18, 0.477, 0.012, 0.399, 0.117],
      [-0.15, 0.604, 0.002, 0.468, 0.093],
      [-0.11, 0.717, 0.044, 0.546, 0.089],
      [-0.052, 0.806, 0.087, 0.616, 0.09],
      [0.013, 0.853, 0.122, 0.712, 0.087],
      [0.073, 0.844, 0.126, 0.773, 0.058],
      [0.092, 0.807, 0.092, 0.807, 0],
    ],
    true,
  )
  sculpt(
    p,
    [
      [-0.066, 0.698, -0.066, 0.698, 0],
      [-0.043, 0.799, -0.051, 0.619, 0.084],
      [0.021, 0.859, 0.003, 0.574, 0.113],
      [0.093, 0.846, 0.073, 0.566, 0.122],
      [0.152, 0.801, 0.115, 0.578, 0.113],
      [0.195, 0.737, 0.142, 0.576, 0.096],
      [0.232, 0.683, 0.17, 0.546, 0.078],
      [0.284, 0.628, 0.206, 0.5, 0.073],
      [0.323, 0.593, 0.235, 0.475, 0.083],
      [0.342, 0.556, 0.268, 0.468, 0.074],
      [0.332, 0.519, 0.301, 0.474, 0.046],
      [0.32, 0.492, 0.32, 0.492, 0],
    ],
    false,
  )
  for (const k of [-1, 1]) {
    carved(
      p,
      'milk',
      [
        [0.79, 0.037, 0.028, 0.013, k * 0.061],
        [0.854, 0.045, 0.035, 0.023, k * 0.068],
        [0.906, 0.033, 0.031, 0.025, k * 0.079],
        [0.947, 0.018, 0.019, 0.042, k * 0.088],
        [0.982, 0.003, 0.003, 0.066, k * 0.094],
        [0.984, 0, 0, 0.066, k * 0.094],
      ],
      0,
      0,
      24,
    )
    oval(p, 'stone', 0.054, 0.903, k * 0.081, 0.009, 0.052, 0.018).rotation.z = -0.1
    oval(p, 'stone', 0.134, 0.745, k * 0.088, 0.021, 0.011, 0.01).rotation.z = 0.26
    oval(p, 'warm', 0.136, 0.745, k * 0.094, 0.01, 0.009, 0.006)
    oval(p, 'warm', 0.289, 0.557, k * 0.061, 0.01, 0.017, 0.007).rotation.z = -0.42
  }
}
