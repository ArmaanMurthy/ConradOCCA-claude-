// Procedural 3D model of OCCA version 2, built from the team's photo of the device.
// Units: the case is 2.0 wide, 1.0 tall, 0.9 deep. Front face points along +z.
// Outer shape and front features follow the photo. The exploded view uses real
// part models (see parts.ts); where they sit inside the case is approximate, and
// the site says so.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildPiZero2W, buildIrBoard, buildCamera, place, type Parts } from './parts';

export const W = 2.0, H = 1.0, D = 0.9;
const FRONT = D / 2;

// face coordinates from the photo: u = 0..1 left to right, v = 0..1 top to bottom
const fx = (u: number) => -W / 2 + u * W;
const fy = (v: number) => H / 2 - v * H;

export type DisplayState = { lines: string[] };

export interface OccaModel {
  group: THREE.Group;
  setDisplay(lines: string[]): void;
  /** 0 = closed, 1 = fully exploded with internals visible */
  setExplode(t: number): void;
  /** 0..1 glow on the IR LEDs */
  setIr(t: number): void;
  /** 0..1 highlight on camera lens / DHT11 */
  setHighlight(part: 'camera' | 'dht' | 'none', t: number): void;
  anchors: Record<string, THREE.Object3D>;
  /** add the real part models once parts.glb has loaded */
  attachParts(parts: Parts): void;
  irOrigin: THREE.Object3D;
  lensOrigin: THREE.Object3D;
  dispose(): void;
}

function layerLinesTexture() {
  // 3D-print layer lines, used as a bump map
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 256; y++) {
    const s = 128 + Math.sin(y * 1.9) * 60 + (Math.random() - 0.5) * 30;
    g.fillStyle = `rgb(${s},${s},${s})`;
    g.fillRect(0, y, 4, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 3);
  return t;
}

function makeDisplayCanvas() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 300;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = (lines: string[]) => {
    const g = c.getContext('2d')!;
    g.fillStyle = '#02060c';
    g.fillRect(0, 0, c.width, c.height);
    g.font = '600 52px "Courier New", ui-monospace, monospace';
    g.textBaseline = 'top';
    g.shadowColor = 'rgba(80,200,255,0.9)';
    g.shadowBlur = 10;
    g.fillStyle = '#6fd3ff';
    lines.slice(0, 4).forEach((l, i) => g.fillText(l, 22, 22 + i * 66));
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

function dhtTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3b9de6'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#1e6aa8';
  for (let x = 0; x < 6; x++) for (let y = 0; y < 3; y++) g.fillRect(18 + x * 38, 16 + y * 36, 24, 24);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function plateGeometry(pts: [number, number][], depth: number) {
  const s = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(fx(u), fy(v))));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 4 });
  // planar UVs so the layer lines run horizontally
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / W, pos.getY(i) / H);
  return geo;
}

