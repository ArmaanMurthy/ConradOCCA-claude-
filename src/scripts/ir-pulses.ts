// Expanding rings that travel out from the IR LEDs: the command going to the AC.
import * as THREE from 'three';

type Pulse = { mesh: THREE.Mesh; dir: THREE.Vector3; born: number; speed: number; life: number };

export class IrPulses {
  private pulses: Pulse[] = [];
  private geo = new THREE.TorusGeometry(0.07, 0.008, 8, 40);
  private origin = new THREE.Vector3();
  constructor(private scene: THREE.Scene) {}

  /** Fire a burst of three rings from `from` along `dir` (world space). */
  emit(from: THREE.Object3D, dir: THREE.Vector3, opts: { speed?: number; life?: number } = {}) {
    // a pulse starts hidden until its born time, so no ring sits on the LED
    from.getWorldPosition(this.origin);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xd9364f, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.position.copy(this.origin);
      mesh.userData.origin = this.origin.clone();
      mesh.lookAt(this.origin.clone().add(dir));
      this.scene.add(mesh);
      this.pulses.push({ mesh, dir: dir.clone(), born: performance.now() + i * 150, speed: opts.speed ?? 2.4, life: opts.life ?? 1000 });
    }
  }

  private originOf(p: Pulse) { return p.mesh.userData.origin as THREE.Vector3; }

  /** speed is in units per second, life in ms */
  update() {
    const now = performance.now();
    for (const p of this.pulses) {
      const m = p.mesh.material as THREE.MeshBasicMaterial;
      const age = now - p.born;
      if (age < 0) continue;
      const k = age / p.life;
      p.mesh.position.copy(this.originOf(p)).addScaledVector(p.dir, (p.speed * age) / 1000);
      p.mesh.scale.setScalar(1 + k * 3);
      m.opacity = Math.sin(Math.min(k, 1) * Math.PI) * 0.9;
    }
    this.pulses = this.pulses.filter((p) => {
      if (now - p.born > p.life) { this.scene.remove(p.mesh); (p.mesh.material as THREE.Material).dispose(); return false; }
      return true;
    });
  }
}
