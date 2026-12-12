import {
  box,
  carved,
  contact,
  cord,
  drum,
  group,
  hoop,
  oval,
  plinth,
  rod,
  mesh,
  type Parent,
  type XYZ,
} from './stone'
import { TorusKnotGeometry } from 'three'

// Replace this group at its feet, keeping the positive Z axis as the front.
export function portrait(p: Parent) {
  const lady = group(p, 'Xiaoyi · portrait')
  for (const k of [-1, 1]) {
    oval(lady, 'clay', k * 0.11, 0.056, k * 0.04 + 0.03, 0.078, 0.056, 0.14).rotation.y = k * 0.16
    rod(lady, 'stone', [k * 0.11, 0.065, k * 0.04], [k * 0.11, 0.51, 0], 0.054, 0.092)
  }
  carved(
    lady,
    'plaster',
    [
      [0.18, 0],
      [0.19, 0.289, 0.213],
      [0.23, 0.29, 0.216],
      [0.42, 0.261, 0.186],
      [0.59, 0.235, 0.164],
      [0.86, 0.207, 0.15],
      [0.98, 0.171, 0.121],
      [1.08, 0.19, 0.128],
      [1.19, 0.232, 0.125],
      [1.24, 0.183, 0.115],
      [1.275, 0.085, 0.081],
    ],
    14,
    0.038,
    84,
  )
  const sash = oval(lady, 'blue', 0, 0.959, 0, 0.18, 0.046, 0.134)
  sash.rotation.z = -0.045
  oval(lady, 'gold', 0.035, 0.959, 0.136, 0.019)
  rod(lady, 'milk', [0, 1.21, 0], [0, 1.39, 0], 0.092, 0.077)
  drum(lady, 'milk', 0.105, 0.053, 0, 1.27, 0, 0.094)
  hoop(lady, 'gold', 0.096, 0.008, 0, 1.295)
  cord(
    lady,
    'warm',
    [
      [0.01, 1.278, 0.093],
      [0.092, 1.2, 0.124],
      [0.13, 1.11, 0.103],
      [0.146, 1, 0.071],
    ],
    0.008,
  )
  for (let i = 0; i < 3; i++)
    oval(lady, 'gold', 0.09 + i * 0.023, 1.2 - i * 0.07, 0.129 - i * 0.016, 0.013)
  // Sleeves, cuffs, hands and a small bound volume.
  for (const k of [-1, 1]) {
    const shoulder: XYZ = [k * 0.198, 1.17, 0],
      elbow: XYZ = [k * 0.258, 0.908, 0.034]
    const hand: XYZ = k > 0 ? [0.117, 0.854, 0.204] : [-0.11, 0.804, 0.183]
    oval(lady, 'plaster', ...shoulder, 0.091, 0.093, 0.104)
    rod(lady, 'plaster', shoulder, elbow, 0.091, 0.077)
    oval(lady, 'plaster', ...elbow, 0.078)
    rod(lady, 'plaster', elbow, hand, 0.079, 0.057)
    oval(lady, 'milk', ...hand, 0.053, 0.045, 0.05)
  }
  const book = group(lady, 'Notebook', -0.013, 0.882, 0.178, -0.08)
  book.rotation.z = -0.19
  box(book, 'blue', 0.191, 0.245, 0.059)
  box(book, 'milk', 0.179, 0.228, 0.049, 0.008)
  box(book, 'gold', 0.08, 0.009, 0.004, 0, 0.06, 0.031)
  const head = group(lady, 'Portrait · hair and face', 0, 1.545, 0, 0.13)
  head.rotation.z = -0.052
  oval(head, 'hair', 0, 0.024, -0.048, 0.263, 0.308, 0.238, 40)
  oval(head, 'milk', 0, -0.004, 0.024, 0.229, 0.267, 0.213, 40)
  oval(head, 'hair', -0.106, 0.192, 0.101, 0.171, 0.105, 0.131, 32).rotation.z = 0.6
  oval(head, 'hair', 0.148, 0.173, 0.083, 0.138, 0.083, 0.128, 32).rotation.z = -0.8
  for (const k of [-1, 1]) {
    oval(head, 'milk', k * 0.221, -0.054, 0.022, 0.034, 0.057, 0.032)
    oval(head, 'gold', k * 0.221, -0.113, 0.04, 0.02)
    oval(head, 'ink', k * 0.094, -0.021, 0.22, 0.016, 0.023, 0.012)
    cord(
      head,
      'hair',
      [
        [k * 0.053, 0.046, 0.23],
        [k * 0.093, 0.049, 0.215],
        [k * 0.134, 0.036, 0.193],
      ],
      0.006,
    )
    for (let i = 0; i < 3; i++) {
      const z = 0.095 - i * 0.075
      cord(
        head,
        'hair',
        [
          [k * 0.074, 0.23, z],
          [k * 0.211, 0.101, z + 0.03],
          [k * 0.235, -0.091, z - 0.05],
          [k * (0.209 + i * 0.015), -0.247, z - 0.085],
          [k * (0.17 + i * 0.043), -0.388, z - 0.034],
          [k * (0.21 + i * 0.02), -0.475, z - 0.08],
        ],
        0.048 + i * 0.007,
      )
    }
  }
  oval(head, 'milk', 0, -0.059, 0.227, 0.015, 0.018, 0.011)
  cord(
    head,
    'groove',
    [
      [-0.047, -0.117, 0.212],
      [0, -0.13, 0.211],
      [0.047, -0.117, 0.212],
    ],
    0.007,
  )
  oval(head, 'hair', -0.014, -0.168, -0.15, 0.235, 0.301, 0.131)
  return lady
}

