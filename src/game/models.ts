import { Kit } from './core';
import { VEHICLES } from './data';
import type { VehicleKind } from './types';

// ===== entities/player =====
export function makePlayer(kit: Kit) {
  const T = kit.T, root = new T.Group(), body = new T.Group(); root.add(body);
  kit.mk(body, '#d37943', 0, 1.19, 0, .59, .66, .35);
  kit.mk(body, '#cc703c', -.34, 1.17, .01, .19, .58, .24);
  const arm = kit.mk(body, '#cc703c', .34, 1.17, .01, .19, .58, .24);
  kit.mk(body, '#b88b65', -.34, .85, .02, .15, .15, .18);
  kit.mk(body, '#c4936d', .34, .85, .02, .15, .15, .18);
  kit.mk(body, '#b98c69', 0, 1.75, .015, .35, .4, .34);
  kit.mk(body, '#2e302b', 0, 1.94, -.025, .39, .18, .37);
  kit.mk(body, '#2e302b', 0, 1.81, -.17, .37, .24, .08);
  const leftLeg = new T.Group(), rightLeg = new T.Group(); body.add(leftLeg, rightLeg);
  leftLeg.position.set(-.16, .88, 0); rightLeg.position.set(.16, .88, 0);
  for (const leg of [leftLeg, rightLeg]) {
    kit.mk(leg, '#35454b', 0, -.34, 0, .25, .7, .28);
    kit.mk(leg, '#ded9c4', 0, -.73, .045, .27, .16, .42);
  }
  kit.mk(body, '#635d48', 0, 1.23, -.24, .42, .51, .2);
  kit.mk(body, '#8d7857', -.22, 1.36, -.1, .06, .44, .1);
  kit.mk(body, '#8d7857', .22, 1.36, -.1, .06, .44, .1);
  const gun = new T.Group(); body.add(gun); gun.position.set(.39, 1.24, .35);
  kit.mk(gun, '#3c4140', 0, .02, .12, .11, .13, .38);
  kit.mk(gun, '#292f30', 0, -.1, 0, .1, .2, .13);
  const rifle = kit.mk(gun, '#37403d', 0, 0, .32, .13, .18, .82); rifle.visible = false;
  gun.visible = false;
  return { root, body, arm, leftLeg, rightLeg, gun, rifle };
}

// Combine primitive parts once so an entire traffic vehicle is one draw call.
export function mergedGeometry(kit: Kit, parts: { type?: string; color: string; x: number; y: number; z: number; w: number; h: number; d: number; rz?: number }[]) {
  const T = kit.T, positions: number[] = [], normals: number[] = [], colors: number[] = [], dummy = new T.Object3D(), color = new T.Color();
  for (const p of parts) {
    dummy.position.set(p.x, p.y, p.z); dummy.scale.set(p.w, p.h, p.d); dummy.rotation.set(0, 0, p.rz || 0); dummy.updateMatrix();
    const source = kit.geo(p.type || 'box').clone();
    const geo = source.index ? source.toNonIndexed() : source;
    geo.applyMatrix4(dummy.matrix); const ps = geo.attributes.position.array, ns = geo.attributes.normal.array;
    positions.push(...ps); normals.push(...ns); color.set(p.color).convertSRGBToLinear();
    for (let i = 0; i < ps.length / 3; i++) colors.push(color.r, color.g, color.b);
    geo.dispose(); if (source !== geo) source.dispose();
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3)); geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3)); geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere(); return geometry;
}

