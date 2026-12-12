import * as T from 'three'
import { randomFrom } from './stone'

// One repeatable, mipmapped stone field. R is mineral grain, G is the
// bedding of the limestone, B is a pair of narrow, wandering calcite veins.
function stoneField() {
  const size = 512,
    random = randomFrom(74123)
  const samples = Float32Array.from({ length: 256 * 256 }, () => random())
  function noise(x: number, y: number, n: number) {
    const i = Math.floor(x),
      j = Math.floor(y)
    let a = x - i,
      b = y - j
    a = a * a * (3 - 2 * a)
    b = b * b * (3 - 2 * b)
    const left = i & (n - 1),
      right = (i + 1) & (n - 1)
    const row = (j & (n - 1)) * 256,
      next = ((j + 1) & (n - 1)) * 256
    return (
      (1 - b) * (samples[row + left] * (1 - a) + samples[row + right] * a) +
      b * (samples[next + left] * (1 - a) + samples[next + right] * a)
    )
  }
  const pixels = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = i / size,
        v = j / size
      const fine = noise(u * 128, v * 128, 128)
      const warp = noise(u * 8, v * 8, 8) * 0.19 + noise(u * 16, v * 16, 16) * 0.043 + fine * 0.008
      const field = noise((u + warp) * 4, (v - warp) * 4, 4)
      const bed = field * 0.62 + 0.23 * noise(u * 32, v * 32, 32) + 0.15 * fine
      const seam = Math.abs(field - 0.46)
      const vein = 0.75 * Math.exp(-64 * seam) + 0.25 * Math.exp(-100 * Math.abs(seam - 0.065))
      const offset = (j * size + i) * 4
      pixels[offset] = 255 * (0.73 * random() + 0.27 * fine)
      pixels[offset + 1] = 255 * bed
      pixels[offset + 2] = 255 * vein
      pixels[offset + 3] = 255
    }
  const texture = new T.DataTexture(pixels, size, size)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

type Finish = 'limestone' | 'marble' | 'obsidian'
export function finishes(cool = false) {
  const silver: Record<string, number> = {
    milk: 0xf3f7fb,
    plaster: 0xe7edf2,
    stone: 0xd3dde5,
    warm: 0xb9c8d4,
    groove: 0x899dac,
    clay: 0xa6bac9,
    pale: 0xc9d7e1,
    bronze: 0x8099aa,
    gold: 0xb7a78f,
    hair: 0x758493,
    shadow: 0x657584,
    ink: 0x394956,
    glazing: 0x647f95,
    ponds: 0x79aabe,
  }
  const field = stoneField()
  const stones = new Map<T.Material, T.MeshStandardMaterial>()
  const ashlar = new Map<T.Material, T.MeshStandardMaterial>()
  function finish(mat: T.MeshStandardMaterial, kind: Finish, fine = false) {
    const dark = kind === 'obsidian',
      marble = kind === 'marble'
    mat.roughness = dark ? 0.35 : marble ? 0.66 : 0.89
    mat.customProgramCacheKey = () => 'garden-stone-' + kind + (fine ? '-fine' : '')
    mat.onBeforeCompile = (s) => {
      s.uniforms.strata = { value: field }
      // World-size projection also works on the turned, UV-less surfaces.
      s.vertexShader =
        'varying vec2 stoneCoord;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
        vec3 samplePos=(modelMatrix*vec4(transformed,1.)).xyz;
        stoneCoord=vec2(dot(samplePos,vec3(.78,.19,.38)),dot(samplePos,vec3(-.17,.72,-.61)));
        #include <project_vertex>
      `,
        )
      s.fragmentShader =
        'uniform sampler2D strata; varying vec2 stoneCoord;\n' +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
        #include <map_fragment>
        vec3 mineral=texture2D(strata,stoneCoord).rgb;
        ${
          fine
            ? `
          // Vary the bed scale independently from the calcite. The high
          // frequencies disappear into the mip chain in the overview.
          vec3 strataFine=texture2D(strata,vec2(stoneCoord.x*1.83,stoneCoord.y*4.72)).rgb;
          mineral=vec3(mix(mineral.r,strataFine.r,.42),mix(mineral.g,strataFine.g,.56),strataFine.b*.72);
          diffuseColor.rgb*=.97+.15*(strataFine.g-.5)-.09*strataFine.b;
        `
            : ''
        }
        float grainRock=mineral.r-.5;
        float cloud=mineral.g-.5;
        ${
          dark
            ? `
          diffuseColor.rgb*=1.+grainRock*.12+cloud*.22+mineral.b*.15;
        `
            : marble
              ? `
          diffuseColor.rgb*=.965+.14*cloud+.054*grainRock-vec3(.213,.19,.165)*mineral.b;
        `
              : `
          diffuseColor.rgb*=.946+.21*cloud+.13*grainRock-.052*mineral.b;
        `
        }
      `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.048*grainRock+.075*cloud,.25,.99);
      `,
          )
      if (dark) {
        // Two broad window reflections in view space. No mirror render,
        // environment download or per-frame capture of the courtyard.
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 bounce=reflect(vec3(0.,0.,-1.),normal);
          float stripe=dot(bounce,normalize(vec3(-.91,.34,.24)));
          float edge=dot(bounce,normalize(vec3(.86,.41,-.29)));
          float windowLight=pow(max(stripe,0.),9.)*.105+pow(max(edge,0.),15.)*.073;
          float softbox=pow(max(dot(bounce.xz,normalize(vec2(-.87,.49))),0.),24.);
          windowLight+=softbox*.041;
          float skyLight=.016*smoothstep(.08,.93,bounce.y);
          float rim=.095*pow(1.-clamp(normal.z,0.,1.),3.);
          float fill=pow(max(dot(normal,normalize(vec3(.63,-.22,.74))),0.),18.);
          outgoingLight+=vec3(.88,.94,1.)*(skyLight+rim+.017*fill+windowLight*(1.+cloud*.14+grainRock*.075));
          outgoingLight+=vec3(.005*grainRock+.006*cloud+.003*mineral.b);
          #include <opaque_fragment>
        `,
        )
      }
    }
    return mat
  }
  function clad(root: T.Group, fine = false) {
    const cache = fine ? ashlar : stones
    root.traverse((m) => {
      if (!(m instanceof T.Mesh) || !(m.material instanceof T.MeshStandardMaterial)) return
      const old = m.material
      const stone = ['milk', 'stone', 'plaster', 'warm', 'clay', 'groove'].includes(old.name)
      if (!stone && !(cool && old.name in silver)) return
      if (!cache.has(old)) {
        const material = old.clone()
        if (cool) material.color.setHex(silver[old.name])
        if (stone)
          finish(
            material,
            old.name === 'milk' || old.name === 'plaster' ? 'marble' : 'limestone',
            fine,
          )
        cache.set(old, material)
      }
      m.material = cache.get(old)!
    })
  }
  const obsidian = finish(
    new T.MeshStandardMaterial({ name: 'Polished obsidian', color: 0x1e1f25, metalness: 0.035 }),
    'obsidian',
  )
  return { clad, obsidian, dispose: () => field.dispose() }
}
