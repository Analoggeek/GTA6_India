import { solve } from './core';
import { ROAD, VEHICLES, VEHICLE_KINDS, angleLerp, hash, lerp, pickVehicle, seeded } from './data';
import { trafficGeometry, trafficLightGeometry } from './models';
import type { Game } from './game';
import type { TrafficCar, VehicleKind } from './types';

const DIRECTIONS = [{ x: 0, z: -1 }, { x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }];

// ===== world/lights =====
export class TrafficLights {
  g: Game; root: any; poles: any; heads: any; bulbs: any; dummy: any; color: any; redAt = -10;
  constructor(g: Game) {
    this.g = g; const T = g.T; this.root = new T.Group(); g.scene.add(this.root); this.dummy = new T.Object3D(); this.color = new T.Color();
    this.poles = new T.InstancedMesh(g.kit.geo('box'), g.kit.mc('#4c5d53', { pbr: 'metal' }), 32);
    this.heads = new T.InstancedMesh(g.kit.geo('box'), g.kit.mc('#3b4943', { pbr: 'metal' }), 32);
    this.bulbs = new T.InstancedMesh(g.kit.geo('box'), g.kit.mc('#ffffff', { pbr: 'emissive', emissive: '#ffffff', emissiveIntensity: 1.4 }), 96);
    for (const m of [this.poles, this.heads, this.bulbs]) { m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; this.root.add(m); }
  }
  state(x: number, z: number, direction: number) {
    const index = Math.round(x / ROAD) * 9 + Math.round(z / ROAD), offset = ((index * 3.7) % 26 + 26) % 26;
    const cycle = (this.g.time + offset + (direction % 2 ? 13 : 0)) % 26;
    return cycle < 12 ? 'green' : cycle < 14 ? 'yellow' : 'red';
  }
  update() {
    const p = this.g.position(), d = this.dummy;
    const points = this.g.world.intersections.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < 90).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 32);
    for (let i = 0; i < 32; i++) {
      const pt = points[i]; d.rotation.set(0, 0, 0);
      d.position.set(pt ? pt.x + 6 : 0, 2.1, pt ? pt.z + 6 : 0); d.scale.set(pt ? .11 : 0, 4.2, .11); d.updateMatrix(); this.poles.setMatrixAt(i, d.matrix);
      d.position.y = 4; d.scale.set(pt ? .42 : 0, 1.05, .37); d.updateMatrix(); this.heads.setMatrixAt(i, d.matrix);
      const state = pt ? this.state(pt.x, pt.z, 0) : '';
      for (let j = 0; j < 3; j++) {
        const names = ['red', 'yellow', 'green']; const colors = ['#df755a', '#e7bc54', '#9cbd71'];
        d.position.set(pt ? pt.x + 6 : 0, 4.33 - j * .32, pt ? pt.z + 6.2 : 0); d.scale.set(pt ? .24 : 0, .2, .04); d.updateMatrix(); this.bulbs.setMatrixAt(i * 3 + j, d.matrix); this.bulbs.setColorAt(i * 3 + j, this.color.set(state === names[j] ? colors[j] : '#536052').convertSRGBToLinear());
      }
    }
    for (const m of [this.poles, this.heads, this.bulbs]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    const v = this.g.actors.current;
    if (v && v.speed > 8 && this.g.time - this.redAt > 4 && this.g.police.canSee()) {
      const x = Math.round(v.x / ROAD) * ROAD, z = Math.round(v.z / ROAD) * ROAD;
      const direction = Math.abs(v.vx) > Math.abs(v.vz) ? 1 : 0;
      if (Math.hypot(v.x - x, v.z - z) < 3 && this.state(x, z, direction) !== 'green') { this.redAt = this.g.time; this.g.wanted.crime(10); }
    }
  }
  dispose() { this.root.parent?.remove(this.root); [this.poles, this.heads, this.bulbs].forEach(m => m.dispose?.()); }
}

