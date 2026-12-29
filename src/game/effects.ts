import { Kit } from './core';

// ===== systems/damage =====
export class Effects {
  kit: Kit; root: any; smoke: any; tracers: any; sparks: any; dummy: any; color: any;
  smokePool: { x: number; y: number; z: number; life: number; max: number; vx: number; vz: number; size: number }[];
  tracerPool: { start: any; end: any; life: number; color: string; fresh: boolean }[];
  sparkPool: { x: number; y: number; z: number; life: number; color: string; fresh: boolean }[];
  si = 0; ti = 0; di = 0;
  constructor(kit: Kit, scene: any) {
    this.kit = kit; const T = kit.T; this.root = new T.Group(); scene.add(this.root); this.dummy = new T.Object3D(); this.color = new T.Color();
    this.smoke = new T.InstancedMesh(kit.geo('sphere'), kit.mc('#757a70', { transparent: true, opacity: .35, depthWrite: false }), 30);
    this.tracers = new T.InstancedMesh(kit.geo('box'), new T.MeshBasicMaterial({ color: '#ffffff' }), 20);
    this.sparks = new T.InstancedMesh(kit.geo('sphere'), new T.MeshBasicMaterial({ color: '#ffffff' }), 10);
    for (const mesh of [this.smoke, this.tracers, this.sparks]) { mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false; this.root.add(mesh); }
    this.smokePool = Array.from({ length: 30 }, () => ({ x: 0, y: 0, z: 0, life: 0, max: 1, vx: 0, vz: 0, size: 1 }));
    this.tracerPool = Array.from({ length: 20 }, () => ({ start: new T.Vector3(), end: new T.Vector3(), life: 0, color: '#ffe5a5', fresh: false }));
    this.sparkPool = Array.from({ length: 10 }, () => ({ x: 0, y: 0, z: 0, life: 0, color: '#e4cf9b', fresh: false }));
    this.update(0);
  }
  puff(x: number, y: number, z: number, thick = false) {
    const p = this.smokePool[this.si++ % 30]; p.x = x; p.y = y; p.z = z; p.life = thick ? 2 : 1.5; p.max = p.life; p.size = thick ? .5 : .27; p.vx = (Math.random() - .5) * .3; p.vz = (Math.random() - .5) * .3;
  }
  trace(start: any, end: any, color = '#ffe0a1') { const p = this.tracerPool[this.ti++ % 20]; p.start.copy(start); p.end.copy(end); p.life = .075; p.color = color; p.fresh = true; }
  dust(point: any, color = '#f3d095') { const p = this.sparkPool[this.di++ % 10]; p.x = point.x; p.y = point.y; p.z = point.z; p.life = .23; p.color = color; p.fresh = true; }
  update(dt: number) {
    const d = this.dummy;
    this.smokePool.forEach((p, i) => {
      p.life = Math.max(0, p.life - dt); p.y += dt * .8; p.x += dt * p.vx; p.z += dt * p.vz;
      d.position.set(p.x, p.y, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.life > 0 ? p.size * (2.4 - p.life / p.max) : 0); d.updateMatrix(); this.smoke.setMatrixAt(i, d.matrix);
    });
    this.tracerPool.forEach((p, i) => {
      if (!p.fresh) p.life = Math.max(0, p.life - dt); d.position.copy(p.start).lerp(p.end, .5); d.lookAt(p.end); d.scale.set(.025, .025, p.life > 0 ? p.start.distanceTo(p.end) : 0); d.updateMatrix(); this.tracers.setMatrixAt(i, d.matrix); this.tracers.setColorAt(i, this.color.set(p.color));
    });
    this.sparkPool.forEach((p, i) => {
      if (!p.fresh) p.life = Math.max(0, p.life - dt); d.position.set(p.x, p.y, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.life > 0 ? .09 + p.life * .3 : 0); d.updateMatrix(); this.sparks.setMatrixAt(i, d.matrix); this.sparks.setColorAt(i, this.color.set(p.color));
    });
    for (const mesh of [this.smoke, this.tracers, this.sparks]) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  }
  // Short effects must appear for at least one frame, even after a slow frame.
  markRendered() { this.tracerPool.forEach(p => { p.fresh = false; }); this.sparkPool.forEach(p => { p.fresh = false; }); }
  dispose() { this.root.parent?.remove(this.root); [this.smoke, this.tracers, this.sparks].forEach(m => m.dispose?.()); this.tracers.material.dispose(); this.sparks.material.dispose(); }
}