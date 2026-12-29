import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--enable-webgl', '--use-angle=swiftshader', '--ignore-certificate-errors'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [], results = [];
page.on('pageerror', e => errors.push(e.stack));
async function test(name, fn) { try { await fn(); results.push({ name, status: 'passed' }); console.log(`PASS ${name}`); } catch (e) { results.push({ name, status: 'failed', error: e.message }); console.log(`FAIL ${name}: ${e.message}`); } }
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' }); await page.waitForFunction(() => !!window.bharat);
await page.evaluate(() => { const g = window.bharat; cancelAnimationFrame(g.frameID); g.audio.enabled = false; g.time = 10; });

await test('Wanted heat follows all five thresholds and caps at 100', async () => {
  const data = await page.evaluate(() => { const g = window.bharat, levels = []; g.wanted.clear(); for (const amount of [9, 1, 15, 20, 25, 30, 100]) { g.wanted.crime(amount); levels.push([g.wanted.heat, g.wanted.stars]); } return levels; });
  assert.deepEqual(data, [[9, 0], [10, 1], [25, 2], [45, 3], [70, 4], [100, 5], [100, 5]]);
});
await test('Heat decays at 5 per second only when out of sight', async () => {
  const data = await page.evaluate(() => { const g = window.bharat; g.police.clear(); g.wanted.setStars(2); g.wanted.lastCrime = g.time - 11; g.wanted.update(2); const escaped = g.wanted.heat; g.wanted.setStars(2); g.wanted.lastCrime = g.time - 11; g.police.spawn('car', { x: 0, z: 22 }); g.wanted.update(2); return { escaped, observed: g.wanted.heat }; });
  assert.equal(data.escaped, 15); assert.equal(data.observed, 25);
});
await test('Five-star roadblocks and police never exceed eight active slots', async () => {
  const data = await page.evaluate(() => { const g = window.bharat; g.police.clear(); g.wanted.setStars(5); for (let i = 0; i < 300; i++) { g.time += .025; g.police.update(.025); } g.police.roadblock(); g.police.roadblock(); return { count: g.police.units.filter(u => u.active).length, blocks: g.police.units.filter(u => u.active && u.kind === 'roadblock').length }; });
  assert(data.count <= 8); assert.equal(data.blocks, 2);
});
await test('An officer arrests after three seconds and resets the player to the centre', async () => {
  const data = await page.evaluate(() => { const g = window.bharat; g.police.clear(); g.wanted.setStars(3); g.actors.respawn({ x: 0, z: 14 }); g.police.spawn('officer', { x: 0, z: 14 }); const u = g.police.units.find(u => u.active); u.fireAt = g.time + 100; for (let i = 0; i < 129; i++) { g.time += .025; g.police.update(.025); } return { stars: g.wanted.stars, x: g.actors.player.x, z: g.actors.player.z, message: g.message }; });
  assert.equal(data.stars, 0); assert.equal(data.x, 0); assert.equal(data.z, 0); assert.match(data.message, /Pakde gaye/);
});
await test('All four vehicle definitions reach their different top speeds', async () => {
  const speeds = await page.evaluate(() => {
    const g = window.bharat, v = g.actors.vehicles[0]; g.police.clear(); g.wanted.clear(); [...g.traffic.cars, ...g.actors.vehicles].forEach(o => { o.x = 100; o.z = 100; });
    const result = {}, hp = { car: 100, auto: 80, bike: 45, bus: 300 };
    for (const kind of ['car', 'auto', 'bike', 'bus']) { Object.assign(v, { kind, x: 0, z: 100, heading: Math.PI, vx: 0, vz: 0, radius: 1, hp: hp[kind] }); g.actors.current = v; for (let i = 0; i < 200; i++) { g.time += .025; g.actors.drive(v, { x: 0, z: -1 }, .025); } result[kind] = v.speed; }
    g.actors.current = null; return result;
  });
  for (const [kind, expected] of Object.entries({ car: 30, auto: 18, bike: 35, bus: 20 })) assert(Math.abs(speeds[kind] - expected) < .1, `${kind}: ${speeds[kind]}`);
});
await test('Popular Indian cars have procedural models in traffic and parked vehicles', async () => {
  const data = await page.evaluate(async () => {
    const { INDIAN_CAR_KINDS } = await import('/src/game/indianCars.ts');
    const { VEHICLES } = await import('/src/game/data.ts');
    const g = window.bharat;
    return {
      models: INDIAN_CAR_KINDS.map(kind => ({ kind, name: VEHICLES[kind].name, vertices: g.traffic.meshes.get(kind)?.geometry.attributes.position.count || 0, lights: g.traffic.lightMeshes.get(kind)?.geometry.attributes.position.count || 0 })),
      parked: g.actors.vehicles.map(v => v.kind), traffic: g.traffic.cars.map(v => v.kind), meshCount: g.traffic.meshes.size,
    };
  });
  assert.equal(data.models.length, 8); assert.equal(data.meshCount, 12);
  for (const model of data.models) { assert(model.name.length > 5); assert(model.vertices > 1000, `${model.kind} has no procedural geometry`); assert(model.lights > 0, `${model.kind} has no lights`); }
  const present = new Set([...data.parked, ...data.traffic]);
  assert(data.models.every(model => present.has(model.kind)), 'A popular model is missing from traffic or parked vehicles');
  assert(data.models.find(model => model.kind === 'nexon').lights < 500, 'Nexon paint was classified as an emissive light');
});
await test('Handbrake preserves more lateral motion for drifting', async () => {
  const data = await page.evaluate(() => { const g = window.bharat, v = g.actors.vehicles[0]; Object.assign(v, { kind: 'car', x: 0, z: 80, heading: Math.PI, vx: 10, vz: -15, hp: 100 }); g.actors.current = v; g.actors.drive(v, { x: 0, z: 0 }, .2); const grip = Math.abs(v.vx); Object.assign(v, { x: 0, z: 80, vx: 10, vz: -15 }); g.input.held.add('jump'); g.actors.drive(v, { x: 0, z: 0 }, .2); g.input.held.clear(); const drift = Math.abs(v.vx); g.actors.current = null; return { grip, drift }; });
  assert(data.drift > data.grip * 2);
});
await test('Building crashes damage the vehicle and its occupant; smoke is pooled', async () => {
  const data = await page.evaluate(() => { const g = window.bharat, v = g.actors.vehicles[0]; Object.assign(v, { kind: 'car', x: 6.5, z: 18, heading: Math.PI / 2, vx: 27, vz: 0, radius: 1.65, hp: 100, damagedAt: -10 }); g.combat.health = 100; g.combat.armour = 0; g.actors.current = v; g.actors.drive(v, { x: 0, z: -1 }, .1); const hp = v.hp, playerHP = g.combat.health; v.hp = 30; for (let i = 0; i < 4; i++) { g.time += .1; g.actors.update(.1); } g.actors.current = null; return { hp, playerHP, smoke: g.effects.smokePool.some(p => p.life > 0), count: g.effects.smoke.count, tracers: g.effects.tracers.count, sparks: g.effects.sparks.count }; });
  assert(data.hp < 100); assert(data.playerHP < 100); assert(data.smoke); assert.equal(data.count, 30); assert.equal(data.tracers, 20); assert.equal(data.sparks, 10);
});
await test('Traffic stops at red and proceeds at green', async () => {
  const data = await page.evaluate(() => {
    const g = window.bharat, c = g.traffic.cars[0], lights = g.traffic.lights, oldState = lights.state; g.actors.current = null; g.actors.respawn({ x: 0, z: 40 }); g.police.clear(); g.wanted.clear();
    g.traffic.cars.forEach(o => { o.x = 100; o.z = 100; }); Object.assign(c, { kind: 'car', x: -1.5, z: 24, heading: Math.PI, direction: 0, speed: 12, maxSpeed: 12, turn: 0, hp: 100, hitAt: -10, target: { x: -1.5, z: 0 }, from: { x: 0, z: 36 } });
    lights.state = () => 'red'; for (let i = 0; i < 200; i++) { g.time += .025; g.traffic.update(.025); } const stopped = { z: c.z, speed: c.speed }; lights.state = () => 'green'; for (let i = 0; i < 80; i++) { g.time += .025; g.traffic.update(.025); } const moved = c.z; lights.state = oldState; return { ...stopped, moved };
  });
  assert(data.z > 7.5, `red-line z ${data.z}`); assert(data.speed < .1, `red-line speed ${data.speed}`); assert(data.moved < data.z - 3, `green z ${data.moved}`);
});
await test('Melee affects only enemies in the front 90-degree cone', async () => {
  const data = await page.evaluate(() => { const g = window.bharat; g.actors.respawn({ x: 0, z: 10 }); g.input.yaw = 0; g.peds.people.forEach(p => { p.x = 90; p.z = 90; p.down = -1; p.hp = 30; }); [[0, 8], [0, 11], [2, 10]].forEach(([x, z], i) => Object.assign(g.peds.people[i], { x, z })); g.combat.weapon = 'melee'; g.combat.lastShot = -10; g.combat.fire(); return g.peds.people.slice(0, 3).map(p => p.hp); });
  assert.deepEqual(data, [10, 30, 30]);
});
await test('Ray hit returns the nearest building before a character behind it', async () => {
  const data = await page.evaluate(() => { const g = window.bharat; g.police.clear(); [...g.traffic.cars, ...g.actors.vehicles].forEach(o => { o.x = 90; o.z = 90; }); g.peds.people.forEach(p => { p.x = 90; p.z = 90; }); Object.assign(g.peds.people[0], { x: 20, z: 18, down: -1 }); const hit = g.combat.rayHit(new g.T.Vector3(0, 1.4, 18), new g.T.Vector3(1, 0, 0), 60); return hit && { type: hit.type, dist: hit.dist }; });
  assert.equal(data.type, 'building'); assert(data.dist < 10);
});
await test('Quality modes update soft shadows and adapt to the viewport', async () => {
  const applyQuality = quality => page.evaluate(q => {
    const g = window.bharat; g.setQuality(q); g.renderer.render(g.scene, g.camera);
    return { quality: g.shadowQuality, mobile: g.shadowMobile, enabled: g.renderer.shadowMap.enabled, cast: g.sun.castShadow, size: g.sun.shadow.mapSize.x, extent: g.sun.shadow.camera.right, projection: g.sun.shadow.camera.projectionMatrix.elements[0], max: g.renderer.capabilities.maxTextureSize, mapped: !!g.sun.shadow.map };
  }, quality);
  try {
    let state = await applyQuality('high');
    assert(state.enabled && state.cast && state.mapped); assert.equal(state.size, Math.min(4096, state.max)); assert.equal(state.extent, 42); assert(Math.abs(state.projection - 1 / 42) < 1e-6);
    state = await applyQuality('low'); assert(!state.enabled && !state.cast && !state.mapped);
    state = await applyQuality('balanced'); assert(state.enabled && state.cast && state.mapped); assert.equal(state.size, Math.min(2048, state.max)); assert.equal(state.extent, 55);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForFunction(() => window.bharat.shadowMobile);
    state = await applyQuality('balanced'); assert.equal(state.size, Math.min(1024, state.max));
    state = await applyQuality('high'); assert.equal(state.size, Math.min(2048, state.max));
  } finally {
    await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForFunction(() => !window.bharat.shadowMobile); await applyQuality('balanced');
  }
});
await test('A city generates the same building footprints on every visit', async () => {
  const equal = await page.evaluate(async () => { const { CITIES } = await import('/src/game/data.ts'), g = window.bharat; const original = JSON.stringify(g.world.blocks); g.createCity(CITIES[6]); g.createCity(CITIES[0]); return original === JSON.stringify(g.world.blocks); }); assert(equal);
});
await test('Emissive materials and particle bursts use pooled animated resources', async () => {
  const data = await page.evaluate(() => {
    const g = window.bharat, materials = new Set(); let emissiveMeshes = 0;
    g.scene.traverse(o => {
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list) if (m?.isMeshStandardMaterial && m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0 && m.emissiveIntensity > 0) { materials.add(m); if (o.isMesh) emissiveMeshes++; }
    });
    const start = g.effects.di; g.effects.dust({ x: 0, y: 2, z: 0 }, '#ffd27a');
    const burst = Array.from({ length: 3 }, (_, n) => g.effects.sparkPool[(start + n) % g.effects.sparkPool.length]);
    const before = burst.map(p => ({ x: p.x, y: p.y, z: p.z })); burst.forEach(p => { p.fresh = false; }); g.effects.update(.1);
    const moved = burst.some((p, i) => Math.hypot(p.x - before[i].x, p.y - before[i].y, p.z - before[i].z) > .001);
    return { emissiveMaterials: materials.size, emissiveMeshes, trafficLights: g.traffic.lightMeshes.size, bulbIntensity: g.traffic.lights.bulbs.material.emissiveIntensity, policeMaterials: !!(g.police.flashMaterial && g.police.flashMaterialBlue), burstAlive: burst.filter(p => p.life > 0).length, moved, sparkCapacity: g.effects.sparks.count, smokeCapacity: g.effects.smoke.count, tracerCapacity: g.effects.tracers.count, additive: g.effects.sparks.material.blending === g.T.AdditiveBlending };
  });
  assert(data.emissiveMaterials > 0 && data.emissiveMeshes > 0); assert(data.trafficLights >= 4); assert(data.bulbIntensity > 1); assert(data.policeMaterials); assert(data.burstAlive > 0 && data.moved); assert.equal(data.sparkCapacity, 10); assert.equal(data.smokeCapacity, 30); assert.equal(data.tracerCapacity, 20); assert(data.additive);
});
await test('Advanced PBR, HDRI, reflection and post-processing respect quality', async () => {
  const data = await page.evaluate(() => {
    const g = window.bharat, paint = g.kit.mc('#ffffff', { vertexColors: true, pbr: 'paint' }), terrain = g.kit.mc('#ffffff', { pbr: 'terrain' }), hdri = g.kit.environment;
    g.setQuality('high'); g.renderFrame(.016);
    const high = { bloom: g.pipeline.bloomPass.enabled, fog: g.pipeline.fogPass.enabled, dof: g.pipeline.dofPass.enabled, reflection: g.planarReflection.visible, srgb: g.pipeline.composer.renderTarget1.texture.encoding === g.T.sRGBEncoding, glError: g.renderer.getContext().getError() };
    g.setQuality('low'); g.renderFrame(.016);
    const low = { bloom: g.pipeline.bloomPass.enabled, fog: g.pipeline.fogPass.enabled, dof: g.pipeline.dofPass.enabled, reflection: g.planarReflection.visible };
    g.setQuality('balanced'); g.renderFrame(.016);
    return { physical: paint.isMeshPhysicalMaterial === true, clearcoat: paint.clearcoat, paintRoughness: !!paint.roughnessMap, displacement: !!terrain.displacementMap, terrainRoughness: !!terrain.roughnessMap, hdri: hdri?.isTexture === true && hdri?.type === g.T.FloatType, high, low };
  });
  assert(data.physical && data.clearcoat > 0 && data.paintRoughness); assert(data.displacement && data.terrainRoughness); assert(data.hdri); assert(data.high.bloom && data.high.fog && data.high.dof && data.high.reflection && data.high.srgb && data.high.glError === 0); assert(!data.low.bloom && !data.low.fog && !data.low.dof && !data.low.reflection);
});
await page.close();

