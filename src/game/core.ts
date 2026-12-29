import type { Block } from './types';

declare global { interface Window { THREE: any; webkitAudioContext: typeof AudioContext; bharat: any; } }
let threePromise: Promise<any> | null = null;
export function loadThree(): Promise<any> {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (!threePromise) threePromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    script.onload = () => resolve(window.THREE);
    script.onerror = () => { threePromise = null; reject(new Error('Could not load the 3D engine. Check your connection and retry.')); };
    document.head.appendChild(script);
  });
  return threePromise;
}

// ===== core/engine =====
export class Kit {
  T: any; materials = new Map<string, any>(); geometries = new Map<string, any>();
  constructor(T: any) { this.T = T; }
  mc(color: string, extra: Record<string, any> = {}) {
    const key = color + JSON.stringify(extra);
    if (!this.materials.has(key)) this.materials.set(key, new this.T.MeshStandardMaterial({ color: new this.T.Color(color).convertSRGBToLinear(), roughness: .87, flatShading: true, ...extra }));
    return this.materials.get(key);
  }
  geo(type: string) {
    if (!this.geometries.has(type)) {
      const T = this.T;
      const g = type === 'cylinder' ? new T.CylinderGeometry(1, 1, 1, 8) : type === 'sphere' ? new T.IcosahedronGeometry(1, 1) : type === 'cone' ? new T.ConeGeometry(1, 1, 6) : type === 'leaf' ? new T.ConeGeometry(.65, 3, 3).rotateX(Math.PI / 2) : new T.BoxGeometry(1, 1, 1);
      this.geometries.set(type, g);
    }
    return this.geometries.get(type);
  }
  mk(parent: any, color: string, x: number, y: number, z: number, w: number, h: number, d: number, type = 'box', extra: Record<string, any> = {}) {
    const m = new this.T.Mesh(this.geo(type), this.mc(color, extra));
    m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  dispose() { this.materials.forEach(m => m.dispose()); this.geometries.forEach(g => g.dispose()); this.materials.clear(); this.geometries.clear(); }
}

export type Instance = { x: number; y: number; z: number; w: number; h: number; d: number; color: string; rx?: number; ry?: number; rz?: number };
export class Batcher {
  kit: Kit; parent: any; batches = new Map<string, Instance[]>(); meshes: any[] = [];
  constructor(kit: Kit, parent: any) { this.kit = kit; this.parent = parent; }
  add(type: string, color: string, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rz = 0, rx = 0) {
    if (!this.batches.has(type)) this.batches.set(type, []);
    this.batches.get(type)!.push({ x, y, z, w, h, d, color, ry, rz, rx });
  }
  build() {
    const T = this.kit.T, dummy = new T.Object3D(), color = new T.Color();
    this.batches.forEach((items, type) => {
      const chunks = new Map<string, Instance[]>();
      items.forEach(o => { const key = type.includes('ground') || type.includes('skyline') ? 'global' : `${Math.floor(o.x / 36)},${Math.floor(o.z / 36)}`; if (!chunks.has(key)) chunks.set(key, []); chunks.get(key)!.push(o); });
      chunks.forEach((chunk, key) => {
        const geometry = this.kit.geo(type.split(':')[0]);
        const mesh = new T.InstancedMesh(geometry, this.kit.mc('#ffffff'), chunk.length);
        chunk.forEach((o, i) => {
          dummy.position.set(o.x, o.y, o.z); dummy.scale.set(o.w, o.h, o.d); dummy.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, color.set(o.color).convertSRGBToLinear());
        });
        mesh.userData.chunk = key === 'global' ? null : key.split(',').map(Number);
        mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.castShadow = !type.includes('ground') && !type.includes('skyline'); mesh.receiveShadow = true; mesh.frustumCulled = false;
        this.parent.add(mesh); this.meshes.push(mesh);
      });
    });
  }
  focus(x: number, z: number) {
    const cx = Math.floor(x / 36), cz = Math.floor(z / 36);
    this.meshes.forEach(m => { const c = m.userData.chunk; m.visible = !c || Math.abs(c[0] - cx) <= 2 && Math.abs(c[1] - cz) <= 2; });
  }
}

// Push a circle out of solid footprints. Overhead arch lintels stay walkable.
export function solve(point: { x: number; z: number }, radius: number, blocks: Block[], height = 1.8): boolean {
  let hit = false;
  for (let pass = 0; pass < 2; pass++) for (const b of blocks) {
    if ((b.minY || 0) > height) continue;
    const left = b.x - b.w / 2, right = b.x + b.w / 2, top = b.z - b.d / 2, bottom = b.z + b.d / 2;
    const cx = Math.max(left, Math.min(right, point.x)), cz = Math.max(top, Math.min(bottom, point.z));
    let dx = point.x - cx, dz = point.z - cz, dist = Math.hypot(dx, dz);
    if (dist >= radius) continue;
    hit = true;
    if (dist < .0001) {
      const sides = [Math.abs(point.x - left), Math.abs(right - point.x), Math.abs(point.z - top), Math.abs(bottom - point.z)];
      const side = sides.indexOf(Math.min(...sides));
      if (side === 0) point.x = left - radius; else if (side === 1) point.x = right + radius; else if (side === 2) point.z = top - radius; else point.z = bottom + radius;
    } else { dx /= dist; dz /= dist; dist = radius - dist; point.x += dx * dist; point.z += dz * dist; }
  }
  return hit;
}

export function canvasSign(kit: Kit, text: string, bg: string, fg = '#fff3d9') {
  try {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const c = canvas.getContext('2d'); if (!c) return kit.mc(bg);
    c.fillStyle = bg; c.fillRect(0, 0, 512, 128); c.strokeStyle = fg; c.lineWidth = 3; c.strokeRect(9, 9, 494, 110);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    const lines = text.split('|');
    c.font = `700 ${lines.length > 1 ? 37 : 46}px Arial, sans-serif`; c.fillText(lines[0], 256, lines.length > 1 ? 46 : 65, 475);
    if (lines.length > 1) { c.font = '500 25px Arial, sans-serif'; c.fillText(lines[1], 256, 91, 450); }
    const texture = new kit.T.CanvasTexture(canvas); texture.anisotropy = 4; texture.encoding = kit.T.sRGBEncoding;
    const material = new kit.T.MeshStandardMaterial({ map: texture, roughness: .85 });
    kit.materials.set(`sign:${text}:${bg}`, material); return material;
  } catch { return kit.mc(bg); }
}

export function disposeTree(root: any) {
  root.traverse((o: any) => { if (o.geometry && !o.isInstancedMesh) o.geometry.dispose(); });
}