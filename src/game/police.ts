import { solve } from './core';
import { ROAD, angleLerp, hash, seeded } from './data';
import { makeOfficer, makeVehicle } from './models';
import type { Game } from './game';
import type { Officer, Point } from './types';

type Unit = Officer & { car: any; officer: any; born: number; target: Point; stuck: number };

// ===== entities/police =====
export class Police {
  g: Game; units: Unit[] = []; rng: () => number; nextSpawn = 0; roadblockAt = -100; flashMaterial: any; flashMaterialBlue: any; lastBlockPoint: Point | null = null;
  constructor(g: Game) {
    this.g = g; this.rng = seeded(hash(g.city.name + 'police'));
    for (let i = 0; i < 8; i++) {
      const group = new g.T.Group(), car = makeVehicle(g.kit, 'car', true), officer = makeOfficer(g.kit);
      group.add(car.root, officer); group.visible = false; g.scene.add(group);
      if (car.lightBar && !this.flashMaterial) this.flashMaterial = car.lightBar.material;
      if (car.lightBarBlue && !this.flashMaterialBlue) this.flashMaterialBlue = car.lightBarBlue.material;
      this.units.push({ active: false, kind: 'car', group, car: car.root, officer, x: 0, z: 0, heading: 0, hp: 80, speed: 0, fireAt: 0, arrest: 0, down: -1, vx: 0, vz: 0, radius: 1.3, born: 0, target: { x: 0, z: 0 }, stuck: 0 });
    }
  }
  spawn(kind: Unit['kind'], point?: Point) {
    const unit = this.units.find(u => !u.active); if (!unit) return;
    const g = this.g, p = g.position(); let location = point;
    if (!location) for (let n = 0; n < 80; n++) {
      const at = g.world.roadPoint(this.rng), dx = at.x - p.x, dz = at.z - p.z, distance = Math.hypot(dx, dz);
      if (distance < 60 || distance > 90 || (dx * -Math.sin(g.input.yaw) + dz * -Math.cos(g.input.yaw)) / distance > .15) continue;
      location = at; break;
    }
    if (!location) location = { x: Math.round((p.x + Math.sin(g.input.yaw) * 65) / ROAD) * ROAD, z: p.z + Math.cos(g.input.yaw) * 65 };
    Object.assign(unit, { active: true, kind, x: location.x, z: location.z, hp: kind === 'officer' ? 50 : 80, heading: Math.atan2(p.x - location.x, p.z - location.z), speed: 0, vx: 0, vz: 0, fireAt: g.time + 1, arrest: 0, down: -1, born: g.time, stuck: 0 });
    solve(unit, kind === 'officer' ? .4 : 1.3, g.world.blocks);
    unit.radius = kind === 'officer' ? .4 : 1.3;
    unit.target = { x: Math.round(unit.x / ROAD) * ROAD, z: Math.round(unit.z / ROAD) * ROAD };
    unit.car.visible = kind !== 'officer'; unit.officer.visible = kind === 'officer'; unit.group.visible = true; unit.group.scale.setScalar(1); unit.group.rotation.set(0, unit.heading, 0); unit.group.position.set(unit.x, 0, unit.z);
  }
  update(dt: number) {
    const g = this.g, stars = g.wanted.stars, p = g.position(), velocity = g.velocity();
    const desired = stars === 0 ? 0 : stars === 1 ? 1 : stars === 2 ? 2 : stars === 3 ? 4 : 8;
    const active = this.units.filter(u => u.active && u.hp > 0);
    if (stars > 0 && active.length < desired && g.time > this.nextSpawn) {
      const officers = active.filter(u => u.kind === 'officer').length;
      const maxOfficers = stars >= 5 ? 3 : stars >= 4 ? 2 : stars >= 3 ? 1 : 0;
      this.spawn(officers < maxOfficers && active.length > 1 ? 'officer' : 'car'); this.nextSpawn = g.time + 1.2;
    }
    const passedBlock = !this.lastBlockPoint || Math.hypot(p.x - this.lastBlockPoint.x, p.z - this.lastBlockPoint.z) > 60;
    if (stars >= 4 && (g.time - this.roadblockAt > 16 || stars === 5 && passedBlock && g.time - this.roadblockAt > 2)) this.roadblock();
    for (const u of this.units) {
      if (!u.active) continue;
      if (stars === 0 && g.time - g.wanted.clearAt > 3) { u.active = false; u.group.visible = false; continue; }
      if (u.hp <= 0) {
        u.down += dt;
        if (u.kind === 'officer') { u.group.rotation.x = Math.min(1, u.down / .4) * -Math.PI / 2; u.group.position.y = Math.min(1, u.down / .4) * .25; }
        else if (Math.floor(g.time * 8) !== Math.floor((g.time - dt) * 8)) { g.effects.puff(u.x, 1.2, u.z, true); g.effects.dust({ x: u.x + .4, y: .6, z: u.z }, '#efb35c'); }
        if (u.kind === 'officer' && u.down > 3) u.group.scale.setScalar(Math.max(0, 1 - (u.down - 3) / .4));
        if (u.down > (u.kind === 'officer' ? 3.4 : 5)) { u.active = false; u.group.visible = false; }
        continue;
      }
      const dx = p.x - u.x, dz = p.z - u.z, distance = Math.hypot(dx, dz);
      if (distance > 150 && stars > 0 && u.kind !== 'roadblock') { u.active = false; u.group.visible = false; continue; }
      if (u.kind === 'roadblock') {
        if (g.time - u.born > 20 || distance > 100) { u.active = false; u.group.visible = false; continue; }
        u.x += u.vx * dt; u.z += u.vz * dt; u.vx *= Math.exp(-dt * 2); u.vz *= Math.exp(-dt * 2);
      }
      else if (u.kind === 'officer') {
        u.heading = angleLerp(u.heading, Math.atan2(dx, dz), Math.min(1, dt * 8));
        if (distance > 1.2) { u.vx = dx / distance * 5.5; u.vz = dz / distance * 5.5; u.x += u.vx * dt; u.z += u.vz * dt; solve(u, .4, g.world.blocks); }
        u.arrest = distance < 1.5 ? u.arrest + dt : 0;
        if (u.arrest > 3 && !g.combat.dead) { g.wanted.busted(); break; }
        if (stars >= 3 && distance < 25 && g.time > u.fireAt && !g.combat.dead && g.combat.clearLine(u.x, u.z, p.x, p.z)) {
          u.fireAt = g.time + .7;
          const origin = g.combat.v1.set(u.x, 1.4, u.z), end = g.combat.v2.set(p.x, 1.1 + g.actors.player.y, p.z);
          g.effects.trace(origin, end, '#ef8f67'); g.audio.shot(); if (Math.random() > .2) g.combat.damagePlayer(6);
        }
      } else {
        const predicted = { x: p.x + velocity.x * .5, z: p.z + velocity.z * .5 };
        const sameStreet = Math.abs(u.x - predicted.x) < 6 || Math.abs(u.z - predicted.z) < 6;
        let tx = u.target.x, tz = u.target.z;
        if (distance < 32 && sameStreet) { tx = predicted.x; tz = predicted.z; }
        else if (Math.hypot(tx - u.x, tz - u.z) < 2.5) {
          const nodeX = Math.round(u.x / ROAD) * ROAD, nodeZ = Math.round(u.z / ROAD) * ROAD;
          if (Math.abs(predicted.x - nodeX) > Math.abs(predicted.z - nodeZ)) { u.target.x = nodeX + Math.sign(predicted.x - nodeX) * ROAD; u.target.z = nodeZ; }
          else { u.target.x = nodeX; u.target.z = nodeZ + Math.sign(predicted.z - nodeZ) * ROAD; }
          tx = u.target.x; tz = u.target.z;
        }
        const wx = tx - u.x, wz = tz - u.z, length = Math.hypot(wx, wz) || 1;
        const speed = distance < 6 ? 0 : Math.min(24, 12 + stars * 3) * Math.min(1, distance / 15);
        u.speed += (speed - u.speed) * Math.min(1, dt * 2); u.heading = angleLerp(u.heading, Math.atan2(wx, wz), Math.min(1, dt * 4));
        const oldX = u.x, oldZ = u.z; u.vx = wx / length * u.speed; u.vz = wz / length * u.speed; u.x += u.vx * dt; u.z += u.vz * dt;
        if (solve(u, 1.3, g.world.blocks)) { u.speed *= .6; u.stuck += dt; if (u.stuck > 2) { u.target.x = Math.round(oldX / ROAD) * ROAD; u.target.z = Math.round(oldZ / ROAD) * ROAD; u.stuck = 0; } } else u.stuck = 0;
      }
      u.group.position.set(u.x, 0, u.z); u.group.rotation.y = u.heading;
      if (stars === 0) u.group.scale.setScalar(Math.max(0, 1 - (g.time - g.wanted.clearAt) / 3));
    }
    const flash = Math.sin(g.time * 16) > 0;
    if (this.flashMaterial) this.flashMaterial.emissiveIntensity = flash ? 1.8 : .1;
    if (this.flashMaterialBlue) this.flashMaterialBlue.emissiveIntensity = flash ? .1 : 1.8;
    g.audio.updateSiren(g.time, stars > 0 && this.units.some(u => u.active && u.kind !== 'officer' && Math.hypot(u.x - p.x, u.z - p.z) < 60));
  }
  canSee() { const p = this.g.position(); return this.units.some(u => u.active && u.hp > 0 && Math.hypot(u.x - p.x, u.z - p.z) < 45 && this.g.combat.clearLine(u.x, u.z, p.x, p.z)); }
  roadblock() {
    const g = this.g, p = g.position(), velocity = g.velocity(), heading = Math.hypot(velocity.x, velocity.z) > 2 ? Math.atan2(velocity.x, velocity.z) : g.actors.player.heading;
    const ahead = { x: p.x + Math.sin(heading) * 40, z: p.z + Math.cos(heading) * 40 };
    const vertical = Math.abs(Math.sin(heading)) < .7;
    if (vertical) ahead.x = Math.round(ahead.x / ROAD) * ROAD; else ahead.z = Math.round(ahead.z / ROAD) * ROAD;
    this.units.filter(u => u.active && u.kind === 'roadblock').forEach(u => { u.active = false; u.group.visible = false; });
    const empty = this.units.filter(u => !u.active).length;
    const slots = this.units.filter(u => u.active && u.kind === 'car').slice(-Math.max(0, 2 - empty)); if (empty < 2) slots.forEach(u => { u.active = false; u.group.visible = false; });
    for (const side of [-1, 1]) this.spawn('roadblock', { x: ahead.x + (vertical ? side * 2.3 : 0), z: ahead.z + (vertical ? 0 : side * 2.3) });
    this.roadblockAt = g.time; this.lastBlockPoint = { x: p.x, z: p.z };
  }
  hurt(u: Unit, damage: number) {
    if (!u.active || u.hp <= 0) return;
    u.hp = Math.max(0, u.hp - damage); this.g.wanted.crime(15);
    if (u.hp === 0) { u.down = 0; this.g.events.emit('kill', { kind: 'police', position: { x: u.x, z: u.z } }); }
  }
  clear() { this.units.forEach(u => { u.active = false; u.group.visible = false; }); }
  dispose() {
    const shared = new Set(this.g.kit.geometries.values());
    this.units.forEach(u => {
      u.group.parent?.remove(u.group);
      u.group.traverse((o: any) => { if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); });
    });
  }
}