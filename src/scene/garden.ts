import * as T from 'three'
import type { Place } from '../main'
import { group, plinth, vec, type XYZ } from './stone'
import { terraces, gardens, grounds } from './land'
import { sites, centre } from './layout'
import { nearEntrance, onPath, queenRoute } from './paths'
import { library } from './library'
import { loggia } from './loggia'
import { island, baseRise } from './island'
import { fountain } from './water'
import { college, gallery, plaza, studio } from './architecture'
import { dog } from './statues'
import { dog as companion } from '../content.json'
import { queen, queenHeight } from './queen'
import { finishes } from './finishes'
import { batchStone, renderScale } from './motion'
import { stonePass } from './light'

// Track landmarks in model coordinates as the visitor orbits the island.
const anchors: Record<keyof typeof sites, XYZ> = {
  research: [-0.85, 1.93, 0.78],
  projects: [0.92, 1.67, 0.52],
  teaching: [-0.77, 1.37, 0.56],
  awards: [0.68, 1.34, 0.32],
  service: [0, 1.86, 0],
}
export type Pin = { id: Place; x: number; y: number; label: number; row: number }
export type View = {
  x: number
  z: number
  elevation: number
  zoom: number
  azimuth?: number
  targetY?: number
  pixelsPerUnit?: number
}

// The local design review supplies only the model and planting for the rear court.
// No alternate copy of the site's routes, labels or content is needed.
export type RearCourt = {
  structure: typeof plaza
  planting: (parent: T.Object3D) => void
}

const stackedLabels = (width: number, height: number) =>
  width < 960 && height > width * 0.75 && height >= 440

