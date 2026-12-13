// Hero: the model floats over the wordmark, turns with the pointer and the scroll,
// and acts out its job on the OLED: room empty, someone walks in, it sends the AC
// a command (IR LEDs flash, pulses leave the device).
import * as THREE from 'three';
import { buildOcca, makeStage, contactShadow, DISPLAY } from './occa-model';
import { IrPulses } from './ir-pulses';

export function mountHero(canvas: HTMLCanvasElement, hero: HTMLElement, reduced: boolean) {
  const { renderer, scene, camera } = makeStage(canvas);
  const occa = buildOcca();
  const rig = new THREE.Group();
  rig.add(occa.group);
  scene.add(rig);
  occa.group.scale.setScalar(0.9);
  const shadow = contactShadow(2.6, 1.0, 0.28);
  shadow.position.y = -0.95;
  scene.add(shadow);
  const pulses = new IrPulses(scene);

  let state = 0; // 0 empty, 1 occupied
  occa.setDisplay(DISPLAY.empty);
  let lastSwitch = performance.now();
  let irGlow = 0;

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });


  const t0 = performance.now();
  let raf = 0;
  function frame() {
    const t = (performance.now() - t0) / 1000;
    const now = performance.now();
    // scroll progress through the hero, 0 at top
    const r = hero.getBoundingClientRect();
    const sp = THREE.MathUtils.clamp(-r.top / Math.max(1, r.height), 0, 1);

    if (!reduced && now - lastSwitch > 3200) {
      state = 1 - state;
      occa.setDisplay(state ? DISPLAY.photo : DISPLAY.empty);
      lastSwitch = now;
      irGlow = 1;
      pulses.emit(occa.irOrigin, { reach: 2.2 });
    }
    irGlow *= 0.93;
    occa.setIr(irGlow);

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const idle = reduced ? 0 : Math.sin(t * 0.6) * 0.22;
    rig.rotation.y = -0.45 + idle + pointer.x * 0.25 + sp * 1.6;
    rig.rotation.x = 0.12 + pointer.y * 0.12 - sp * 0.3;
    camera.position.z = canvas.clientWidth < 600 ? 5.0 : 6.6;
    rig.position.y = (reduced ? 0 : Math.sin(t * 1.1) * 0.05) + sp * 0.6;
    shadow.position.y = -0.95 + sp * 0.6;
    (shadow.material as THREE.MeshBasicMaterial).opacity = 0.28 - (rig.position.y - sp * 0.6) * 0.8;
    pulses.update();
    renderer.render(scene, camera);
  }
  let running = false;
  const inView = () => { const b = hero.getBoundingClientRect(); return b.bottom > 0 && b.top < window.innerHeight; };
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
  loop();
}
