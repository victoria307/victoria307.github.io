import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake only opaque, untextured, fixed stonework. One batch per material
// per landmark keeps the full triangle set and the original picking ID.
// Contact shadows retain their transparency order. Keep the queen independent.
export function batchStone(root: T.Group) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const batches = new Map<T.MeshStandardMaterial, T.Mesh[]>()
  root.traverse((m) => {
    if (
      !(m instanceof T.Mesh) ||
      !(m.material instanceof T.MeshStandardMaterial) ||
      m.material.transparent ||
      m.material.map ||
      !m.castShadow ||
      !m.receiveShadow
    )
      return
    if (!batches.has(m.material)) batches.set(m.material, [])
    batches.get(m.material)!.push(m)
  })
  for (const [material, parts] of batches) {
    if (parts.length < 4) continue
    const local = parts.map((m) => {
      const g = m.geometry.clone()
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld))
      g.deleteAttribute('uv')
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      return g
    })
    const merged = mergeGeometries(local)
    if (!merged) continue
    for (const m of parts) {
      m.removeFromParent()
      m.geometry.dispose()
    }
    const batch = new T.Mesh(merged, material)
    batch.name = root.name + ' · ' + material.name
    batch.castShadow = batch.receiveShadow = true
    root.add(batch)
  }
}

// Keep the same sampling grid through gestures and camera moves.
// Cap supersampling for high DPI panels; avoid upscaling a sub-CSS buffer.
export function renderScale(w: number, h: number, dpr: number) {
  const target = Math.min(2, Math.max(1.25, dpr))
  return Math.max(1, Math.min(target, 2400 / Math.max(w, h), Math.sqrt(3600000 / (w * h))))
}
