import * as T from 'three'
import { box, contact, drum, group, mesh, tau, vec, type Parent, type Tone } from './stone'
import { distanceToEdge, outlet } from './island'

// The pool, rill and lip all use the same longitudinal axis (local +Z).
const centre = 3.79
const lip = distanceToEdge(outlet) - centre + 0.29
const summit = 0.218
const reach = 0.86
const level = (z: number) => summit - (0.07 * (z - reach)) / (lip - reach)
const half = (z: number) => 0.209 - (0.041 * (z - reach)) / (lip - reach)

function wheeled(p: Parent, c: Tone, profile: number[][], gap = 0, segments = 72) {
  mesh(
    p,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      segments,
      gap,
      tau - gap * 2,
    ),
    c,
  )
}
function waterMesh(p: Parent, geo: T.BufferGeometry, m: T.Material) {
  const o = mesh(p, geo, m)
  o.castShadow = false
  o.receiveShadow = false
  return o
}

// A translucent, corrugated sheet. The terminal rows fade before the edge
// of the geometry. Surface normals and the silhouette stay in model space.
function cascade(p: Parent, thin: boolean) {
  const cols = thin ? 14 : 24,
    rows = thin ? 24 : 42
  const points: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const height = level(lip)
  const col = new T.Color(),
    white = new T.Color(0xeafdff)
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    const drop = 0.46 * t + 6.91 * t * t
    const fade = 1 - T.MathUtils.smoothstep(drop, 2.76, 7.15)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        s = 2 * u - 1
      const strand = 0.5 + 0.5 * Math.cos(37 * u + 0.96 * t + Math.sin(18 * u + t))
      const fleck = 0.5 + 0.5 * Math.sin(70 * u + 18 * t)
      const x =
        s * half(lip) * (1 - 0.186 * Math.sin(t * 3.14) + 0.19 * t) +
        0.009 * t * Math.sin(8 * t + 13 * u)
      const z = lip + 0.348 * (1 - Math.exp(-5.55 * t)) + 0.036 * t * Math.cos(u * 28 + 3 * t)
      points.push(x, height - drop, z)
      col.set(0x77a6bc).lerp(white, 0.18 + 0.61 * strand + 0.16 * fleck)
      colors.push(col.r, col.g, col.b, fade * (0.44 + 0.36 * strand + 0.19 * Math.abs(s) ** 8))
      if (j && i) {
        const b = j * (cols + 1) + i,
          k = b - cols - 1
        indices.push(k - 1, b - 1, b, k - 1, b, k)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  g.setIndex(indices)
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  // At large magnifications the natural end of the fall may be below the
  // frame. Fade just the descending sheet in the final part of the viewport.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      `
      #include <color_vertex>
      float screenY=(projectionMatrix*modelViewMatrix*vec4(position,1.)).y;
      vColor.a *= mix(1., smoothstep(-.99,-.72,screenY),smoothstep(.3,1.2,-position.y));
    `,
    )
  }
  material.forceSinglePass = true
  waterMesh(p, g, material).renderOrder = 2
}

export function fountain(parent: Parent, thin: boolean) {
  const axis = group(parent, 'Spring and spillway', 0, 0, 0, outlet)
  const p = group(axis, 'Fountain', 0, 0, centre)
  const water = new T.MeshStandardMaterial({
    color: 0x6fa6bc,
    roughness: 0.28,
    metalness: 0.045,
    transparent: true,
    opacity: 0.83,
    side: T.DoubleSide,
    depthWrite: false,
  })
  water.forceSinglePass = true
  const jet = new T.MeshStandardMaterial({
    color: 0xaed4e2,
    roughness: 0.24,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  })
  const glint = new T.MeshBasicMaterial({
    color: 0xcceaf1,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  })
  function ripple(x: number, y: number, z: number, r: number) {
    const ring = waterMesh(p, new T.TorusGeometry(r, 0.006, 4, 36), glint)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, y, z)
  }
  function stream(points: T.Vector3[], r: number) {
    waterMesh(
      p,
      new T.TubeGeometry(new T.CatmullRomCurve3(points), thin ? 12 : 20, r, thin ? 5 : 8, false),
      jet,
    )
  }
  function surface(r: number, y: number) {
    const g = new T.CircleGeometry(r, 80)
    g.rotateX(-Math.PI / 2)
    waterMesh(p, g, water).position.y = y
  }
  // Solid bed, open wall with two end jambs. The wall and coping stop on
  // either side of the outflow rather than intersecting a transparent pipe.
  contact(p, 0, 0.012, 0, 2.76, 2.76, 0.39)
  drum(p, 'stone', 1.085, 0.084, 0, 0.053)
  drum(p, 'ponds', 0.95, 0.035, 0, 0.121)
  const gap = 0.231
  wheeled(
    p,
    'stone',
    [
      [1.064, 0.092],
      [1.052, 0.125],
      [1.024, 0.164],
      [1.023, 0.278],
      [0.926, 0.278],
      [0.926, 0.123],
      [0.953, 0.088],
      [1.064, 0.092],
    ],
    gap,
  )
  wheeled(
    p,
    'milk',
    [
      [1.018, 0.246],
      [1.051, 0.262],
      [1.061, 0.288],
      [1.053, 0.31],
      [0.92, 0.31],
      [0.902, 0.291],
      [0.91, 0.254],
      [1.018, 0.246],
    ],
    gap,
  )
  surface(0.932, summit)
  for (const k of [-1, 1]) {
    box(p, 'stone', 0.1, 0.2, 0.212, 0.252 * k, 0.194, 0.969)
    box(p, 'plaster', 0.118, 0.023, 0.209, 0.262 * k, 0.296, 0.973)
  }
  // Fluted pedestal and a shallow upper tazza with small spill notches.
  wheeled(p, 'plaster', [
    [0, 0.12],
    [0.358, 0.12],
    [0.351, 0.22],
    [0.342, 0.255],
    [0.288, 0.292],
    [0.28, 0.311],
    [0.233, 0.325],
    [0.224, 0.36],
    [0.179, 0.381],
    [0.136, 0.448],
    [0.109, 0.542],
    [0.136, 0.623],
    [0.188, 0.661],
    [0.212, 0.686],
    [0.214, 0.711],
    [0.174, 0.724],
    [0.175, 0.739],
    [0.352, 0.764],
    [0.447, 0.805],
    [0.498, 0.869],
    [0.508, 0.911],
    [0.479, 0.923],
    [0.447, 0.918],
    [0.422, 0.86],
    [0.324, 0.835],
    [0, 0.828],
  ])
  wheeled(p, 'groove', [
    [0.489, 0.864],
    [0.513, 0.878],
    [0.514, 0.894],
    [0.493, 0.903],
  ])
  surface(0.455, 0.91)
  wheeled(p, 'milk', [
    [0, 0.831],
    [0.125, 0.831],
    [0.119, 0.919],
    [0.084, 0.955],
    [0.068, 1.016],
    [0.102, 1.034],
    [0.101, 1.057],
    [0, 1.058],
  ])
  drum(p, 'bronze', 0.044, 0.017, 0, 1.065)
  const count = thin ? 6 : 9
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count + 0.34,
      x = Math.sin(a),
      z = Math.cos(a)
    const path = (r: number, y: number) => vec(x * r, y, z * r)
    stream(
      [path(0.012, 1.073), path(0.05, 1.184), path(0.126, 1.236), path(0.2, 1.19), path(0.31, 0.909)],
      0.011,
    )
    stream(
      [
        path(0.444, 0.908),
        path(0.472, 0.933),
        path(0.515, 0.918),
        path(0.604, 0.759),
        path(0.719, 0.209),
      ],
      0.019,
    )
    ripple(0.719 * x, 0.222, 0.719 * z, 0.072)
    if (!thin) ripple(0.719 * x, 0.222, 0.719 * z, 0.115)
  }
  ripple(0, 0.917, 0, 0.294)
  // Bank profiles follow the same small fall as the wetted surface.
  const start = 1.036
  const joint = (start + lip) / 2
  const tilt = Math.atan(0.07 / (lip - reach))
  const span = lip - start
  box(p, 'stone', 0.507, 0.116, span + 0.045, 0, level(joint) - 0.13, joint).rotation.x = tilt
  box(p, 'ponds', 0.354, 0.024, span + 0.049, 0, level(joint) - 0.062, joint).rotation.x = tilt
  for (const k of [-1, 1]) {
    const side = group(
      p,
      'Coping',
      k * (half(joint) + 0.039),
      level(joint) - 0.036,
      joint,
      k * Math.atan(-0.041 / (lip - reach)),
    )
    box(side, 'stone', 0.085, 0.209, span + 0.086).rotation.x = tilt
    box(side, 'milk', 0.102, 0.024, span + 0.083, 0, 0.098).rotation.x = tilt
    box(side, 'groove', 0.019, 0.072, 0.103, 0, -0.043, span * 0.5 + 0.042)
  }
  const strip = new T.BufferGeometry()
  const corners: number[] = []
  for (const z of [reach + 0.045, lip])
    for (const k of [-1, 1]) corners.push(k * half(z), level(z), z)
  strip.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  strip.setIndex([0, 2, 1, 1, 2, 3])
  strip.computeVertexNormals()
  waterMesh(p, strip, water)
  for (const offset of [-0.13, 0.02, 0.11]) {
    const line = waterMesh(
      p,
      new T.TubeGeometry(
        new T.LineCurve3(
          vec(offset, level(start) + 0.003, start),
          vec(offset * 0.78, level(lip) + 0.003, lip),
        ),
        1,
        0.004,
        5,
      ),
      glint,
    )
    line.renderOrder = 1
  }
  cascade(p, thin)
}
