import { Kit } from './core';
import { seeded } from './data';

type SmokeParticle = { x: number; y: number; z: number; life: number; max: number; vx: number; vy: number; vz: number; size: number };
type TracerParticle = { start: any; end: any; life: number; color: string; fresh: boolean };
type SparkParticle = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; color: string; fresh: boolean };

// ===== systems/damage =====
export class Effects {
  kit: Kit; root: any; smoke: any; tracers: any; sparks: any; dummy: any; color: any;
  smokePool: SmokeParticle[];
  tracerPool: TracerParticle[];
  sparkPool: SparkParticle[];
  si = 0; ti = 0; di = 0; rng: () => number;
  constructor(kit: Kit, scene: any) {
    this.kit = kit; this.rng = seeded(0x51f15e); const T = kit.T; this.root = new T.Group(); this.root.name = 'procedural-particle-systems'; scene.add(this.root); this.dummy = new T.Object3D(); this.color = new T.Color();
    this.smoke = new T.InstancedMesh(kit.geo('sphere'), kit.mc('#757a70', { transparent: true, opacity: .35, depthWrite: false }), 30);
    this.tracers = new T.InstancedMesh(kit.geo('box'), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false }), 20);
    this.sparks = new T.InstancedMesh(kit.geo('sphere'), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false }), 10);
    for (const mesh of [this.smoke, this.tracers, this.sparks]) { mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false; this.root.add(mesh); }
    this.smoke.renderOrder = 1; this.tracers.renderOrder = 2; this.sparks.renderOrder = 3;
    this.smokePool = Array.from({ length: 30 }, () => ({ x: 0, y: 0, z: 0, life: 0, max: 1, vx: 0, vy: .8, vz: 0, size: 1 }));
    this.tracerPool = Array.from({ length: 20 }, () => ({ start: new T.Vector3(), end: new T.Vector3(), life: 0, color: '#ffe5a5', fresh: false }));
    this.sparkPool = Array.from({ length: 10 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, color: '#e4cf9b', fresh: false }));
    this.update(0);
  }
  puff(x: number, y: number, z: number, thick = false) {
    const p = this.smokePool[this.si++ % this.smokePool.length];
    p.x = x; p.y = y; p.z = z; p.life = thick ? 2 : 1.5; p.max = p.life; p.size = thick ? .5 : .27;
    p.vx = (Math.random() - .5) * .3; p.vy = .8; p.vz = (Math.random() - .5) * .3;
  }
  trace(start: any, end: any, color = '#ffe0a1') {
    const p = this.tracerPool[this.ti++ % this.tracerPool.length]; p.start.copy(start); p.end.copy(end); p.life = .075; p.color = color; p.fresh = true;
  }
  dust(point: any, color = '#f3d095') {
    // A small burst uses the same fixed pool; no per-shot allocation or unbounded arrays.
    for (let n = 0; n < 3; n++) {
      const p = this.sparkPool[this.di++ % this.sparkPool.length], angle = this.rng() * Math.PI * 2, speed = .45 + this.rng() * 1.1;
      p.x = point.x; p.y = point.y; p.z = point.z; p.vx = Math.cos(angle) * speed; p.vz = Math.sin(angle) * speed; p.vy = 1.1 + this.rng() * 1.5;
      p.life = .18 + this.rng() * .14; p.max = p.life; p.color = color; p.fresh = true;
    }
  }
  update(dt: number) {
    const d = this.dummy;
    this.smokePool.forEach((p, i) => {
      if (p.life > 0) {
        p.life = Math.max(0, p.life - dt); p.y += dt * p.vy; p.x += dt * p.vx; p.z += dt * p.vz;
        p.vx *= Math.exp(-dt * .7); p.vz *= Math.exp(-dt * .7);
      }
      const age = 1 - p.life / p.max, fade = Math.min(1, p.life / .35);
      d.position.set(p.x, p.y, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.life > 0 ? p.size * (.65 + age * 1.65) * fade : 0); d.updateMatrix(); this.smoke.setMatrixAt(i, d.matrix);
    });
    this.tracerPool.forEach((p, i) => {
      if (!p.fresh) p.life = Math.max(0, p.life - dt);
      d.position.copy(p.start).lerp(p.end, .5); d.lookAt(p.end); d.scale.set(.018, .018, p.life > 0 ? p.start.distanceTo(p.end) : 0); d.updateMatrix(); this.tracers.setMatrixAt(i, d.matrix); this.tracers.setColorAt(i, this.color.set(p.color));
    });
    this.sparkPool.forEach((p, i) => {
      if (!p.fresh) {
        p.life = Math.max(0, p.life - dt); p.vy -= 9.8 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vx *= Math.exp(-dt * 1.8); p.vz *= Math.exp(-dt * 1.8);
      }
      const ratio = p.life / p.max;
      d.position.set(p.x, p.y, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.life > 0 ? .035 + ratio * .075 : 0); d.updateMatrix(); this.sparks.setMatrixAt(i, d.matrix); this.sparks.setColorAt(i, this.color.set(p.color));
    });
    for (const mesh of [this.smoke, this.tracers, this.sparks]) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  }
  // Short effects must appear for at least one frame, even after a slow frame.
  markRendered() { this.tracerPool.forEach(p => { p.fresh = false; }); this.sparkPool.forEach(p => { p.fresh = false; }); }
  dispose() {
    this.root.parent?.remove(this.root);
    [this.smoke, this.tracers, this.sparks].forEach(m => m.dispose?.());
    this.tracers.material.dispose(); this.sparks.material.dispose();
    // Smoke uses Kit's shared material cache and is disposed with the Kit.
  }
}
