import * as T from 'three'
import type { Place } from '../main'
import { group, plinth, vec, type XYZ } from './stone'
import { court, gardens, planetBase } from './land'
import { college, gallery, library, plaza, studio } from './architecture'
import { dog, portrait } from './statues'
import { dog as companion } from '../content.json'
import { walker } from './walk'
import { motionDetail } from './motion'
import { stonePass } from './light'

// Ordered surface samples. Labels are only shown if the visible mesh at
// a projected sample belongs to the corresponding place.
const markers: { id: Place; facing: number; arc: number; samples: XYZ[] }[] = [
  {
    id: 'about',
    facing: 0,
    arc: 73,
    samples: [
      [-0.38, 3.63, 2.73],
      [-0.16, 3.78, 2.79],
      [-0.16, 4.41, 2.81],
    ],
  },
  {
    id: 'service',
    facing: 180,
    arc: 71,
    samples: [
      [0, 3.49, -2.91],
      [-0.406, 3.52, -3.113],
      [0.41, 3.57, -3.118],
    ],
  },
  {
    id: 'research',
    facing: -42,
    arc: 71,
    samples: [
      [-2.15, 4.878, 0.98],
      [-1.48, 5.19, 0.798],
      [-2.07, 5.24, 0.156],
      [-1.4, 5.48, 0.02],
    ],
  },
  {
    id: 'projects',
    facing: 42,
    arc: 71,
    samples: [
      [2.13, 4.713, 0.763],
      [1.64, 5.16, 0.664],
      [1.93, 5.28, 0.1],
      [1.498, 5.48, 0.019],
    ],
  },
  {
    id: 'teaching',
    facing: 137,
    arc: 71,
    samples: [
      [1.24, 4.463, -1.93],
      [1.24, 4.624, -1.41],
      [1.51, 4.517, -1.66],
    ],
  },
  {
    id: 'awards',
    facing: -137,
    arc: 71,
    samples: [
      [-1.74, 4.399, -1.99],
      [-1.42, 4.518, -1.52],
      [-1.13, 4.471, -1.76],
    ],
  },
]
if (companion.enabled)
  markers.push({ id: 'dog', facing: 12, arc: 65, samples: [[0.55, 3.284, 2.814]] })
export type Pin = { id: Place; x: number; y: number; label: number }
const axis = vec(0, 1, 0)
const aim = vec(0, 0.97, 0)