export function buildOcca(): OccaModel {
  const group = new THREE.Group();
  const shell = new THREE.Group();       // parts that fly apart
  const internals = new THREE.Group();   // revealed in the exploded view
  group.add(shell, internals);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  const bump = track(layerLinesTexture());
  const black = track(new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.72, metalness: 0.05, bumpMap: bump, bumpScale: 0.6, transparent: true }));
  const blackPlate = track(new THREE.MeshStandardMaterial({ color: 0x1c1d21, roughness: 0.62, metalness: 0.05, bumpMap: bump, bumpScale: 0.5, transparent: true }));
  const steel = track(new THREE.MeshStandardMaterial({ color: 0x2a2b2f, roughness: 0.35, metalness: 0.9 }));
  const darkHole = track(new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1 }));

  // ---- case body
  const bodyGeo = track(new RoundedBoxGeometry(W, H, D, 4, 0.08));
  const body = new THREE.Mesh(bodyGeo, black);
  shell.add(body);

  // wireframe ghost of the body, shown as the shell opens (as on Aphelion)
  const edges = track(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, D, 6, 3, 3), 1));
  const wireMat = track(new THREE.LineBasicMaterial({ color: 0x0e7a4f, transparent: true, opacity: 0 }));
  const wire = new THREE.LineSegments(edges, wireMat);
  group.add(wire);

  // ---- front plates with the slanted groove between them
  const plates = new THREE.Group();
  const leftPlate = new THREE.Mesh(track(plateGeometry([[0.015, 0.035], [0.385, 0.035], [0.428, 0.965], [0.015, 0.965]], 0.035)), blackPlate);
  const rightPlate = new THREE.Mesh(track(plateGeometry([[0.418, 0.07], [0.985, 0.07], [0.985, 0.965], [0.46, 0.965]], 0.035)), blackPlate);
  leftPlate.position.z = rightPlate.position.z = FRONT;
  plates.add(leftPlate, rightPlate);
  const PZ = FRONT + 0.035 + 0.018; // plate surface
  shell.add(plates);

  // ---- camera: recessed ring, boss and lens
  const camGroup = new THREE.Group();
  camGroup.position.set(fx(0.165), fy(0.42), PZ);
  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.15, 0.018, 12, 48)), blackPlate);
  const boss = new THREE.Mesh(track(new THREE.CylinderGeometry(0.115, 0.125, 0.05, 40)), black);
  boss.rotation.x = Math.PI / 2; boss.position.z = 0.005;
  const barrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.08, 0.07, 40)), steel);
  barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.035;
  const lensMat = track(new THREE.MeshPhysicalMaterial({ color: 0x14080a, roughness: 0.05, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, emissive: 0x2fbf7f, emissiveIntensity: 0 }));
  const lens = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), lensMat);
  lens.rotation.x = Math.PI / 2; lens.position.z = 0.068;
  const lensOrigin = new THREE.Object3D(); lensOrigin.position.z = 0.1;
  camGroup.add(ring, boss, barrel, lens, lensOrigin);
  shell.add(camGroup);

  // ---- OLED display
  const disp = makeDisplayCanvas();
  track(disp.tex);
  const dW = 0.28 * W, dH = 0.35 * H;
  const bezel = new THREE.Mesh(track(new THREE.BoxGeometry(dW + 0.04, dH + 0.04, 0.02)), track(new THREE.MeshStandardMaterial({ color: 0x0d2a4a, roughness: 0.4, emissive: 0x0a3a7a, emissiveIntensity: 0.35 })));
  bezel.position.set(fx(0.75), fy(0.505), PZ - 0.004);
  const screenMat = track(new THREE.MeshBasicMaterial({ map: disp.tex, toneMapped: false }));
  const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(dW, dH)), screenMat);
  screen.position.set(fx(0.75), fy(0.505), PZ + 0.008);
  shell.add(bezel, screen);

  // ---- screws (button head with hex socket) and the empty screw hole
  const screwGeo = track(new THREE.SphereGeometry(0.06, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.6));
  const hexGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6));
  const fixings = new THREE.Group(); // screws and the empty hole: hidden once the case opens
  shell.add(fixings);
  for (const [u, v] of [[0.068, 0.15], [0.925, 0.895]] as const) {
    const s = new THREE.Mesh(screwGeo, steel);
    s.rotation.x = Math.PI / 2; s.position.set(fx(u), fy(v), PZ - 0.01);
    const hex = new THREE.Mesh(hexGeo, darkHole);
    hex.rotation.x = Math.PI / 2; hex.position.set(fx(u), fy(v), PZ + 0.025);
    fixings.add(s, hex);
  }
  const hole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 24)), darkHole);
  hole.rotation.x = Math.PI / 2; hole.position.set(fx(0.94), fy(0.19), PZ - 0.003);
  fixings.add(hole);

  // ---- two IR LEDs at the bottom edge, tilted slightly down
  const irMat = track(new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.08, metalness: 0, transmission: 0, transparent: true, opacity: 0.85, clearcoat: 1, emissive: 0xff3b6b, emissiveIntensity: 0 }));
  const irGroup = new THREE.Group();
  const irOrigin = new THREE.Object3D();
  for (const u of [0.69, 0.795]) {
    const led = new THREE.Group();
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 20)), irMat);
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), irMat);
    dome.position.y = 0.025;
    led.add(stem, dome);
    led.rotation.x = Math.PI / 2 - 0.35;
    led.position.set(fx(u), fy(0.93), PZ + 0.02);
    irGroup.add(led);
  }
  irOrigin.position.set(fx(0.742), fy(0.93), PZ + 0.08);
  irGroup.add(irOrigin);
  shell.add(irGroup);

  // ---- DHT11 on top, near the front left
  const dhtMat = track(new THREE.MeshStandardMaterial({ map: track(dhtTexture()), roughness: 0.55, emissive: 0x3b9de6, emissiveIntensity: 0 }));
  const dht = new THREE.Mesh(track(new THREE.BoxGeometry(0.31, 0.055, 0.17)), dhtMat);
  dht.position.set(fx(0.262), H / 2 + 0.02, FRONT - 0.14);
  shell.add(dht);

  // ---- USB power cable from the bottom
  const cx = fx(0.31);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(cx, -H / 2 + 0.05, 0.25),
    new THREE.Vector3(cx, -H / 2 - 0.25, 0.3),
    new THREE.Vector3(cx - 0.05, -H / 2 - 0.9, 0.32),
    new THREE.Vector3(cx - 0.25, -H / 2 - 2.0, 0.2),
    new THREE.Vector3(cx - 0.5, -H / 2 - 3.2, 0.0),
  ]);
  const cable = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 64, 0.03, 10)), track(new THREE.MeshStandardMaterial({ color: 0xece6dc, roughness: 0.6 })));
  const plug = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.14, 0.07)), track(new THREE.MeshStandardMaterial({ color: 0xece6dc, roughness: 0.5 })));
  plug.position.set(cx, -H / 2 - 0.06, 0.25);
  const cableGroup = new THREE.Group();
  cableGroup.add(cable, plug);
  group.add(cableGroup);

  // ================= internals: real part models, attached once loaded =================
  const anchors: Record<string, THREE.Object3D> = {};
  const anchor = (name: string, parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const a = new THREE.Object3D(); a.position.set(x, y, z); parent.add(a); anchors[name] = a;
  };
  const MM = 0.018; // scene units per millimetre
  const pi = new THREE.Group(), cam = new THREE.Group(), oled = new THREE.Group(), ir = new THREE.Group();
  for (const part of [pi, cam, oled, ir]) { part.scale.setScalar(MM); internals.add(part); }
  cam.add(buildCamera());
  anchor('Raspberry Pi Zero 2 W', pi, 0, 24);
  anchor('Wide-angle camera', cam, 0, 17);
  anchor('OLED display', oled, 0, 23);
  anchor('BC547 + 2 IR LEDs', ir, 0, 14);
  anchor('DHT11 temp. + humidity', dht, 0, 0.12);

  // resting (closed) and exploded positions for internals
  const internalsLayout: [THREE.Object3D, THREE.Vector3, THREE.Vector3][] = [
    [pi, new THREE.Vector3(0.1, 0, -0.05), new THREE.Vector3(0.0, 0.08, -0.55)],
    [cam, new THREE.Vector3(fx(0.165), fy(0.42), FRONT - 0.12), new THREE.Vector3(-0.75, -0.9, 0.6)],
    [oled, new THREE.Vector3(fx(0.75), fy(0.505), FRONT - 0.06), new THREE.Vector3(1.4, 0.3, 0.65)],
    [ir, new THREE.Vector3(fx(0.742), fy(0.85), FRONT - 0.1), new THREE.Vector3(0.95, -0.85, 0.6)],
  ];
  const internalMats = new Set<THREE.Material>();
  const collectMats = () => internals.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (!m) return;
    for (const mm of Array.isArray(m) ? m : [m]) { mm.transparent = true; internalMats.add(mm); }
  });
  collectMats();

  let dhtReal: THREE.MeshStandardMaterial | null = null;
  function attachParts(parts: Parts) {
    // Pi, centred on its group
    const board = buildPiZero2W(parts);
    board.position.set(-32.5, -15, 0);
    pi.add(board);
    // OLED module, centred, with the live display drawn on its glass
    const om = parts.oled.clone(true);
    const holder = new THREE.Group(); holder.add(om); holder.updateMatrixWorld(true);
    const all = new THREE.Box3().setFromObject(holder);
    const glass = new THREE.Box3();
    holder.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.MeshStandardMaterial).color.getHex() === 0x1a1b1d) glass.expandByObject(m);
    });
    const ctr = all.getCenter(new THREE.Vector3());
    om.position.set(-ctr.x, -ctr.y, 0);
    if (!glass.isEmpty()) {
      const gs = glass.getSize(new THREE.Vector3()), gc = glass.getCenter(new THREE.Vector3());
      const face = new THREE.Mesh(new THREE.PlaneGeometry(gs.x * 0.92, gs.y * 0.8), screenMat);
      face.position.set(gc.x - ctr.x, gc.y - ctr.y, glass.max.z + 0.05);
      oled.add(face);
    }
    oled.add(om);
    // IR driver board, centred
    const irb = buildIrBoard(parts, irMat);
    irb.position.set(-15, -7, 0);
    ir.add(irb);
    // real DHT11 replaces the stand-in on top of the case
    const d = place(parts, 'dht11', 0, 0, 0, Math.PI / 2);
    d.scale.setScalar(MM);
    d.position.set(0, 0.0, -0.13);
    dht.add(d);
    dhtMat.visible = false;
    d.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m && m.userData.blue) dhtReal = m; });
    collectMats();
  }

  internals.visible = false;

  const lerpV = new THREE.Vector3();

  return {
    group,
    anchors,
    irOrigin,
    lensOrigin,
    attachParts,
    setDisplay: (lines) => disp.draw(lines),
    setExplode(t) {
      const e = THREE.MathUtils.smoothstep(t, 0, 1);
      plates.position.z = e * 1.1;
      camGroup.position.z = PZ + e * 1.1;
      screen.position.z = PZ + 0.008 + e * 1.1;
      bezel.position.z = PZ - 0.004 + e * 1.1;
      irGroup.position.z = e * 1.1;
      dht.position.y = H / 2 + 0.02 + e * 0.75;
      const shellOpacity = 1 - THREE.MathUtils.smoothstep(t, 0.15, 0.7) * 0.92;
      black.opacity = shellOpacity; blackPlate.opacity = 1 - THREE.MathUtils.smoothstep(t, 0.15, 0.6);
      black.depthWrite = blackPlate.depthWrite = shellOpacity > 0.95;
      wireMat.opacity = THREE.MathUtils.smoothstep(t, 0.1, 0.6) * 0.55;
      body.visible = shellOpacity > 0.04;
      cableGroup.visible = e < 0.5;
      // the OLED, lens and IR LEDs belong to the modules inside; hide their shell copies
      const solo = t < 0.3;
      screen.visible = bezel.visible = barrel.visible = lens.visible = irGroup.visible = solo;
      fixings.visible = t < 0.15;
      camGroup.visible = t < 0.4;
      internals.visible = t > 0.05;
      const io = THREE.MathUtils.smoothstep(t, 0.05, 0.4);
      for (const m of internalMats) { m.opacity = io; m.depthWrite = io > 0.95; }
      for (const [obj, rest, out] of internalsLayout) obj.position.copy(lerpV.copy(rest).lerp(out, e));
      ir.scale.setScalar(MM * (1 + e * 0.5)); // the IR board is small: enlarge it as it comes out
    },
    setIr(t) { irMat.emissiveIntensity = t * 2.2; },
    setHighlight(part, t) {
      lensMat.emissiveIntensity = part === 'camera' ? t * 0.9 : 0;
      dhtMat.emissiveIntensity = part === 'dht' ? t * 0.8 : 0;
      if (dhtReal) { dhtReal.emissive.setHex(0x3b9de6); dhtReal.emissiveIntensity = part === 'dht' ? t * 0.7 : 0; }
    },
    dispose() { disposables.forEach((d) => d.dispose()); },
  };
}

// Shared renderer setup for both scenes.
export function makeStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0.15, 7);

  // daylight studio for a pale page: bright sky, soft key, neutral rim to lift the black case
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d3cb, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xe6f2ea, 2.2); rim.position.set(-4, 3, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.6); fill.position.set(-3, -2, 4); scene.add(fill);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  return { renderer, scene, camera, resize, dispose: () => { ro.disconnect(); renderer.dispose(); } };
}

// The OLED states shown on the site. "HC 1 / T 31C / RH 56% / AC COOL 25C /
// AUTO TGT 25.0C" is what the device displayed in the team's photo. The empty
// state uses the device's own "ROOM EMPTY: AC OFF" wording from the live view.
export const DISPLAY = {
  empty: ['HC 0', 'ROOM EMPTY', 'AC OFF', ''],
  photo: ['HC 1   T 31C', 'RH 56%', 'AC COOL 25C', 'AUTO TGT 25.0C'],
  count: (n: number) => [`HC ${n}`, n === 0 ? 'ROOM EMPTY' : 'COUNTING', n === 0 ? 'AC OFF' : 'AC COOL', 'AUTO'],
};
