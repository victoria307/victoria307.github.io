import * as T from 'three'
import { box, drum, group, hoop, mesh, tau, type Parent, type Tone } from './stone'

export const outlet = 0.54
export const radius = 6.08
export const baseRise = 1.125
const aspect = 0.875
export const distanceToEdge = (a: number) => radius / Math.hypot(Math.sin(a), Math.cos(a) / aspect)

type Profile = [number, number][]
// Traverse each architectural section from the underside towards the floor.
// Polar distance also locates the break in the coping at the spillway.
function ring(
  p: Parent,
  c: Tone,
  section: Profile,
  steps = 160,
  start = 0,
  end = tau,
  fluting = false,
) {
  const pos: number[] = [],
    indices: number[] = []
  for (let row = 0; row < section.length; row++) {
    const [r, y] = section[row]
    for (let j = 0; j <= steps; j++) {
      const a = start + ((end - start) * j) / steps
      const rib = fluting
        ? 0.12 *
          Math.sin((Math.PI * row) / (section.length - 1)) *
          (0.5 + 0.5 * Math.cos(a * 40)) ** 3
        : 0
      const rr = ((r + rib) * distanceToEdge(a)) / radius
      pos.push(Math.sin(a) * rr, y, Math.cos(a) * rr)
      if (row && j) {
        const b = row * (steps + 1) + j,
          prev = b - steps - 1
        indices.push(prev - 1, prev, b - 1, b - 1, prev, b)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return mesh(p, g, c)
}

function course(
  p: Parent,
  r: number,
  y: number,
  top: number,
  h: number,
  count: number,
  colors: Tone[],
  phase = 0,
) {
  const delta = tau / count
  for (let i = 0; i < count; i++) {
    const a = phase + delta * i,
      b = a + delta
    // Recessed joint on either end of the block, with a small dressed arris.
    const bevel = Math.min(0.014, h * 0.16)
    ring(
      p,
      colors[i % colors.length],
      [
        [r - 0.075, y],
        [r - bevel, y],
        [r, y + bevel],
        [top, y + h - bevel],
        [top - bevel, y + h],
        [top - 0.07, y + h],
      ],
      Math.max(3, Math.ceil(150 / count)),
      a + 0.0011,
      b - 0.0011,
    )
  }
}

function paving(p: Parent) {
  // Shallow radial flagstones laid into a continuous bed.
  ring(p, 'groove', [
    [5.99, -0.086],
    [5.99, -0.004],
    [0, -0.004],
  ])
  for (let j = 0; j < 10; j++) {
    const r = 5.89 - j * 0.58
    const n = Math.max(8, Math.round(r * 1.75) * 4)
    const pitch = tau / n
    for (let i = 0; i < n; i++) {
      const a = pitch * (i + (j % 2) * 0.5)
      const tone = (i + 2 * j) % 8 === 0 ? 'stone' : (i + 3 * j) % 5 ? 'plaster' : 'milk'
      ring(
        p,
        tone,
        [
          [r, -0.007],
          [r, 0.009],
          [r - 0.569, 0.009],
          [r - 0.569, -0.007],
        ],
        Math.ceil(170 / n),
        a + 0.004 / r,
        a + pitch - 0.004 / r,
      )
    }
  }
  drum(p, 'milk', 0.12, 0.027)
  const start = outlet + 0.045,
    end = outlet + tau - 0.045
  ring(
    p,
    'stone',
    [
      [5.83, 0.008],
      [5.83, 0.036],
      [5.85, 0.058],
      [5.99, 0.058],
      [6.01, 0.036],
      [6.01, -0.02],
    ].reverse() as Profile,
    160,
    start,
    end,
  )
  ring(
    p,
    'bronze',
    [
      [5.79, 0.01],
      [5.762, 0.01],
    ],
    160,
    start,
    end,
  )
  // An inlaid compass on the open forecourt opposite the fountain.
  const rose = group(p, 'Pavement wind rose', -1.96, 0.013, 3.32)
  for (const r of [1.04, 0.984, 0.775, 0.209]) {
    hoop(rose, r === 0.984 ? 'bronze' : 'groove', r, 0.009)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const spoke = group(rose, 'Inlay', 0, 0, 0, a)
    const length = i % 2 ? 0.51 : 0.753
    for (const s of [-1, 1]) {
      const g = new T.BufferGeometry()
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([0, 0, 0.213, 0, 0, length, s * 0.069, 0, 0.282], 3),
      )
      g.setIndex(s > 0 ? [0, 1, 2] : [2, 1, 0])
      g.computeVertexNormals()
      mesh(spoke, g, s > 0 ? 'clay' : 'stone')
    }
    box(spoke, 'groove', 0.012, 0.005, 0.173, 0, 0, 0.878)
  }
  drum(rose, 'clay', 0.148, 0.008)
}

export function island(p: Parent) {
  const g = group(p, 'Carved travertine foundation')
  g.scale.y = baseRise
  // Recessed structural core. It closes the narrow joints between courses.
  ring(g, 'groove', [
    [0, -4.06],
    [1.04, -4.06],
    [1.21, -3.73],
    [1.83, -3.68],
    [2.38, -3.46],
    [3.7, -2.91],
    [4.82, -2.22],
    [5.26, -1.67],
    [5.55, -1.38],
    [5.85, -0.7],
    [5.88, -0.05],
  ])
  ring(g, 'milk', [
    [5.84, -0.27],
    [6.02, -0.204],
    [6.064, -0.157],
    [6.084, -0.123],
    [6.084, -0.06],
    [6.048, -0.015],
    [6.03, 0.009],
    [5.89, 0.009],
  ])
  course(g, 5.93, -0.54, 6.005, 0.336, 56, ['stone', 'plaster', 'stone', 'milk'])
  ring(g, 'plaster', [
    [5.69, -0.745],
    [5.89, -0.676],
    [5.94, -0.619],
    [5.952, -0.548],
    [5.91, -0.528],
  ])
  ring(g, 'bronze', [
    [5.97, -0.492],
    [5.986, -0.486],
    [5.986, -0.466],
    [5.97, -0.462],
  ])
  // Modillions under the cornice, sharing a single radial interval.
  for (let i = 0; i < 96; i++) {
    const a = (i * tau) / 96,
      r = distanceToEdge(a) * 0.944
    const k = group(g, 'Corbel', Math.sin(a) * r, -0.828, Math.cos(a) * r, a)
    box(k, 'stone', 0.151, 0.236, 0.252)
    box(k, 'milk', 0.183, 0.059, 0.284, 0, 0.114)
  }
  ring(g, 'warm', [
    [5.45, -1.48],
    [5.625, -1.32],
    [5.764, -0.69],
  ])
  course(g, 5.56, -1.399, 5.7, 0.452, 48, ['stone', 'plaster', 'warm', 'stone'], 0.065)
  ring(g, 'milk', [
    [5.265, -1.677],
    [5.538, -1.545],
    [5.636, -1.51],
    [5.654, -1.424],
    [5.595, -1.39],
    [5.445, -1.39],
  ])
  ring(g, 'groove', [
    [5.246, -1.802],
    [5.33, -1.65],
    [5.53, -1.555],
  ])
  ring(g, 'plaster', [
    [5.201, -1.862],
    [5.377, -1.76],
    [5.409, -1.709],
    [5.37, -1.678],
    [5.252, -1.666],
  ])
  ring(
    g,
    'stone',
    [
      [1.89, -3.67],
      [2.23, -3.57],
      [2.88, -3.369],
      [3.46, -3.13],
      [4.03, -2.86],
      [4.54, -2.55],
      [4.97, -2.17],
      [5.22, -1.858],
      [5.31, -1.745],
    ],
    400,
    0,
    tau,
    true,
  )
  ring(g, 'milk', [
    [1.55, -3.855],
    [1.91, -3.799],
    [2.076, -3.722],
    [2.1, -3.66],
    [2.044, -3.608],
  ])
  course(g, 1.38, -3.993, 1.85, 0.201, 32, ['stone', 'plaster'])
  ring(g, 'plaster', [
    [0.92, -4.14],
    [1.216, -4.115],
    [1.445, -4.049],
    [1.476, -3.999],
    [1.382, -3.965],
  ])
  ring(g, 'bronze', [
    [0.97, -4.165],
    [1.028, -4.17],
    [1.087, -4.128],
  ])
  ring(g, 'stone', [
    [0, -4.275],
    [0.324, -4.268],
    [0.582, -4.195],
    [0.884, -4.17],
    [1.02, -4.105],
  ])
  paving(group(p, 'Piazza'))
}