await test('Blocked storage, audio, and canvas textures fail safely', async () => {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    const blocked = function () { throw new Error('Blocked by preview'); };
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: blocked }); Object.defineProperty(window, 'webkitAudioContext', { configurable: true, value: blocked });
    Storage.prototype.getItem = blocked; Storage.prototype.setItem = blocked;
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { if (type === '2d') throw new Error('Texture canvas blocked'); return getContext.call(this, type, ...args); };
  });
  const blocked = await context.newPage(); blocked.on('pageerror', e => errors.push(e.stack)); await blocked.goto('http://localhost:5173/', { waitUntil: 'networkidle' }); await blocked.waitForFunction(() => !!window.bharat);
  await blocked.keyboard.press('h'); const data = await blocked.evaluate(() => { const g = window.bharat; cancelAnimationFrame(g.frameID); return { city: g.city.name, audio: g.audio.context, health: g.combat.health }; }); assert.equal(data.city, 'Mumbai'); assert.equal(data.audio, null); assert.equal(data.health, 100); await context.close();
});
await browser.close();
await writeFile('artifacts/systems-results.json', JSON.stringify({ results, errors }, null, 2));
console.log(JSON.stringify({ passed: results.filter(r => r.status === 'passed').length, failed: results.filter(r => r.status === 'failed').length, errors }, null, 2));
if (results.some(r => r.status !== 'passed') || errors.length) process.exitCode = 1;