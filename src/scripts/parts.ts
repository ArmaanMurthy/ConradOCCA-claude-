// Real part models for the exploded view.
// The connectors, the BC547 (TO-92 package), the DHT11, the OLED module and the
// 5 mm LEDs are KiCad library models (CC BY-SA 4.0), converted from STEP to one
// compressed GLB (public/models/parts.glb). KiCad has no Raspberry Pi Zero 2 W,
// so its board is built here to the official 65 x 30 mm drawing, with the KiCad
// connector models placed where the drawing puts them.
// All part geometry is in millimetres, in KiCad's axes: x right, y up the board,
// z out of the board.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type Parts = Record<string, THREE.Object3D>;

const srgb = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

// The STEP files carry a plain colour per face. Turn those into materials that
// read as what they are: tinned metal, gold, black plastic, the OLED's blue board.
function restyle(mat: THREE.MeshStandardMaterial, cache: Map<string, THREE.MeshStandardMaterial>) {
  const c = mat.color; // glTF colours arrive linear; the STEP values were sRGB
  const key = c.getHexString();
  if (cache.has(key)) return cache.get(key)!;
  const [r, g, b] = [c.r, c.g, c.b];
  let m: THREE.MeshStandardMaterial;
  const grey = Math.abs(r - g) < 0.04 && Math.abs(g - b) < 0.08;
  if (r > 0.6 && g > 0.4 && b < 0.3) m = new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 1, roughness: 0.3 }); // gold
  else if (grey && r > 0.3) m = new THREE.MeshStandardMaterial({ color: 0xc8cbc9, metalness: 1, roughness: 0.32 }); // tin, steel
  else if (grey && r < 0.06) m = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, metalness: 0, roughness: 0.45 }); // black plastic
  else m = new THREE.MeshStandardMaterial({ color: srgb(r, g, b), metalness: 0, roughness: 0.55 });
  m.name = mat.name;
  if (r > 0.3 && g < 0.05 && b < 0.05) m.userData.ledBody = true; // KiCad's red LED body
  if (!grey && b > r && b > 0.2 && g > 0.1) m.userData.blue = true; // DHT11 housing
  cache.set(key, m);
  return m;
}

// The GLB is quantised (KHR_mesh_quantization, read natively by three.js) but not
// meshopt-compressed, so no WebAssembly decoder is needed. `src` is a URL, or the
// file's bytes when a host can't serve .glb files.
export async function loadParts(src: string | ArrayBuffer): Promise<Parts> {
  const loader = new GLTFLoader();
  const gltf = typeof src === 'string' ? await loader.loadAsync(src) : await loader.parseAsync(src, '');
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const parts: Parts = {};
  for (const node of [...gltf.scene.children]) {
    node.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.material = restyle(mesh.material as THREE.MeshStandardMaterial, cache);
    });
    // glTF is y-up; turn each part back to KiCad's z-up axes. The node keeps the
    // offset and scale that undo the mesh quantisation, so it gets its own parent.
    const turn = new THREE.Group();
    turn.rotation.x = Math.PI / 2;
    turn.add(node);
    const holder = new THREE.Group();
    holder.add(turn);
    parts[node.name] = holder;
  }
  return parts;
}

/** A copy of a part, placed in board coordinates (mm). rz turns it about the board normal. */
export function place(parts: Parts, name: string, x: number, y: number, z = 0, rz = 0) {
  const p = parts[name].clone(true);
  p.position.set(x, y, z);
  p.rotation.z = rz;
  return p;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(r, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r);
  s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(r, h); s.quadraticCurveTo(0, h, 0, h - r);
  s.lineTo(0, r); s.quadraticCurveTo(0, 0, r, 0);
  return s;
}

function silkscreen(w: number, h: number, draw: (g: CanvasRenderingContext2D, k: number) => void, base: string) {
  const k = 16; // pixels per mm
  const c = document.createElement('canvas');
  c.width = w * k; c.height = h * k;
  const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
  // canvas y runs down; board y runs up
  g.translate(0, c.height); g.scale(1, -1);
  draw(g, k);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.repeat.set(1 / w, 1 / h); // shape UVs are in mm
  return t;
}

function text(g: CanvasRenderingContext2D, k: number, s: string, x: number, y: number, size: number, rot = 0) {
  g.save();
  g.translate(x * k, y * k); g.scale(1, -1); g.rotate(rot);
  g.font = `600 ${size * k}px Archivo, Arial, sans-serif`;
  g.fillStyle = '#f2f4f0';
  g.fillText(s, 0, 0);
  g.restore();
}

const HOLES: [number, number][] = [[3.5, 3.5], [61.5, 3.5], [3.5, 26.5], [61.5, 26.5]];

