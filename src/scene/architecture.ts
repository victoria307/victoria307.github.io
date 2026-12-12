import * as T from 'three'
import {
  box,
  carved,
  contact,
  cord,
  drum,
  group,
  hoop,
  mesh,
  oval,
  plinth,
  tau,
  type Parent,
} from './stone'
import { knot, scholar } from './statues'

function column(p: Parent, x: number, z: number, height: number, r: number) {
  const base = group(p, 'Fluted column', x, 0, z)
  contact(base, 0, 0, 0, r * 5, r * 5, 0.34)
  drum(base, 'milk', 1.36 * r, 0.044, 0, 0.022, 0, 1.36 * r, 24)
  drum(base, 'stone', 1.22 * r, 0.045, 0, 0.064, 0, r, 24)
  const col = carved(
    base,
    'plaster',
    [
      [0.073, r],
      [height * 0.36, r * 0.97],
      [height - 0.119, 0.861 * r],
    ],
    12,
    0.061,
    48,
  )
  col.name = 'Shaft'
  drum(base, 'stone', 0.89 * r, 0.051, 0, height - 0.117, 0, 1.18 * r, 24)
  drum(base, 'milk', 1.18 * r, 0.044, 0, height - 0.074, 0, 1.37 * r, 24)
  box(base, 'plaster', r * 2.63, 0.056, r * 2.63, 0, height - 0.027)
}

function pavilion(p: Parent, r: number, h: number, roof: boolean) {
  drum(p, 'warm', r * 1.23, 0.155, 0, 0.057)
  drum(p, 'plaster', r * 1.16, 0.081, 0, 0.168)
  drum(p, 'stone', r * 1.094, 0.065, 0, 0.237)
  drum(p, 'milk', r * 1.036, 0.06, 0, 0.297)
  const ring = group(p, 'Circular gallery', 0, 0.328)
  const n = roof ? 10 : 8
  for (let j = 0; j < n; j++) {
    const a = (tau * (j + 0.5)) / n
    column(ring, r * 0.862 * Math.sin(a), r * 0.862 * Math.cos(a), h, r * 0.081)
  }
  drum(ring, 'milk', r * 1.061, 0.081, 0, h + 0.04)
  drum(ring, 'stone', r * 1.015, 0.132, 0, h + 0.142)
  hoop(ring, 'gold', r * 1.015, 0.012, 0, h + 0.164)
  drum(ring, 'milk', r * 1.092, 0.061, 0, h + 0.238)
  if (!roof) return
  const dome = group(ring, 'Ribbed dome', 0, h + 0.251)
  const cap = mesh(dome, new T.SphereGeometry(r * 0.975, 64, 32, 0, tau, 0, Math.PI / 2), 'pale')
  cap.scale.y = 0.696
  for (let j = 0; j < 16; j++) {
    const rib = group(dome, 'Rib', 0, 0, 0, (j * tau) / 16)
    cord(
      rib,
      'milk',
      Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 22
        return [0, Math.sin(a) * r * 0.68, Math.cos(a) * r * 0.977]
      }),
      0.017,
    )
  }
  drum(dome, 'milk', r * 0.168, 0.092, 0, r * 0.692)
  oval(dome, 'gold', 0, r * 0.8, 0, r * 0.067, r * 0.096, r * 0.067)
}
export function studio(p: Parent) {
  const b = group(p, 'Projects · rotunda')
  pavilion(b, 0.984, 1.15, true)
  const geometry = group(p, 'Interlaced curves', 0.72, -0.01, 1.52, 0.18)
  knot(geometry)
}

export function college(p: Parent) {
  const g = group(p, 'Teaching · lecture hall')
  box(g, 'warm', 1.779, 0.389, 1.148, 0, -0.032)
  box(g, 'milk', 1.834, 0.062, 1.242, 0, 0.18)
  box(g, 'stone', 1.537, 0.085, 1.112, 0, 0.249)
  box(g, 'stone', 1.358, 0.961, 0.687, 0, 0.732, -0.18)
  for (const s of [-1, 0, 1]) {
    const b = group(g, 'Arched window', s * 0.435, 0.294, 0.162)
    box(b, 'clay', 0.238, 0.529, 0.037, 0, 0.26)
    oval(b, 'clay', 0, 0.518, 0.001, 0.119, 0.152, 0.018)
    mesh(b, new T.TorusGeometry(0.135, 0.026, 8, 24, Math.PI), 'milk', 0, 0.526, 0.024)
  }
  const hall = group(g, 'Hall', 0, 0.291)
  for (const x of [-0.68, -0.226, 0.226, 0.68]) column(hall, x, 0.397, 0.956, 0.069)
  box(hall, 'milk', 1.747, 0.086, 1.17, 0, 1.004)
  box(hall, 'warm', 1.607, 0.11, 1.058, 0, 1.093)
  box(hall, 'plaster', 1.692, 0.058, 1.119, 0, 1.17)
  for (let i = 0; i < 4; i++)
    box(hall, 'plaster', 1.19, 0.15, 0.139, 0, -0.071 - 0.066 * i, 0.52 + i * 0.114)
  box(hall, 'warm', 1.155, 0.31, 0.36, 0, -0.403, 0.626)
  for (let i = 0; i < 3; i++)
    box(hall, 'milk', 1.48 - i * 0.23, 0.057, 1.01 - i * 0.185, 0, 1.211 + i * 0.056)
  const lectern = group(g, 'Lectern', 0, 0.299, 0.31)
  plinth(lectern, 0.144, 0.481)
  for (let i = 0; i < 2; i++)
    box(lectern, 'milk', 0.146, 0.039, 0.187, i ? 0.073 : -0.073, 0.532).rotation.z = i
      ? 0.167
      : -0.167
}
export function gallery(p: Parent) {
  const g = group(p, 'Awards · exhibition pavilion')
  pavilion(g, 0.691, 0.856, false)
  const pedestal = group(g, 'Laurel', 0, 0.332)
  plinth(pedestal, 0.215, 0.289)
  drum(pedestal, 'gold', 0.092, 0.081, 0, 0.329, 0, 0.093)
  drum(pedestal, 'gold', 0.058, 0.242, 0, 0.49, 0, 0.169)
  for (const k of [-1, 1]) {
    const handle = hoop(pedestal, 'gold', 0.085, 0.015, k * 0.131, 0.533)
    handle.rotation.x = 0
  }
}
export function plaza(p: Parent) {
  const g = group(p, 'Service · agora')
  drum(g, 'stone', 1.147, 0.207, 0, -0.073)
  drum(g, 'milk', 1.087, 0.089, 0, 0.069)
  hoop(g, 'gold', 0.983, 0.015, 0, 0.115)
  drum(g, 'warm', 0.781, 0.109, 0, 0.164)
  drum(g, 'plaster', 0.711, 0.062, 0, 0.249)
  for (let i = 0; i < 3; i++) {
    const statue = group(
      g,
      'Agora figure',
      (i - 1) * 0.409,
      0.281,
      i === 1 ? 0.009 : 0.239,
      (1 - i) * 0.91,
    )
    contact(statue, 0, 0, 0, 0.61)
    scholar(statue, false, i === 2 ? -1 : 1).scale.setScalar(i === 1 ? 1.12 : 0.977)
  }
}
