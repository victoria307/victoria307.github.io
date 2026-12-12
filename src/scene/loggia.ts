import * as T from 'three'
import { sites } from './layout'
import {
  box,
  contact,
  group,
  drum,
  mesh,
  oval,
  relief,
  rod,
  tau,
  vec,
  type Parent,
  type Tone,
  randomFrom,
} from './stone'

// Local origin at the former sculpture platform. A single module sets
// the arcade spans, springing line, floor pattern and recessed openings.
const bay = 0.624,
  spring = 0.744,
  inner = 0.25,
  front = 0.468,
  floor = 0.055
const half = bay * 1.5
const signs = [-1, 1]
const cream: Tone[] = ['stone', 'plaster', 'stone', 'milk', 'plaster']

function foundation(p: Parent) {
  const g = group(p, 'Limestone courses and landing')
  // Continue the path into one solid podium. Each block sits on grade.
  box(g, 'warm', 2.165, 0.369, 1.316, 0, -0.161, -0.039)
  box(g, 'stone', 2.24, 0.067, 1.38, 0, -0.287, -0.039)
  box(g, 'groove', 2.148, 0.019, 1.28, 0, 0.019, -0.041)
  box(g, 'milk', 2.176, 0.021, 1.297, 0, 0.037, -0.04)
  contact(g, 0, -0.28, 0.31, 3.4, 2.68, 0.39)
  const step = (sites.service.height + floor - 0.0755) / 7
  for (let n = 0; n < 7; n++) {
    const h = floor - n * step,
      lip = 0.653 + n * 0.093,
      w = 1.835
    const rise = h + 0.347
    box(g, 'warm', w, rise - 0.011, 0.106, 0, h - rise / 2 - 0.006, lip - 0.062)
    for (let j = -3; j <= 3; j++) {
      box(
        g,
        cream[(j + 4 + n) % 5],
        w / 7 - 0.0035,
        0.014,
        0.094,
        (w * j) / 7,
        h - 0.007,
        lip - 0.047,
      )
    }
  }
  for (const s of signs) {
    const wall = new T.Shape()
    wall.moveTo(0.59, -0.351)
    wall.lineTo(1.228, -0.351)
    wall.lineTo(1.228, -0.116)
    wall.lineTo(0.59, 0.191)
    wall.closePath()
    const cheek = relief(g, 'stone', wall, 0.142, 0.002)
    cheek.rotation.y = -Math.PI / 2
    cheek.position.x = s * 0.989 + 0.071
    const cap = box(g, 'plaster', 0.161, 0.028, 0.72, s * 0.989, 0.049, 0.907)
    cap.rotation.x = 0.452
    box(g, 'stone', 0.161, 0.244, 0.133, s * 0.989, -0.231, 1.214)
    box(g, 'warm', 0.189, 0.064, 0.163, s * 0.989, -0.256, 1.214)
    box(g, 'plaster', 0.179, 0.018, 0.161, s * 0.989, -0.133, 1.214)
    box(g, 'stone', 0.164, 0.034, 0.146, s * 0.989, -0.078, 1.214)
    box(g, 'milk', 0.186, 0.029, 0.15, s * 0.989, -0.102, 1.214)
  }
  // The last paver continues under the first riser.
  box(g, 'warm', 1.87, 0.066, 0.188, 0, -0.298, 1.264)
  for (let i = -3; i <= 3; i++) box(g, 'plaster', 0.263, 0.017, 0.138, i * 0.267, -0.274, 1.282)
  for (let i = 0; i < 3; i++)
    for (let j = -4; j <= 4; j++) {
      box(
        g,
        (i + j) % 4 ? 'plaster' : 'stone',
        bay / 3 - 0.004,
        0.014,
        0.196,
        (j * bay) / 3,
        floor - 0.007,
        i * 0.2 + 0.056,
      )
    }
}

