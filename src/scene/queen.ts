import * as T from 'three'
import { contact, group, mesh, tau, type Parent } from './stone'

export const queenHeight = 1.445

// Each section is [height above felt, radius]. A turned, weighted foot,
// tapering neck and double collar read even at the scale of the overview.
export function queen(p: Parent, black: T.MeshStandardMaterial) {
  const piece = group(p, 'Xiaoyi · black queen')
  piece.userData.place = 'about'
  contact(piece, 0, 0, 0, 0.88, 0.88, 0.46)
  function turn(name: string, profile: [number, number][]) {
    const geo = new T.LatheGeometry(
      profile.map(([y, r]) => new T.Vector2(r, y)),
      80,
    )
    mesh(piece, geo, black).name = name
  }
  turn('Plinth and baluster', [
    [0, 0],
    [0, 0.298],
    [0.004, 0.32],
    [0.014, 0.331],
    [0.028, 0.336],
    [0.05, 0.336],
    [0.064, 0.332],
    [0.073, 0.326],
    [0.079, 0.311],
    [0.085, 0.304],
    [0.093, 0.307],
    [0.099, 0.319],
    [0.11, 0.326],
    [0.124, 0.325],
    [0.14, 0.318],
    [0.161, 0.3],
    [0.183, 0.273],
    [0.201, 0.242],
    [0.216, 0.218],
    [0.232, 0.207],
    [0.243, 0.209],
    [0.25, 0.221],
    [0.26, 0.227],
    [0.273, 0.223],
    [0.283, 0.208],
    [0.286, 0.186],
    [0.299, 0.183],
    [0.314, 0.172],
    [0.343, 0.154],
    [0.38, 0.141],
    [0.43, 0.128],
    [0.5, 0.113],
    [0.59, 0.101],
    [0.68, 0.093],
    [0.75, 0.092],
    [0.805, 0.098],
    [0.84, 0.113],
    [0.858, 0.135],
    [0.873, 0.174],
    [0.89, 0.202],
    [0.907, 0.217],
    [0.919, 0.219],
    [0.928, 0.21],
    [0.934, 0.188],
    [0.935, 0.161],
    [0.944, 0.148],
    [0.956, 0.149],
    [0.965, 0.161],
    [0.975, 0.167],
    [0.985, 0.163],
    [0.993, 0.145],
    [1.002, 0.133],
    [1.018, 0.129],
    [1.036, 0.133],
    [1.048, 0.139],
    [1.05, 0],
  ])
  // The nine scallops are openings cut into one continuous, thick-walled
  // coronet. The inside bevel is visible from the elevated camera.
  const ringCount = 9,
    segments = ringCount * 20
  const profile: [number, number, number][] = [
    // Y and radius at the root of a notch, then the proportion of its rise
    [1.016, 0.126, 0],
    [1.043, 0.141, 0],
    [1.074, 0.16, 0],
    [1.11, 0.177, 0],
    [1.137, 0.188, 0.52],
    [1.15, 0.193, 0.93],
    [1.156, 0.19, 1],
    [1.157, 0.182, 1],
    [1.15, 0.173, 0.96],
    [1.133, 0.16, 0.61],
    [1.086, 0.139, 0],
    [1.055, 0.128, 0],
    [1.016, 0.126, 0],
  ]
  const positions: number[] = [],
    indices: number[] = []
  for (const [row, [y, r, weight]] of profile.entries()) {
    for (let i = 0; i < segments; i++) {
      const a = (i * tau) / segments
      const rise = 1 - Math.sqrt(Math.max(0, (1 - Math.cos(a * ringCount)) * 0.5))
      const radius = r + weight * rise * 0.065
      positions.push(Math.sin(a) * radius, y + weight * rise * 0.143, Math.cos(a) * radius)
      if (row) {
        const j = row * segments + i,
          k = row * segments + ((i + 1) % segments)
        indices.push(j - segments, k - segments, j, j, k - segments, k)
      }
    }
  }
  const crown = new T.BufferGeometry()
  crown.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  crown.setIndex(indices)
  crown.computeVertexNormals()
  mesh(piece, crown, black).name = 'Scalloped coronet'
  const pearl = new T.SphereGeometry(0.0225, 16, 10)
  for (let i = 0; i < ringCount; i++) {
    const a = (i * tau) / ringCount
    mesh(piece, pearl, black, Math.sin(a) * 0.25, 1.294, Math.cos(a) * 0.25).name = 'Crown bead'
  }
  turn('Cushion and finial', [
    [1.05, 0],
    [1.05, 0.119],
    [1.1, 0.134],
    [1.16, 0.146],
    [1.2, 0.145],
    [1.233, 0.135],
    [1.265, 0.116],
    [1.285, 0.092],
    [1.299, 0.057],
    [1.306, 0.042],
    [1.317, 0.045],
    [1.321, 0.046],
    [1.324, 0],
  ])
  mesh(piece, new T.SphereGeometry(0.071, 40, 24), black, 0, queenHeight - 0.071).name = 'Finial'
  return piece
}
