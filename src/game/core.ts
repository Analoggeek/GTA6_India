import * as THREE from 'three';
import type { Block } from './types';

declare global { interface Window { THREE: any; webkitAudioContext: typeof AudioContext; bharat: any; } }
let threePromise: Promise<any> | null = null;
export function loadThree(): Promise<any> {
  // Bundle the pinned engine with the app so previews do not depend on a CDN.
  const globalThree = typeof window !== 'undefined' ? window.THREE : null;
  if (!threePromise) threePromise = Promise.resolve(globalThree || THREE);
  return threePromise;
}

// ===== core/engine =====
// Every shape is generated in code. Keeping the factory here makes the game
// independent of downloaded models and gives all systems the same low-poly kit.
function roundedBox(T: any) {
  const geometry = new T.BoxGeometry(1, 1, 1, 3, 3, 3);
  const position = geometry.attributes.position;
  const radius = .16, inner = .5 - radius;
  const point = new T.Vector3(), clamped = new T.Vector3(), delta = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    clamped.set(
      Math.max(-inner, Math.min(inner, point.x)),
      Math.max(-inner, Math.min(inner, point.y)),
      Math.max(-inner, Math.min(inner, point.z)),
    );
    delta.copy(point).sub(clamped);
    if (delta.lengthSq() > .000001) {
      delta.normalize().multiplyScalar(radius);
      point.copy(clamped).add(delta);
      position.setXYZ(i, point.x, point.y, point.z);
    }
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function proceduralGeometry(T: any, type: string) {
  switch (type) {
    case 'rounded': return roundedBox(T);
    case 'tapered': return new T.CylinderGeometry(.62, 1, 1, 10, 1);
    case 'cylinder': return new T.CylinderGeometry(1, 1, 1, 12, 1);
    case 'wheel': return new T.CylinderGeometry(1, 1, 1, 16, 1);
    case 'sphere': return new T.IcosahedronGeometry(1, 1);
    case 'smoothSphere': return new T.IcosahedronGeometry(1, 2);
    case 'cone': return new T.ConeGeometry(1, 1, 8);
    case 'dome': return new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    case 'torus': return new T.TorusGeometry(.78, .22, 6, 16);
    case 'leaf': return new T.ConeGeometry(.65, 3, 4).rotateX(Math.PI / 2);
    default: return new T.BoxGeometry(1, 1, 1);
  }
}

type PBRPreset = { roughness: number; metalness: number; envMapIntensity: number; maps?: boolean; transparent?: boolean; opacity?: number; depthWrite?: boolean };

const PBR_PRESETS: Record<string, PBRPreset> = {
  matte: { roughness: .86, metalness: 0, envMapIntensity: .35 },
  concrete: { roughness: .82, metalness: .03, envMapIntensity: .45, maps: true },
  ground: { roughness: .93, metalness: .01, envMapIntensity: .25, maps: true },
  paint: { roughness: .28, metalness: .32, envMapIntensity: 1.1, maps: true },
  metal: { roughness: .22, metalness: .88, envMapIntensity: 1.35, maps: true },
  rubber: { roughness: .96, metalness: 0, envMapIntensity: .15 },
  glass: { roughness: .08, metalness: .05, envMapIntensity: 1.4, transparent: true, opacity: .48, depthWrite: false },
  character: { roughness: .72, metalness: .02, envMapIntensity: .45 },
  uniform: { roughness: .62, metalness: .08, envMapIntensity: .55 },
  foliage: { roughness: .84, metalness: 0, envMapIntensity: .25, maps: true },
  emissive: { roughness: .35, metalness: .15, envMapIntensity: .8 },
};

function proceduralTexture(T: any, kind: 'roughness' | 'normal') {
  const size = 64, data = new Uint8Array(size * size * 4);
  let seed = kind === 'roughness' ? 1337 : 7331;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < size * size; i++) {
    const offset = i * 4;
    if (kind === 'roughness') {
      const value = 150 + Math.floor(random() * 105);
      data[offset] = value; data[offset + 1] = value; data[offset + 2] = value; data[offset + 3] = 255;
    } else {
      data[offset] = 128 + Math.floor(random() * 38) - 19;
      data[offset + 1] = 128 + Math.floor(random() * 38) - 19;
      data[offset + 2] = 255; data[offset + 3] = 255;
    }
  }
  const texture = new T.DataTexture(data, size, size, T.RGBAFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter; texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.repeat.set(2, 2); texture.needsUpdate = true;
  return texture;
}

function makeEnvironment(T: any) {
  if (typeof document === 'undefined') return null;
  try {
    const colors = ['#9fb9c5', '#d7e0ee', '#efd4b3', '#a17f64', '#c2b69a', '#7d8c57'];
    const faces = colors.map((color, index) => {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
      const context = canvas.getContext('2d'); if (!context) throw new Error('Canvas unavailable');
      const gradient = context.createLinearGradient(0, 0, 0, 64);
      gradient.addColorStop(0, color); gradient.addColorStop(1, '#f5debc');
      context.fillStyle = gradient; context.fillRect(0, 0, 64, 64);
      if (index === 0) { context.fillStyle = '#fff1c9'; context.beginPath(); context.arc(44, 18, 8, 0, Math.PI * 2); context.fill(); }
      return canvas;
    });
    const texture = new T.CubeTexture(faces); texture.needsUpdate = true; texture.encoding = T.sRGBEncoding;
    return texture;
  } catch { return null; }
}

export class Kit {
  T: any; materials = new Map<string, any>(); geometries = new Map<string, any>(); textures = new Map<string, any>(); environment: any;
  constructor(T: any) { this.T = T; this.environment = makeEnvironment(T); }
  texture(kind: 'roughness' | 'normal') {
    if (!this.textures.has(kind)) this.textures.set(kind, proceduralTexture(this.T, kind));
    return this.textures.get(kind);
  }
  mc(color: string, extra: Record<string, any> = {}) {
    const key = color + JSON.stringify(extra);
    if (!this.materials.has(key)) {
      const { pbr = 'matte', ...options } = extra;
      const preset = PBR_PRESETS[pbr] || PBR_PRESETS.matte;
      const { maps: useMaps, ...values } = preset;
      const maps = useMaps ? { roughnessMap: this.texture('roughness'), normalMap: this.texture('normal') } : {};
      const material = new this.T.MeshStandardMaterial({
        color: new this.T.Color(color).convertSRGBToLinear(), flatShading: true, envMap: this.environment,
        ...values, ...maps, ...options,
      });
      if (pbr === 'emissive') {
        material.emissive = new this.T.Color(options.emissive || color).convertSRGBToLinear();
        material.emissiveIntensity = options.emissiveIntensity ?? 1;
        // Instance/vertex colours tint both the surface and its emissive light.
        // The guard keeps ordinary, non-coloured emissive materials valid too.
        material.onBeforeCompile = (shader: { fragmentShader: string }) => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            #if defined( USE_COLOR_ALPHA )
              totalEmissiveRadiance *= vColor.rgb;
            #elif defined( USE_COLOR )
              totalEmissiveRadiance *= vColor;
            #endif`);
        };
        material.customProgramCacheKey = () => 'kit-emissive-v1';
      }
      this.materials.set(key, material);
    }
    return this.materials.get(key);
  }
  geo(type: string) {
    if (!this.geometries.has(type)) this.geometries.set(type, proceduralGeometry(this.T, type));
    return this.geometries.get(type);
  }
  mk(parent: any, color: string, x: number, y: number, z: number, w: number, h: number, d: number, type = 'box', extra: Record<string, any> = {}) {
    const m = new this.T.Mesh(this.geo(type), this.mc(color, extra));
    m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  dispose() {
    this.materials.forEach(m => m.dispose()); this.geometries.forEach(g => g.dispose()); this.textures.forEach(t => t.dispose()); this.environment?.dispose();
    this.materials.clear(); this.geometries.clear(); this.textures.clear(); this.environment = null;
  }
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
        const emissive = type.startsWith('emissive:');
        const geometry = this.kit.geo(emissive ? type.slice('emissive:'.length) : type.split(':')[0]);
        const pbr = emissive ? 'emissive' : type.includes('ground') ? 'ground' : type === 'leaf' || type === 'sphere' ? 'foliage' : 'concrete';
        const material = emissive ? this.kit.mc('#ffffff', { pbr, emissive: '#ffffff', emissiveIntensity: 1.15 }) : this.kit.mc('#ffffff', { pbr });
        const mesh = new T.InstancedMesh(geometry, material, chunk.length);
        chunk.forEach((o, i) => {
          dummy.position.set(o.x, o.y, o.z); dummy.scale.set(o.w, o.h, o.d); dummy.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, color.set(o.color).convertSRGBToLinear());
        });
        mesh.userData.chunk = key === 'global' ? null : key.split(',').map(Number);
        mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.castShadow = !emissive && !type.includes('ground') && !type.includes('skyline'); mesh.receiveShadow = !emissive; mesh.frustumCulled = false;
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
    const material = new kit.T.MeshStandardMaterial({ map: texture, roughness: .48, metalness: .08, envMap: kit.environment, envMapIntensity: .7 });
    kit.materials.set(`sign:${text}:${bg}`, material); return material;
  } catch { return kit.mc(bg); }
}

export function disposeTree(root: any) {
  root.traverse((o: any) => { if (o.geometry && !o.isInstancedMesh) o.geometry.dispose(); });
}