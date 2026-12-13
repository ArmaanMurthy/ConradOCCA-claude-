// "How it works" tour: a pinned stage that plays as the reader scrolls.
// Stage 0 meet it, 1 count, 2 decide, 3 send, 4 inside.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildOcca, makeStage, DISPLAY } from './occa-model';
import { IrPulses } from './ir-pulses';
import { loadParts } from './parts';

const BASE = import.meta.env.BASE_URL;
const PARTS_URL = BASE === '/' ? 'models/parts.glb' : BASE.replace(/\/?$/, '/') + 'models/parts.glb';

const ease = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);
const clamp01 = (x: number) => THREE.MathUtils.clamp(x, 0, 1);
const seg = (s: number, a: number, b: number) => clamp01((s - a) / (b - a));

function person(mat: THREE.Material, frameMat: THREE.LineBasicMaterial) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.38, 6, 16), mat);
  body.position.y = 0.35;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), mat);
  head.position.y = 0.82;
  // face-detection box, like the live view
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.36, 0.36)), frameMat);
  box.position.set(0, 0.82, 0.16);
  g.add(body, head, box);
  return g;
}

function acUnit() {
  const g = new THREE.Group();
  // a wall split unit: rounded shell, front panel seam, dark air outlet and a flap
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf6f7f5, roughness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.4, transparent: true });
  const shell = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.72, 0.55, 6, 0.12), white);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.006, 0.01), new THREE.MeshBasicMaterial({ color: 0xc4ccc6, transparent: true }));
  seam.position.set(0, -0.12, 0.277);
  const outlet = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.1, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a2f2c, roughness: 0.9, transparent: true }));
  outlet.position.set(0, -0.31, 0.12);
  const flap = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.04, 0.24, 2, 0.015), new THREE.MeshStandardMaterial({ color: 0xe3e8e4, roughness: 0.45, transparent: true }));
  flap.geometry.translate(0, 0, 0.12);
  flap.position.set(0, -0.36, 0.16);
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  screen.position.set(-0.85, 0.12, 0.28);
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.4, 0.72, 0.55)), new THREE.LineBasicMaterial({ color: 0x11231a, transparent: true, opacity: 0.35 }));
  outline.visible = false;
  g.add(shell, seam, outlet, flap, screen, outline);
  const draw = (txt: string) => {
    const x = c.getContext('2d')!;
    x.clearRect(0, 0, 128, 64);
    x.fillStyle = '#0e7a4f'; x.font = '700 40px Archivo, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(txt, 64, 34); tex.needsUpdate = true;
  };
  draw('');
  const mats = [white, seam.material, outlet.material, flap.material, screen.material] as (THREE.Material & { opacity: number })[];
  return { g, flap, draw, mats, outlineMat: outline.material as THREE.LineBasicMaterial };
}

