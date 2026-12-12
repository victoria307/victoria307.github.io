import { MathUtils, Vector3 } from 'three'
import { approaches, centre } from './layout'

// Each safe corridor follows an existing centre line. Leave room for the
// queen's foot at the first riser, the fountain and the edge of the deck.
const limits = [2.37, 2.37, 2.56, 2.56, 3.55, 2.58]
const lanes = approaches.map(({ x, z, width }, i) => ({
  axis: new Vector3(x - centre.x, 0, z - centre.z).normalize(),
  half: width / 2,
  end: limits[i],
}))
type Stop = { lane: number; distance: number }
const home = { lane: 0, distance: 0 }
const origin = new Vector3(centre.x, 0, centre.z)

export function onPath(point: Vector3) {
  const d = point.clone().sub(origin)
  d.y = 0
  if (d.length() < 0.85) return home
  if (d.length() < 1.29 || Math.abs(point.y - 0.0755) > 0.018) return
  for (const [lane, { axis, half, end }] of lanes.entries()) {
    const distance = axis.dot(d)
    if (distance > 1.28 && distance <= end + 0.3 && Math.abs(d.x * axis.z - d.z * axis.x) <= half)
      return { lane, distance: MathUtils.clamp(distance, 1.75, end) }
  }
}

// A change of branch goes via the centre. The piece is never steered across
// the open plaza or water. Keep its orientation fixed on ledges and paths.
export function queenRoute(position: Vector3) {
  const start = position.clone()
  let here = home
  let legs: Stop[] = []
  let shortcut = 0
  function place(stop: Stop) {
    here = stop
    const d = stop.distance
    position.copy(origin).addScaledVector(lanes[stop.lane].axis, d)
    // Account for the back of the 0.336-radius foot when clearing the dais.
    const deck = 0.0755,
      plaza = centre.height + 0.01
    position.y =
      deck +
      (plaza - deck) * (1 - MathUtils.smoothstep(d, 1.5, 1.72)) +
      (start.y - plaza) * (1 - MathUtils.smoothstep(d, 0.76, 0.93))
  }
  function move(stop: Stop, instant: boolean) {
    legs =
      here.distance && stop.distance && stop.lane !== here.lane
        ? [{ ...here, distance: 0 }, stop]
        : [stop]
    if (instant) {
      place(stop)
      legs = []
    }
  }
  return {
    move,
    get moving() {
      return !!legs.length
    },
    next(instant: boolean) {
      const lane = shortcut++ % (lanes.length + 1)
      move(lane === lanes.length ? home : { lane, distance: lanes[lane].end }, instant)
    },
    reset() {
      shortcut = 0
      legs = []
      if (here.distance) place(home)
    },
    pause() {
      legs = []
    },
    advance(seconds: number, instant: boolean) {
      if (!legs.length) return false
      const next = legs[0]
      const remaining = next.distance - here.distance
      const step = seconds * Math.min(3.8, 1.2 + 6 * Math.abs(remaining))
      if (instant) {
        place(legs[legs.length - 1])
        legs = []
      } else if (Math.abs(remaining) <= step) {
        place(next)
        legs.shift()
      } else {
        place({
          lane: next.distance ? next.lane : here.lane,
          distance: here.distance + Math.sign(remaining) * step,
        })
      }
      return true
    },
  }
}