// ===== entities/traffic =====
export class Traffic {
  g: Game; cars: TrafficCar[] = []; root: any; meshes = new Map<VehicleKind, any>(); lightMeshes = new Map<VehicleKind, any>(); dummy: any; rng: () => number;
  lights: TrafficLights;
  constructor(g: Game) {
    this.g = g; const T = g.T; this.root = new T.Group(); g.scene.add(this.root); this.dummy = new T.Object3D(); this.rng = seeded(hash(g.city.name + 'traffic'));
    const count = g.city.tier === 'metro' ? 40 : g.city.tier === 'big' ? 20 : 8;
    for (const kind of VEHICLE_KINDS) {
      const mesh = new T.InstancedMesh(trafficGeometry(g.kit, kind), g.kit.mc('#ffffff', { vertexColors: true, pbr: 'paint' }), count);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; this.root.add(mesh); this.meshes.set(kind, mesh);
      const lights = new T.InstancedMesh(trafficLightGeometry(g.kit, kind), g.kit.mc('#ffffff', { vertexColors: true, pbr: 'emissive', emissive: '#ffffff', emissiveIntensity: 1.35 }), count);
      lights.instanceMatrix.setUsage(T.DynamicDrawUsage); lights.frustumCulled = false; this.root.add(lights); this.lightMeshes.set(kind, lights);
    }
    for (let i = 0; i < count; i++) {
      const kind = pickVehicle(this.rng());
      const car: TrafficCar = { kind, x: 0, z: 0, heading: 0, direction: 0, speed: 0, maxSpeed: 8, hp: VEHICLES[kind].maxHP, lane: 1.5, target: { x: 0, z: 0 }, from: { x: 0, z: 0 }, turn: 0, wait: 0, vx: 0, vz: 0, hitAt: -10, deadAt: -1, radius: kind === 'bus' ? 2.6 : kind === 'bike' ? .7 : 1.45 };
      this.recycle(car, i < 8); this.cars.push(car);
    }
    this.lights = new TrafficLights(g); this.draw();
  }
  recycle(car: TrafficCar, near = false) {
    const r = this.rng, p = this.g.position();
    for (let n = 0; n < 45; n++) {
      const from = { x: (Math.floor(r() * 7) - 3) * ROAD, z: (Math.floor(r() * 7) - 3) * ROAD };
      const direction = Math.floor(r() * 4), d = DIRECTIONS[direction];
      const t = r() * .65 + .15, x = from.x + d.x * ROAD * t + d.z * 1.5, z = from.z + d.z * ROAD * t - d.x * 1.5;
      const distance = Math.hypot(x - p.x, z - p.z);
      if ((!near && (distance < 45 || distance > 70)) || (near && (distance < 12 || distance > 70))) continue;
      car.x = x; car.z = z; car.from = from; car.direction = direction; car.heading = Math.atan2(d.x, d.z); car.target.x = from.x + d.x * ROAD + d.z * 1.5; car.target.z = from.z + d.z * ROAD - d.x * 1.5;
      car.maxSpeed = (this.g.city.tier === 'small' ? 6 : 8) + r() * (this.g.city.tier === 'metro' ? 8 : this.g.city.tier === 'big' ? 6 : 4);
      car.speed = car.maxSpeed * .5; car.hp = VEHICLES[car.kind].maxHP; car.deadAt = -1; car.turn = 0; return;
    }
    car.x = -1.5; car.z = p.z - 57; car.from = { x: 0, z: Math.round(car.z / ROAD) * ROAD }; car.direction = 0; car.target = { x: -1.5, z: car.from.z - ROAD }; car.heading = Math.PI; car.speed = 5;
  }
  update(dt: number) {
    const g = this.g, p = g.position();
    for (const car of this.cars) {
      if (Math.hypot(car.x - p.x, car.z - p.z) > 74) { this.recycle(car); continue; }
      if (car.hp <= 0) {
        car.speed *= Math.exp(-dt * 4);
        if (car.deadAt < 0) car.deadAt = g.time;
        if (Math.floor(g.time * 8) !== Math.floor((g.time - dt) * 8)) { g.effects.puff(car.x, 1, car.z, true); g.effects.dust({ x: car.x, y: .5, z: car.z }, '#e8aa52'); }
        if (g.time - car.deadAt > 5) this.recycle(car);
        continue;
      }
      if (g.time - car.hitAt < .6) {
        car.x += car.vx * dt; car.z += car.vz * dt; car.vx *= Math.exp(-dt * 2); car.vz *= Math.exp(-dt * 2); car.speed = Math.hypot(car.vx, car.vz); solve(car, car.radius, g.world.blocks);
        continue;
      }
      const d = DIRECTIONS[car.direction], distance = Math.hypot(car.target.x - car.x, car.target.z - car.z);
      let desired = car.maxSpeed;
      const intersection = { x: Math.round(car.target.x / ROAD) * ROAD, z: Math.round(car.target.z / ROAD) * ROAD };
      const stopDistance = 6 + VEHICLES[car.kind].l / 2, signal = this.lights.state(intersection.x, intersection.z, car.direction);
      if (signal === 'green' && distance < stopDistance + .5) car.turn = 1;
      if (distance < stopDistance + 9 && distance > 3 && !car.turn && signal !== 'green') { desired = Math.max(0, (distance - stopDistance) * 1.6); if (distance < stopDistance + .2) car.speed = 0; }
      for (const other of this.cars) {
        if (other === car || other.direction !== car.direction) continue;
        const dx = other.x - car.x, dz = other.z - car.z, ahead = dx * d.x + dz * d.z, lateral = Math.abs(dx * d.z - dz * d.x);
        const gap = ahead - (VEHICLES[car.kind].l + VEHICLES[other.kind].l) * .5;
        if (ahead > 0 && lateral < 1.6 && gap < 10) desired = Math.min(desired, gap < 1.5 ? 0 : Math.max(0, other.speed + (gap - 5) * 1.4));
      }
      if (Math.hypot(car.x - p.x, car.z - p.z) < 5) {
        const ahead = (p.x - car.x) * d.x + (p.z - car.z) * d.z;
        if (ahead > 0 && Math.abs((p.x - car.x) * d.z - (p.z - car.z) * d.x) < 2.2) desired = Math.min(desired, Math.max(0, ahead - 2.8));
      }
      car.speed = lerp(car.speed, Math.max(0, desired), Math.min(1, dt * 2));
      const dx = car.target.x - car.x, dz = car.target.z - car.z, dist = Math.hypot(dx, dz) || 1;
      car.heading = angleLerp(car.heading, Math.atan2(dx, dz), Math.min(1, dt * 5));
      car.vx = dx / dist * car.speed; car.vz = dz / dist * car.speed;
      car.x += car.vx * dt; car.z += car.vz * dt;
      if (solve(car, car.radius, g.world.blocks, VEHICLES[car.kind].h + .5)) {
        car.speed = 0; car.wait += dt;
        if (car.wait > 1) { this.next(car, true); car.wait = 0; }
      } else car.wait = 0;
      if (distance < 1.3) this.next(car);
      if (!g.actors.current) g.actors.keepPlayerOutside(car.x, car.z, car.radius, car.speed);
    }
    this.draw(); this.lights.update();
  }
  next(car: TrafficCar, reverse = false) {
    const r = this.rng, center = { x: Math.round(car.target.x / ROAD) * ROAD, z: Math.round(car.target.z / ROAD) * ROAD };
    let direction = (car.direction + (reverse ? 2 : r() < .52 ? 0 : r() < .5 ? 1 : 3)) % 4;
    const allowed = [car.direction, (car.direction + 1) % 4, (car.direction + 3) % 4].filter(index => { const d = DIRECTIONS[index]; return Math.abs(center.x + d.x * ROAD) <= 108 && Math.abs(center.z + d.z * ROAD) <= 108; });
    if (!reverse && !allowed.includes(direction) && allowed.length) direction = allowed[Math.floor(r() * allowed.length)];
    const d = DIRECTIONS[direction]; car.direction = direction; car.from = center; car.turn = 0;
    car.target.x = center.x + d.x * ROAD + d.z * 1.5; car.target.z = center.z + d.z * ROAD - d.x * 1.5;
  }
  draw() {
    const counts = Object.fromEntries(VEHICLE_KINDS.map(kind => [kind, 0])) as Record<VehicleKind, number>, d = this.dummy;
    for (const car of this.cars) {
      const kind = car.kind, index = counts[kind]++;
      d.position.set(car.x, 0, car.z); d.rotation.set(0, car.heading, 0); d.scale.setScalar(1); d.updateMatrix();
      this.meshes.get(kind).setMatrixAt(index, d.matrix); this.lightMeshes.get(kind)?.setMatrixAt(index, d.matrix);
    }
    this.meshes.forEach((mesh, kind) => {
      mesh.count = counts[kind]; mesh.instanceMatrix.needsUpdate = true;
      const lights = this.lightMeshes.get(kind); if (lights) { lights.count = counts[kind]; lights.instanceMatrix.needsUpdate = true; }
    });
  }
  dispose() {
    this.root.parent?.remove(this.root);
    this.meshes.forEach(m => { m.dispose?.(); m.geometry.dispose(); });
    this.lightMeshes.forEach(m => { m.dispose?.(); m.geometry.dispose(); });
    this.lights.dispose();
  }
}
