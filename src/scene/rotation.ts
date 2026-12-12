import type { buildGarden, Pin } from './garden'
import type { Place } from '../main'
import { entrance } from './paths'

const DEG = Math.PI / 180
export const tuning = {
  home: 27 * DEG,
  underside: -36 * DEG,
  raised: 55 * DEG,
  stickSpeed: 3.4,
  keySpeed: 2.9,
  glideMs: 48,
  stopMs: 190,
  mouseSlop: 5,
  touchSlop: 9,
  minZoom: 0.78,
  maxZoom: 2.45,
}

type Gesture = {
  id: number
  target: HTMLElement
  kind: 'court' | 'stick'
  x: number
  y: number
  time: number
  moved: boolean
  link?: Place
}
type Garden = ReturnType<typeof buildGarden>

export function bindCourtyard(
  garden: Garden,
  canvas: HTMLCanvasElement,
  pad: HTMLElement,
  reset: HTMLButtonElement,
  onAngle: (raised: boolean) => void,
  publish: (pins: Pin[]) => void,
  hint: (id: Place | 'path' | undefined, x?: number, y?: number) => void,
) {
  const stage = canvas.parentElement!
  const cfg = tuning
  const view = { x: 0, z: 0, azimuth: 0, elevation: cfg.home, zoom: 1 }
  let pixels = 1
  let vx = 0,
    vy = 0,
    last = 0,
    coast = 0,
    frame = 0
  let paused = false,
    inMotion = false,
    dirty = false
  let active: Gesture | undefined
  let openingTap = false
  const keys = new Set<string>()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const opt = { signal: events.signal }
  let reveal = 0,
    transition: { start: number; from: number; to: number } | undefined
  let wheelTimer = 0,
    hovering = 0
  let pinch: { id: number; x: number; y: number; distance: number } | undefined
  const motion = () => reduced.matches || document.documentElement.dataset.motion === 'reduce'
  const blocked = () => paused || !!transition || !!document.querySelector('dialog[open]')
  const arrows = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

  // Shared orbital control for the pointer, keys and dial. Keep the up
  // vector stable, including when crossing the horizon under the island.
  function rotate(dx: number, dy: number) {
    const tilt = clamp(view.elevation + dy * 0.24, -68 * DEG, 76 * DEG)
    if (!dx && tilt === view.elevation) return
    view.azimuth -= dx * 0.26
    view.elevation = tilt
    onAngle(tilt === cfg.raised)
    dirty = true
  }
  function underside() {
    if (blocked() || active) return
    stop()
    view.x = view.z = 0
    view.azimuth = 0.12
    view.elevation = cfg.underside
    view.zoom = 1
    onAngle(false)
    draw(false)
  }
  function changeAngle() {
    if (blocked() || active) return
    stop()
    view.elevation = view.elevation === cfg.raised ? cfg.home : cfg.raised
    onAngle(view.elevation === cfg.raised)
    draw(false)
  }
  function draw(moving: boolean) {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    pixels = garden.render(view, reveal)
    stage.toggleAttribute(
      'data-overview',
      view.zoom === 1 && !view.x && !view.z && !view.azimuth && view.elevation === cfg.home,
    )
    canvas.dataset.zoom = view.zoom.toFixed(3)
    canvas.dataset.camera = [view.x, view.z, reveal, view.elevation, view.azimuth]
      .map((v) => v.toFixed(5))
      .join(',')
    canvas.dataset.position = garden.piece.position
      .toArray()
      .map((v) => v.toFixed(3))
      .join(',')
    if (moving) clearHint()
    dirty = false
    if (moving !== inMotion) stage.classList.toggle('turning', moving)
    inMotion = moving
    if (!paused && !transition) publish(garden.labels())
  }

  function finishGesture() {
    if (dirty) draw(false)
    else if (inMotion) {
      stage.classList.remove('turning')
      inMotion = false
    }
  }
  function clearHint() {
    if (hovering) cancelAnimationFrame(hovering)
    hovering = 0
    delete stage.dataset.hit
    hint(undefined)
  }
  function hover(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || blocked() || inMotion || e.target !== canvas || e.buttons)
      return clearHint()
    if (hovering) cancelAnimationFrame(hovering)
    hovering = requestAnimationFrame(() => {
      hovering = 0
      const hit = pick(e)
      const id = hit?.id ?? (hit?.path ? 'path' : undefined)
      if (!id) return clearHint()
      stage.dataset.hit = id
      hint(id, e.clientX, e.clientY)
    })
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(step)
  }
  function step(now: number) {
    frame = 0
    if (transition) {
      const t = motion() ? 1 : clamp((now - transition.start) / 410, 0, 1)
      reveal = transition.from + (transition.to - transition.from) * t * t * (3 - 2 * t)
      if (t === 1) {
        reveal = transition.to
        transition = undefined
        stage.classList.remove('flying')
      }
      draw(t < 1)
      if (transition) schedule()
      return
    }
    if (blocked() || document.hidden) return
    const previous = last
    const elapsed = clamp(now - previous, 0, 65)
    last = now
    const driven = active?.kind === 'stick' || keys.size > 0
    if (driven) rotate((vx * elapsed) / 1000, (vy * elapsed) / 1000)
    else if (coast) {
      // Integrate the exponential analytically. No residual drift at rest.
      const dt = clamp(now - coast, 0, cfg.stopMs)
      const prior = clamp(previous - coast, 0, dt)
      const distance =
        (cfg.glideMs / 1000) * (Math.exp(-prior / cfg.glideMs) - Math.exp(-dt / cfg.glideMs))
      rotate(vx * distance, vy * distance)
      if (dt >= cfg.stopMs) {
        vx = vy = coast = 0
      }
    }
    // Complete a single trip before changing the URL. A new pointer press
    // holds the route until we know if it is a drag or a new destination.
    let arrived
    if (garden.route.moving && !active && !keys.size && !wheelTimer) {
      arrived = garden.route.advance(elapsed / 1000, motion())
      dirty = true
    }
    const continuing =
      garden.route.moving || (driven && (vx !== 0 || vy !== 0) && (dirty || !elapsed)) || coast !== 0
    if (dirty) draw(!!continuing || !!active?.moved || !!wheelTimer)
    if (arrived) location.hash = 'planet/' + arrived
    if (continuing) schedule()
    else if (!active?.moved && !wheelTimer) finishGesture()
  }
  function cancelMotion() {
    if (frame) cancelAnimationFrame(frame)
    vx = vy = coast = frame = 0
    if (garden.route.moving) schedule()
  }
  function glide() {
    if (motion() || Math.hypot(vx, vy) < 0.06) {
      cancelMotion()
      finishGesture()
      return
    }
    coast = last = performance.now()
    schedule()
  }
  function center() {
    pad.classList.remove('held')
    pad.style.removeProperty('--dx')
    pad.style.removeProperty('--dy')
  }
  function stop() {
    clearHint()
    clearTimeout(wheelTimer)
    wheelTimer = 0
    if (pinch && stage.hasPointerCapture(pinch.id)) stage.releasePointerCapture(pinch.id)
    pinch = undefined
    const gesture = active
    active = undefined
    if (gesture?.target.hasPointerCapture(gesture.id))
      gesture.target.releasePointerCapture(gesture.id)
    center()
    stage.classList.remove('grabbing')
    keys.clear()
    cancelMotion()
    finishGesture()
  }
  function read(panel?: Place) {
    // Only transitions into and out of the reader move the island.
    if (paused === !!panel) return
    if (garden.route.moving) {
      garden.route.pause()
      dirty = true
    }
    stop()
    paused = !!panel
    if (motion()) {
      reveal = panel ? 1 : 0
      transition = undefined
      stage.classList.remove('flying')
      draw(false)
      return
    }
    stage.classList.add('flying')
    transition = { from: reveal, to: panel ? 1 : 0, start: performance.now() }
    schedule()
  }
  function zoomBy(factor: number, scroll = false) {
    if (blocked() || (!pinch && active)) return
    view.zoom = clamp(view.zoom * factor, cfg.minZoom, cfg.maxZoom)
    dirty = true
    if (scroll) {
      clearTimeout(wheelTimer)
      wheelTimer = window.setTimeout(() => {
        wheelTimer = 0
        schedule()
      }, 135)
    }
    schedule()
  }
  function home() {
    if (blocked()) return
    garden.route.reset()
    view.x = view.z = view.azimuth = 0
    view.zoom = 1
    view.elevation = cfg.home
    onAngle(false)
    dirty = true
    stop()
  }

  function steer(x: number, y: number) {
    const r = pad.getBoundingClientRect()
    const radius = r.width * 0.247
    const fraction = Math.min(1, Math.hypot(x, y) / radius)
    const inv = 1 / Math.max(radius, Math.hypot(x, y))
    const ax = x * inv,
      ay = y * inv
    pad.style.setProperty('--dx', ax * radius + 'px')
    pad.style.setProperty('--dy', ay * radius + 'px')
    const speed = fraction < 0.055 ? 0 : cfg.stickSpeed * (0.57 + 0.43 * fraction)
    vx = ax * speed
    vy = ay * speed
    if (!frame) last = performance.now()
    schedule()
  }
  function pick(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect()
    return garden.pick(
      ((e.clientX - rect.left) * 2) / rect.width - 1,
      1 - ((e.clientY - rect.top) * 2) / rect.height,
    )
  }
  function down(e: PointerEvent) {
    if (blocked() || e.button !== 0) return
    if (
      e.pointerType === 'touch' &&
      active?.kind === 'court' &&
      e.currentTarget === stage &&
      !pinch &&
      active.id !== e.pointerId
    ) {
      e.preventDefault()
      active.moved = true
      stage.setPointerCapture(e.pointerId)
      vx = vy = 0
      pinch = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        distance: Math.max(5, Math.hypot(e.clientX - active.x, e.clientY - active.y)),
      }
      return
    }
    if (active || !e.isPrimary) return
    const target = e.currentTarget as HTMLElement
    const kind = target === pad ? 'stick' : 'court'
    const el = e.target as Element
    const link = el.closest<HTMLAnchorElement>('.annotation a')?.hash.split('/')[1] as
      | Place
      | undefined
    clearHint()
    clearTimeout(wheelTimer)
    wheelTimer = 0
    e.preventDefault()
    keys.clear()
    cancelMotion()
    finishGesture()
    target.setPointerCapture(e.pointerId)
    const gesture: Gesture = {
      id: e.pointerId,
      target,
      kind,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      moved: false,
      link,
    }
    active = gesture
    if (kind === 'stick') {
      pad.classList.add('held')
      if (!el.closest('.knob')) {
        const box = pad.getBoundingClientRect()
        gesture.x = box.left + box.width / 2
        gesture.y = box.top + box.height / 2
      }
      steer(e.clientX - gesture.x, e.clientY - gesture.y)
    } else stage.classList.add('grabbing')
  }
  function move(e: PointerEvent) {
    const a = active
    if (!a) return hover(e)
    if (blocked()) return
    if (pinch && (e.pointerId === a.id || e.pointerId === pinch.id)) {
      const finger = e.pointerId === a.id ? a : pinch
      finger.x = e.clientX
      finger.y = e.clientY
      const distance = Math.max(5, Math.hypot(a.x - pinch.x, a.y - pinch.y))
      zoomBy(distance / pinch.distance)
      pinch.distance = distance
      return
    }
    if (e.pointerId !== a.id) return
    const dx = e.clientX - a.x,
      dy = e.clientY - a.y
    if (a.kind === 'stick') return steer(dx, dy)
    const threshold = e.pointerType === 'touch' ? cfg.touchSlop : cfg.mouseSlop
    if (!a.moved && Math.hypot(dx, dy) < threshold) return
    a.moved = true
    const now = performance.now(),
      dt = Math.max(10, now - a.time)
    a.x = e.clientX
    a.y = e.clientY
    a.time = now
    const gain = 1 / pixels
    if (e.shiftKey) {
      view.x = clamp(view.x - dx * gain, -4, 4)
      view.z = clamp(view.z - dy * gain, -3, 3)
      vx = vy = 0
      dirty = true
      schedule()
      return
    }
    rotate(dx * gain, dy * gain)
    const speed = Math.min((1000 * gain) / dt, 3.6 / Math.max(0.001, Math.hypot(dx, dy)))
    vx = dx * speed
    vy = dy * speed
    schedule()
  }
  function up(e: PointerEvent) {
    const a = active
    if (pinch && (e.pointerId === a?.id || e.pointerId === pinch.id)) {
      stop()
      return
    }
    if (!a || e.pointerId !== a.id) return
    if (blocked()) return stop()
    if (a.kind === 'court' && (e.clientX !== a.x || e.clientY !== a.y)) move(e)
    active = undefined
    stage.classList.remove('grabbing')
    if (a.kind === 'stick') center()
    else if (!a.moved) {
      cancelMotion()
      const hit = a.link ? undefined : pick(e)
      const chosen = a.link ?? hit?.id
      if (chosen) {
        const trigger = a.link ? stage.querySelector<HTMLElement>('.' + a.link + ' .pin') : canvas
        trigger?.focus({ preventScroll: true })
        openingTap = true
        select(chosen)
      } else if (hit?.path) {
        garden.route.move(hit.path)
        startSlide()
      }
      return
    } else if (performance.now() - a.time > 67) vx = vy = 0
    glide()
  }
  function lost(e: PointerEvent) {
    if (e.pointerId === active?.id || e.pointerId === pinch?.id) {
      stop()
    }
  }

  function select(id: Place) {
    const door = entrance(id)
    if (door) {
      garden.route.move(door)
      startSlide()
    } else {
      garden.route.pause()
      location.hash = 'planet/' + id
    }
  }
  function startSlide() {
    clearHint()
    last = performance.now()
    dirty = true
    schedule()
  }
  function keyVector() {
    const x = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
    const y = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
    const speed = cfg.keySpeed / Math.max(1, Math.hypot(x, y))
    vx = x * speed
    vy = y * speed
  }
  function keydown(e: KeyboardEvent) {
    if (
      blocked() ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      (e.shiftKey && e.key !== '+') ||
      e.defaultPrevented
    )
      return
    if ((e.target as Element)?.closest?.('input,textarea,select,[contenteditable=true]')) return
    if (e.key.toLowerCase() === 'q' && !e.repeat && !active && view.elevation > 10 * DEG) {
      e.preventDefault()
      stop()
      garden.route.next()
      startSlide()
      return
    }
    if (e.key.toLowerCase() === 'b') {
      e.preventDefault()
      if (!e.repeat) underside()
      return
    }
    if (e.key === 'Home') {
      e.preventDefault()
      if (!e.repeat) home()
      return
    }
    if (['+', '=', '-', '_'].includes(e.key)) {
      e.preventDefault()
      zoomBy(e.key === '-' || e.key === '_' ? 1 / 1.18 : 1.18)
      return
    }
    if (!arrows.includes(e.key)) return
    e.preventDefault()
    if (active || e.repeat || keys.has(e.key)) return
    if (!keys.size) {
      cancelMotion()
      last = performance.now()
    }
    keys.add(e.key)
    keyVector()
    rotate(vx * 0.031, vy * 0.031)
    schedule()
  }
  function keyup(e: KeyboardEvent) {
    if (!keys.delete(e.key)) return
    if (keys.size) {
      keyVector()
      schedule()
    } else glide()
  }
  for (const el of [stage, pad]) {
    el.addEventListener('pointerdown', down, opt)
    el.addEventListener('pointermove', move, opt)
    el.addEventListener('pointerup', up, opt)
    el.addEventListener('pointercancel', lost, opt)
    el.addEventListener('lostpointercapture', lost, opt)
    el.addEventListener('dragstart', (e) => e.preventDefault(), opt)
  }
  // Mobile Chrome may dispatch a compatibility click to the newly mounted
  // reader or its close area after the stage has already handled pointerup.
  // Consume only that click, never a new press or keyboard activation.
  window.addEventListener(
    'pointerdown',
    () => {
      openingTap = false
    },
    { capture: true, ...opt },
  )
  window.addEventListener(
    'click',
    (event) => {
      if (!openingTap || event.detail === 0) return
      openingTap = false
      event.preventDefault()
      event.stopPropagation()
    },
    { capture: true, ...opt },
  )
  // Pointer activation is handled on pointerup. Keyboard and assistive
  // activation of the same links must take the same route.
  stage.addEventListener(
    'click',
    (e) => {
      if (e.detail > 0) return e.preventDefault()
      const link = (e.target as Element).closest<HTMLAnchorElement>('.annotation a')
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      if (!blocked()) select(link.hash.split('/')[1] as Place)
    },
    opt,
  )
  stage.addEventListener('pointerleave', clearHint, opt)
  stage.addEventListener(
    'wheel',
    (e) => {
      if (blocked() || active || (!e.ctrlKey && !wheelTimer && !pick(e))) return
      e.preventDefault()
      const amount = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1)
      zoomBy(Math.exp(-clamp(amount * (e.ctrlKey ? 0.009 : 0.00135), -0.38, 0.38)), true)
    },
    { passive: false, ...opt },
  )
  reset.addEventListener('click', home, opt)
  window.addEventListener('keydown', keydown, opt)
  window.addEventListener('keyup', keyup, opt)
  function suspend() {
    stop()
    if (transition) {
      reveal = transition.to
      transition = undefined
      stage.classList.remove('flying')
      draw(false)
    }
  }
  window.addEventListener('blur', suspend, opt)
  document.addEventListener('visibilitychange', suspend, opt)
  reduced.addEventListener('change', suspend, opt)
  const resize = new ResizeObserver(() => {
    stop()
    draw(false)
    if (transition) schedule()
  })
  resize.observe(canvas)
  return {
    read,
    zoomBy,
    changeAngle,
    underside,
    suspend,
    release() {
      resize.disconnect()
      events.abort()
      garden.route.pause()
      inMotion = dirty = false
      stop()
      garden.release()
    },
  }
}