function pier(p: Parent, x: number) {
  const g = group(p, 'Tuscan support', x, 0, front)
  contact(g, 0, 0, 0, 0.352, 0.335, 0.47)
  // Slender shaft with entasis, convex and concave mouldings turned as
  // one continuous profile. The outer piers have a square masonry return.
  const curve = [
    [0.076, 0.029],
    [0.081, 0.036],
    [0.081, 0.046],
    [0.073, 0.054],
    [0.061, 0.058],
    [0.059, 0.065],
    [0.071, 0.071],
    [0.071, 0.081],
    [0.062, 0.088],
    [0.057, 0.101],
    [0.056, 0.258],
    [0.052, 0.46],
    [0.047, 0.603],
    [0.05, 0.614],
    [0.056, 0.619],
    [0.056, 0.629],
    [0.05, 0.634],
    [0.05, 0.655],
    [0.058, 0.658],
    [0.067, 0.666],
    [0.072, 0.678],
    [0.073, 0.686],
  ]
  box(g, 'stone', 0.179, 0.032, 0.18, 0, 0.016)
  mesh(
    g,
    new T.LatheGeometry(
      curve.map(([r, y]) => new T.Vector2(r, y)),
      32,
    ),
    'plaster',
  )
  box(g, 'milk', 0.151, 0.021, 0.151, 0, 0.695)
  box(g, 'stone', 0.171, 0.024, 0.165, 0, 0.717)
  box(g, 'milk', 0.183, 0.017, 0.176, 0, 0.736)
  if (Math.abs(x) > 0.7) {
    for (let j = 0; j < 8; j++) {
      box(
        g,
        j % 2 ? 'plaster' : 'stone',
        0.136,
        0.091,
        0.159,
        Math.sign(x) * 0.036,
        j * 0.093 + 0.046,
        -0.14,
      )
    }
  }
}

function voussoir(
  p: Parent,
  c: Tone,
  r: number,
  R: number,
  a: number,
  b: number,
  z: number,
  depth: number,
) {
  const shape = new T.Shape()
  shape.absarc(0, 0, R, a, b, false)
  shape.absarc(0, 0, r, b, a, true)
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: Math.max(2, Math.ceil((b - a) * 6)),
  })
  mesh(p, geo, c, 0, 0, z)
}

function arcade(p: Parent) {
  for (let i = 0; i < 4; i++) pier(p, (i - 1.5) * bay)
  const g = group(p, 'Arcade and spandrels', 0, spring, front)
  for (const i of [-1, 0, 1]) {
    const span = group(g, 'Vaulted bay', i * bay)
    // Full-depth, open soffit, visible through each archivolt.
    const wall = new T.Shape()
    wall.moveTo(-bay / 2, 0)
    wall.lineTo(-inner, 0)
    wall.absarc(0, 0, inner, Math.PI, 0, true)
    wall.lineTo(bay / 2, 0)
    wall.lineTo(bay / 2, 0.355)
    wall.lineTo(-bay / 2, 0.355)
    wall.closePath()
    relief(span, 'stone', wall, 0.586).position.z = -0.524
    voussoir(span, 'clay', inner - 0.001, 0.31, 0, Math.PI, 0.062, 0.006)
    for (let j = 0; j < 13; j++) {
      const key = j === 6
      voussoir(
        span,
        key ? 'milk' : cream[(j + 2) % 5],
        inner - 0.002,
        key ? 0.328 : 0.306,
        (j * Math.PI) / 13 + 0.006,
        ((j + 1) * Math.PI) / 13 - 0.006,
        0.068,
        key ? 0.035 : 0.018,
      )
    }
    voussoir(span, 'milk', inner - 0.006, inner + 0.005, 0, Math.PI, 0.085, 0.009)
    voussoir(span, 'plaster', 0.292, 0.306, 0, Math.PI, 0.085, 0.01)
  }
  for (const s of signs) {
    box(g, 'plaster', 0.104, 0.355, 0.586, s * (half + 0.052), 0.1775, -0.231)
    const boss = group(g, 'Carved rosette', (s * bay) / 2, 0.229, 0.069)
    drum(boss, 'warm', 0.066, 0.016, 0, 0, 0, 0.066, 32).rotation.x = Math.PI / 2
    mesh(boss, new T.TorusGeometry(0.063, 0.008, 6, 32), 'milk')
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      oval(
        boss,
        'plaster',
        Math.cos(a) * 0.034,
        Math.sin(a) * 0.034,
        0.011,
        0.022,
        0.009,
        0.007,
        10,
      ).rotation.z = a
    }
    oval(boss, 'bronze', 0, 0, 0.013, 0.012, 0.012, 0.009, 10)
  }
}

