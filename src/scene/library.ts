import * as T from 'three'
import {
  box,
  contact,
  group,
  hoop,
  mesh,
  oval,
  plinth,
  relief,
  rod,
  tau,
  vec,
  type Parent,
} from './stone'
import { scholar } from './statues'

// A single Ionic order for the library. Ends of the flutes fade into the
// fillets, and the profile swells slightly above the lower third.
function ionic() {
  const col = new T.Group()
  col.name = 'Ionic column'
  contact(col, 0, 0, 0, 0.445, 0.445, 0.34)
  box(col, 'stone', 0.223, 0.035, 0.223, 0, 0.0175)
  const moulding = (profile: number[][]) => {
    const path = profile.map(([y, r]) => new T.Vector2(r, y))
    mesh(col, new T.LatheGeometry(path, 32), 'milk')
  }
  moulding([
    [0.035, 0.1],
    [0.04, 0.108],
    [0.05, 0.11],
    [0.061, 0.103],
    [0.066, 0.089],
    [0.076, 0.084],
    [0.082, 0.089],
    [0.087, 0.1],
    [0.098, 0.101],
    [0.106, 0.092],
    [0.109, 0.085],
    [0.12, 0.082],
  ])
  const positions: number[] = [],
    indices: number[] = []
  const section = [
    [0.11, 0.084, 0],
    [0.128, 0.082, 0.5],
    [0.144, 0.081, 1],
    [0.4, 0.0805, 1],
    [0.75, 0.076, 1],
    [1.107, 0.069, 1],
    [1.127, 0.07, 0.5],
    [1.14, 0.071, 0],
  ]
  const flutes = 18,
    n = flutes * 6
  for (const [row, [y, r, s]] of section.entries()) {
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n
      const radius = r - s * 0.0076 * Math.sqrt(Math.max(0, 1 - (((i % 6) - 3) / 3) ** 2))
      positions.push(radius * Math.sin(t), y, radius * Math.cos(t))
      if (row) {
        const j = row * n + i,
          k = row * n + ((i + 1) % n)
        indices.push(j - n, k - n, j, j, k - n, k)
      }
    }
  }
  const shaft = new T.BufferGeometry()
  shaft.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shaft.setIndex(indices)
  shaft.computeVertexNormals()
  mesh(col, shaft, 'plaster')
  moulding([
    [1.134, 0.07],
    [1.14, 0.08],
    [1.149, 0.08],
    [1.154, 0.07],
    [1.166, 0.07],
    [1.173, 0.083],
    [1.18, 0.087],
    [1.19, 0.094],
    [1.206, 0.098],
    [1.211, 0.1],
  ])
  box(col, 'stone', 0.202, 0.035, 0.19, 0, 1.223)
  for (const k of [-1, 1]) {
    rod(col, 'stone', [k * 0.082, 1.207, -0.099], [k * 0.082, 1.207, 0.099], 0.043, 0.043, 22)
    const spiral = []
    for (let i = 0; i <= 32; i++) {
      const t = i / 32
      const radius = 0.039 - 0.034 * t
      spiral.push(
        vec(
          k * (0.082 + radius * Math.sin(t * tau * 1.42)),
          1.207 + radius * Math.cos(t * tau * 1.42),
          0.1,
        ),
      )
    }
    mesh(col, new T.TubeGeometry(new T.CatmullRomCurve3(spiral), 32, 0.0065, 6, false), 'milk')
  }
  box(col, 'milk', 0.238, 0.016, 0.217, 0, 1.249)
  box(col, 'plaster', 0.252, 0.028, 0.23, 0, 1.271)
  return col
}

function chamber(p: Parent) {
  const cella = group(p, 'Recessed entrance')
  // The doorway is an actual opening in the masonry, with deep reveals.
  box(cella, 'warm', 1.62, 1.28, 0.34, 0, 0.64, -0.27)
  for (const k of [-1, 1]) {
    box(cella, 'clay', 0.54, 1.28, 0.295, k * 0.54, 0.64, 0.047)
    for (let i = 0; i < 8; i++) {
      box(
        cella,
        i % 3 === 0 ? 'plaster' : 'stone',
        0.548,
        0.157,
        0.333,
        k * 0.549,
        0.08 + 0.16 * i,
        0.054,
      )
    }
    box(cella, 'stone', 0.073, 1.01, 0.136, k * 0.291, 0.505, 0.214)
    box(cella, 'milk', 0.027, 0.996, 0.036, k * 0.294, 0.502, 0.291)
    box(cella, 'shadow', 0.249, 0.938, 0.045, k * 0.126, 0.484, 0.077)
    for (const y of [0.253, 0.688]) {
      box(cella, 'ink', 0.183, 0.387, 0.014, k * 0.126, y, 0.104)
      box(cella, 'shadow', 0.165, 0.368, 0.019, k * 0.126, y, 0.113)
    }
    oval(cella, 'bronze', k * 0.046, 0.481, 0.126, 0.017, 0.017, 0.019, 12)
  }
  box(cella, 'stone', 0.563, 0.3, 0.33, 0, 1.13, 0.052)
  box(cella, 'clay', 0.535, 0.045, 0.354, 0, 0.023, 0.19)
  box(cella, 'plaster', 0.674, 0.078, 0.171, 0, 0.969, 0.216)
  box(cella, 'warm', 0.705, 0.031, 0.17, 0, 1.023, 0.233)
  box(cella, 'milk', 0.749, 0.035, 0.217, 0, 1.054, 0.239)
  contact(cella, 0, 0.001, 0.26, 2.34, 0.91, 0.38)
}

