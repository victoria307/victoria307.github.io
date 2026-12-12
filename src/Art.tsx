import { memo } from 'react'

export function Star({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width={size} height={size} fill="currentColor">
      <path d="M20 0C21.6 17 23 18.5 40 20C23 21.5 21.6 23 20 40C18.4 23 17 21.5 0 20C17 18.5 18.4 17 20 0Z" />
      <path d="M9 9L31 31M9 31L31 9" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}
export function Orbit() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="16" cy="16" r="10.3" />
      <path d="M6 16C-13 40 46 7 25 11M3 21Q1 29 25 15" />
      <path fill="currentColor" d="M26 2q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4" />
    </svg>
  )
}

function seedGenerator(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
// Layered paper landscape. All ridges and individual tree marks are deterministic.
export const Mountains = memo(function Mountains() {
  const random = seedGenerator(428)
  const slopes = [
    [173, 168, 210, 255, 216, 250, 206, 171, 188, 138, 165, 107, 131, 91, 111, 53, 73],
    [190, 228, 245, 246, 302, 245, 222, 212, 242, 171, 194, 139, 171, 137, 159, 111, 91],
    [258, 241, 240, 317, 299, 280, 279, 250, 218, 261, 229, 226, 245, 207, 175, 162, 139],
    [264, 290, 329, 322, 317, 321, 306, 267, 279, 251, 256, 264, 248, 233, 232, 202, 167],
    [295, 313, 353, 343, 332, 312, 380, 318, 346, 303, 288, 305, 311, 261, 252, 231, 201],
    [334, 354, 395, 420, 407, 420, 395, 371, 367, 363, 325, 331, 316, 299, 287, 255, 220],
  ]
  return (
    <svg className="mountains" viewBox="0 0 1600 360" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id="paper">
          <feTurbulence type="fractalNoise" baseFrequency=".47" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <linearGradient id="mist" x2="0" y2="1">
          <stop stopColor="#7695a7" />
          <stop offset="1" stopColor="#eff1ed" />
        </linearGradient>
      </defs>
      {slopes.map((line, j) => {
        const noise = Array.from({ length: 2000 }, () => random() - 0.5)
        const hill = (x: number) => {
          const n = Math.floor(x / 100),
            t = x / 100 - n
          let y = line[n] * (1 - t) + (line[n + 1] ?? line[n]) * t
          for (const k of [48, 22, 9, 4, 2]) {
            const a = Math.floor(x / k),
              u = x / k - a
            y += (noise[a] * (1 - u) + noise[a + 1] * u) * k * 0.54
          }
          return y
        }
        let d = 'M0 380'
        for (let i = 0; i < 1600; i++) {
          const h = hill(i)
          const tip =
            j > 2
              ? Math.pow(random(), 4) * ((j - 2) * 4 + (i > 1370 ? (j - 2) * 6 : 0))
              : random() * 2
          d += 'L' + i + ' ' + Math.round(h - tip)
        }
        return (
          <g key={j} opacity={[0.22, 0.3, 0.38, 0.43, 0.54, 0.68][j]}>
            <path d={d + 'V380Z'} fill={j > 3 ? '#7491a1' : 'url(#mist)'} />
            {j > 3 &&
              Array.from({ length: 120 }, (_, i) => {
                const x = Math.round(1370 + random() * 240),
                  h = hill(x) + 8,
                  s = (0.22 + random() * 0.91) * (j - 3) * 0.56
                return (
                  <path
                    key={i}
                    transform={'translate(' + x + ' ' + h + ') scale(' + s + ')'}
                    fill="#73909d"
                    d="M0 -65l-4 18 2 -2 -5 12 4 -2 -6 11 5 -2 -8 13 5 -3 -7 12 9 -4 -9 12H14L5 -12l9 4 -7 -12 5 3 -8 -13 5 2 -6 -11 4 2 -5 -12 2 2Z"
                  />
                )
              })}
          </g>
        )
      })}
      <rect
        width="1600"
        height="360"
        filter="url(#paper)"
        opacity=".15"
        style={{ mixBlendMode: 'multiply' }}
      />
    </svg>
  )
})

export function LibraryPrint() {
  const random = seedGenerator(234)
  const columns = [81, 102, 123, 144, 165, 186]
  return (
    <svg
      className="print"
      viewBox="0 0 265 158"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth=".85"
      strokeLinejoin="round"
    >
      <rect width="265" height="158" fill="#e8edea" stroke="none" />
      <circle cx="185" cy="64" r="42" stroke="none" fill="#faf7eb" />
      {Array.from({ length: 80 }, (_, i) => (
        <path
          key={i}
          strokeWidth=".42"
          opacity=".58"
          d={'M' + random() * 260 + ' ' + (random() * 113 + 6) + 'h' + random() * 47}
        />
      ))}
      <path
        d="M0 96l15 -9 19 2 15 -6 15 -9 37 15 30 -9 44 18 32 -17 18 3 31 -13 15 5V160H0Z"
        fill="#d2dedf"
        strokeWidth=".35"
      />
      {[10, 22, 38, 50, 207, 221, 239, 254].map((x, i) => {
        const h = [55, 73, 97, 67, 61, 84, 60, 38][i]
        return (
          <g key={x} transform={'translate(' + x + ',126) scale(1,' + h / 90 + ')'}>
            <path fill="#92a7ab" d="M0 0v-8C-14 -9 -4 -71 0 -90C6 -70 13 -9 0 -8" />
            {Array.from({ length: 16 }, (_, n) => (
              <path
                key={n}
                d={'M0 ' + (-n * 4 - 12) + 'l' + (random() * 4 + 1) + ' -11m-5 10l-4 -6'}
                strokeWidth=".5"
              />
            ))}
          </g>
        )
      })}
      <path d="M52 123V57L76 33 134 16 198 43 197 54 191 54 191 123Z" fill="#f8f6ec" />
      <path d="M52 123V62L75 54H192V123Z" fill="#95a8ac" />
      {Array.from({ length: 39 }, (_, i) => (
        <path key={i} d={'M' + (i * 3 + 68) + ' 119l8 -64'} strokeWidth=".42" />
      ))}
      {[55, 64, ...columns].map((x, i) => (
        <g
          key={x}
          transform={
            'translate(' +
            x +
            ' ' +
            (i < 2 ? 61 - i * 3 : 54) +
            ') scale(' +
            (i < 2 ? 0.67 : 1) +
            ' 1)'
          }
        >
          <path fill="#f9f7ee" d="M-8 0h16v3H6L4 7l1 54H-5l1-54-2-4h-2ZM-7 61h14v4H-7Z" />
          <path d="M-6 4H6M-4 7h8M-2 7l-.4 53M1 7v53m2-53l1 53" strokeWidth=".68" />
        </g>
      ))}
      <path d="M50 61l24-9h121v-9H73L50 55Zm20-18 64-27 64 27ZM84 40l50-20 50 20Z" fill="#f7f3e8" />
      <path d="M50 58l24 -11h121M74 43v9M50 55l20-18 64-21" />
      {Array.from({ length: 32 }, (_, i) => (
        <path key={i} d={'M' + (76 + i * 3.7) + ' 49v2'} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          fill="#f7f6ec"
          d={
            'M' +
            (50 - i * 5) +
            ' ' +
            (119 + i * 4) +
            'h' +
            (144 + i * 10) +
            'v4h-' +
            (144 + i * 10) +
            'Z'
          }
        />
      ))}
      {Array.from({ length: 86 }, (_, i) => (
        <path
          key={i}
          strokeWidth=".62"
          d={'M' + (random() * 275 - 18) + ' ' + (137 + random() * 20) + 'h' + random() * 39}
        />
      ))}
    </svg>
  )
}
