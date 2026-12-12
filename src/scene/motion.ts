import * as T from 'three'

// Use a coarser sampling of the *same* sculpted surfaces while rotating.
// Positions, normals, colours, transforms and the original picking mesh stay intact.
export function motionDetail(world: T.Group) {
  const grids: { geometry: T.BufferGeometry; full: T.BufferAttribute; preview: T.BufferAttribute }[] =
    []
  world.traverse((object) => {
    if (!(object instanceof T.Mesh)) return
    const g = object.geometry
    if (
      !(
        g instanceof T.SphereGeometry ||
        g instanceof T.TorusGeometry ||
        g instanceof T.TubeGeometry
      ) ||
      !g.index
    )
      return
    const [cols, rows] =
      g instanceof T.SphereGeometry
        ? [g.parameters.widthSegments, g.parameters.heightSegments]
        : g instanceof T.TorusGeometry
          ? [g.parameters.tubularSegments, g.parameters.radialSegments]
          : [g.parameters.radialSegments, g.parameters.tubularSegments]
    if (cols * rows < 110 || (cols + 1) * (rows + 1) !== g.attributes.position.count) return
    const step = cols >= 96 ? 3 : 2
    const indices: number[] = []
    for (let y = 0; y < rows; y += step) {
      const next = Math.min(y + step, rows)
      for (let x = 0; x < cols; x += step) {
        const d = Math.min(step, cols - x)
        const a = y * (cols + 1) + x,
          b = next * (cols + 1) + x
        if (g instanceof T.TorusGeometry) indices.push(b, a, b + d, a, a + d, b + d)
        else indices.push(a, b, a + d, b, b + d, a + d)
      }
    }
    grids.push({ geometry: g, full: g.index, preview: new T.Uint16BufferAttribute(indices, 1) })
  })
  return (moving: boolean) => {
    for (const { geometry, full, preview } of grids) geometry.setIndex(moving ? preview : full)
  }
}
