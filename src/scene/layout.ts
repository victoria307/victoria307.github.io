// Metres in the horizontal X/Z plane, +Z toward the visitor. Architectural
// models have their own local origins, independent of the paths and camera.
export const sites = {
  research: { x: -2.69, z: -2.19, height: 0.23, yaw: 0.31 },
  projects: { x: 2.69, z: -2.19, height: 0.23, yaw: -0.31 },
  teaching: { x: -4.17, z: 1.06, height: 0.31, yaw: 0.58 },
  awards: { x: 4.17, z: 1.06, height: 0.15, yaw: -0.46 },
  service: { x: 0, z: -3.76, height: 0.34, yaw: 0 },
}
export const centre = { x: 0, z: 1.61, height: 0.21 }
// Paving extends under the stairs. Stops are measured from the centre along
// each walk, leaving the 0.336 m foot and about 5 cm before the first riser.
export const approaches = [
  { x: -1.84, z: -1.01, width: 0.79, stop: 2.55, site: 'research' },
  { x: 1.84, z: -1.01, width: 0.79, stop: 2.55, site: 'projects' },
  { x: -3.49, z: 1.91, width: 0.78, stop: 2.75, site: 'teaching' },
  { x: 3.38, z: 1.85, width: 0.78, stop: 2.72, site: 'awards' },
  { x: 0, z: -2.48, width: 0.93, stop: 3.76, site: 'service' },
  { x: 0, z: 4.61, width: 1.22, stop: 2.58, site: null },
] as const
