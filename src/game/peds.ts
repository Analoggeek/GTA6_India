import { solve } from './core';
import { ROAD, SHIRTS, hash, seeded } from './data';
import type { Game } from './game';
import type { Ped } from './types';

const SKIN = ['#bc9671', '#a97155', '#d0a17d', '#8f5f45', '#c18e6c', '#9b6c50'];
const PANTS = ['#56605b', '#354454', '#6b5d4d', '#485b68', '#5c554b', '#3f504b'];
const HAIR = ['#2e302b', '#4b3528', '#1f2524', '#6b4c35', '#292b2a', '#51412f'];
const SHOES = ['#ded9c4', '#303a37', '#8b8675', '#4b5148', '#c5b77e', '#303a37'];

// ===== entities/peds =====
export class Pedestrians {
  g: Game; people: Ped[] = []; root: any; body: any; head: any; legs: any; arms: any; hair: any; shoes: any; dummy: any; color: any; rng: () => number;
  constructor(g: Game) {
    this.g = g; const T = g.T; this.root = new T.Group(); g.scene.add(this.root); this.dummy = new T.Object3D(); this.color = new T.Color(); this.rng = seeded(hash(g.city.name + 'people'));
    const count = g.city.tier === 'metro' ? 60 : g.city.tier === 'big' ? 30 : 12;
    this.body = new T.InstancedMesh(g.kit.geo('rounded'), g.kit.mc('#ffffff', { pbr: 'character' }), count);
    this.head = new T.InstancedMesh(g.kit.geo('smoothSphere'), g.kit.mc('#ffffff', { pbr: 'character' }), count);
    this.legs = new T.InstancedMesh(g.kit.geo('rounded'), g.kit.mc('#ffffff', { pbr: 'character' }), count * 2);
    this.arms = new T.InstancedMesh(g.kit.geo('tapered'), g.kit.mc('#ffffff', { pbr: 'character' }), count * 2);
    this.hair = new T.InstancedMesh(g.kit.geo('rounded'), g.kit.mc('#ffffff', { pbr: 'character' }), count);
    this.shoes = new T.InstancedMesh(g.kit.geo('rounded'), g.kit.mc('#ffffff', { pbr: 'rubber' }), count * 2);
    const meshes = [this.body, this.head, this.legs, this.arms, this.hair, this.shoes];
    for (const mesh of meshes) { mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; this.root.add(mesh); }
    for (let i = 0; i < count; i++) {
      const p: Ped = { x: 0, z: 0, heading: 0, targetX: 0, targetZ: 0, hp: 30, panic: 0, down: -1, idle: 0, color: i % 6, phase: this.rng() * 10, dead: false, schedule: i % 3 };
      this.recycle(p, i < 8);
      if (i < 10) { p.homeX = undefined; p.homeZ = undefined; p.x = (i % 2 ? 1 : -1) * (6.2 + this.rng() * .6); p.z = 7 - Math.floor(i / 2) * 10 + this.rng() * 2; p.targetX = p.x; p.targetZ = p.z - 15; p.idle = i % 3 ? 0 : 6; }
      this.people.push(p);
    }
    this.draw();
  }
  recycle(p: Ped, close = false) {
    const r = this.rng, player = this.g.position();
    p.homeX = undefined; p.homeZ = undefined;
    const stops = p.schedule === 1 ? this.g.world.parks : p.schedule === 2 ? this.g.world.shopFronts : [];
    const nearby = stops.filter(s => { const distance = Math.hypot(s.x - player.x, s.z - player.z); return distance < 73 && (close || distance > 28); });
    if (nearby.length) {
      const stop = nearby[Math.floor(r() * nearby.length)];
      p.x = stop.x + (p.schedule === 1 ? (r() - .5) * 17 : 0); p.z = stop.z + (r() - .5) * (p.schedule === 1 ? 17 : 6);
      p.targetX = p.x; p.targetZ = p.z; p.hp = 30; p.down = -1; p.dead = false; p.panic = 0; p.idle = p.schedule === 2 ? 5 + r() * 5 : 1 + r() * 3;
      if (p.schedule === 1) { p.homeX = stop.x; p.homeZ = stop.z; }
      solve(p, .3, this.g.world.blocks); return;
    }
    for (let n = 0; n < 45; n++) {
      const vertical = r() > .5, road = (Math.floor(r() * 5) - 2) * ROAD, side = r() > .5 ? 1 : -1, along = (r() * 5 - 2.5) * ROAD;
      const edge = road === 0 && vertical ? 6.7 : 6.3;
      const x = vertical ? road + side * edge : along, z = vertical ? along : road + side * 6.3;
      const distance = Math.hypot(x - player.x, z - player.z);
      if (distance > 78 || (!close && distance < 30) || (close && distance < 8)) continue;
      p.x = x; p.z = z; p.hp = 30; p.down = -1; p.dead = false; p.panic = 0; p.idle = r() * 3;
      p.targetX = vertical ? x : x + (r() - .5) * 24; p.targetZ = vertical ? z + (r() - .5) * 24 : z; solve(p, .3, this.g.world.blocks); return;
    }
    p.x = 9; p.z = player.z - 45; p.targetX = 9; p.targetZ = player.z - 60; p.down = -1; p.dead = false; p.hp = 30;
  }
  update(dt: number) {
    const g = this.g, player = g.position(), vehicles: any[] = [...g.traffic.cars, ...g.actors.vehicles, ...g.police.units.filter(u => u.active && u.kind !== 'officer')];
    for (const p of this.people) {
      if (Math.hypot(p.x - player.x, p.z - player.z) > 83) { this.recycle(p); continue; }
      if (p.down >= 0) {
        p.down += dt;
        if (p.down > 3.4) { if (!p.dead) g.events.emit('kill', { kind: 'ped', position: { x: p.x, z: p.z } }); this.recycle(p); }
        continue;
      }
      const wasPanicking = p.panic > 0;
      p.panic = Math.max(0, p.panic - dt); p.idle = Math.max(0, p.idle - dt);
      if (wasPanicking && p.panic === 0) { p.targetX = p.x; p.targetZ = p.z; p.idle = 0; }
      for (const v of vehicles) {
        const speed = v.speed || Math.hypot(v.vx || 0, v.vz || 0), dx = p.x - v.x, dz = p.z - v.z, dist = Math.hypot(dx, dz);
        if (speed > 10 && dist < (v.radius || 1.4) + .35) { this.knockdown(p, speed); break; }
        if (speed > 8 && dist < 3.7 && dist > .1) { p.panic = 4; p.targetX = p.x + dx / dist * 20; p.targetZ = p.z + dz / dist * 20; }
      }
      if (p.down >= 0) continue;
      const dx = p.targetX - p.x, dz = p.targetZ - p.z, dist = Math.hypot(dx, dz), moving = p.idle <= 0 || p.panic > 0;
      if (dist > .4 && moving) {
        const speed = p.panic > 0 ? (p.hp < 30 ? 6 : 4) : 1.4;
        p.x += dx / dist * speed * dt; p.z += dz / dist * speed * dt; p.heading = Math.atan2(dx, dz); p.phase += dt * speed * 4;
        solve(p, .3, g.world.blocks);
      } else if (p.idle <= 0) {
        p.idle = p.schedule === 2 ? 5 + this.rng() * 5 : 3 + this.rng() * 5;
        if (p.homeX !== undefined && p.homeZ !== undefined && p.panic <= 0) { p.targetX = p.homeX + (this.rng() - .5) * 18; p.targetZ = p.homeZ + (this.rng() - .5) * 18; }
        else if (Math.abs(p.x / ROAD - Math.round(p.x / ROAD)) < .28) { p.targetX = p.x; p.targetZ = p.z + (this.rng() - .5) * 26; }
        else { p.targetX = p.x + (this.rng() - .5) * 26; p.targetZ = p.z; }
      }
      if (!g.actors.current) {
        const dx = p.x - player.x, dz = p.z - player.z, dist = Math.hypot(dx, dz);
        if (dist < .8 && dist > .01) { p.x += dx / dist * dt * 5; p.z += dz / dist * dt * 5; solve(p, .3, g.world.blocks); }
      }
    }
    this.draw();
  }
  knockdown(p: Ped, speed: number) {
    if (p.down >= 0) return;
    p.down = 0; this.g.events.emit('hit', { kind: 'ped', speed, position: { x: p.x, z: p.z } });
  }
  hurt(p: Ped, amount: number) {
    if (p.down >= 0) return;
    p.hp -= amount; p.panic = 5; p.idle = 0;
    const from = this.g.position(), dx = p.x - from.x, dz = p.z - from.z, length = Math.hypot(dx, dz) || 1;
    p.targetX = p.x + dx / length * 25; p.targetZ = p.z + dz / length * 25;
    if (p.hp <= 0) { p.down = 0; p.dead = true; this.g.events.emit('kill', { kind: 'ped', position: { x: p.x, z: p.z } }); }
    else this.g.wanted.crime(5);
  }
  draw() {
    const d = this.dummy;
    this.people.forEach((p, i) => {
      const fall = p.down >= 0 ? Math.min(1, p.down / .4) : 0, scale = p.down > 3 ? Math.max(0, (3.4 - p.down) / .4) : 1;
      const fallRotation = fall * Math.PI / 2, skin = SKIN[p.color], pants = PANTS[p.color], hair = HAIR[p.color], shoes = SHOES[p.color];
      const set = (mesh: any, index: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx: number, color: string) => {
        d.position.set(x, y, z); d.rotation.set(rx, p.heading, 0); d.scale.set(sx, sy, sz); d.updateMatrix();
        mesh.setMatrixAt(index, d.matrix); mesh.setColorAt(index, this.color.set(color).convertSRGBToLinear());
      };
      set(this.body, i, p.x, 1.14 - fall * .85, p.z, .5 * scale, .67 * scale, .29 * scale, fallRotation, SHIRTS[p.color]);
      const headY = 1.7 - fall * 1.35, headZ = p.z + fall * .5;
      set(this.head, i, p.x, headY, headZ, .17 * scale, .2 * scale, .17 * scale, fallRotation, skin);
      set(this.hair, i, p.x, headY + .16 * scale, headZ - .025 * scale, .36 * scale, .12 * scale, .35 * scale, fallRotation, hair);
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1, swing = fall ? 0 : Math.sin(p.phase + j * Math.PI) * .22;
        set(this.legs, i * 2 + j, p.x + side * .13, .47 - fall * .25, p.z - fall * .45, .21 * scale, .82 * scale, .25 * scale, fallRotation + swing, pants);
        set(this.arms, i * 2 + j, p.x + side * .32, 1.15 - fall * .7, p.z + fall * .1, .11 * scale, .55 * scale, .11 * scale, fallRotation - swing, skin);
        set(this.shoes, i * 2 + j, p.x + side * .13, .08 - fall * .15, p.z + .08 - fall * .45, .25 * scale, .14 * scale, .4 * scale, fallRotation, shoes);
      }
    });
    const meshes = [this.body, this.head, this.legs, this.arms, this.hair, this.shoes];
    for (const mesh of meshes) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  }
  dispose() { this.root.parent?.remove(this.root); [this.body, this.head, this.legs, this.arms, this.hair, this.shoes].forEach(m => m.dispose?.()); }
}