function pediment(p: Parent) {
  const roof = group(p, 'Frieze, carved pediment and tiled roof')
  // Three fasciae, a recessed frieze, then a line of dentils below the corona.
  for (const [w, d, y, h] of [
    [2.2, 1.378, 1.285, 0.039],
    [2.222, 1.41, 1.324, 0.035],
    [2.251, 1.44, 1.359, 0.025],
    [2.282, 1.47, 1.384, 0.016],
    [2.224, 1.42, 1.4, 0.105],
    [2.314, 1.53, 1.505, 0.026],
    [2.37, 1.571, 1.531, 0.035],
    [2.402, 1.613, 1.566, 0.018],
  ]) {
    box(roof, y === 1.4 ? 'warm' : y === 1.324 ? 'stone' : 'milk', w, h, d, 0, y + h / 2)
  }
  for (const k of [-1, 1]) {
    for (let i = -14; i <= 14; i++)
      box(roof, 'plaster', 0.047, 0.062, 0.056, i * 0.08, 1.474, k * 0.732)
    for (let j = -8; j <= 8; j++)
      box(roof, 'plaster', 0.058, 0.062, 0.048, k * 1.128, 1.474, j * 0.08)
  }
  const tympanum = new T.Shape()
  tympanum.moveTo(-1.154, 0)
  tympanum.lineTo(0, 0.446)
  tympanum.lineTo(1.154, 0)
  tympanum.closePath()
  relief(roof, 'stone', tympanum, 1.48, 0.003).position.set(0, 1.58, -0.74)
  for (const k of [-1, 1]) {
    const slope = group(roof, 'Raking cornice', k * 0.59, 1.807)
    slope.rotation.z = -k * Math.atan(0.446 / 1.154)
    box(slope, 'stone', 1.276, 0.048, 1.596)
    for (const face of [-1, 1]) {
      box(slope, 'milk', 1.286, 0.034, 0.053, 0, -0.016, face * 0.799)
      box(slope, 'plaster', 1.3, 0.025, 0.07, 0, 0.012, face * 0.796)
    }
    // Pan tiles and curved cover tiles share the roof pitch.
    for (let i = -5; i <= 5; i++) {
      box(slope, i % 3 ? 'plaster' : 'stone', 1.268, 0.019, 0.144, 0, 0.031, i * 0.146)
      if (i < 5)
        rod(
          slope,
          'milk',
          [-0.635, 0.038, (i + 0.5) * 0.146],
          [0.635, 0.038, (i + 0.5) * 0.146],
          0.015,
          0.015,
          10,
        )
    }
    rod(roof, 'milk', [0, 1.954, 0.752], [k * 0.892, 1.609, 0.752], 0.016)
    rod(roof, 'warm', [k * 0.148, 1.666, 0.76], [k * 0.508, 1.725, 0.76], 0.008)
    for (let i = 0; i < 4; i++) {
      const x = 0.206 + 0.077 * i,
        y = 1.686 + 0.013 * i
      oval(roof, 'milk', k * x, y, 0.757, 0.06, 0.019, 0.016, 12).rotation.z = k * 0.49
      oval(roof, 'milk', k * x, y - 0.034, 0.757, 0.049, 0.017, 0.014, 12).rotation.z = -k * 0.19
    }
  }
  rod(roof, 'milk', [0, 2.057, -0.828], [0, 2.057, 0.828], 0.039, 0.039, 24)
  hoop(roof, 'milk', 0.124, 0.012, 0, 1.743, 0.752).rotation.x = 0
  hoop(roof, 'gold', 0.099, 0.015, 0, 1.743, 0.765).rotation.x = 0
  oval(roof, 'milk', 0, 1.743, 0.759, 0.073, 0.073, 0.035)
}

export function library(p: Parent) {
  const b = group(p, 'Publications · library')
  contact(b, 0, 0, 0.15, 3.9, 2.85, 0.36)
  box(b, 'warm', 2.57, 0.128, 1.776, 0, 0.014)
  const step = 0.067
  for (let i = 0; i < 4; i++) {
    const w = 2.55 - 0.116 * i,
      d = 1.756 - 0.129 * i,
      top = 0.346 - (3 - i) * step
    // Narrow projecting nosings cast a thin shadow along each course.
    box(b, i % 2 ? 'stone' : 'warm', w - 0.022, step - 0.017, d - 0.022, 0, top - step / 2 - 0.0085)
    box(b, 'milk', w, 0.017, d, 0, top - 0.0085)
    for (let j = -2; j <= 2; j++) {
      const x = (j + (i % 2) * 0.5) * 0.394
      box(b, 'groove', 0.004, 0.047, 0.003, x, top - 0.041, d * 0.5 - 0.011)
    }
  }
  const upper = group(b, 'Portico', 0, 0.346)
  chamber(upper)
  const column = ionic()
  function place(x: number, z: number, angle: number) {
    const instance = column.clone()
    instance.position.set(x, 0, z)
    instance.rotation.y = angle
    upper.add(instance)
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      place((i - 2.5) * 0.376 + Math.sign(i - 2.5) * 0.04, k * 0.559, k === 1 ? 0 : Math.PI)
    for (const t of [-1, 1]) place(k * 0.98, t * 0.186, (k * Math.PI) / 2)
  }
  pediment(upper)
  const reader = group(p, 'Scholar on library steps', -0.72, -0.01, 1.39, 0.18)
  plinth(reader, 0.343, 0.252)
  scholar(group(reader, 'Figure', 0, 0.257)).scale.setScalar(0.98)
}
