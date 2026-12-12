import * as T from 'three'

export const palette = {
  milk: 0xfff9eb,
  stone: 0xede7db,
  warm: 0xe4dac9,
  plaster: 0xf9f6ec,
  groove: 0xc1b59f,
  clay: 0xd2c6ae,
  pale: 0xe4e9e2,
  leaf: 0x94a695,
  leafLight: 0xb7c3ae,
  leafDark: 0x798f83,
  bark: 0xb6a790,
  hair: 0x827972,
  bronze: 0xb7975c,
  gold: 0xd3b576,
  ponds: 0x98b9bc,
  shadow: 0x928a7e,
  ink: 0x584f4a,
  blue: 0x95abad,
  glazing: 0x728689,
}
export type Tone = keyof typeof palette
export type Parent = T.Object3D
export type XYZ = [number, number, number]
export const tau = Math.PI * 2
export const vec = (...v: XYZ) => new T.Vector3(...v)
export function randomFrom(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
export function group(parent: Parent, name: string, x = 0, y = 0, z = 0, yaw = 0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  g.rotation.y = yaw
  parent.add(g)
  return g
}

const surfaces = new Map<Tone, T.MeshStandardMaterial>()
export function surface(tone: Tone) {
  if (!surfaces.has(tone)) {
    const metal = tone === 'gold' || tone === 'bronze'
    surfaces.set(
      tone,
      new T.MeshStandardMaterial({
        name: tone,
        color: palette[tone],
        roughness: metal ? 0.56 : 0.92,
        metalness: metal ? 0.28 : 0,
      }),
    )
  }
  return surfaces.get(tone)!
}

export function mesh(
  parent: Parent,
  geo: T.BufferGeometry,
  tone: Tone | T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const object = new T.Mesh(geo, typeof tone === 'string' ? surface(tone) : tone)
  object.position.set(x, y, z)
  object.castShadow = object.receiveShadow = true
  parent.add(object)
  return object
}

export function box(p: Parent, c: Tone, w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  return mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z)
}
export function drum(p: Parent, c: Tone, r: number, h: number, x = 0, y = 0, z = 0, top = r, n = 64) {
  return mesh(p, new T.CylinderGeometry(top, r, h, n), c, x, y, z)
}
export function oval(
  p: Parent,
  c: Tone,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  n = 20,
) {
  const m = mesh(p, new T.SphereGeometry(1, n, Math.max(8, (n * 0.67) | 0)), c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function hoop(p: Parent, c: Tone, r: number, t: number, x = 0, y = 0, z = 0) {
  const o = mesh(p, new T.TorusGeometry(r, t, 10, 80), c, x, y, z)
  o.rotation.x = Math.PI / 2
  return o
}
export function rod(p: Parent, c: Tone, a: XYZ, b: XYZ, r: number, top = r, n = 14) {
  const v = vec(...b).sub(vec(...a)),
    mid = vec(...a).addScaledVector(v, 0.5)
  const o = drum(p, c, r, v.length(), mid.x, mid.y, mid.z, top, n)
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize())
  return o
}
export function cord(p: Parent, c: Tone, points: XYZ[], r: number, n = 24) {
  const curve = new T.CatmullRomCurve3(points.map((a) => vec(...a)))
  return mesh(p, new T.TubeGeometry(curve, n, r, 8, false), c)
}
export function relief(p: Parent, c: Tone, shape: T.Shape, depth: number, bevel = 0) {
  return mesh(
    p,
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: !!bevel,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 18,
    }),
    c,
  )
}

// A lathed surface with changing elliptical sections and optional carved pleats.
export function carved(
  p: Parent,
  c: Tone,
  profile: [number, number, number?, number?, number?][],
  folds = 0,
  amount = 0.05,
  n = 48,
) {
  const vertices: number[] = [],
    indices: number[] = []
  profile.forEach(([y, w, d = w, x = 0, z = 0], i) => {
    for (let j = 0; j < n; j++) {
      const t = (j * tau) / n
      const f = folds ? 1 + amount * Math.sin(folds * t + y * 2.5 + Math.sin(t * 3)) : 1
      vertices.push(x + Math.sin(t) * w * f, y, z + Math.cos(t) * d * f)
      if (i) {
        const b = i * n + j,
          a = i * n + ((j + 1) % n)
        indices.push(b - n, a - n, b, b, a - n, a)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.computeVertexNormals()
  return mesh(p, g, c)
}

let ao: T.CanvasTexture
export function contact(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  w: number,
  d = w,
  opacity = 0.23,
) {
  if (!ao) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const ctx = canvas.getContext('2d')!,
      g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.5, '#ffffff77')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 96, 96)
    ao = new T.CanvasTexture(canvas)
  }
  const m = new T.MeshBasicMaterial({
    map: ao,
    transparent: true,
    opacity,
    color: 0x554735,
    depthWrite: false,
  })
  const o = mesh(parent, new T.PlaneGeometry(w, d), m, x, y + 0.004, z)
  o.rotation.x = -Math.PI / 2
  o.castShadow = o.receiveShadow = false
}

export function plinth(p: Parent, r: number, h: number) {
  drum(p, 'warm', r, h * 0.24, 0, h * 0.12)
  drum(p, 'stone', r * 0.91, h * 0.56, 0, h * 0.52)
  drum(p, 'groove', r * 0.92, h * 0.06, 0, h * 0.83)
  drum(p, 'milk', r * 0.97, h * 0.16, 0, h * 0.94)
  hoop(p, 'gold', r * 0.81, 0.007, 0, h * 1.02)
  contact(p, 0, h * 1.02, 0, r * 1.64, r * 1.38)
}