export function buildGarden(canvas: HTMLCanvasElement, rearCourt?: RearCourt | null) {
  const floating = rearCourt === undefined
  const lightDevice = canvas.clientWidth < 740 || (navigator.hardwareConcurrency || 8) <= 4
  // Edge sampling happens in the scene target, not on the final fullscreen quad.
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 50)
  const hemi = new T.HemisphereLight(
    floating ? 0xf0f7ff : 0xfff9f2,
    floating ? 0xcbdbea : 0xe3eeff,
    floating ? 1.57 : 1.47,
  )
  const sun = new T.DirectionalLight(floating ? 0xfffcf6 : 0xfff5e7, floating ? 1.92 : 2.04)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(floating && lightDevice ? 1024 : 2048)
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
  // The directional lights and courtyard never move with the camera.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const materials = finishes(floating)
  const sky = new T.DirectionalLight(0xe1f1ff, 1.26)
  scene.add(hemi, sun, sky)
  const world = group(scene, 'The sculpture garden')
  const foundation = group(world, 'Sculpture courtyard')
  if (floating) {
    island(foundation)
    fountain(group(world, 'Water garden'), lightDevice)
    const bounce = new T.DirectionalLight(0xd4eaff, 1.15)
    bounce.position.set(-6, -3.8, 2.75)
    scene.add(bounce)
  } else grounds(foundation)
  const paving = group(world, 'Paths & terraces')
  const base = terraces(paving, floating || !!rearCourt)
  if (!floating) gardens(group(world, 'Garden'), rearCourt?.planting)
  const models = {
    research: library,
    projects: studio,
    teaching: college,
    awards: gallery,
    service: floating ? loggia : (rearCourt?.structure ?? plaza),
  }
  const markers: { id: Place; point: T.Vector3 }[] = []
  for (const id of Object.keys(sites) as (keyof typeof sites)[]) {
    const { x, z, height, yaw } = sites[id]
    const site = group(world, id, x, height, z, yaw)
    site.userData.place = id
    models[id](site)
    markers.push({
      id,
      point: site.localToWorld(vec(...anchors[id])),
    })
  }
  const dais = group(base, 'Queen pedestal', 0, centre.height + 0.01, 0)
  plinth(dais, 0.486, 0.148)
  const piece = queen(world, materials.obsidian)
  piece.position.set(centre.x, centre.height + 0.01 + 0.152, centre.z)
  markers.push({ id: 'about', point: piece.position })
  if (companion.enabled) {
    const friend = group(base, 'Companion', 0.71, centre.height + 0.01, 0.149, -0.316)
    friend.userData.place = 'dog'
    dog(friend).scale.setScalar(0.99)
    const point = friend.localToWorld(vec(0, 0.52, 0))
    markers.push({ id: 'dog', point })
  }
  for (const branch of world.children) {
    if (!(branch instanceof T.Group) || branch === piece) continue
    batchStone(branch)
    if (
      floating ||
      branch === paving ||
      branch === foundation ||
      branch.userData.place === 'research' ||
      (rearCourt && branch.userData.place === 'service')
    )
      materials.clad(branch, branch.userData.place === 'service')
  }
  const route = queenRoute(piece.position)
  const casters: T.Object3D[] = []
  piece.traverse((o) => {
    if (o.castShadow) casters.push(o)
  })
  const shadowPose = piece.position.clone()
  let sliding = false
  const pass = stonePass(renderer)
  const ray = new T.Raycaster()
  function pick(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x, y), camera)
    const hit = ray
      .intersectObject(world, true)
      .find((m) => !((m.object as T.Mesh).material as T.Material).transparent)
    let obj: T.Object3D | null = hit?.object ?? null
    while (obj && !obj.userData.place && obj !== paving) obj = obj.parent
    const id = obj?.userData.place as Place | undefined
    if (id) return { id }
    if (camera.position.y < 0) return hit ? { id: undefined } : null
    const path =
      floating && obj === paving && hit && camera.position.y > 3.4 ? onPath(hit.point) : undefined
    // On a phone the rear landing can fall inside the queen's padded hit
    // area. A visible entrance wins over padding, never over the piece itself.
    if (path && nearEntrance(path)) return { id: undefined, path }
    // Keep a generous target around the slender shaft, without overriding
    // a real hit on any of the surrounding buildings.
    const a = piece.position
      .clone()
      .add(vec(0, queenHeight * 0.24, 0))
      .project(camera)
    const b = piece.position
      .clone()
      .add(vec(0, queenHeight * 0.81, 0))
      .project(camera)
    const dx = ((a.x - x) * canvas.clientWidth) / 2
    const dy = ((T.MathUtils.clamp(y, a.y, b.y) - y) * canvas.clientHeight) / 2
    if (dx * dx + dy * dy <= 24 * 24) return { id: 'about' as const }
    if (!hit) return null
    return { id: undefined, path }
  }

  function labels() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const unit = h / (camera.top - camera.bottom)
    const compact = w <= 740 || h < 430
    const narrow = stackedLabels(w, h)
    const result: Pin[] = []
    if (camera.position.y < 3.4) return result
    const projected = markers.map(({ id, point }) => {
      const v = point.clone()
      if (id === 'about') {
        const forward = camera.getWorldDirection(new T.Vector3())
        forward.y = 0
        v.addScaledVector(forward.normalize(), -0.425)
      }
      v.project(camera)
      return { id, x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2 }
    })
    // Assign small-screen slots from the current projection. The nearest
    // three landmarks take the lower row, ordered left to right on screen.
    if (narrow) {
      projected.sort((a, b) => a.y - b.y)
      const horizontal = (a: { x: number }, b: { x: number }) => a.x - b.x
      projected.splice(0, 3, ...projected.slice(0, 3).sort(horizontal))
      projected.splice(3, 3, ...projected.slice(3, 6).sort(horizontal))
    }
    for (const [index, { id, x, y }] of projected.entries()) {
      if (x < 6 || x > w - 6 || y < 8 || y > h - 8) continue
      const side = x < w / 2 ? -1 : 1
      const rear = id === 'research' || id === 'projects'
      const margin = compact ? 52 : 82
      const inset = Math.min(w / 2 - margin, 6.12 * unit + (compact ? 43 : 60))
      let label = w / 2 + side * inset,
        row = y
      const middle = id === 'about' || id === 'service'
      if (narrow) {
        const above = index < 3
        label = w / 2 + ((index % 3) - 1) * w * 0.33
        const origin = vec(0, 0, 0).project(camera)
        const elevated = camera.position.y > 17
        const baseline = ((1 - origin.y) * h) / 2
        row = above
          ? baseline - (elevated ? 5.62 : 4.9) * unit - 30
          : baseline + (elevated ? 5.28 : 4.98) * unit + 30
      } else if (middle) {
        label = x
        row = y + (id === 'about' ? 1 : -1) * Math.min(84, 0.43 * unit + (id === 'about' ? 37 : 27))
      } else if (rear) {
        label = w / 2 + side * Math.min(inset, 5.64 * unit + (compact ? 28 : 42))
      }
      label = T.MathUtils.clamp(label, margin, w - margin)
      row = T.MathUtils.clamp(row, compact ? 20 : 27, narrow ? h - 176 : h - (compact ? 22 : 28))
      if (Math.abs(label - x) < (compact ? 52 : 76) && Math.abs(row - y) < (compact ? 20 : 25))
        continue
      if (
        result.some(
          (p) =>
            Math.abs(p.label - label) < (compact ? 88 : 142) &&
            Math.abs(p.row - row) < (compact ? 34 : 46),
        )
      )
        continue
      result.push({ id, x, y, label, row })
    }
    return result
  }

  const worldElement = canvas.closest<HTMLElement>('.world')
  function render(view: View, t = 0) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const stacked = stackedLabels(w, h)
    const tilt = view.elevation,
      yaw = view.azimuth ?? 0
    const target = floating ? vec(0, 0, 0) : vec(view.x, view.targetY ?? 0.43, view.z)
    let pixels: number,
      shift = 0,
      lift = 0,
      mid = 0
    if (floating) {
      // Fit the silhouette of the elliptical courses, not the falling water.
      // The water extends into the sky below the island without moving the pivot.
      const s = Math.abs(Math.sin(tilt)),
        c = Math.cos(tilt)
      const depth = Math.hypot(Math.sin(yaw), 0.875 * Math.cos(yaw)) * s
      const hi = Math.max(6.08 * depth, (tilt < 0 ? 1.85 : 4.48) * s + 2.48 * c)
      const lo = -Math.max(
        5.74 * depth + 1.41 * c * baseRise,
        4.25 * depth + 2.88 * c * baseRise,
        2.1 * depth + 3.74 * c * baseRise,
        1.03 * depth + 4.16 * c * baseRise,
      )
      const span = hi - lo
      mid = (hi + lo) * 0.5
      const unit = Math.min(
        (w * (stacked ? 0.924 : 0.801)) / 12.35,
        (h - (stacked ? 200 : h < 480 ? 80 : 140)) / span,
      )
      // Match the reader's CSS dimensions throughout the transition, including
      // the return journey after the dialog is unmounted.
      const mobile = w <= 900 || matchMedia('(max-height: 500px) and (pointer:coarse)').matches
      const panelWidth = mobile ? 0 : T.MathUtils.clamp(0.42 * w, 430, 600)
      const panelHeight = mobile ? 0.62 * h : 0
      const detailUnit = Math.min(
        ((w - panelWidth) * 0.905) / 12.4,
        ((h - panelHeight) * (mobile ? 0.85 : 0.79)) / span,
        unit * (mobile ? 0.94 : 0.77),
      )
      pixels = T.MathUtils.lerp(unit * view.zoom, Math.min(unit * view.zoom * 0.92, detailUnit), t)
      shift = (panelWidth / 2) * t + view.x * unit * view.zoom * (1 - t)
      lift =
        (panelHeight / 2) * t +
        ((stacked ? T.MathUtils.clamp((710 - h) * 0.29, 25, 70) : 0) + view.z * unit * view.zoom) *
          (1 - t)
      if (worldElement && worldElement.style.getPropertyValue('--reveal') !== String(t))
        worldElement.style.setProperty('--reveal', String(t))
    } else {
      // Preserve framing of the archived architectural comparison.
      const short = h < 490 && !stacked
      const margin = stacked ? 245 : short ? 82 : Math.min(180, h * 0.225)
      const depth = 10.58 * Math.sin(tilt) + 1.84 * Math.cos(tilt)
      const unit = Math.min((w * (stacked ? 0.955 : 0.815)) / 12.18, (h - margin) / depth)
      pixels = view.pixelsPerUnit ?? unit * view.zoom
      lift = short
        ? -5
        : stacked
          ? Math.max(20, 224 + (depth * unit) / 2 - h / 2)
          : Math.min(h * 0.018, 24)
    }
    const span = h / pixels
    const top = span / 2 + mid - lift / pixels
    Object.assign(camera, {
      top,
      bottom: top - span,
      left: (-0.5 * w + shift) / pixels,
      right: (0.5 * w + shift) / pixels,
    })
    camera.position.setFromSphericalCoords(22, Math.PI / 2 - tilt, yaw).add(target)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    sun.position.set(-8.6, 11, 5.3)
    sky.position.set(5, 4, -5)
    const scale = renderScale(w, h, window.devicePixelRatio)
    const width = Math.round(w * scale),
      height = Math.round(h * scale)
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false)
    // During a slide the base's contact shadow follows the queen. Bake the
    // directional shadow again on arrival, never once per movement frame.
    if (sliding !== route.moving || (!sliding && !shadowPose.equals(piece.position))) {
      sliding = route.moving
      for (const caster of casters) caster.castShadow = !sliding
      shadowPose.copy(piece.position)
      renderer.shadowMap.needsUpdate = true
    }
    pass.draw(scene, camera, span)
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
    worldElement?.style.removeProperty('--reveal')
    materials.dispose()
    pass.dispose()
    sun.shadow.dispose()
    renderer.dispose()
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }
  return { render, pick, labels, release, piece, route }
}
