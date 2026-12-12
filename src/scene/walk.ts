import * as T from 'three'
import { vec, group } from './stone'

// Only the connected paving is traversable. Each branch starts on the
// portrait dais. Sample the actual stone tops, including each stair tread.
export function walker(lady: T.Group, paving: T.Group) {
  const origin = lady.position.clone()
  const homeAngle = lady.rotation.y
  const head = lady.getObjectByName('Portrait · hair and face')!
  const feet = lady.children.slice(0, 4)
  const legs = [-1, 1].map((side, i) => {
    const hip = group(lady, 'Leg ' + side, side * 0.11, 0.49, 0)
    hip.attach(feet[2 * i])
    hip.attach(feet[2 * i + 1])
    hip.userData.side = side
    return hip
  })
  const floorRay = new T.Raycaster(vec(0, 6, 0), vec(0, -1, 0))
  paving.updateWorldMatrix(true, true)
  function height(x: number, z: number) {
    floorRay.ray.origin.set(x, 6, z)
    return (
      floorRay
        .intersectObject(paving, true)
        .find((m) => !((m.object as T.Mesh).material as T.Material).transparent && m.point.y < 3.15)
        ?.point.y ?? origin.y
    )
  }
  function path(...points: [number, number][]) {
    const nodes = [origin.clone()]
    for (const [x, z] of points) {
      const from = nodes.at(-1)!
      const count = Math.ceil(Math.hypot(x - from.x, z - from.z) / 0.043)
      for (let i = 1; i <= count; i++) {
        const s = i / count,
          px = from.x + (x - from.x) * s,
          pz = from.z + (z - from.z) * s
        nodes.push(vec(px, height(px, pz) + 0.002, pz))
      }
    }
    return nodes
  }
  const paths = [
    path([-0.03, 2.23], [0, 1.84], [0, 1.06]),
    path([0.56, 2.74], [1.03, 2.64]),
    path([-0.68, 2.76], [-1.03, 2.64]),
    path([0.04, 3.32], [0.1, 3.54]),
  ]
  type Stop = { branch: number; index: number }
  let place: Stop = { branch: 0, index: 0 }
  let destination = place
  let phase = 0,
    finish = 1,
    cycle = -1
  let idle = 0
  const coord = (stop: Stop) => paths[stop.branch][stop.index]
  function nearest(p: T.Vector3) {
    let best = 0.51,
      stop: Stop | undefined
    paths.forEach((nodes, branch) =>
      nodes.forEach((n, index) => {
        const d = n.distanceTo(p)
        if (d < best) {
          best = d
          stop = { branch, index }
        }
      }),
    )
    return stop
  }
  function pose(amount: number) {
    for (const leg of legs) leg.rotation.x = leg.userData.side * Math.sin(phase) * amount * 0.31
    lady.rotation.z = Math.sin(phase) * amount * 0.021
    head.rotation.y = 0.13 + idle * 0.087
    head.rotation.z = -0.052 + idle * 0.027
  }
  function set(target: Stop, instant: boolean) {
    destination = target
    finish = instant ? 1 : 0
    idle = 0
    if (instant) {
      place = target
      lady.position.copy(coord(place))
      lady.rotation.y = homeAngle
      pose(0)
    }
  }
  function next(instant: boolean) {
    cycle = (cycle + 1) % 8
    const branch = Math.floor(cycle / 2)
    set({ branch, index: cycle % 2 ? 0 : paths[branch].length - 1 }, instant)
  }
  function advance(dt: number) {
    const delta = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))
    let budget = dt * 1.16
    while (budget > 0 && place !== destination) {
      const returning = place.branch !== destination.branch
      const offset = returning ? -1 : Math.sign(destination.index - place.index)
      if (!place.index && returning) {
        place = { branch: destination.branch, index: 0 }
        continue
      }
      if (!offset) {
        lady.position.copy(coord(destination))
        place = destination
        break
      }
      const node = { branch: place.branch, index: place.index + offset }
      const to = coord(node)
      const step = to.clone().sub(lady.position)
      const dist = step.length()
      const size = Math.min(dist, budget)
      if (Math.hypot(step.x, step.z) > 0.001) {
        const diff = delta(Math.atan2(step.x, step.z) - lady.rotation.y)
        lady.rotation.y += T.MathUtils.clamp(diff, -size * 9, size * 9)
      }
      if (size === dist) {
        lady.position.copy(to)
        place = node
      } else lady.position.addScaledVector(step, size / dist)
      phase += size * 14
      budget -= size
      pose(1)
      if (place.branch === destination.branch && place.index === destination.index)
        place = destination
    }
    if (place === destination) {
      finish = Math.min(1, finish + dt * 2.3)
      lady.rotation.y += delta(homeAngle - lady.rotation.y) * Math.min(1, dt * 10)
      pose(1 - finish)
      if (finish === 1) lady.rotation.y = homeAngle
    }
  }
  return {
    faceVisitor(t: number) {
      const angle = lady.rotation.y
      const diff = Math.atan2(Math.sin(homeAngle - angle), Math.cos(homeAngle - angle))
      lady.rotation.y += diff * t
      pose((1 - finish) * (1 - t))
      return () => {
        lady.rotation.y = angle
        pose(1 - finish)
      }
    },
    set,
    next,
    nearest,
    advance,
    get moving() {
      return place !== destination || finish < 1
    },
    get position() {
      return lady.position
    },
    rest(t: number) {
      idle = Math.sin(Math.PI * t) ** 2
      pose(0)
    },
    settle() {
      set(destination, true)
    },
    reset() {
      cycle = -1
      set({ branch: 0, index: 0 }, true)
    },
  }
}
