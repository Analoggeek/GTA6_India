import { solve } from './core';
import { VEHICLES, angleLerp, clamp, hash, pickVehicle, seeded } from './data';
import { INDIAN_CAR_KINDS } from './indianCars';
import { makePlayer, makeVehicle } from './models';
import type { Game } from './game';
import type { Point, Vehicle } from './types';

// ===== entities/player =====
export class Actors {
  g: Game; model: ReturnType<typeof makePlayer>; vehicles: Vehicle[] = []; current: Vehicle | null = null;
  player = { x: .8, z: 14, y: 0, vy: 0, vx: 0, vz: 0, heading: Math.PI, grounded: true, step: 0 };
  jumpLatch = false; collisionAt = 0;
  constructor(g: Game) {
    this.g = g; this.model = makePlayer(g.kit); g.scene.add(this.model.root);
    this.player.x = g.world.spawn.x; this.player.z = g.world.spawn.z;
    const rng = seeded(hash(g.city.name + 'parked')), count = g.city.tier === 'metro' ? 12 : g.city.tier === 'big' ? 6 : 3;
    for (let i = 0; i < count; i++) {
      let position = i === 0 ? { x: 4.7, z: 10.8 } : g.world.roadPoint(rng);
      if (i === 1) position = { x: -4.3, z: 24 };
      const kind = i === 0 ? 'auto' : i === 1 ? 'car' : i < 2 + INDIAN_CAR_KINDS.length ? INDIAN_CAR_KINDS[i - 2] : pickVehicle(rng()), def = VEHICLES[kind];
      const radius = kind === 'bus' ? 2.9 : kind === 'bike' ? .65 : kind === 'auto' ? 1.15 : 1.65;
      const adjusted = { ...position }; solve(adjusted, radius, g.world.blocks, def.h + .5);
      if (Math.hypot(adjusted.x - position.x, adjusted.z - position.z) > .2 || this.vehicles.some(v => Math.hypot(v.x - position.x, v.z - position.z) < v.radius + radius + 1)) continue;
      const built = makeVehicle(g.kit, kind); g.scene.add(built.root);
      const vehicle: Vehicle = { kind, group: built.root, body: built.body, wheels: built.wheels, x: position.x, z: position.z, heading: i === 0 ? Math.PI : rng() > .5 ? 0 : Math.PI, vx: 0, vz: 0, hp: def.maxHP, radius, speed: 0, active: true, seed: rng(), damagedAt: -10, destroyedAt: -1 };
      this.vehicles.push(vehicle); this.place(vehicle);
    }
    this.update(0);
  }
  nearest() { const p = this.player; return this.vehicles.filter(v => v.active && Math.hypot(v.x - p.x, v.z - p.z) < 6).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] || null; }
  jump() { if (!this.current && this.player.grounded && !this.g.combat.dead) { this.player.vy = 10; this.player.grounded = false; this.jumpLatch = true; } }
  enterExit() {
    const g = this.g;
    if (g.combat.dead) return;
    if (this.current) {
      const v = this.current;
      this.player.x = v.x + Math.cos(v.heading) * 2.2;
      this.player.z = v.z - Math.sin(v.heading) * 2.2;
      solve(this.player, .45, g.world.blocks);
      this.player.heading = v.heading; this.player.y = 0; this.player.vy = 0;
      v.vx *= .1; v.vz *= .1; this.current = null; this.model.root.visible = true;
      g.notify('Back on your feet.', 'info');
    } else {
      const v = this.nearest();
      if (!v) { g.notify('Get closer to a parked vehicle to enter.', 'info'); return; }
      this.current = v; this.model.root.visible = v.kind === 'bike';
      g.notify(`${VEHICLES[v.kind].name}  /  W to accelerate. Space to handbrake.`, 'info');
    }
    g.input.held.clear(); g.combat.aiming = false;
  }
  update(dt: number) {
    const g = this.g, p = this.player, axes = g.axes(), input = g.input;
    if (!this.current && !g.combat?.dead) {
      const sprint = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.held.has('sprint');
      const speed = sprint ? 9 : 5.5, mag = Math.min(1, Math.hypot(axes.x, axes.z));
      const length = Math.hypot(axes.x, axes.z) || 1;
      p.vx = (axes.x * Math.cos(input.yaw) + axes.z * Math.sin(input.yaw)) / length * mag * speed;
      p.vz = (-axes.x * Math.sin(input.yaw) + axes.z * Math.cos(input.yaw)) / length * mag * speed;
      if (g.combat?.aiming) { p.vx *= .55; p.vz *= .55; p.heading = angleLerp(p.heading, input.yaw + Math.PI, Math.min(1, dt * 15)); }
      else if (mag > .03) p.heading = angleLerp(p.heading, Math.atan2(p.vx, p.vz), Math.min(1, dt * 13));
      p.x = clamp(p.x + p.vx * dt, -145, 145); p.z = clamp(p.z + p.vz * dt, -145, 145);
      solve(p, .45, g.world.blocks);
      const jump = input.keys.has('Space') || input.held.has('jump');
      if (jump && !this.jumpLatch && p.grounded) { p.vy = 10; p.grounded = false; }
      this.jumpLatch = jump; p.vy -= 20 * dt; p.y += p.vy * dt;
      if (p.y <= 0) { p.y = 0; p.vy = 0; p.grounded = true; }
      p.step += dt * mag * (sprint ? 12 : 8);
      const swing = p.grounded ? Math.sin(p.step) * mag * .58 : -.35;
      this.model.leftLeg.rotation.x = swing; this.model.rightLeg.rotation.x = -swing;
      this.model.body.position.y = p.grounded ? Math.abs(Math.sin(p.step)) * mag * .035 : 0;
      const weapon = g.combat?.weapon;
      this.model.gun.visible = !!g.combat && weapon === 'pistol';
      this.model.rifle.visible = weapon === 'rifle';
      const aiming = g.combat?.aiming || (g.time - (g.combat?.lastShot || -10) < .22);
      this.model.arm.rotation.x = aiming ? -1.35 : swing * .35;
      this.model.leftArm.rotation.x = aiming ? -.25 : -swing * .35;
    }
    for (const v of this.vehicles) {
      if (!v.active) continue;
      if (this.current === v && !g.combat?.dead) this.drive(v, axes, dt);
      else if (Math.hypot(v.vx, v.vz) > .05) { v.x += v.vx * dt; v.z += v.vz * dt; v.vx *= Math.exp(-dt * 3); v.vz *= Math.exp(-dt * 3); solve(v, v.radius, g.world.blocks); }
      this.place(v);
      const ratio = v.hp / VEHICLES[v.kind].maxHP;
      if (ratio < .4 && (Math.floor(g.time * (ratio < .15 ? 12 : 5)) !== Math.floor((g.time - dt) * (ratio < .15 ? 12 : 5)))) g.effects.puff(v.x, 1.2, v.z, ratio < .15);
      if (v.hp <= 0) {
        if (v.destroyedAt < 0) v.destroyedAt = g.time;
        if (Math.floor(g.time * 4) !== Math.floor((g.time - dt) * 4)) g.effects.dust({ x: v.x, y: .5, z: v.z }, '#f1b75e');
        if (g.time - v.destroyedAt > 5 && this.current !== v) { const rng = seeded(Math.floor(v.seed * 1e6 + g.time)); const point = g.world.roadPoint(rng); v.x = point.x; v.z = point.z; solve(v, v.radius, g.world.blocks); v.hp = VEHICLES[v.kind].maxHP; v.destroyedAt = -1; v.vx = 0; v.vz = 0; }
      }
      if (!this.current) this.keepPlayerOutsideVehicle(v);
    }
    if (this.current) {
      const v = this.current; p.x = v.x; p.z = v.z; p.heading = v.heading;
      if (v.kind === 'bike') { this.model.gun.visible = false; this.model.rifle.visible = false; this.model.root.position.set(v.x, .45, v.z); this.model.root.rotation.set(0, v.heading, v.body.rotation.z); this.model.leftLeg.rotation.x = -.8; this.model.rightLeg.rotation.x = -.8; }
    } else { this.model.root.position.set(p.x, p.y, p.z); this.model.root.rotation.set(0, p.heading, 0); }
  }
  drive(v: Vehicle, axes: Point, dt: number) {
    const g = this.g, d = VEHICLES[v.kind], throttle = -axes.z, handbrake = g.input.keys.has('Space') || g.input.held.has('jump');
    const fx = Math.sin(v.heading), fz = Math.cos(v.heading), rx = Math.cos(v.heading), rz = -Math.sin(v.heading);
    let forward = v.vx * fx + v.vz * fz, lateral = v.vx * rx + v.vz * rz;
    if (v.hp > 0) {
      const accelerating = throttle * forward >= 0;
      forward += throttle * (accelerating ? d.accel : d.brake) * dt;
      forward = clamp(forward, -d.reverse, d.maxSpeed);
    } else forward *= Math.exp(-dt * 4);
    if (Math.abs(throttle) < .03) forward *= Math.exp(-dt * .55);
    if (handbrake) forward *= Math.exp(-dt * .65);
    lateral *= Math.exp(-dt * (handbrake ? .2 : d.grip) * 12);
    v.heading -= axes.x * d.turnRate * Math.min(1, Math.abs(forward) / 8) * (forward < 0 ? -1 : 1) * dt;
    v.vx = Math.sin(v.heading) * forward + Math.cos(v.heading) * lateral; v.vz = Math.cos(v.heading) * forward - Math.sin(v.heading) * lateral;
    const oldX = v.x, oldZ = v.z;
    v.x = clamp(v.x + v.vx * dt, -147, 147); v.z = clamp(v.z + v.vz * dt, -147, 147);
    if (solve(v, v.radius, g.world.blocks, d.h + .5)) {
      const before = Math.hypot(v.vx, v.vz), actualX = (v.x - oldX) / Math.max(dt, .001), actualZ = (v.z - oldZ) / Math.max(dt, .001);
      v.vx = Math.abs(actualX) < Math.abs(v.vx) * .8 ? -v.vx * .13 : v.vx * .7;
      v.vz = Math.abs(actualZ) < Math.abs(v.vz) * .8 ? -v.vz * .13 : v.vz * .7;
      this.damage(v, before - Math.hypot(v.vx, v.vz));
    }
    v.speed = Math.hypot(v.vx, v.vz);
    v.body.rotation.z = v.kind === 'bike' ? axes.x * Math.min(.35, v.speed * .015) : v.kind === 'auto' ? Math.sin(g.time * 12) * Math.min(.035, v.speed * .004) : axes.x * v.speed * .0015;
    v.body.position.y = v.kind === 'auto' ? Math.abs(Math.sin(g.time * 11)) * Math.min(.06, v.speed * .006) : 0;
    for (const other of this.vehicles) if (other !== v && other.active) this.collide(v, other, VEHICLES[other.kind].mass, dt);
    for (const other of g.traffic?.cars || []) this.collide(v, other, VEHICLES[other.kind].mass, dt);
    for (const other of g.police?.units || []) if (other.active) this.collide(v, other, other.kind === 'officer' ? .2 : 1.2, dt, true);
  }
  collide(v: Vehicle, other: any, mass: number, _dt: number, police = false) {
    let dx = v.x - other.x, dz = v.z - other.z, distance = Math.hypot(dx, dz), radius = v.radius + other.radius;
    if (distance >= radius) return;
    if (distance < .01) { distance = .01; dx = .01; }
    dx /= distance; dz /= distance;
    const total = VEHICLES[v.kind].mass + mass, push = radius - distance;
    v.x += dx * push * mass / total; v.z += dz * push * mass / total;
    other.x -= dx * push * VEHICLES[v.kind].mass / total; other.z -= dz * push * VEHICLES[v.kind].mass / total;
    const impact = Math.max(0, -((v.vx - (other.vx || 0)) * dx + (v.vz - (other.vz || 0)) * dz));
    if (impact < .2) return;
    v.vx += dx * impact * 1.3 * mass / total; v.vz += dz * impact * 1.3 * mass / total;
    other.vx = (other.vx || 0) - dx * impact * VEHICLES[v.kind].mass / total; other.vz = (other.vz || 0) - dz * impact * VEHICLES[v.kind].mass / total;
    if (other.hitAt !== undefined) other.hitAt = this.g.time;
    if (other.speed !== undefined) other.speed *= .35;
    if (impact > 6 && this.g.time - v.damagedAt > .45) {
      other.hp = Math.max(0, other.hp - (impact - 6) * 3); this.damage(v, impact);
      if (police) this.g.wanted.crime(15);
      if (police && other.kind === 'roadblock' && impact > 12) { other.active = false; other.group.visible = false; this.g.notify('Roadblock cleared.', 'success'); }
    }
  }
  damage(v: Vehicle, impact: number) {
    const g = this.g;
    if (impact <= 6 || g.time - v.damagedAt < .45) return;
    const damage = (impact - 6) * 3 / Math.sqrt(VEHICLES[v.kind].mass);
    v.hp = Math.max(0, v.hp - damage); v.damagedAt = g.time;
    g.audio.hit(); if (this.current === v) g.combat.damagePlayer(damage * .3);
    g.effects.dust({ x: v.x, y: .7, z: v.z });
    if (impact > 10) g.events.emit('hit', { kind: 'vehicle', speed: impact, position: { x: v.x, z: v.z } });
    if (v.hp === 0) g.notify('Gaadi kharab. Press E to exit.', 'warning');
  }
  keepPlayerOutside(x: number, z: number, radius: number, speed: number) {
    const p = this.player, dx = p.x - x, dz = p.z - z, distance = Math.hypot(dx, dz), r = radius + .4;
    if (distance < r && distance > .001 && p.y < 1.7) {
      p.x = x + dx / distance * r; p.z = z + dz / distance * r; solve(p, .45, this.g.world.blocks);
      if (speed > 10 && this.g.time - this.collisionAt > 1) { this.collisionAt = this.g.time; this.g.combat.damagePlayer(Math.min(60, (speed - 10) * 3)); }
    }
  }
  keepPlayerOutsideVehicle(v: Vehicle) {
    const p = this.player; if (p.y > VEHICLES[v.kind].h + .6) return;
    const dx = p.x - v.x, dz = p.z - v.z, cos = Math.cos(v.heading), sin = Math.sin(v.heading);
    const local = { x: dx * cos - dz * sin, z: dx * sin + dz * cos }, d = VEHICLES[v.kind];
    if (solve(local, .45, [{ x: 0, z: 0, w: d.w, d: d.l, h: d.h + .5 }])) { p.x = v.x + local.x * cos + local.z * sin; p.z = v.z - local.x * sin + local.z * cos; solve(p, .45, this.g.world.blocks); }
  }
  place(v: Vehicle) { v.group.position.set(v.x, 0, v.z); v.group.rotation.y = v.heading; }
  respawn(point: Point) { if (this.current) { this.current.vx = 0; this.current.vz = 0; this.current = null; } Object.assign(this.player, { x: point.x, z: point.z, y: 0, vy: 0, vx: 0, vz: 0, heading: Math.PI }); this.model.root.visible = true; }
  dispose() {
    const shared = new Set(this.g.kit.geometries.values());
    const disposeModel = (root: any) => root.traverse((o: any) => { if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); });
    this.model.root.parent?.remove(this.model.root); disposeModel(this.model.root);
    this.vehicles.forEach(v => { v.group.parent?.remove(v.group); disposeModel(v.group); });
  }
}