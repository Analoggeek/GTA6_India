import { VEHICLES, WEAPONS, clamp } from './data';
import type { Game } from './game';
import type { WeaponKind } from './types';

type Hit = { type: 'building' | 'ped' | 'police' | 'vehicle'; ref: any; dist: number; point: any };

// ===== systems/combat =====
export class Combat {
  g: Game; weapon: WeaponKind = 'pistol'; hasRifle = false; aiming = false; lastShot = -10; reloadingUntil = 0;
  ammo = { pistol: { magazine: 12, reserve: 60 }, rifle: { magazine: 30, reserve: 120 }, melee: { magazine: 0, reserve: 0 } };
  health = 100; armour = 0; invincible = false; lastDamage = -10; flash = 0; marker = 0; dead = false; diedAt = 0; respawned = false; fireLatch = false;
  ray: any; box: any; v1: any; v2: any; v3: any; cameraRay: any;
  constructor(g: Game) { this.g = g; const T = g.T; this.ray = new T.Ray(); this.box = new T.Box3(); this.v1 = new T.Vector3(); this.v2 = new T.Vector3(); this.v3 = new T.Vector3(); this.cameraRay = new T.Raycaster(); }
  update(dt: number) {
    const g = this.g;
    this.flash = Math.max(0, this.flash - dt / .4); this.marker = Math.max(0, this.marker - dt);
    if (this.dead) {
      const elapsed = g.time - this.diedAt;
      if (elapsed >= 2.2 && !this.respawned) {
        this.respawned = true; this.health = 100; this.armour = 0; g.wanted.clear(); g.police.clear(); g.actors.respawn(g.world.hospital); g.input.yaw = Math.PI;
      }
      if (elapsed >= 3.3) { this.dead = false; g.notify('You are back. Take it easy out there.', 'success'); }
      return;
    }
    if (g.time - this.lastDamage > 6) this.health = Math.min(100, this.health + 5 * dt);
    this.aiming = !g.actors.current && (g.input.held.has('aim') || g.input.keys.has('KeyQ'));
    if (this.reloadingUntil && g.time >= this.reloadingUntil) {
      const ammo = this.ammo[this.weapon], needed = WEAPONS[this.weapon].magazine - ammo.magazine, amount = Math.min(needed, ammo.reserve);
      ammo.magazine += amount; ammo.reserve -= amount; this.reloadingUntil = 0; g.audio.reload();
    }
    const fire = g.input.held.has('fire') || g.input.keys.has('KeyF');
    if (fire && (!this.fireLatch || this.weapon === 'rifle' || this.weapon === 'melee')) this.fire();
    this.fireLatch = fire;
  }
  select(weapon: WeaponKind) {
    if (weapon === 'rifle' && !this.hasRifle) { this.g.notify('Rifle is locked. Press G in debug mode to equip.', 'info'); return; }
    this.weapon = weapon; this.reloadingUntil = 0; this.g.audio.reload();
  }
  cycle() { const list: WeaponKind[] = this.hasRifle ? ['pistol', 'rifle', 'melee'] : ['pistol', 'melee']; this.select(list[(list.indexOf(this.weapon) + 1) % list.length]); }
  giveRifle() { this.hasRifle = true; this.ammo.rifle = { magazine: 30, reserve: 120 }; this.select('rifle'); this.g.notify('Street rifle equipped. Hold Fire for automatic fire.', 'success'); }
  reload() {
    const a = this.ammo[this.weapon];
    if (this.weapon === 'melee' || this.reloadingUntil || a.magazine >= WEAPONS[this.weapon].magazine) return;
    if (a.reserve <= 0) { this.g.notify('No reserve ammunition. Switch to melee.', 'warning'); return; }
    this.reloadingUntil = this.g.time + 1.2; this.g.audio.reload();
  }
  fire() {
    const g = this.g, definition = WEAPONS[this.weapon];
    if (this.dead || g.paused) return;
    if (g.actors.current) { g.notify('Gaadi se firing nahi ho sakti.', 'info'); return; }
    if (g.time - this.lastShot < 1 / definition.rate || this.reloadingUntil) return;
    if (this.weapon === 'melee') { this.lastShot = g.time; this.melee(); return; }
    const ammo = this.ammo[this.weapon];
    if (ammo.magazine <= 0) { this.reload(); return; }
    this.lastShot = g.time; ammo.magazine--; g.audio.shot(this.weapon === 'rifle');
    const p = g.actors.player;
    this.cameraRay.setFromCamera({ x: 0, y: 0 }, g.camera);
    const screenHit = this.rayHit(this.cameraRay.ray.origin, this.cameraRay.ray.direction, definition.range + 15);
    const playerDepth = Math.hypot(g.camera.position.x - p.x, g.camera.position.y - p.y - 1.38, g.camera.position.z - p.z);
    const target = screenHit && screenHit.dist > playerDepth - .6 ? this.v3.copy(screenHit.point) : this.v3.copy(this.cameraRay.ray.direction).multiplyScalar(definition.range).add(this.cameraRay.ray.origin);
    const origin = this.v1.set(p.x + Math.cos(g.input.yaw) * .35 - Math.sin(g.input.yaw) * .5, p.y + 1.38, p.z - Math.sin(g.input.yaw) * .35 - Math.cos(g.input.yaw) * .5);
    const direction = this.v2.copy(target).sub(origin).normalize(), spread = definition.spread * (this.aiming ? .5 : 1);
    direction.x += (Math.random() - .5) * spread; direction.y += (Math.random() - .5) * spread; direction.z += (Math.random() - .5) * spread; direction.normalize();
    const hit = this.rayHit(origin, direction, definition.range);
    const endpoint = hit ? hit.point : this.v3.copy(direction).multiplyScalar(definition.range).add(origin);
    g.effects.trace(origin, endpoint); g.effects.dust(this.v3.copy(origin).addScaledVector(direction, .3), '#ffdd8b');
    if (hit) this.applyHit(hit, definition.damage);
    if (ammo.magazine === 0) this.reload();
  }
  melee() {
    const g = this.g, p = g.actors.player, forwardX = -Math.sin(g.input.yaw), forwardZ = -Math.cos(g.input.yaw);
    const candidates: { type: 'ped' | 'police'; ref: any }[] = [
      ...g.peds.people.filter(v => v.down < 0).map(ref => ({ type: 'ped' as const, ref })),
      ...g.police.units.filter(v => v.active && v.kind === 'officer' && v.hp > 0).map(ref => ({ type: 'police' as const, ref })),
    ];
    for (const c of candidates) {
      const dx = c.ref.x - p.x, dz = c.ref.z - p.z, distance = Math.hypot(dx, dz);
      if (distance > 2.5 || (dx * forwardX + dz * forwardZ) / (distance || 1) < Math.SQRT1_2) continue;
      if (!this.clearLine(p.x, p.z, c.ref.x, c.ref.z)) continue;
      this.applyHit({ ...c, dist: distance, point: new g.T.Vector3(c.ref.x, 1, c.ref.z) }, 20);
    }
    g.audio.beep(130, .08, 'triangle', .2); g.actors.model.arm.rotation.x = -1.5;
  }
  applyHit(hit: Hit, damage: number) {
    const g = this.g;
    if (hit.type === 'building') { g.effects.dust(hit.point); return; }
    this.marker = .15; g.effects.dust(hit.point, '#f6e6b6');
    if (hit.type === 'ped') g.peds.hurt(hit.ref, damage);
    if (hit.type === 'police') g.police.hurt(hit.ref, damage);
    if (hit.type === 'vehicle') { hit.ref.hp = Math.max(0, hit.ref.hp - damage); g.events.emit('hit', { kind: 'vehicle', speed: 0, position: { x: hit.ref.x, z: hit.ref.z } }); }
  }
  // One nearest-hit query is used for both weapon targeting and bullet occlusion.
  rayHit(origin: any, dir: any, maxDist: number): Hit | null {
    const g = this.g; this.ray.set(origin, dir); let result: Hit | null = null, nearest = maxDist;
    const accept = (type: Hit['type'], ref: any, distance: number) => {
      if (distance >= 0 && distance < nearest) { nearest = distance; result = { type, ref, dist: distance, point: origin.clone().addScaledVector(dir, distance) }; }
    };
    for (const b of g.world.blocks) {
      this.box.min.set(b.x - b.w / 2, b.minY || 0, b.z - b.d / 2); this.box.max.set(b.x + b.w / 2, b.h, b.z + b.d / 2);
      const point = this.ray.intersectBox(this.box, new g.T.Vector3()); if (point) accept('building', b, point.distanceTo(origin));
    }
    for (const p of g.peds.people) if (p.down < 0) accept('ped', p, this.capsuleHit(origin, dir, p.x, p.z, .4, 1.8));
    for (const u of g.police.units) if (u.active && u.hp > 0) accept('police', u, u.kind === 'officer' ? this.capsuleHit(origin, dir, u.x, u.z, .4, 1.8) : this.cylinderHit(origin, dir, u.x, u.z, 1.8, 1.5));
    for (const v of [...g.actors.vehicles, ...g.traffic.cars]) if (v.hp > 0) accept('vehicle', v, this.cylinderHit(origin, dir, v.x, v.z, VEHICLES[v.kind].l / 2, v.kind === 'bus' ? 2.8 : 1.5));
    return result;
  }
  capsuleHit(o: any, d: any, x: number, z: number, radius: number, height: number) {
    const ox = o.x - x, oz = o.z - z, a = d.x * d.x + d.z * d.z, b = 2 * (ox * d.x + oz * d.z), c = ox * ox + oz * oz - radius * radius;
    let nearest = Infinity;
    const discriminant = b * b - 4 * a * c;
    if (discriminant >= 0 && a > .000001) {
      const root = Math.sqrt(discriminant);
      for (const t of [(-b - root) / (2 * a), (-b + root) / (2 * a)]) { const y = o.y + d.y * t; if (t >= 0 && y >= Math.min(radius, height / 2) && y <= Math.max(height - radius, height / 2)) nearest = Math.min(nearest, t); }
    }
    const capRadius = Math.min(radius, height / 2);
    for (const y of [capRadius, height - capRadius]) {
      const oy = o.y - y, projection = ox * d.x + oy * d.y + oz * d.z, value = projection * projection - (ox * ox + oy * oy + oz * oz - radius * radius);
      if (value < 0) continue;
      const t = -projection - Math.sqrt(value); if (t >= 0) nearest = Math.min(nearest, t);
    }
    return nearest;
  }
  cylinderHit(o: any, d: any, x: number, z: number, radius: number, height: number) {
    const ox = o.x - x, oz = o.z - z, a = d.x * d.x + d.z * d.z, b = 2 * (ox * d.x + oz * d.z), c = ox * ox + oz * oz - radius * radius;
    let nearest = Infinity;
    const discriminant = b * b - 4 * a * c;
    if (discriminant >= 0 && a > .000001) for (const t of [(-b - Math.sqrt(discriminant)) / (2 * a), (-b + Math.sqrt(discriminant)) / (2 * a)]) {
      const y = o.y + t * d.y; if (t >= 0 && y >= 0 && y <= height) nearest = Math.min(nearest, t);
    }
    if (Math.abs(d.y) > .000001) for (const y of [0, height]) {
      const t = (y - o.y) / d.y, px = ox + d.x * t, pz = oz + d.z * t;
      if (t >= 0 && px * px + pz * pz <= radius * radius) nearest = Math.min(nearest, t);
    }
    return nearest;
  }
  clearLine(x: number, z: number, tx: number, tz: number) {
    const origin = this.v1.set(x, 1.4, z), direction = this.v2.set(tx - x, 0, tz - z), length = direction.length();
    if (length < .01) return true;
    direction.normalize(); this.ray.set(origin, direction);
    for (const b of this.g.world.blocks) {
      this.box.min.set(b.x - b.w / 2, b.minY || 0, b.z - b.d / 2); this.box.max.set(b.x + b.w / 2, b.h, b.z + b.d / 2);
      const result = this.ray.intersectBox(this.box, this.v3); if (result && result.distanceTo(origin) < length - .5) return false;
    }
    return true;
  }
  // ===== systems/health =====
  damagePlayer(amount: number) {
    if (this.invincible || this.dead) return;
    const absorbed = Math.min(this.armour, amount * .5); this.armour -= absorbed; this.health = clamp(this.health - (amount - absorbed), 0, 100);
    this.lastDamage = this.g.time; this.flash = 1;
    try { navigator.vibrate?.(60); } catch { /* Vibration is optional. */ }
    if (this.health <= 0) this.die();
  }
  die() { if (this.dead) return; this.health = 0; this.dead = true; this.diedAt = this.g.time; this.respawned = false; this.aiming = false; this.g.input.held.clear(); this.g.events.emit('died'); }
  deathOpacity() { if (!this.dead) return 0; const elapsed = this.g.time - this.diedAt; return elapsed < 2.2 ? Math.min(1, elapsed / 2) : Math.max(0, 1 - (elapsed - 2.2)); }
}