function opening(p: Parent, i: number) {
  const door = i === 0
  const g = group(p, door ? 'Double doors with fanlight' : 'Glazed casement', bay * i, 0, -0.056)
  const sill = door ? 0.025 : 0.154,
    top = 0.557,
    r = door ? 0.174 : 0.139
  // The dark reveal overlaps the actual glazed or panelled recess.
  const frame = new T.Shape()
  frame.moveTo(-r, sill)
  frame.lineTo(-r, top)
  frame.absarc(0, top, r, Math.PI, 0, true)
  frame.lineTo(r, sill)
  frame.closePath()
  relief(g, 'ink', frame, 0.009).position.z = -0.064
  const arc = group(g, 'Arched transom', 0, top)
  voussoir(arc, 'plaster', r, r + 0.026, 0, Math.PI, -0.059, 0.084)
  voussoir(arc, 'milk', r + 0.026, r + 0.037, 0, Math.PI, 0.005, 0.028)
  voussoir(arc, 'glazing', 0.001, r - 0.008, 0, Math.PI, -0.052, 0.01)
  for (let j = 1; j <= 5; j++) {
    const a = (j * Math.PI) / 6
    rod(
      arc,
      'clay',
      [0, 0, -0.041],
      [(r - 0.01) * Math.cos(a), (r - 0.01) * Math.sin(a), -0.041],
      0.004,
      0.004,
      6,
    )
  }
  box(g, 'stone', r * 2 + 0.098, 0.027, 0.111, 0, sill - 0.012, 0.003)
  box(g, 'warm', r * 2 + 0.082, 0.022, 0.085, 0, top, 0.003)
  for (const k of signs) {
    const h = top - sill
    box(g, 'plaster', 0.032, h, 0.084, k * (r + 0.016), sill + h / 2, -0.017)
    box(g, 'milk', 0.013, h, 0.029, k * (r + 0.033), sill + h / 2, 0.019)
    if (door) {
      for (const t of [0.25, 0.75]) {
        box(g, 'shadow', r - 0.029, h * 0.443, 0.017, (k * r) / 2, sill + h * t, -0.046)
        box(g, 'ink', r - 0.049, h * 0.443 - 0.021, 0.016, (k * r) / 2, sill + h * t, -0.038)
      }
      box(g, 'bronze', 0.008, 0.483, 0.008, k * 0.009, 0.288, -0.042)
      oval(g, 'bronze', k * 0.037, 0.319, -0.025, 0.015, 0.019, 0.009, 10)
      mesh(g, new T.TorusGeometry(0.019, 0.0035, 6, 20), 'gold', k * 0.037, 0.302, -0.013)
    } else {
      for (let j = 0; j < 3; j++)
        box(
          g,
          'glazing',
          r - 0.017,
          h / 3 - 0.013,
          0.014,
          (k * r) / 2,
          sill + ((j + 0.5) * h) / 3,
          -0.048,
        )
    }
  }
  contact(g, 0, 0.001, 0.116, 0.575, 0.54, 0.48)
}

function chamber(p: Parent) {
  const g = group(p, 'Ashlar hall')
  box(g, 'warm', 2.074, 1.083, 0.491, 0, 0.5415, -0.369)
  for (let i = -1; i <= 1; i++) {
    // Leave the wall open behind the jambs and below the transom.
    const w = i ? 0.14 : 0.174
    for (const k of signs) {
      box(g, 'stone', bay / 2 - w, 0.746, 0.06, i * bay + (k * (bay / 2 + w)) / 2, 0.373, -0.091)
    }
    if (i) box(g, 'stone', w * 2, 0.142, 0.062, i * bay, 0.071, -0.09)
    for (const k of signs)
      for (let j = 0; j < 6; j++) {
        const width = bay / 2 - w
        box(
          g,
          j % 3 ? 'stone' : 'plaster',
          width - 0.002,
          0.119,
          0.012,
          i * bay + k * (w + width / 2),
          0.061 + j * 0.121,
          -0.056,
        )
      }
    const form = new T.Shape()
    form.moveTo(-w, 0.557)
    form.absarc(0, 0.557, w, Math.PI, 0, true)
    form.lineTo(w, 0.779)
    form.lineTo(-w, 0.779)
    form.closePath()
    relief(g, 'stone', form, 0.062).position.set(i * bay, 0, -0.123)
    opening(g, i)
  }
  box(g, 'stone', 2.08, 0.343, 0.066, 0, 0.914, -0.09)
  for (const s of signs) {
    const flank = group(g, 'Rusticated return', s * 1.035, 0, -0.331, (s * Math.PI) / 2)
    for (let j = 0; j < 10; j++) {
      box(flank, cream[j % 5], 0.564, 0.105, 0.024, 0, j * 0.108 + 0.054)
    }
    for (const k of signs) box(flank, 'stone', 0.072, 1.08, 0.048, k * 0.252, 0.54, 0.006)
    box(g, 'stone', 0.107, 1.079, 0.096, s * 0.988, 0.539, -0.09)
  }
}

