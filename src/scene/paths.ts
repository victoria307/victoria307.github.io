import { MathUtils, Vector3 } from 'three'
import { approaches, centre } from './layout'

const lanes = approaches.map(({ x, z, width, stop, site }) => ({
  axis: new Vector3(x - centre.x, 0, z - centre.z).normalize(),
  half: width / 2,
  end: stop,
  site,
}))
type Stop = { lane: number; distance: number }
const home = { lane: 0, distance: 0 }
const origin = new Vector3(centre.x, 0, centre.z)

export function entrance(id: string) {
  const lane = lanes.findIndex((walk) => walk.site === id)
  if (lane !== -1) return { lane, distance: lanes[lane].end }
}

export function nearEntrance(stop: Stop) {
  const walk = lanes[stop.lane]
  return walk.site !== null && stop.distance >= walk.end - 0.22
}

export function onPath(point: Vector3) {
  const d = point.clone().sub(origin)
  d.y = 0
  if (d.length() < 0.85) return home
  // The 7 mm joints expose the bed at 0.0525, including the exact centre
  // of the two-row walk to the loggia. They belong to the same path.
  if (d.length() < 1.29 || point.y < 0.052 || point.y > 0.088) return
  for (const [lane, { axis, half, end }] of lanes.entries()) {
    const distance = axis.dot(d)
    if (distance > 1.28 && distance <= end + 0.4 && Math.abs(d.x * axis.z - d.z * axis.x) <= half)
      return { lane, distance: MathUtils.clamp(distance, 1.75, end) }
  }
}

// A change of branch goes via the centre. The piece is never steered across
// the open plaza or water. Keep its orientation fixed on ledges and paths.
export function queenRoute(position: Vector3) {
  const startHeight = position.y
  let here = home
  let legs: { from: number; to: Stop; elapsed: number; duration: number }[] = []
  let shortcut = 0
  function place(stop: Stop) {
    here = stop
    const d = stop.distance
    position.copy(origin).addScaledVector(lanes[stop.lane].axis, d)
    // Track the rear edge of the broad foot clearing the plinth, inlaid
    // ring and three concentric treads, then settle on the paving stones.
    const ledge = (a: number, b: number) => 1 - MathUtils.smoothstep(d, a, b)
    position.y =
      0.0755 +
      (centre.height * 0.5 - 0.0755) * ledge(1.66, 1.72) +
      centre.height * 0.3 * ledge(1.58, 1.66) +
      centre.height * 0.2 * ledge(1.505, 1.58) +
      0.012 * ledge(1.435, 1.505) +
      0.02 * ledge(1.15, 1.22) +
      (startHeight - centre.height - 0.032) * ledge(0.785, 0.89)
  }
  function move(stop: Stop) {
    // Only a requested destination in the last part of a walk can dock.
    // Replacing the legs also cancels any earlier arrival, even on a U-turn.
    const to = { ...stop }
    if (to.distance === 0) to.lane = here.lane
    else if (nearEntrance(to)) to.distance = lanes[to.lane].end
    const turn = here.distance > 0 && to.distance > 0 && to.lane !== here.lane
    const leg = (from: number, target: Stop) => ({
      from,
      to: target,
      elapsed: 0,
      duration: (turn ? 0.83 : 1) * (0.18 + 0.14 * Math.abs(target.distance - from)),
    })
    legs = turn
      ? [leg(here.distance, { lane: here.lane, distance: 0 }), leg(0, to)]
      : [leg(here.distance, to)]
  }
  return {
    move,
    get moving() {
      return !!legs.length
    },
    next() {
      const lane = shortcut++ % (lanes.length + 1)
      move(lane === lanes.length ? home : { lane, distance: lanes[lane].end })
    },
    reset() {
      shortcut = 0
      legs = []
      place(home)
    },
    pause() {
      legs = []
    },
    advance(seconds: number, instant: boolean) {
      while (legs.length) {
        const leg = legs[0]
        leg.elapsed += seconds
        if (!instant && leg.from !== leg.to.distance && leg.elapsed < leg.duration) {
          const t = MathUtils.smoothstep(leg.elapsed, 0, leg.duration)
          place({ lane: leg.to.lane, distance: MathUtils.lerp(leg.from, leg.to.distance, t) })
          return
        }
        place(leg.to)
        seconds = leg.elapsed - leg.duration
        legs.shift()
        const walk = lanes[here.lane]
        if (!legs.length && here.distance === walk.end) return walk.site
      }
    },
  }
}
