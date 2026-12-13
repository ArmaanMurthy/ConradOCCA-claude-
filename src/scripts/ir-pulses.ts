// Rings that travel out from the IR LEDs: the command going to the AC.
// Each ring leaves along the LEDs' own beam (the +z axis of the `from` object),
// so it always starts out in front of the device. With a target, the path bends
// from that beam towards the target, so a ring never crosses the case.
import * as THREE from 'three';

type Pulse = { mesh: THREE.Mesh; path: THREE.Curve<THREE.Vector3>; born: number; life: number };

const tmp = new THREE.Vector3();

export class IrPulses {
  private pulses: Pulse[] = [];
  private geo = new THREE.TorusGeometry(0.07, 0.008, 8, 48);
  constructor(private scene: THREE.Scene) {}

  /** Fire three rings from `from`. With `to` they curve onto it; without, they go `reach` units along the beam. */
  emit(from: THREE.Object3D, opts: { to?: THREE.Vector3; reach?: number; life?: number } = {}) {
    const start = from.getWorldPosition(new THREE.Vector3());
    const beam = new THREE.Vector3(0, 0, 1).applyQuaternion(from.getWorldQuaternion(new THREE.Quaternion())).normalize();
    let path: THREE.Curve<THREE.Vector3>;
    if (opts.to) {
      const d = start.distanceTo(opts.to);
      const ctrl = start.clone().addScaledVector(beam, d * 0.6);
      path = new THREE.QuadraticBezierCurve3(start, ctrl, opts.to.clone());
    } else {
      path = new THREE.LineCurve3(start, start.clone().addScaledVector(beam, opts.reach ?? 2.2));
    }
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xd9364f, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.visible = false; // hidden until its born time, so no ring sits on the LED
      this.scene.add(mesh);
      this.pulses.push({ mesh, path, born: performance.now() + i * 150, life: opts.life ?? 1000 });
    }
  }

  update() {
    const now = performance.now();
    for (const p of this.pulses) {
      const age = now - p.born;
      if (age < 0) continue;
      const k = Math.min(age / p.life, 1);
      const m = p.mesh.material as THREE.MeshBasicMaterial;
      p.path.getPoint(k, p.mesh.position);
      p.path.getTangent(Math.min(k, 0.999), tmp);
      p.mesh.lookAt(tmp.add(p.mesh.position));
      p.mesh.scale.setScalar(1 + k * 1.6);
      p.mesh.visible = true;
      m.opacity = Math.sin(k * Math.PI) * 0.9;
    }
    this.pulses = this.pulses.filter((p) => {
      if (now - p.born > p.life) { this.scene.remove(p.mesh); (p.mesh.material as THREE.Material).dispose(); return false; }
      return true;
    });
  }
}