// Four pitched surfaces meet at one ridge. The cover tiles shorten towards
// each hip. No transparent textures or overlapping flat roof planes.
function hippedRoof(p: Parent, y: number, a: number, b: number, h: number, pitch: number) {
  const g = group(p, 'Hipped roof', 0, y, -0.034)
  const ridge = a - b
  for (const s of signs) {
    const long = group(g, 'Long slope', 0, 0, 0, s < 0 ? Math.PI : 0)
    const end = group(g, 'End slope', s * ridge, 0, 0, (s * Math.PI) / 2)
    for (const [face, flat] of [
      [long, ridge],
      [end, 0],
    ] as const) {
      const w = flat + b
      const v = [-w, 0, b, w, 0, b, flat, h, 0, -flat, h, 0]
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
      geo.setIndex(flat ? [0, 1, 2, 0, 2, 3] : [0, 1, 2])
      geo.computeVertexNormals()
      mesh(face, geo, 'warm')
      const count = Math.floor(w / pitch)
      for (let i = -count; i <= count; i++) {
        const x = i * pitch,
          z = Math.max(0, Math.abs(x) - flat)
        if (b - z < 0.024) continue
        rod(face, 'stone', [x, 0.001, b], [x, (1 - z / b) * h + 0.001, z], 0.008, 0.008, 8)
      }
      for (let j = 1; j < 5; j++) {
        const z = (b * j) / 5,
          level = h * (1 - j / 5)
        rod(face, 'clay', [-flat - z, level, z], [flat + z, level, z], 0.003, 0.003, 5)
      }
    }
    for (const k of signs) rod(g, 'plaster', [s * ridge, h, 0], [s * a, 0, k * b], 0.017, 0.017, 12)
  }
  rod(g, 'plaster', [-ridge, h, 0], [ridge, h, 0], 0.024, 0.024, 16)
}

function cornice(p: Parent) {
  const g = group(p, 'Frieze and cornice', 0, 1.092, -0.034)
  for (const [w, d, y, h, c] of [
    [2.13, 1.22, 0, 0.028, 'milk'],
    [2.105, 1.188, 0.028, 0.064, 'stone'],
    [2.144, 1.238, 0.092, 0.011, 'milk'],
    [2.17, 1.257, 0.103, 0.036, 'warm'],
    [2.225, 1.31, 0.139, 0.027, 'plaster'],
    [2.243, 1.33, 0.166, 0.018, 'milk'],
  ] as const)
    box(g, c, w, h, d, 0, y + h / 2)
  for (let j = -18; j <= 18; j++) box(g, 'plaster', 0.032, 0.041, 0.041, j * 0.058, 0.122, 0.635)
  for (const k of signs)
    for (let j = -10; j <= 10; j++)
      box(g, 'plaster', 0.041, 0.041, 0.032, k * 1.084, 0.122, j * 0.058)
  hippedRoof(p, 1.276, 1.123, 0.665, 0.237, 0.054)
  // Three small round-headed lights repeat the arcade. A stepped sill
  // sits directly on the roof and masks the cut ends of the cover tiles.
  const lantern = group(p, 'Clerestory', 0, 1.425, -0.034)
  box(lantern, 'stone', 0.867, 0.104, 0.477, 0, 0.052)
  box(lantern, 'warm', 0.883, 0.018, 0.481, 0, 0.113)
  box(lantern, 'milk', 0.907, 0.016, 0.495, 0, 0.126)
  box(lantern, 'stone', 0.858, 0.223, 0.414, 0, 0.245)
  for (const k of signs) {
    const face = group(lantern, 'High windows', 0, 0.135, k * 0.209, k === 1 ? 0 : Math.PI)
    for (const i of [-1, 0, 1]) {
      const pane = group(face, 'Arched light', i * 0.235, 0.104)
      const cut = new T.Shape()
      cut.moveTo(-0.071, -0.103)
      cut.lineTo(-0.071, 0)
      cut.absarc(0, 0, 0.071, Math.PI, 0, true)
      cut.lineTo(0.071, -0.103)
      cut.closePath()
      relief(pane, 'shadow', cut, 0.007)
      voussoir(pane, 'milk', 0.071, 0.089, 0, Math.PI, 0, 0.026)
      for (const side of signs) box(pane, 'plaster', 0.018, 0.104, 0.026, side * 0.08, -0.052, 0.013)
      box(pane, 'clay', 0.009, 0.17, 0.008, 0, -0.016, 0.01)
      box(pane, 'clay', 0.144, 0.008, 0.008, 0, -0.011, 0.01)
      box(pane, 'milk', 0.19, 0.013, 0.043, 0, -0.094, 0.014)
    }
    for (const s of signs) {
      box(face, 'plaster', 0.044, 0.215, 0.029, s * 0.406, 0.11, 0.014)
      box(face, 'warm', 0.063, 0.027, 0.043, s * 0.406, 0.013, 0.015)
    }
  }
  box(lantern, 'stone', 0.901, 0.019, 0.481, 0, 0.357)
  box(lantern, 'milk', 0.946, 0.028, 0.515, 0, 0.379)
  hippedRoof(lantern, 0.393, 0.475, 0.259, 0.097, 0.039)
}