// ===== entities/vehicle =====
export function makeVehicle(kit: Kit, kind: VehicleKind, police = false) {
  const T = kit.T, root = new T.Group(), body = new T.Group(); root.add(body);
  const d = VEHICLES[kind], paint = police ? '#d8ded6' : d.color;
  const wheels: any[] = [];
  const wheelParts: any[] = [];
  const wheel = (x: number, z: number, r: number) => wheelParts.push({ type: 'cylinder', color: '#303b39', x, y: r + .05, z, w: r, h: .21, d: r, rz: Math.PI / 2 });
  if (kind === 'bike') {
    kit.mk(body, '#394844', 0, .65, -.05, .4, .35, 1.2);
    kit.mk(body, '#252e2e', 0, .95, -.15, .4, .14, .7);
    kit.mk(body, '#a8aa96', 0, .95, .65, .7, .08, .09);
    kit.mk(body, '#e0d3a9', 0, .85, .77, .25, .22, .1);
    wheel(0, .72, .37); wheel(0, -.72, .37);
  } else if (kind === 'auto') {
    kit.mk(body, paint, 0, .67, 0, 1.4, .58, 2.2);
    kit.mk(body, '#d8b548', 0, 1.56, -.25, 1.4, .28, 1.9);
    kit.mk(body, '#313b32', 0, 1.3, -.98, 1.34, .65, .15);
    kit.mk(body, '#d3b24f', 0, 1.25, .63, 1.35, .92, .1);
    kit.mk(body, '#748f85', 0, 1.38, .7, 1.1, .49, .04);
    wheel(-.62, -.68, .3); wheel(.62, -.68, .3); wheel(0, .85, .3);
  } else if (kind === 'bus') {
    kit.mk(body, paint, 0, 1.65, 0, 2.4, 2.5, 7);
    kit.mk(body, '#dad6c0', 0, 1.31, 0, 2.44, .3, 7.04);
    kit.mk(body, '#415d5c', 0, 2.15, 0, 2.44, .85, 6.6);
    kit.mk(body, '#9b4736', 0, 2.8, 0, 2.42, .2, 7.01);
    wheel(-1.12, 2.1, .48); wheel(1.12, 2.1, .48); wheel(-1.12, -2.1, .48); wheel(1.12, -2.1, .48);
    kit.mk(body, '#ded7b3', 0, .65, 3.53, 2.15, .2, .08);
  } else {
    kit.mk(body, paint, 0, .67, 0, 1.8, .64, 3.6);
    kit.mk(body, police ? '#43647a' : '#455955', 0, 1.13, -.12, 1.52, .61, 1.95);
    kit.mk(body, paint, 0, 1.46, -.25, 1.57, .12, 1.35);
    kit.mk(body, '#d7cba5', 0, .7, 1.82, 1.55, .15, .06);
    kit.mk(body, '#913c2e', 0, .74, -1.82, 1.5, .12, .06);
    wheel(-.84, 1.13, .35); wheel(.84, 1.13, .35); wheel(-.84, -1.13, .35); wheel(.84, -1.13, .35);
  }
  const wheelMesh = new T.Mesh(mergedGeometry(kit, wheelParts), kit.mc('#ffffff', { vertexColors: true })); wheelMesh.castShadow = true; body.add(wheelMesh); wheels.push(wheelMesh);
  let lightBar: any = null;
  if (police) {
    lightBar = kit.mk(body, '#d35643', -.34, 1.61, -.2, .55, .19, .3, 'box', { emissive: '#a92f21', emissiveIntensity: .7 });
    kit.mk(body, '#558fa6', .34, 1.61, -.2, .55, .19, .3, 'box', { emissive: '#286b9b', emissiveIntensity: .7 });
  }
  return { root, body, wheels, lightBar };
}

export function trafficGeometry(kit: Kit, kind: VehicleKind) {
  const d = VEHICLES[kind];
  const parts: any[] = [
    { color: d.color, x: 0, y: kind === 'bus' ? 1.45 : .6, z: 0, w: d.w, h: kind === 'bus' ? 2.3 : .65, d: d.l },
    { color: kind === 'auto' ? '#d4ad43' : '#465b59', x: 0, y: kind === 'bus' ? 2.1 : 1.1, z: -.1, w: d.w * .87, h: kind === 'bus' ? .8 : .65, d: d.l * .6 },
  ];
  if (kind === 'bike') { parts[0].w = .4; parts[1].w = .35; }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push({ type: 'cylinder', color: '#303b39', x: sx * d.w * .45, y: .31, z: sz * d.l * .32, w: .31, h: .16, d: .31, rz: Math.PI / 2 });
  return mergedGeometry(kit, parts);
}

export function makeOfficer(kit: Kit) {
  const root = new kit.T.Group();
  kit.mk(root, '#ac9d70', 0, 1.16, 0, .55, .64, .34);
  kit.mk(root, '#b08a63', 0, 1.72, 0, .34, .4, .34);
  kit.mk(root, '#65716b', 0, 1.96, 0, .39, .12, .4);
  kit.mk(root, '#7a795b', -.16, .46, 0, .23, .88, .28);
  kit.mk(root, '#7a795b', .16, .46, 0, .23, .88, .28);
  kit.mk(root, '#ac9d70', -.34, 1.1, .17, .17, .5, .2);
  kit.mk(root, '#ac9d70', .34, 1.23, .23, .17, .23, .5);
  kit.mk(root, '#3d4641', .34, 1.3, .56, .12, .12, .4);
  return root;
}