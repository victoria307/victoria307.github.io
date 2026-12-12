import { useLayoutEffect, useRef, useState } from 'react'
import { Scan, Map, Layers, Minus, Plus, Pause, Play } from 'lucide-react'
import { icons, type Place } from './main'
import { buildGarden, type Pin } from './scene/garden'
import { bindCourtyard } from './scene/rotation'
import { places } from './content.json'
import './planet.css'

export default function Planet({ panel }: { panel?: Place }) {
  const tip = useRef<HTMLOutputElement>(null)
  const [quiet, setQuiet] = useState(document.documentElement.dataset.motion === 'reduce')
  function toggle() {
    const value = quiet ? 'normal' : 'reduce'
    document.documentElement.dataset.motion = value
    try {
      localStorage.setItem('motion', value)
    } catch {
      /* Memory-only in restricted browsers. */
    }
    setQuiet(!quiet)
    controller.current?.suspend()
  }
  const ref = useRef<HTMLCanvasElement>(null)
  const pad = useRef<HTMLDivElement>(null)
  const reset = useRef<HTMLButtonElement>(null)
  const controller = useRef<ReturnType<typeof bindCourtyard> | null>(null)
  const [raised, setRaised] = useState(false)
  const [failed, setFailed] = useState(false)
  const [pins, setPins] = useState<Pin[]>([])
  useLayoutEffect(() => {
    const canvas = ref.current!
    const lost = () => {
      controller.current?.release()
      controller.current = null
      setFailed(true)
    }
    canvas.addEventListener('webglcontextlost', lost)
    try {
      controller.current = bindCourtyard(
        buildGarden(canvas),
        canvas,
        pad.current!,
        reset.current!,
        setRaised,
        setPins,
        (id, x = 0, y = 0) => {
          const output = tip.current
          if (!output) return
          output.hidden = !id
          if (id) {
            output.textContent = id === 'path' ? 'Move queen here' : places[id][0]
            output.style.left = Math.max(90, Math.min(x, window.innerWidth - 90)) + 'px'
            output.style.top = (y < 130 ? y + 48 : y - 16) + 'px'
          }
        },
      )
    } catch (err) {
      console.error(err)
      setFailed(true)
    }
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      controller.current?.release()
      controller.current = null
    }
  }, [])
  useLayoutEffect(() => controller.current?.read(panel), [panel])

  return (
    <main className="planet" data-reading={!!panel}>
      <div className="sky" />
      <div className="stage" inert={!!panel}>
        <canvas
          ref={ref}
          tabIndex={failed ? -1 : 0}
          aria-describedby="instructions"
          aria-keyshortcuts="Q B Home"
          aria-label="Xiaoyi’s three-dimensional sculpture garden. Drag to rotate, or use the arrow keys. Home resets the view."
        />
        <span className="sr" id="instructions">
          Drag or use arrow keys to rotate. Shift-drag to pan. B shows the underside. Scroll over the
          courtyard, pinch or use plus and minus to zoom. Tap a stone path to move the queen or press
          Q to cycle through paths. Select a building or label to move there. Reaching an entrance
          opens its details. Select the black queen for About Me. Home resets the view and queen.
        </span>
        <output className="scene-tip" hidden ref={tip} aria-hidden="true" />
        {failed && (
          <div className="loading">
            3D preview unavailable. <a href="#">Open Academic View</a>
          </div>
        )}
        {!failed &&
          pins.map(({ id, x, y, label, row }) => {
            const Icon = icons[id]
            return (
              <div key={id} className={'annotation ' + id} style={{ left: label, top: row }}>
                <div
                  className="leader"
                  style={{
                    width: Math.hypot(label - x, row - y),
                    transform: 'rotate(' + Math.atan2(y - row, x - label) + 'rad)',
                  }}
                />
                <a
                  className="pin"
                  draggable={false}
                  href={'#planet/' + id}
                  aria-label={places[id][0]}
                >
                  <Icon size={16} />
                  {places[id][2]}
                </a>
                <a
                  className="point"
                  draggable={false}
                  href={'#planet/' + id}
                  tabIndex={-1}
                  aria-hidden="true"
                  style={{ left: x - label, top: y - row }}
                />
              </div>
            )
          })}
      </div>
      {panel && (
        <a className="closeScene" href="#planet" tabIndex={-1} aria-label="Return to courtyard" />
      )}
      <div
        className="rotation-tools"
        hidden={failed || !!panel}
        role="group"
        aria-label="Courtyard controls"
      >
        <span className="path-hint" aria-hidden="true">
          Drag or dial to rotate <span>·</span> Tap a path to move the queen
        </span>
        <div className="access">
          <button
            type="button"
            title={raised ? 'Return to oblique view' : 'View from above'}
            aria-label="View from above"
            aria-pressed={raised}
            onClick={() => controller.current?.changeAngle()}
          >
            <Map size={17} />
          </button>
          <button
            type="button"
            title="View underside (B)"
            aria-label="View underside"
            aria-keyshortcuts="B"
            onClick={() => controller.current?.underside()}
          >
            <Layers size={17} />
          </button>
          <button
            type="button"
            title={quiet ? 'Use system motion preference' : 'Reduce motion'}
            aria-label="Reduce motion"
            aria-pressed={quiet}
            onClick={toggle}
          >
            {quiet ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>
        <div className="zoom">
          <button
            title="Zoom in (+)"
            aria-label="Zoom in"
            type="button"
            onClick={() => controller.current?.zoomBy(1.18)}
          >
            <Plus size={18} />
          </button>
          <button
            title="Zoom out (−)"
            aria-label="Zoom out"
            type="button"
            onClick={() => controller.current?.zoomBy(1 / 1.18)}
          >
            <Minus size={18} />
          </button>
        </div>
        <button
          ref={reset}
          type="button"
          className="reset"
          title="Back to overview (Home)"
          aria-label="Back to overview"
          aria-keyshortcuts="Home"
        >
          <Scan size={17} /> Overview
        </button>
        <div
          className="joystick"
          role="group"
          tabIndex={0}
          ref={pad}
          aria-label="Rotate the island. Drag the handle or use arrow keys. Home resets the view."
          aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
          title="Rotate island · Arrow keys · Home to reset"
        >
          <svg className="rim" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth=".45" fill="none" />
            {Array.from({ length: 24 }, (_, i) => (
              <path
                key={i}
                transform={'rotate(' + i * 15 + ' 50 50)'}
                d={i % 6 ? 'M49.7 6.7h.6v2h-.6Z' : 'M50 5.9l1.66 2.63L50 11.4l-1.66-2.87Z'}
                fill="currentColor"
              />
            ))}
          </svg>
          <span className="knob">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 1C13 10 14 11 23 12C14 13 13 14 12 23C11 14 10 13 1 12C10 11 11 10 12 1Z"
                fill="currentColor"
              />
              <path d="m6 6 12 12m0-12L6 18" stroke="currentColor" style={{ strokeWidth: '.8' }} />
            </svg>
          </span>
        </div>
      </div>
    </main>
  )
}