export function loggia(p: Parent) {
  foundation(p)
  const porch = group(p, 'Triple loggia', 0, floor)
  chamber(porch)
  arcade(porch)
  cornice(porch)
}

// A compact, opaque crown with irregular sprays. All foliage at the site is
// batched by tone, with no billboards, alpha sorting or animated leaf maps.
export function loggiaPlanting(p: Parent) {
  const random = randomFrom(5493)
  const tipGeometry = new T.OctahedronGeometry(1)
  function cypress(x: number, z: number, height: number, width: number) {
    const g = group(p, 'Italian cypress', x, 0.01, z)
    const core = group(g, 'Branch sprays', 0, 0, 0)
    core.scale.set(width, height, width)
    drum(g, 'bark', 0.032, height * 0.48, 0, height * 0.24, 0, 0.016, 9)
    contact(g, 0, 0.033, 0, 0.74, 0.58, 0.4)
    const pts: number[] = [],
      idx: number[] = []
    const levels = 28,
      sides = 22
    const radius = (t: number) =>
      Math.pow(1 - t, 0.7) * Math.min(1, Math.sqrt(t) * 3.05) * (1 + 0.05 * Math.cos(27 * t))
    for (let i = 0; i <= levels; i++) {
      const t = i / levels
      for (let j = 0; j < sides; j++) {
        const a = ((j + 0.23 * (i % 2)) * tau) / sides
        const r = radius(t) * (0.88 + 0.2 * random() + 0.05 * Math.cos(7 * a + 3 * t))
        pts.push(r * Math.sin(a), 0.12 + t * 0.88, r * Math.cos(a))
        const m = i * sides + j,
          n = i * sides + ((j + 1) % sides)
        if (i) idx.push(m - sides, n - sides, m, m, n - sides, n)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    mesh(core, geo, 'leafDark')
    for (let j = 0; j < 126; j++) {
      const t = 0.047 + random() * 0.875
      const a = j * 2.39996
      const r = radius(t)
      const shoot = mesh(
        core,
        tipGeometry,
        j % 4 ? 'leafDark' : 'leaf',
        r * 0.86 * Math.sin(a),
        0.12 + t * 0.88,
        r * 0.86 * Math.cos(a),
      )
      shoot.scale.set(r * 0.23, 0.029 + (0.051 * random() + 0.03) * r, r * 0.215)
      shoot.rotation.set(0.025 * Math.cos(a), a, -0.025 * Math.sin(a))
    }
  }
  for (const sign of signs) {
    cypress(1.275 * sign, -4.2, 1.78, 0.196)
    cypress(1.522 * sign, -4.039, 1.31, 0.151)
    const bed = group(p, 'Rosemary border', sign * 0.697, 0.045, -1.49, -sign * 0.1)
    contact(bed, 0, 0.013, 0, 0.56, 2.24, 0.3)
    box(bed, 'stone', 0.31, 0.071, 1.626)
    box(bed, 'bark', 0.259, 0.021, 1.58, 0, 0.04)
    for (let i = 0; i < 10; i++) {
      const z = (i - 4.5) * 0.151
      const height = 0.122 + 0.044 * random()
      const mound = mesh(bed, new T.IcosahedronGeometry(1, 1), 'leafDark', 0, 0.064, z)
      mound.scale.set(0.119, height * 0.71, 0.109)
      for (let j = 0; j < 28; j++) {
        const a = j * 2.4
        const r = Math.sqrt(random())
        const tip = mesh(
          bed,
          tipGeometry,
          j % 8 === 0 ? 'leafLight' : j % 3 ? 'leaf' : 'leafDark',
          Math.sin(a) * 0.111 * r,
          0.069 + height * (0.73 - 0.46 * r * r),
          z + Math.cos(a) * r * 0.087,
        )
        tip.scale.set(0.023, 0.035 + 0.028 * random(), 0.021)
        tip.quaternion.setFromUnitVectors(
          vec(0, 1, 0),
          vec(Math.sin(a) * r, 1, Math.cos(a) * r).normalize(),
        )
      }
    }
  }
}
