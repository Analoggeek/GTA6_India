import { Kit } from './core';
import { VEHICLES } from './data';
import type { IndianCarKind, VehicleKind } from './types';

export type ModelPart = {
  type?: string; color: string; x: number; y: number; z: number;
  w: number; h: number; d: number; rx?: number; ry?: number; rz?: number;
};

type VehicleParts = { body: ModelPart[]; wheels: ModelPart[]; rims: ModelPart[]; glass: ModelPart[]; lights: ModelPart[] };

const LIGHT_COLORS = new Set(['#e0d3a9', '#b94f3f', '#f1d58a', '#913c2e', '#e7d8a9', '#a83e35', '#f1dfa4']);

function meshFromParts(kit: Kit, parent: any, parts: ModelPart[], name: string, pbr = 'character') {
  const options = pbr === 'emissive' ? { vertexColors: true, pbr, emissive: '#ffffff', emissiveIntensity: 1.35 } : { vertexColors: true, pbr };
  const mesh = new kit.T.Mesh(mergedGeometry(kit, parts), kit.mc('#ffffff', options));
  mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

// ===== entities/player =====
export function makePlayer(kit: Kit) {
  const T = kit.T, root = new T.Group(), body = new T.Group(); root.add(body);

  // Torso, head and wardrobe are one vertex-coloured procedural mesh. This
  // keeps the extra detail inexpensive while retaining articulated limbs.
  meshFromParts(kit, body, [
    { type: 'rounded', color: '#d37943', x: 0, y: 1.19, z: 0, w: .62, h: .68, d: .38 },
    { type: 'rounded', color: '#cc703c', x: -.25, y: 1.2, z: .19, w: .25, h: .55, d: .055 },
    { type: 'rounded', color: '#cc703c', x: .25, y: 1.2, z: .19, w: .25, h: .55, d: .055 },
    { type: 'box', color: '#635d48', x: 0, y: 1.22, z: -.24, w: .46, h: .54, d: .18 },
    { type: 'rounded', color: '#8d7857', x: 0, y: 1.23, z: -.35, w: .34, h: .4, d: .12 },
    { type: 'box', color: '#b99a6a', x: 0, y: .89, z: 0, w: .62, h: .1, d: .4 },
    { type: 'box', color: '#e0c58e', x: 0, y: .89, z: .21, w: .09, h: .08, d: .035 },
    { type: 'box', color: '#e7d7b5', x: 0, y: 1.2, z: .222, w: .035, h: .48, d: .025 },
    { type: 'box', color: '#a9583c', x: -.17, y: 1.03, z: .225, w: .14, h: .12, d: .035 },
    { type: 'box', color: '#a9583c', x: .17, y: 1.03, z: .225, w: .14, h: .12, d: .035 },
    { type: 'rounded', color: '#d8c6a5', x: 0, y: 1.49, z: .01, w: .42, h: .12, d: .3 },
    { type: 'smoothSphere', color: '#b98c69', x: 0, y: 1.76, z: .015, w: .35, h: .4, d: .34 },
    { type: 'rounded', color: '#2e302b', x: 0, y: 1.96, z: -.025, w: .39, h: .18, d: .37 },
    { type: 'rounded', color: '#2e302b', x: 0, y: 1.82, z: -.17, w: .37, h: .25, d: .08 },
    { type: 'sphere', color: '#b98c69', x: -.18, y: 1.75, z: .015, w: .07, h: .12, d: .08 },
    { type: 'sphere', color: '#b98c69', x: .18, y: 1.75, z: .015, w: .07, h: .12, d: .08 },
    { type: 'sphere', color: '#252b29', x: -.085, y: 1.79, z: .18, w: .035, h: .035, d: .025 },
    { type: 'sphere', color: '#252b29', x: .085, y: 1.79, z: .18, w: .035, h: .035, d: .025 },
    { type: 'sphere', color: '#c4936d', x: 0, y: 1.72, z: .205, w: .05, h: .065, d: .06 },
    { type: 'box', color: '#7e4e42', x: 0, y: 1.65, z: .19, w: .12, h: .025, d: .02 },
  ], 'procedural-player-body');

  const armParts = (): ModelPart[] => [
    { type: 'rounded', color: '#cc703c', x: 0, y: -.18, z: 0, w: .2, h: .38, d: .24 },
    { type: 'box', color: '#8d7857', x: 0, y: -.35, z: 0, w: .21, h: .08, d: .25 },
    { type: 'tapered', color: '#c4936d', x: 0, y: -.51, z: .02, w: .15, h: .3, d: .17 },
    { type: 'smoothSphere', color: '#c4936d', x: 0, y: -.69, z: .035, w: .15, h: .15, d: .18 },
  ];
  const legParts = (): ModelPart[] => [
    { type: 'rounded', color: '#35454b', x: 0, y: -.25, z: 0, w: .25, h: .5, d: .28 },
    { type: 'sphere', color: '#35454b', x: 0, y: -.49, z: .02, w: .22, h: .18, d: .24 },
    { type: 'tapered', color: '#35454b', x: 0, y: -.61, z: 0, w: .22, h: .38, d: .25 },
    { type: 'rounded', color: '#ded9c4', x: 0, y: -.79, z: .07, w: .27, h: .16, d: .43 },
    { type: 'box', color: '#8b8675', x: 0, y: -.86, z: .07, w: .28, h: .035, d: .44 },
  ];

  const leftArm = new T.Group(), rightArm = new T.Group();
  leftArm.position.set(-.36, 1.43, 0); rightArm.position.set(.36, 1.43, 0); body.add(leftArm, rightArm);
  meshFromParts(kit, leftArm, armParts(), 'procedural-player-left-arm');
  meshFromParts(kit, rightArm, armParts(), 'procedural-player-right-arm');

  const leftLeg = new T.Group(), rightLeg = new T.Group(); body.add(leftLeg, rightLeg);
  leftLeg.position.set(-.16, .88, 0); rightLeg.position.set(.16, .88, 0);
  meshFromParts(kit, leftLeg, legParts(), 'procedural-player-left-leg');
  meshFromParts(kit, rightLeg, legParts(), 'procedural-player-right-leg');

  const gun = new T.Group(); gun.position.set(.39, 1.24, .35); body.add(gun);
  meshFromParts(kit, gun, [
    { type: 'rounded', color: '#3c4140', x: 0, y: .02, z: .12, w: .11, h: .13, d: .38 },
    { type: 'cylinder', color: '#292f30', x: 0, y: .04, z: .34, w: .045, h: .2, d: .045, rx: Math.PI / 2 },
    { type: 'rounded', color: '#292f30', x: 0, y: -.1, z: 0, w: .1, h: .2, d: .13 },
    { type: 'box', color: '#8b8b7c', x: 0, y: -.02, z: -.02, w: .12, h: .035, d: .08 },
  ], 'procedural-pistol', 'metal');

  const rifle = new T.Group(); rifle.position.copy(gun.position); body.add(rifle);
  meshFromParts(kit, rifle, [
    { type: 'rounded', color: '#37403d', x: 0, y: 0, z: .32, w: .13, h: .18, d: .82 },
    { type: 'cylinder', color: '#252c2b', x: 0, y: .02, z: .82, w: .035, h: .42, d: .035, rx: Math.PI / 2 },
    { type: 'rounded', color: '#4b5148', x: 0, y: -.02, z: -.18, w: .12, h: .2, d: .35 },
    { type: 'box', color: '#242b29', x: 0, y: -.16, z: .18, w: .09, h: .25, d: .13 },
    { type: 'box', color: '#242b29', x: 0, y: .14, z: .22, w: .07, h: .08, d: .28 },
    { type: 'box', color: '#a68b5c', x: 0, y: -.02, z: -.02, w: .14, h: .04, d: .18 },
  ], 'procedural-rifle', 'metal');
  gun.visible = false; rifle.visible = false;

  return { root, body, arm: rightArm, leftArm, leftLeg, rightLeg, gun, rifle };
}

// Combine primitive parts once so a detailed vehicle remains one draw call.
export function mergedGeometry(kit: Kit, parts: ModelPart[]) {
  const T = kit.T, positions: number[] = [], normals: number[] = [], colors: number[] = [], uvs: number[] = [], dummy = new T.Object3D(), color = new T.Color();
  for (const p of parts) {
    dummy.position.set(p.x, p.y, p.z); dummy.scale.set(p.w, p.h, p.d);
    dummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); dummy.updateMatrix();
    const source = kit.geo(p.type || 'box').clone();
    const geo = source.index ? source.toNonIndexed() : source;
    geo.applyMatrix4(dummy.matrix);
    const ps = geo.attributes.position.array, ns = geo.attributes.normal.array, uv = geo.attributes.uv;
    positions.push(...ps); normals.push(...ns); color.set(p.color).convertSRGBToLinear();
    if (uv) uvs.push(...uv.array);
    for (let i = 0; i < ps.length / 3; i++) { colors.push(color.r, color.g, color.b); if (!uv) uvs.push(0, 0); }
    geo.dispose(); if (source !== geo) source.dispose();
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.computeBoundingSphere(); return geometry;
}

type IndianCarProfile = {
  baseY: number; baseH: number; hoodY: number; hoodH: number;
  cabinY: number; cabinH: number; cabinD: number; cabinZ: number;
  roofY: number; roofW: number; roofD: number; wheelR: number; wheelZ: number;
  roofRails?: boolean; roundLights?: boolean;
};

const INDIAN_CAR_PROFILES: Record<IndianCarKind, IndianCarProfile> = {
  swift: { baseY: .58, baseH: .50, hoodY: .83, hoodH: .18, cabinY: 1.10, cabinH: .43, cabinD: 1.55, cabinZ: -.18, roofY: 1.36, roofW: 1.38, roofD: 1.25, wheelR: .32, wheelZ: 1.12 },
  baleno: { baseY: .60, baseH: .52, hoodY: .87, hoodH: .18, cabinY: 1.14, cabinH: .46, cabinD: 1.75, cabinZ: -.20, roofY: 1.43, roofW: 1.43, roofD: 1.42, wheelR: .33, wheelZ: 1.22 },
  alto: { baseY: .58, baseH: .52, hoodY: .84, hoodH: .18, cabinY: 1.16, cabinH: .52, cabinD: 1.45, cabinZ: -.20, roofY: 1.47, roofW: 1.28, roofD: 1.18, wheelR: .30, wheelZ: 1.02, roundLights: true },
  nexon: { baseY: .70, baseH: .62, hoodY: 1, hoodH: .22, cabinY: 1.35, cabinH: .56, cabinD: 1.85, cabinZ: -.22, roofY: 1.68, roofW: 1.52, roofD: 1.50, wheelR: .36, wheelZ: 1.25, roofRails: true },
  creta: { baseY: .72, baseH: .64, hoodY: 1.04, hoodH: .23, cabinY: 1.40, cabinH: .58, cabinD: 2, cabinZ: -.25, roofY: 1.73, roofW: 1.58, roofD: 1.62, wheelR: .37, wheelZ: 1.34, roofRails: true },
  thar: { baseY: .76, baseH: .68, hoodY: 1.10, hoodH: .24, cabinY: 1.47, cabinH: .66, cabinD: 1.65, cabinZ: -.25, roofY: 1.86, roofW: 1.58, roofD: 1.35, wheelR: .39, wheelZ: 1.18 },
  city: { baseY: .60, baseH: .50, hoodY: .86, hoodH: .18, cabinY: 1.13, cabinH: .43, cabinD: 1.85, cabinZ: -.28, roofY: 1.40, roofW: 1.43, roofD: 1.45, wheelR: .33, wheelZ: 1.30 },
  innova: { baseY: .72, baseH: .66, hoodY: 1.02, hoodH: .22, cabinY: 1.42, cabinH: .70, cabinD: 2.45, cabinZ: -.30, roofY: 1.82, roofW: 1.62, roofD: 2.05, wheelR: .36, wheelZ: 1.45, roofRails: true },
};

// Original low-poly interpretations of popular Indian cars. The shared
// builder keeps geometry cheap while each profile changes the silhouette.
function indianCarParts(kind: IndianCarKind, paint: string, body: ModelPart[], wheel: (x: number, z: number, r: number) => void) {
  const d = VEHICLES[kind], p = INDIAN_CAR_PROFILES[kind], w = d.w, l = d.l;
  const glass = kind === 'thar' ? '#263c40' : '#455955', accent = '#343d3a';
  const roof = kind === 'baleno' || kind === 'thar' ? '#30352f' : paint;
  const frontZ = p.cabinZ + p.cabinD / 2, rearZ = p.cabinZ - p.cabinD / 2;
  body.push(
    { type: 'rounded', color: paint, x: 0, y: p.baseY, z: 0, w, h: p.baseH, d: l * .88 },
    { type: 'box', color: accent, x: 0, y: p.baseY - p.baseH * .42, z: 0, w: w * 1.01, h: .12, d: l * .86 },
    { type: 'rounded', color: paint, x: 0, y: p.hoodY, z: l * .27, w: w * .91, h: p.hoodH, d: l * .30 },
    { type: 'rounded', color: glass, x: 0, y: p.cabinY, z: p.cabinZ, w: w * .80, h: p.cabinH, d: p.cabinD },
    { type: 'rounded', color: roof, x: 0, y: p.roofY, z: p.cabinZ - .04, w: p.roofW, h: .11, d: p.roofD },
    { type: 'box', color: paint, x: 0, y: p.roofY - .07, z: frontZ, w: w * .78, h: .07, d: .08 },
    { type: 'box', color: paint, x: 0, y: p.roofY - .07, z: rearZ, w: w * .78, h: .07, d: .08 },
    { type: 'box', color: accent, x: 0, y: p.baseY - .12, z: l * .46, w: w * .96, h: .16, d: .10 },
    { type: 'box', color: accent, x: 0, y: p.baseY - .10, z: -l * .46, w: w * .96, h: .15, d: .10 },
    { type: 'box', color: '#293b3d', x: 0, y: p.hoodY - .10, z: l * .495, w: w * .42, h: .14, d: .04 },
    { type: 'box', color: '#d7cba5', x: 0, y: p.baseY - .08, z: l * .505, w: w * .38, h: .10, d: .035 },
  );
  for (const side of [-1, 1]) {
    body.push(
      { type: 'box', color: paint, x: side * w * .41, y: p.cabinY, z: p.cabinZ, w: .08, h: p.cabinH, d: p.cabinD },
      { type: 'box', color: paint, x: side * w * .38, y: p.cabinY, z: frontZ, w: .07, h: p.cabinH, d: .07 },
      { type: 'box', color: paint, x: side * w * .38, y: p.cabinY, z: rearZ, w: .07, h: p.cabinH, d: .07 },
      { type: 'rounded', color: paint, x: side * (w * .5 + .07), y: p.cabinY - .18, z: l * .12, w: .18, h: .13, d: .26 },
      { type: 'box', color: '#c5b77e', x: side * (w * .5 + .01), y: p.baseY + .25, z: p.cabinZ, w: .035, h: .045, d: .22 },
      { type: p.roundLights ? 'smoothSphere' : 'box', color: '#f1dfa4', x: side * w * .30, y: p.hoodY - .04, z: l * .505, w: .30, h: .15, d: .06 },
      { type: 'box', color: '#a83e35', x: side * w * .30, y: p.baseY + .10, z: -l * .505, w: .30, h: .14, d: .06 },
    );
    if (p.roofRails) body.push({ type: 'box', color: '#4b5148', x: side * w * .32, y: p.roofY + .13, z: p.cabinZ, w: .05, h: .08, d: p.roofD * .78 });
  }
  if (kind === 'city') body.push({ type: 'rounded', color: paint, x: 0, y: p.hoodY - .02, z: -l * .36, w: w * .88, h: .16, d: l * .20 });
  if (kind === 'innova') for (const side of [-1, 1]) body.push({ type: 'box', color: accent, x: side * (w * .5 + .005), y: p.baseY + .22, z: -.2, w: .03, h: .34, d: .06 });
  const wheelX = w / 2 - .02;
  wheel(-wheelX, p.wheelZ, p.wheelR); wheel(wheelX, p.wheelZ, p.wheelR);
  wheel(-wheelX, -p.wheelZ, p.wheelR); wheel(wheelX, -p.wheelZ, p.wheelR);
}

function vehicleParts(kind: VehicleKind, police = false): VehicleParts {
  const d = VEHICLES[kind], paint = police ? '#d8ded6' : d.color;
  const body: ModelPart[] = [], wheels: ModelPart[] = [], rims: ModelPart[] = [];
  const wheel = (x: number, z: number, r: number) => {
    wheels.push({ type: 'wheel', color: '#26302f', x, y: r + .05, z, w: r, h: .24, d: r, rz: Math.PI / 2 });
    rims.push(
      { type: 'cylinder', color: '#b4b09a', x, y: r + .05, z, w: r * .42, h: .26, d: r * .42, rz: Math.PI / 2 },
      { type: 'box', color: '#65706a', x, y: r + .05, z, w: .27, h: .07, d: r * 1.35 },
      { type: 'box', color: '#65706a', x, y: r + .05, z, w: .27, h: r * 1.35, d: .07 },
    );
  };

  if (kind === 'bike') {
    body.push(
      { type: 'rounded', color: '#394844', x: 0, y: .62, z: -.05, w: .4, h: .35, d: 1.2 },
      { type: 'rounded', color: paint, x: 0, y: .88, z: .12, w: .42, h: .28, d: .65 },
      { type: 'rounded', color: '#252e2e', x: 0, y: 1.02, z: -.28, w: .4, h: .14, d: .7 },
      { type: 'cylinder', color: '#a8aa96', x: 0, y: 1.02, z: .65, w: .06, h: .7, d: .06, rz: Math.PI / 2 },
      { type: 'cylinder', color: '#252e2e', x: 0, y: .72, z: .65, w: .07, h: .65, d: .07, rx: -.35 },
      { type: 'smoothSphere', color: '#e0d3a9', x: 0, y: .93, z: .78, w: .18, h: .18, d: .12 },
      { type: 'cylinder', color: '#858b80', x: .25, y: .38, z: -.45, w: .09, h: .85, d: .09, rx: Math.PI / 2 },
      { type: 'box', color: paint, x: 0, y: .55, z: .72, w: .48, h: .08, d: .55 },
      { type: 'box', color: '#b94f3f', x: 0, y: .82, z: -.62, w: .24, h: .12, d: .06 },
    );
    wheel(0, .72, .37); wheel(0, -.72, .37);
  } else if (kind === 'auto') {
    body.push(
      { type: 'rounded', color: paint, x: 0, y: .62, z: 0, w: 1.4, h: .58, d: 2.2 },
      { type: 'rounded', color: '#d8b548', x: 0, y: 1.42, z: -.25, w: 1.4, h: .3, d: 1.9 },
      { type: 'rounded', color: '#d8b548', x: 0, y: 1.12, z: -.25, w: 1.32, h: .72, d: 1.65 },
      { type: 'box', color: '#313b32', x: 0, y: 1.25, z: -.98, w: 1.34, h: .65, d: .15 },
      { type: 'box', color: '#d3b24f', x: 0, y: 1.25, z: .63, w: 1.35, h: .92, d: .1 },
      { type: 'box', color: '#748f85', x: 0, y: 1.38, z: .7, w: 1.1, h: .49, d: .04 },
      { type: 'box', color: '#748f85', x: -.68, y: 1.25, z: -.2, w: .04, h: .55, d: 1.15 },
      { type: 'box', color: '#748f85', x: .68, y: 1.25, z: -.2, w: .04, h: .55, d: 1.15 },
      { type: 'rounded', color: '#4b4438', x: 0, y: .93, z: -.35, w: .85, h: .18, d: .65 },
      { type: 'cylinder', color: '#30342f', x: 0, y: 1.03, z: .48, w: .04, h: .65, d: .04, rz: Math.PI / 2 },
      { type: 'smoothSphere', color: '#f1d58a', x: -.43, y: .72, z: 1.13, w: .18, h: .16, d: .08 },
      { type: 'smoothSphere', color: '#f1d58a', x: .43, y: .72, z: 1.13, w: .18, h: .16, d: .08 },
      { type: 'box', color: '#c5b77e', x: 0, y: .48, z: 1.14, w: 1.25, h: .13, d: .08 },
      { type: 'box', color: '#913c2e', x: 0, y: .72, z: -1.13, w: 1.2, h: .12, d: .06 },
    );
    wheel(-.62, -.68, .3); wheel(.62, -.68, .3); wheel(0, .85, .3);
  } else if (kind === 'bus') {
    body.push(
      { type: 'rounded', color: paint, x: 0, y: 1.6, z: 0, w: 2.4, h: 2.5, d: 7 },
      { type: 'rounded', color: '#dad6c0', x: 0, y: 1.25, z: 0, w: 2.44, h: .3, d: 7.04 },
      { type: 'rounded', color: '#415d5c', x: 0, y: 2.12, z: 0, w: 2.44, h: .85, d: 6.6 },
      { type: 'rounded', color: paint, x: 0, y: 2.82, z: 0, w: 2.42, h: .2, d: 7.01 },
      { type: 'box', color: '#9b4736', x: 0, y: 2.75, z: 0, w: 2.43, h: .16, d: 7.02 },
      { type: 'box', color: '#d8d0b4', x: 0, y: .62, z: 3.53, w: 2.15, h: .2, d: .08 },
      { type: 'box', color: '#d8d0b4', x: 0, y: .62, z: -3.53, w: 2.15, h: .2, d: .08 },
      { type: 'box', color: '#263c40', x: 0, y: 2.12, z: 3.32, w: 2.05, h: .72, d: .05 },
      { type: 'box', color: '#263c40', x: 0, y: 2.12, z: -3.32, w: 2.05, h: .72, d: .05 },
      { type: 'box', color: '#e7d8a9', x: -.72, y: 1.02, z: 3.55, w: .38, h: .2, d: .06 },
      { type: 'box', color: '#e7d8a9', x: .72, y: 1.02, z: 3.55, w: .38, h: .2, d: .06 },
      { type: 'box', color: '#a83e35', x: -.82, y: 1.02, z: -3.55, w: .3, h: .18, d: .06 },
      { type: 'box', color: '#a83e35', x: .82, y: 1.02, z: -3.55, w: .3, h: .18, d: .06 },
      { type: 'box', color: '#d6c58e', x: 0, y: 2.65, z: 3.38, w: 1.25, h: .25, d: .06 },
      { type: 'box', color: '#6b7770', x: -1.25, y: 1.25, z: .8, w: .08, h: 1.7, d: .08 },
      { type: 'box', color: '#6b7770', x: 1.25, y: 1.25, z: .8, w: .08, h: 1.7, d: .08 },
      { type: 'box', color: '#6b7770', x: -1.25, y: 1.25, z: -.8, w: .08, h: 1.7, d: .08 },
      { type: 'box', color: '#6b7770', x: 1.25, y: 1.25, z: -.8, w: .08, h: 1.7, d: .08 },
    );
    for (const z of [-2.35, -.8, .8, 2.35]) {
      body.push(
        { type: 'box', color: '#d4c9a7', x: -1.23, y: 2.12, z, w: .06, h: .82, d: .08 },
        { type: 'box', color: '#d4c9a7', x: 1.23, y: 2.12, z, w: .06, h: .82, d: .08 },
      );
    }
    wheel(-1.12, 2.1, .48); wheel(1.12, 2.1, .48); wheel(-1.12, -2.1, .48); wheel(1.12, -2.1, .48);
  } else if (kind === 'car') {
    body.push(
      { type: 'rounded', color: paint, x: 0, y: .64, z: 0, w: 1.8, h: .64, d: 3.6 },
      { type: 'rounded', color: paint, x: 0, y: .94, z: 1.12, w: 1.65, h: .25, d: 1.15 },
      { type: 'rounded', color: '#455955', x: 0, y: 1.18, z: -.12, w: 1.45, h: .5, d: 1.75 },
      { type: 'rounded', color: paint, x: 0, y: 1.48, z: -.25, w: 1.57, h: .12, d: 1.35 },
      { type: 'box', color: paint, x: 0, y: 1.18, z: .78, w: 1.48, h: .52, d: .1 },
      { type: 'box', color: paint, x: 0, y: 1.18, z: -1.02, w: 1.48, h: .52, d: .1 },
      { type: 'box', color: paint, x: -.75, y: 1.18, z: -.12, w: .1, h: .52, d: 1.65 },
      { type: 'box', color: paint, x: .75, y: 1.18, z: -.12, w: .1, h: .52, d: 1.65 },
      { type: 'box', color: '#d7cba5', x: 0, y: .7, z: 1.82, w: 1.55, h: .15, d: .06 },
      { type: 'box', color: '#913c2e', x: 0, y: .74, z: -1.82, w: 1.5, h: .12, d: .06 },
      { type: 'box', color: '#293b3d', x: 0, y: .62, z: 1.86, w: .72, h: .18, d: .05 },
      { type: 'box', color: '#f1dfa4', x: -.57, y: .82, z: 1.84, w: .36, h: .16, d: .06 },
      { type: 'box', color: '#f1dfa4', x: .57, y: .82, z: 1.84, w: .36, h: .16, d: .06 },
      { type: 'box', color: '#a83e35', x: -.57, y: .82, z: -1.84, w: .32, h: .15, d: .06 },
      { type: 'box', color: '#a83e35', x: .57, y: .82, z: -1.84, w: .32, h: .15, d: .06 },
      { type: 'rounded', color: paint, x: -.94, y: 1.13, z: .55, w: .22, h: .16, d: .3 },
      { type: 'rounded', color: paint, x: .94, y: 1.13, z: .55, w: .22, h: .16, d: .3 },
      { type: 'box', color: '#c5b77e', x: -.91, y: 1.0, z: -.2, w: .05, h: .06, d: .25 },
      { type: 'box', color: '#c5b77e', x: .91, y: 1.0, z: -.2, w: .05, h: .06, d: .25 },
    );
    if (police) body.push(
      { type: 'box', color: '#43647a', x: 0, y: .94, z: -.1, w: 1.82, h: .16, d: 2.1 },
      { type: 'box', color: '#f0eee0', x: 0, y: 1.02, z: 1.84, w: .7, h: .16, d: .04 },
    );
    wheel(-.84, 1.13, .35); wheel(.84, 1.13, .35); wheel(-.84, -1.13, .35); wheel(.84, -1.13, .35);
  } else {
    indianCarParts(kind, paint, body, wheel);
    if (kind === 'thar') {
      wheels.push({ type: 'wheel', color: '#26302f', x: 0, y: .78, z: -d.l * .5 - .12, w: .34, h: .20, d: .34, rx: Math.PI / 2 });
      rims.push({ type: 'cylinder', color: '#b4b09a', x: 0, y: .78, z: -d.l * .5 - .13, w: .14, h: .22, d: .14, rx: Math.PI / 2 });
    }
  }
  const glassColors = new Set(['#455955', '#748f85', '#263c40', '#415d5c']);
  const lights = body.filter(p => LIGHT_COLORS.has(p.color));
  return {
    body: body.filter(p => !glassColors.has(p.color) && !LIGHT_COLORS.has(p.color)),
    wheels, rims, glass: body.filter(p => glassColors.has(p.color)), lights,
  };
}

// ===== entities/vehicle =====
export function makeVehicle(kit: Kit, kind: VehicleKind, police = false) {
  const T = kit.T, root = new T.Group(), body = new T.Group(); root.add(body);
  const parts = vehicleParts(kind, police);
  meshFromParts(kit, body, parts.body, `procedural-${kind}-body`, kind === 'bike' ? 'metal' : 'paint');
  if (parts.lights.length) {
    const lights = meshFromParts(kit, body, parts.lights, `procedural-${kind}-lights`, 'emissive');
    lights.castShadow = false; lights.receiveShadow = false;
  }
  if (parts.glass.length) meshFromParts(kit, body, parts.glass, `procedural-${kind}-glass`, 'glass');
  const wheelMesh = meshFromParts(kit, body, parts.wheels, `procedural-${kind}-wheels`, 'rubber');
  const rimMesh = meshFromParts(kit, body, parts.rims, `procedural-${kind}-rims`, 'metal');
  const wheels: any[] = [wheelMesh, rimMesh];
  let lightBar: any = null, lightBarBlue: any = null;
  if (police) {
    lightBar = kit.mk(body, '#d35643', -.34, 1.61, -.2, .55, .19, .3, 'rounded', { pbr: 'emissive', emissive: '#a92f21', emissiveIntensity: .7 });
    lightBarBlue = kit.mk(body, '#558fa6', .34, 1.61, -.2, .55, .19, .3, 'rounded', { pbr: 'emissive', emissive: '#286b9b', emissiveIntensity: .7 });
  }
  return { root, body, wheels, lightBar, lightBarBlue };
}

export function trafficGeometry(kit: Kit, kind: VehicleKind) {
  const parts = vehicleParts(kind);
  return mergedGeometry(kit, [...parts.body, ...parts.glass, ...parts.wheels, ...parts.rims]);
}

export function trafficLightGeometry(kit: Kit, kind: VehicleKind) {
  return mergedGeometry(kit, vehicleParts(kind).lights);
}

export function makeOfficer(kit: Kit) {
  const root = new kit.T.Group();
  meshFromParts(kit, root, [
    { type: 'rounded', color: '#ac9d70', x: 0, y: 1.16, z: 0, w: .58, h: .66, d: .36 },
    { type: 'box', color: '#65716b', x: 0, y: .88, z: 0, w: .6, h: .1, d: .38 },
    { type: 'box', color: '#d4c58e', x: -.14, y: 1.28, z: .19, w: .1, h: .12, d: .025 },
    { type: 'box', color: '#3d4641', x: .2, y: .9, z: .2, w: .16, h: .22, d: .1 },
    { type: 'smoothSphere', color: '#b08a63', x: 0, y: 1.72, z: 0, w: .34, h: .4, d: .34 },
    { type: 'rounded', color: '#65716b', x: 0, y: 1.96, z: 0, w: .39, h: .12, d: .4 },
    { type: 'box', color: '#4e5b55', x: 0, y: 1.9, z: .18, w: .32, h: .05, d: .12 },
    { type: 'sphere', color: '#252b29', x: -.08, y: 1.75, z: .17, w: .03, h: .03, d: .02 },
    { type: 'sphere', color: '#252b29', x: .08, y: 1.75, z: .17, w: .03, h: .03, d: .02 },
    { type: 'rounded', color: '#7a795b', x: -.16, y: .46, z: 0, w: .23, h: .88, d: .28 },
    { type: 'rounded', color: '#7a795b', x: .16, y: .46, z: 0, w: .23, h: .88, d: .28 },
    { type: 'rounded', color: '#303a37', x: -.16, y: .06, z: .07, w: .25, h: .12, d: .38 },
    { type: 'rounded', color: '#303a37', x: .16, y: .06, z: .07, w: .25, h: .12, d: .38 },
    { type: 'tapered', color: '#ac9d70', x: -.36, y: 1.1, z: .17, w: .17, h: .5, d: .2, rz: -.15 },
    { type: 'tapered', color: '#ac9d70', x: .36, y: 1.23, z: .23, w: .17, h: .5, d: .2, rz: .35 },
    { type: 'smoothSphere', color: '#b08a63', x: -.4, y: .84, z: .2, w: .14, h: .14, d: .16 },
    { type: 'smoothSphere', color: '#b08a63', x: .43, y: .98, z: .36, w: .14, h: .14, d: .16 },
    { type: 'rounded', color: '#3d4641', x: .43, y: 1.3, z: .56, w: .12, h: .12, d: .4 },
  ], 'procedural-police-officer', 'uniform');
  return root;
}