export function mountTour(root: HTMLElement, canvas: HTMLCanvasElement, labelsEl: HTMLElement, steps: HTMLElement[], reduced: boolean) {
  const { renderer, scene, camera } = makeStage(canvas);
  const occa = buildOcca();
  const rig = new THREE.Group();
  rig.add(occa.group);
  scene.add(rig);
  const pulses = new IrPulses(scene);
  // a preview host that can't serve .glb embeds the file as base64 in OCCA_PARTS_B64
  const b64 = (window as unknown as { OCCA_PARTS_B64?: string }).OCCA_PARTS_B64;
  const src = b64 ? Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer : PARTS_URL;
  loadParts(src).then((p) => occa.attachParts(p)).catch((e) => console.warn('Part models unavailable', e));

  // view cone from the lens, in the model's own space so it turns with it
  const coneMat = new THREE.MeshBasicMaterial({ color: 0x0e7a4f, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const coneGeo = new THREE.ConeGeometry(1.15, 2.7, 48, 1, true);
  coneGeo.translate(0, -1.35, 0);
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.rotation.x = -Math.PI / 2;
  const coneRig = new THREE.Group();
  coneRig.add(cone);
  scene.add(coneRig);
  const centroid = new THREE.Vector3();

  // three people in the room, in front of the camera
  const pMat = new THREE.MeshStandardMaterial({ color: 0x9aa79f, roughness: 0.8, transparent: true, opacity: 0 });
  const frameMat = new THREE.LineBasicMaterial({ color: 0x0e7a4f, transparent: true, opacity: 0 });
  const people = [0, 1, 2].map(() => {
    const p = person(pMat.clone(), frameMat.clone());
    p.scale.setScalar(0.001);
    p.userData.s = 0.62;
    scene.add(p);
    return p;
  });

  const ac = acUnit();
  ac.g.position.set(-1.0, 1.5, -1.5);
  ac.g.rotation.y = 0.35;
  ac.g.scale.setScalar(0.62);
  scene.add(ac.g);
  const acTarget = new THREE.Vector3();

  // labels for the exploded view
  const labelEls = Object.keys(occa.anchors).map((name) => {
    const el = document.createElement('span');
    el.className = 'tour-label';
    el.textContent = name;
    labelsEl.appendChild(el);
    return { el, obj: occa.anchors[name] };
  });
  const v = new THREE.Vector3();

  let lastPulse = 0, lastCount = -1, lastDisplay = '';
  const setDisplay = (key: string, lines: string[]) => { if (key !== lastDisplay) { occa.setDisplay(lines); lastDisplay = key; } };


  let raf = 0;
  let sSmooth = 0;
  function frame() {
    const r = root.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = clamp01(-r.top / Math.max(1, r.height - vh));
    const sTarget = p * 5;
    sSmooth += (sTarget - sSmooth) * (reduced ? 1 : 0.12);
    const s = sSmooth;

    // active step text
    const active = Math.min(steps.length - 1, Math.floor(sTarget + 0.15));
    steps.forEach((el, i) => el.classList.toggle('is-active', i === active));

    // framing: pull back on narrow screens
    const aspect = camera.aspect;
    camera.position.z = aspect < 0.9 ? 9.5 : aspect < 1.3 ? 8.5 : 7.2;

    // pose per stage, blended
    const poses = [
      { y: -0.85, x: 0.12 },  // meet
      { y: 0.75, x: 0.05 },   // count: lens towards the room on the right
      { y: -0.15, x: 0.5 },   // decide: tilt to show the DHT11 on top
      { y: 0.85, x: -0.2 },   // send: turn right, towards the AC; the IR LEDs are on that side
      { y: -0.35, x: 0.2 },   // inside
    ];
    // hold each pose for the first part of its step, then turn to the next
    const i0 = Math.min(4, Math.floor(s)), i1 = Math.min(4, i0 + 1), f = ease(clamp01((s - i0 - 0.35) / 0.65));
    rig.rotation.y = THREE.MathUtils.lerp(poses[i0].y, poses[i1].y, f) + (s < 1 ? (1 - s) * 0 : 0);
    rig.rotation.x = THREE.MathUtils.lerp(poses[i0].x, poses[i1].x, f);
    const countShift = Math.sin(clamp01((s - 0.7) / 1.6) * Math.PI);
    const sendShift = seg(s, 2.5, 3.0) * (1 - seg(s, 3.75, 4.2));
    rig.position.x = aspect > 1.3 ? 0.9 - countShift * 0.5 - sendShift * 0.55 : (aspect < 0.9 ? countShift * 0.15 - seg(s, 3.95, 4.7) * 0.12 : -countShift * 0.6 - sendShift * 0.35);
    rig.position.y = aspect < 0.9 ? 1.05 - sendShift * 0.7 - seg(s, 3.95, 4.7) * 0.5 : 0;
    rig.scale.setScalar(aspect < 0.9 ? 0.84 - sendShift * 0.12 - seg(s, 3.95, 4.7) * 0.18 : 1);

    // where things go depends on how much room the screen gives
    const narrow = aspect < 0.9;
    const hw = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * aspect;
    people.forEach((pp, k) => {
      if (narrow) pp.position.set(hw * 0.75 - k * 0.6, rig.position.y - 1.55, 0.6 - (k % 2) * 0.4);
      else pp.position.set(Math.min(2.7, hw * 0.92) - k * 0.62, -0.75, -0.7 - (k % 2) * 0.6);
      pp.lookAt(occa.lensOrigin.getWorldPosition(v).setY(pp.position.y));
    });
    // the AC is across the room: in front of the device and up to the left, facing it
    // on the side the device turns to, so the rings never cross its face
    if (narrow) ac.g.position.set(0.45, rig.position.y + 1.05, 1.2);
    else ac.g.position.set(1.75, 0.95, 0.7);
    ac.g.scale.setScalar(narrow ? 0.4 : 0.5);
    ac.g.rotation.set(0.15, -0.55, 0); // front towards the device and the reader
    // the view cone runs from the lens to the middle of the group
    occa.lensOrigin.getWorldPosition(coneRig.position);
    centroid.set(0, 0, 0);
    people.forEach((pp) => centroid.add(pp.position));
    centroid.multiplyScalar(1 / 3).y += 0.25;
    coneRig.lookAt(centroid);
    cone.scale.setScalar(coneRig.position.distanceTo(centroid) / 2.7);

    // 1: counting
    const count = seg(s, 0.8, 2.15);
    coneMat.opacity = Math.sin(clamp01((s - 0.7) / 1.6) * Math.PI) * 0.07;
    occa.setHighlight(s < 2.2 ? 'camera' : s < 3 ? 'dht' : 'none', s < 2.2 ? seg(s, 0.8, 1.2) * (1 - seg(s, 1.9, 2.2)) : seg(s, 2.0, 2.4) * (1 - seg(s, 2.8, 3.0)));
    let n = 0;
    people.forEach((pp, k) => {
      const a = seg(count, 0.15 + k * 0.22, 0.3 + k * 0.22) * (1 - seg(s, 2.1, 2.5));
      pp.scale.setScalar(Math.max(0.001, a * pp.userData.s));
      pp.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material & { opacity: number } | undefined; if (m && 'opacity' in m) m.opacity = a; });
      if (a > 0.6) n++;
    });

    // display: empty -> counting -> the photographed state -> sending
    if (s < 0.95) setDisplay('empty', DISPLAY.empty);
    else if (s < 2.0) setDisplay('count' + n, DISPLAY.count(n));
    else setDisplay('photo', DISPLAY.photo);
    if (n !== lastCount) lastCount = n;

    // 3: send to the AC
    const send = seg(s, 2.7, 3.2) * (1 - seg(s, 3.9, 4.3));
    ac.mats.forEach((m) => (m.opacity = send));
    ac.outlineMat.opacity = send * 0.35;
    ac.g.visible = send > 0.01;
    ac.flap.rotation.x = -seg(s, 3.1, 3.7) * 0.9;
    ac.draw(s > 3.2 ? '25°' : '');
    const now = performance.now();
    let ir = 0;
    if (send > 0.5 && s > 2.95 && s < 3.8) {
      ir = 0.6 + Math.sin(now / 90) * 0.4;
      if (now - lastPulse > 650 && !reduced) {
        // aim at the AC's receiver, near its display
        acTarget.set(-0.85, 0.0, 0.3);
        ac.g.localToWorld(acTarget);
        pulses.emit(occa.irOrigin, { to: acTarget, life: 1000 });
        lastPulse = now;
      }
    }
    occa.setIr(ir);

    // 4: inside
    const ex = seg(s, 3.95, 4.7);
    occa.setExplode(ex);
    const showLabels = ex > 0.85;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    // place labels over their parts, then push apart any that overlap
    const placed = labelEls.map(({ el, obj }) => {
      obj.getWorldPosition(v).project(camera);
      const w = el.offsetWidth, h = el.offsetHeight;
      const x = THREE.MathUtils.clamp(((v.x + 1) / 2) * cw, w / 2 + 6, cw - w / 2 - 6);
      return { el, x, y: ((1 - v.y) / 2) * ch, w, h };
    }).sort((a, b) => a.y - b.y);
    placed.forEach((a, i) => {
      for (let j = 0; j < i; j++) {
        const b = placed[j];
        if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && a.y - b.y < a.h + 4) a.y = b.y + a.h + 4;
      }
      a.el.style.transform = `translate(${a.x}px, ${a.y}px) translate(-50%, -100%)`;
      a.el.classList.toggle('on', showLabels);
    });

    pulses.update();
    renderer.render(scene, camera);
    canvas.dataset.s = s.toFixed(2);
  }
  // render only while the section is on screen; re-check on every scroll
  let running = false;
  const inView = () => { const b = root.getBoundingClientRect(); return b.bottom > -100 && b.top < window.innerHeight + 100; };
  function loop() {
    if (running) return;
    running = true;
    const step = () => {
      if (!inView()) { running = false; return; }
      frame();
      raf = requestAnimationFrame(step);
    };
    step();
  }
  window.addEventListener('scroll', loop, { passive: true });
  window.addEventListener('resize', loop, { passive: true });
  frame();
  loop();
}