export function dog(p: Parent) {
  const g = group(p, 'Companion · replaceable seated dog')
  contact(g, 0, 0, 0, 0.82, 0.69)
  oval(g, 'stone', 0, 0.272, -0.05, 0.205, 0.271, 0.26)
  oval(g, 'milk', 0, 0.314, 0.088, 0.171, 0.212, 0.151)
  cord(
    g,
    'warm',
    [
      [0.11, 0.127, -0.198],
      [0.32, 0.1, -0.154],
      [0.385, 0.23, -0.225],
      [0.348, 0.29, -0.252],
    ],
    0.05,
  )
  oval(g, 'milk', 0.348, 0.29, -0.252, 0.05)
  for (const s of [-1, 1]) {
    oval(g, 'stone', s * 0.153, 0.141, -0.043, 0.104, 0.149, 0.148)
    rod(g, 'milk', [s * 0.087, 0.282, 0.13], [s * 0.097, 0.052, 0.194], 0.07, 0.056)
    oval(g, 'plaster', s * 0.097, 0.046, 0.207, 0.074, 0.046, 0.104)
  }
  drum(g, 'blue', 0.179, 0.049, 0, 0.429, 0.068)
  oval(g, 'gold', 0, 0.398, 0.243, 0.032, 0.043, 0.014)
  const h = group(g, 'Head', 0, 0.606, 0.089, -0.13)
  h.rotation.z = 0.14
  oval(h, 'milk', 0, 0, 0, 0.219, 0.207, 0.198, 32)
  for (const s of [-1, 1]) {
    oval(h, 'clay', s * 0.2, 0, -0.022, 0.083, 0.179, 0.122).rotation.z = s * 0.26
    oval(h, 'ink', s * 0.091, 0.019, 0.175, 0.024, 0.027, 0.021)
    oval(h, 'milk', s * 0.094, 0.028, 0.193, 0.006)
    oval(h, 'plaster', s * 0.038, -0.054, 0.161, 0.091, 0.078, 0.096)
  }
  oval(h, 'ink', 0, -0.022, 0.245, 0.046, 0.029, 0.024)
  oval(h, 'bronze', 0, -0.122, 0.204, 0.033, 0.031, 0.018)
  return g
}

// Plaster figures in draped robes, with an open book or a gesture.
export function scholar(parent: Parent, reader = true, pose = 1) {
  const p = group(parent, reader ? 'Reader' : 'Colleague')
  carved(
    p,
    'milk',
    [
      [0, 0.15, 0.109],
      [0.046, 0.18, 0.123],
      [0.31, 0.137, 0.098, 0.014],
      [0.6, 0.123, 0.081, -0.021],
      [0.68, 0.11, 0.089],
      [0.81, 0.17, 0.096],
      [0.869, 0.124, 0.08],
      [0.89, 0.03],
    ],
    12,
    0.095,
    84,
  )
  cord(
    p,
    'stone',
    [
      [-0.126, 0.84, 0],
      [-0.115, 0.761, 0.085],
      [0.068, 0.665, 0.094],
      [0.116, 0.657, 0.044],
    ],
    0.03,
  )
  rod(p, 'stone', [0, 0.849, 0], [0, 0.948, 0], 0.055)
  oval(p, 'milk', 0, 0.997, 0.019, 0.101, 0.126, 0.106)
  oval(p, 'warm', 0, 1.043, -0.014, 0.116, 0.112, 0.121)
  oval(p, 'warm', 0, 1.075, -0.111, 0.068)
  oval(p, 'milk', 0, 0.979, 0.116, 0.016, 0.028, 0.022)
  for (const s of [-1, 1]) {
    const hand: XYZ = reader
      ? [s * 0.117, 0.696, 0.205]
      : pose === s
        ? [s * 0.317, 0.911, 0.106]
        : [s * 0.152, 0.483, 0.06]
    const elbow: XYZ = [s * 0.179, 0.627, 0.066]
    rod(p, 'milk', [s * 0.106, 0.81, 0], elbow, 0.07, 0.046)
    oval(p, 'milk', ...elbow, 0.049)
    rod(p, 'plaster', elbow, hand, 0.045, 0.03)
    oval(p, 'milk', ...hand, 0.044)
    if (reader) {
      const page = group(p, 'Folio', s * 0.081, 0.748, 0.209, s * 0.42)
      page.rotation.x = -0.68
      box(page, 'gold', 0.181, 0.165, 0.027)
      box(page, 'plaster', 0.17, 0.159, 0.025, 0, 0, -0.017)
    }
  }
  return p
}
export function knot(p: Parent) {
  plinth(p, 0.41, 0.36)
  const k = mesh(p, new TorusKnotGeometry(0.279, 0.066, 144, 16, 2, 3), 'milk', 0, 0.811)
  k.rotation.z = 0.24
  const orbit = hoop(p, 'gold', 0.522, 0.018, 0, 0.82)
  orbit.rotation.set(1.19, 0.14, -0.3)
  oval(p, 'gold', 0.435, 1.069, 0.038, 0.049)
}