export function buildGarden(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 50)
  const hemi = new T.HemisphereLight(0xfff9f2, 0xe3eeff, 1.47)
  const sun = new T.DirectionalLight(0xfff5e7, 2.04)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -6.5,
    right: 6.5,
    top: 6.5,
    bottom: -6.5,
    near: 0.5,
    far: 36,
  })
  sun.shadow.bias = -0.00017
  sun.shadow.normalBias = 0.012
  const detailShadow = sun.shadow
  const motionShadow = detailShadow.clone()
  motionShadow.mapSize.set(768, 768)
  const sky = new T.DirectionalLight(0xe1f1ff, 1.26)
  scene.add(hemi, sun, sky)
  const world = group(scene, 'The sculpture garden')
  planetBase(group(world, 'Carved sphere'))
  const paving = group(world, 'Paths & terraces')
  const base = court(paving)
  gardens(group(world, 'Garden'))
  function stop(id: Place, parent: T.Object3D = world) {
    const s = group(parent, id)
    s.userData.place = id
    return s
  }
  library(stop('research'))
  studio(stop('projects'))
  college(stop('teaching'))
  gallery(stop('awards'))
  plaza(stop('service'))
  const me = group(base, 'Portrait pedestal', -0.159, 0.246, 0.076, -0.074)
  plinth(me, 0.486, 0.148)
  const lady = portrait(group(me, 'Portrait', 0, 0.152))
  lady.scale.setScalar(1.035)
  const person = stop('about')
  person.attach(lady)
  const walk = walker(lady, paving)
  if (companion.enabled) {
    const friend = group(stop('dog', base), 'Companion', 0.552, 0.245, 0.149, -0.316)
    dog(friend).scale.setScalar(0.99)
  }
  const preview = motionDetail(world)
  const pass = stonePass(renderer)
  const ray = new T.Raycaster()
  // An undecorated part of the stone can be dragged too. Only sky is a miss.
  function pick(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x, y), camera)
    const hit = ray
      .intersectObject(world, true)
      .find((m) => !((m.object as T.Mesh).material as T.Material).transparent)
    if (!hit) return null
    let obj: T.Object3D | null = hit.object
    while (obj && !obj.userData.place) obj = obj.parent
    const id = obj?.userData.place as Place | undefined
    const route =
      !id && hit.face && hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y > 0.48
        ? walk.nearest(hit.point)
        : undefined
    return { id, route }
  }
  function samplePoint(id: Place, sample: XYZ) {
    const point = vec(...sample)
    if (id === 'about') point.add(walk.position).sub(vec(-0.159, 2.848, 2.677))
    return point
  }

  function labels(yaw: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const scale = h / (camera.top - camera.bottom)
    const edge = Math.min(w / 2 - (w < 740 ? 46 : 73), 4.32 * scale)
    const result: Pin[] = []
    for (const { id, facing, arc, samples } of markers) {
      if (Math.cos(yaw - T.MathUtils.degToRad(facing)) < Math.cos(T.MathUtils.degToRad(arc))) continue
      for (const sample of samples) {
        const p = samplePoint(id, sample).project(camera)
        const x = ((1 + p.x) * w) / 2,
          y = ((1 - p.y) * h) / 2
        if (y < 22 || y > h - 22 || Math.abs(p.x) > 0.92 || pick(p.x, p.y)?.id !== id) continue
        const label = w / 2 + (p.x < 0 ? -edge : edge)
        const overlap = result.some(
          (pin) => pin.label === label && Math.abs(y - pin.y) < (w < 740 ? 34 : 46),
        )
        if (!overlap) result.push({ id, x, y, label })
        break
      }
    }
    return result
  }

  function render(
    yaw: number,
    tilt: number,
    moving: boolean,
    zoom: number,
    focus: Place | undefined,
    t: number,
  ) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const aspect = w / h
    const marker = markers.find((m) => m.id === focus)
    const normalZoom = zoom
    const target = aim.clone()
    let shift = 0
    if (marker && t) {
      const facing =
        T.MathUtils.degToRad(marker.facing) *
        (focus === 'research' || focus === 'projects' ? 0.57 : 1)
      yaw += Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)) * t
      tilt = T.MathUtils.lerp(tilt, 0.24, t)
      target.lerp(
        focus === 'about' ? walk.position.clone().add(vec(0, 1, 0)) : vec(...marker.samples[1]),
        t,
      )
      zoom = T.MathUtils.lerp(zoom, Math.max(zoom * 1.12, focus === 'about' ? 2.68 : 2.15), t)
      if (w > 750) shift = Math.min(w * 0.32, 290) * t
    } else if (zoom > 1) {
      target.y += Math.min(1.97, (zoom - 1) * 1.78)
    }
    if (marker && t && t < 1)
      target.y += (1 - t) * Math.min(1.97, Math.max(0, (normalZoom - 1) * 1.78))
    // Preserve the original framing, with room below it when zoomed.
    const frame = h - (matchMedia('(max-height:515px) and (orientation:landscape)').matches ? 0 : 77)
    const span = (Math.max(10.47, (9.54 * frame) / w) * h) / frame / zoom
    const top = (span * frame) / (2 * h)
    Object.assign(camera, {
      top,
      bottom: top - span,
      left: (-span * aspect) / 2 + (shift * span) / h,
      right: (span * aspect) / 2 + (shift * span) / h,
    })
    camera.position
      .set(0, Math.sin(tilt) * 22, Math.cos(tilt) * 22)
      .applyAxisAngle(axis, yaw)
      .add(target)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    sun.position.set(-8.6, 11, 5.3).applyAxisAngle(axis, yaw)
    sky.position.set(5, 4, -5).applyAxisAngle(axis, yaw)
    const scale = moving
      ? Math.min(1.4, 1050 / Math.max(w, h))
      : Math.min(2, Math.max(1.25, devicePixelRatio), 2400 / Math.max(w, h))
    const width = Math.round(w * scale),
      height = Math.round(h * scale)
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false)
    sun.shadow = moving ? motionShadow : detailShadow
    if (moving) preview(true)
    const restore = focus === 'about' ? walk.faceVisitor(t) : undefined
    pass.draw(scene, camera, span, moving)
    restore?.()
    if (moving) preview(false)
    return h / span
  }

  function release() {
    const disposed = new Set<T.Material>()
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose()
        if (!disposed.has(obj.material)) {
          obj.material.map?.dispose()
          obj.material.dispose()
          disposed.add(obj.material)
        }
      }
    })
    pass.dispose()
    detailShadow.dispose()
    motionShadow.dispose()
    renderer.dispose()
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }
  return { render, pick, labels, release, walk }
}