/** Raspberry Pi Zero 2 W, 65 x 30 mm. Origin at the board's bottom-left corner, top surface at z = 0. */
export function buildPiZero2W(parts: Parts) {
  const g = new THREE.Group();
  const W = 65, H = 30, T = 1.2;
  const shape = roundedRect(W, H, 3);
  for (const [x, y] of HOLES) { const hole = new THREE.Path(); hole.absarc(x, y, 1.375, 0, Math.PI * 2, true); shape.holes.push(hole); }
  const tex = silkscreen(W, H, (c, k) => {
    // copper rings round the mounting holes
    c.strokeStyle = '#d8b25a'; c.lineWidth = 0.9 * k;
    for (const [x, y] of HOLES) { c.beginPath(); c.arc(x * k, y * k, 2.0 * k, 0, Math.PI * 2); c.stroke(); }
    // 40 GPIO pads under the header
    c.fillStyle = '#d8b25a';
    for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { c.beginPath(); c.arc((8.37 + i * 2.54) * k, (25.23 + j * 2.54) * k, 0.85 * k, 0, Math.PI * 2); c.fill(); }
    text(c, k, 'Raspberry Pi Zero 2 W', 37, 7.6, 2.1);
    text(c, k, '© Raspberry Pi 2021', 37, 4.6, 1.4);
    c.strokeStyle = '#f2f4f0'; c.lineWidth = 0.18 * k;
    c.strokeRect(21.5 * k, 6.5 * k, 15 * k, 15 * k); // SiP outline
  }, '#1f6b3f');
  const pcbTop = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.05 });
  const pcbEdge = new THREE.MeshStandardMaterial({ color: 0x173f27, roughness: 0.7 });
  const board = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 8 }), [pcbTop, pcbEdge]);
  board.position.z = -T;
  g.add(board);

  // RP3A0 system-in-package under its metal can
  const can = new THREE.Mesh(new THREE.BoxGeometry(14.5, 14.5, 1.5), new THREE.MeshStandardMaterial({ color: 0xa9adab, metalness: 1, roughness: 0.48 }));
  can.position.set(29, 14, 0.75);
  g.add(can);
  // a few passives round it
  const smd = new THREE.MeshStandardMaterial({ color: 0x9a8a6a, roughness: 0.6 });
  const smdGeo = new THREE.BoxGeometry(1.0, 0.5, 0.45);
  for (const [x, y, r] of [[19.5, 9, 1], [19.5, 12, 1], [19.5, 15, 1], [38.6, 10, 1], [38.6, 13, 1], [38.6, 18, 1], [25, 4.6, 0], [33, 4.6, 0], [45, 12, 0], [47, 18, 1], [49, 8, 0]] as const) {
    const m = new THREE.Mesh(smdGeo, smd); m.position.set(x, y, 0.22); m.rotation.z = r ? Math.PI / 2 : 0; g.add(m);
  }

  // 40-pin GPIO header along the top edge (OCCA's sensors and LEDs wire to it)
  g.add(place(parts, 'header', 8.37, 25.23, 0, Math.PI / 2));
  // micro USB (data) and micro USB (power) on the bottom edge
  g.add(place(parts, 'usb', 41.4, 1.6, 0));
  g.add(place(parts, 'usb', 54.0, 1.6, 0));
  // mini HDMI on the bottom edge: a stamped steel shell
  const hdmi = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.BoxGeometry(11.2, 7.5, 3.2), new THREE.MeshStandardMaterial({ color: 0xc8cbc9, metalness: 1, roughness: 0.3 }));
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.2), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.9 }));
  mouth.rotation.x = Math.PI / 2; mouth.position.set(0, -3.76, 0);
  hdmi.add(shell, mouth);
  hdmi.position.set(12.4, 3.4, 1.6);
  g.add(hdmi);
  // microSD slot on the left edge
  g.add(place(parts, 'sd', 6.0, 16.9, 0, -Math.PI / 2));
  // camera connector on the right edge
  g.add(place(parts, 'fpc', 62.2, 15, 0, Math.PI / 2));
  return g;
}

/** The infrared driver: a BC547 and two 5 mm IR LEDs on a small board. */
export function buildIrBoard(parts: Parts, ledMat: THREE.Material) {
  const g = new THREE.Group();
  const W = 30, H = 14, T = 1.6;
  const tex = silkscreen(W, H, (c, k) => {
    c.fillStyle = '#c99a4a';
    for (let x = 1.5; x < W; x += 2.54) for (let y = 1.5; y < H; y += 2.54) { c.beginPath(); c.arc(x * k, y * k, 0.55 * k, 0, Math.PI * 2); c.fill(); }
  }, '#2a5c3a');
  const board = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(W, H, 1), { depth: T, bevelEnabled: false }), [
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x1e4029, roughness: 0.7 }),
  ]);
  board.position.z = -T;
  g.add(board);
  g.add(place(parts, 'to92', 5.5, 5.5));
  for (const x of [15.5, 23.5]) {
    const led = place(parts, 'led5', x, 5.8);
    led.traverse((o) => {
      const m = o as THREE.Mesh;
      // the LED body (KiCad's red) becomes a clear IR lens; legs keep their metal
      if (m.isMesh && (m.material as THREE.Material).userData.ledBody) m.material = ledMat;
    });
    g.add(led);
  }
  return g;
}

/** Wide-angle camera module: 25 x 24 mm board, lens holder and lens. */
export function buildCamera() {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(25, 24, 1.5), { depth: 1, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x1f6b3f, roughness: 0.55 }));
  board.position.set(-12.5, -12, -1);
  const holder = new THREE.Mesh(new THREE.BoxGeometry(8.5, 8.5, 4.5), new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.5 }));
  holder.position.z = 2.25;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 5, 40), new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.35 }));
  barrel.rotation.x = Math.PI / 2; barrel.position.z = 6.5;
  const glass = new THREE.Mesh(new THREE.SphereGeometry(2.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.4), new THREE.MeshPhysicalMaterial({ color: 0x14141c, roughness: 0.05, clearcoat: 1, metalness: 0.3 }));
  glass.rotation.x = Math.PI / 2; glass.position.z = 8.6;
  const fpc = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 1.2), new THREE.MeshStandardMaterial({ color: 0xe3e0d8, roughness: 0.6 }));
  fpc.position.set(0, -10, 0.6);
  g.add(board, holder, barrel, glass, fpc);
  return g;
}
