import * as T from 'three'
import {
  box,
  contact,
  drum,
  group,
  hoop,
  mesh,
  oval,
  randomFrom,
  relief,
  rod,
  surface,
  tau,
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

// Continuous sculpted globe. Terraces are cut into its upper cap.
export function planetBase(p: Parent) {
  const g = new T.SphereGeometry(1, 320, 192)
  const v = g.attributes.position
  const colors = []
  for (let i = 0; i < v.count; i++) {
    const [x, y, z] = [v.getX(i), v.getY(i), v.getZ(i)]
    const h = reliefHeight(x, y, z)
    const stripe = Math.sin(y * 30 + x * 3 - z * 5 + h * 2.2)
    const t = Math.tanh(stripe * 2.9)
    const r =
      3.58 +
      (0.092 * h + 0.023 * t + 0.009 * stripe) * (y < 0.12 ? 1 : 0.18) -
      0.165 * T.MathUtils.smoothstep(y, 0.062, 0.144)
    v.setXYZ(i, x * r, Math.min(y * r, 2.565), z * r)
    const v0 = 1 + 0.024 * t + 0.017 * h - 0.21 * Math.exp(-((y - 0.115) ** 2) / 0.015)
    colors.push(v0, v0, v0)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const mat = surface('stone').clone()
  mat.vertexColors = true
  mesh(p, g, mat)
  // Mouldings and open arcade surrounding the garden.
  drum(p, 'stone', 3.58, 0.11, 0, 0.31, 0, 3.68, 128)
  drum(p, 'milk', 3.69, 0.073, 0, 0.391, 0, 3.69, 128)
  hoop(p, 'gold', 3.67, 0.012, 0, 0.344)
  for (let i = 0; i < 22; i++) {
    const b = group(p, 'Arcade bay', 0, 0, 0, (tau * i) / 22)
    const a = group(b, 'Arch', 0, 0.421, 3.501)
    const shape = new T.Shape()
    shape.moveTo(-0.52, 0)
    shape.lineTo(-0.37, 0)
    shape.lineTo(-0.37, 0.546)
    shape.absarc(0, 0.546, 0.37, Math.PI, 0, true)
    shape.lineTo(0.37, 0)
    shape.lineTo(0.52, 0)
    shape.lineTo(0.52, 1.12)
    shape.lineTo(-0.52, 1.12)
    shape.closePath()
    relief(a, 'stone', shape, 0.124, 0.005)
    mesh(a, new T.TorusGeometry(0.387, 0.029, 8, 36, Math.PI), 'milk', 0, 0.546, 0.13)
    for (const k of [-1, 1]) {
      box(a, 'milk', 0.077, 0.55, 0.045, 0.395 * k, 0.267, 0.13)
      box(a, 'milk', 0.135, 0.053, 0.083, 0.401 * k, 0.535, 0.132)
      box(a, 'milk', 0.143, 0.085, 0.084, 0.412 * k, 0.04, 0.126)
    }
    box(a, 'milk', 0.09, 0.13, 0.067, 0, 0.938, 0.127)
    if (i % 11 === 0) {
      // A small compass relief facing each court.
      const seal = group(a, 'Compass medallion', 0, 0.485, 0.062)
      oval(seal, 'stone', 0, 0, -0.073, 0.269, 0.269, 0.093)
      hoop(seal, 'gold', 0.211, 0.012, 0, 0, 0.013).rotation.x = 0
      for (let j = 0; j < 8; j++) {
        const ray = group(seal, 'Ray')
        ray.rotation.z = (j * tau) / 8
        oval(ray, j % 2 ? 'warm' : 'gold', 0, 0.081, 0.026, 0.024, j % 2 ? 0.057 : 0.103, 0.022)
      }
      oval(seal, 'milk', 0, 0, 0.053, 0.044)
    } else if ([2, 5, 6, 9].includes(i % 11)) {
      const vase = group(a, 'Stone amphora', 0, 0.008, 0.051)
      drum(vase, 'plaster', 0.166, 0.062)
      drum(vase, 'warm', 0.138, 0.098, 0, 0.073, 0, 0.093)
      oval(vase, 'milk', 0, 0.267, 0, 0.174, 0.184, 0.15)
      drum(vase, 'milk', 0.099, 0.116, 0, 0.439, 0, 0.135)
      hoop(vase, 'milk', 0.147, 0.024, 0, 0.503)
      hoop(vase, 'gold', 0.171, 0.009, 0, 0.278)
      for (const k of [-1, 1]) {
        const handle = hoop(vase, 'milk', 0.079, 0.023, 0.137 * k, 0.395)
        handle.rotation.x = 0
        handle.scale.y = 1.33
      }
    }
  }
  drum(p, 'warm', 3.658, 0.085, 0, 1.549, 0, 3.68, 128)
  drum(p, 'milk', 3.7, 0.075, 0, 1.625, 0, 3.7, 128)
  drum(p, 'stone', 3.58, 0.22, 0, 1.735, 0, 3.25, 128)
  hoop(p, 'milk', 3.59, 0.04, 0, 1.693)
  drum(p, 'plaster', 3.45, 0.11, 0, 1.856, 0, 3.45, 128)
  hoop(p, 'warm', 3.37, 0.026, 0, 1.911)
  drum(p, 'warm', 3.04, 0.256, 0, 2.026, 0, 2.95, 128)
  drum(p, 'milk', 3.12, 0.077, 0, 2.189, 0, 3.12, 128)
  drum(p, 'stone', 2.84, 0.25, 0, 2.35, 0, 2.76, 128)
  drum(p, 'plaster', 2.93, 0.114, 0, 2.53, 0, 2.93, 128)
  // Recess the central steps into the front of the upper terrace.
  for (const [radius, y, h, color] of [
    [2.48, 2.569, 0.46, 'stone'],
    [2.61, 3.019, 0.11, 'milk'],
  ] as const) {
    const shape = new T.Shape()
    const a = Math.asin(0.72 / radius)
    shape.absarc(0, 0, radius, -Math.PI / 2 + a, 1.5 * Math.PI - a, false)
    shape.lineTo(-0.72, -0.868)
    shape.lineTo(0.72, -0.868)
    shape.closePath()
    const floor = relief(p, color, shape, h)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = y
  }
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
export function gardens(p: Parent) {
  const rand = randomFrom(184)
  for (const k of [-1, 1]) {
    for (const s of [-1, 1]) {
      tree(
        p,
        k * 2.99,
        1.91,
        s * 1.261,
        1.55 + rand() * 0.7,
        'cypress',
        s * k > 0 ? 'leaf' : 'leafLight',
      )
      tree(p, k * 3.23, 1.91, s * 0.715, 1.13 + rand() * 0.67, 'cypress', 'pale')
      tree(p, k * 2.54, 1.91, s * 1.975, 1.22 + rand() * 0.24, 'olive')
      tree(p, k * 2.25, 2.58, s * 1.456, 1.73 + rand() * 0.53, 'cypress', k > 0 ? 'leaf' : 'pale')
      tree(p, k * 2.67, 2.58, s * 0.623, 1.46 + rand() * 0.5, 'cypress', k < 0 ? 'leaf' : 'leafLight')
      tree(p, k * 2.43, 2.82, s * 0.91, 1.46 + rand() * 0.55, 'cypress', 'pale')
      for (let i = 0; i < 11; i++) {
        const a = 0.29 + i * 0.114
        shrub(p, Math.cos(a) * k * 3.282, 1.918, Math.sin(a) * s * 3.282, 0.115 + rand() * 0.105)
      }
      for (let i = 0; i < 4; i++)
        shrub(p, k * (1.42 + i * 0.2), 2.59, s * (2.267 - i * 0.164), 0.181 + rand() * 0.087)
    }
    tree(
      p,
      k > 0 ? 0.175 : -0.17,
      3.13,
      -0.637,
      1.992 + (k > 0 ? 0.246 : 0),
      'cypress',
      k > 0 ? 'leaf' : 'leafLight',
    )
    tree(p, k * 2.72, 2.59, 0.06, 1.13, 'olive', 'leafLight')
    tree(p, k * 0.78, 3.13, -0.76, 1.28, 'cypress', 'pale')
  }
}

// The circular path and stairs connect the two levels to the portrait court.
export function court(p: Parent) {
  const base = group(p, 'Front courtyard', 0, 2.45, 2.601)
  drum(base, 'warm', 1.18, 0.133, 0, -0.065, 0, 1.24)
  drum(base, 'plaster', 1.273, 0.113, 0, 0.049)
  hoop(base, 'gold', 1.16, 0.012, 0, 0.108)
  drum(base, 'stone', 1.029, 0.08, 0, 0.138)
  drum(base, 'milk', 0.943, 0.064, 0, 0.21)
  hoop(base, 'warm', 0.83, 0.026, 0, 0.244)
  for (let i = 0; i < 9; i++) {
    box(p, 'stone', 1.49, 0.323, 0.211, 0, 2.964 - i * 0.065, 0.933 + i * 0.157)
    box(p, 'plaster', 1.47, 0.026, 0.22, 0, 3.118 - i * 0.065, 0.937 + i * 0.157)
  }
  for (const k of [-1, 1]) {
    const curb = box(p, 'milk', 0.101, 0.09, 1.43, k * 0.683, 2.886, 1.548)
    curb.rotation.x = 0.37
    for (let i = 0; i < 6; i++) {
      const a = 0.305 + i * 0.138
      const stone = box(
        p,
        'warm',
        0.306,
        0.024,
        0.408,
        k * 2.662 * Math.sin(a),
        2.597,
        2.662 * Math.cos(a),
      )
      stone.rotation.y = k * a
    }
    for (let i = 0; i < 7; i++) {
      const a = 0.83 + i * 0.094
      const tread = box(
        p,
        'plaster',
        0.62,
        0.078,
        0.28,
        k * 2.63 * Math.sin(a),
        2.616 - i * 0.101,
        2.63 * Math.cos(a),
      )
      tread.rotation.y = k * (a - Math.PI / 2)
    }
  }
  return base
}
