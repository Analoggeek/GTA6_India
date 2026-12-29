import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

await mkdir('artifacts', { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--enable-webgl', '--use-angle=swiftshader', '--ignore-certificate-errors'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
const errors = [], results = [];
page.on('pageerror', e => errors.push(e.stack));
async function test(name, fn) { try { await fn(); results.push({ name, status: 'passed' }); console.log(`PASS ${name}`); } catch (e) { results.push({ name, status: 'failed', error: e.message }); console.log(`FAIL ${name}: ${e.message}`); } }
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => !!window.bharat, { timeout: 30000 });
await page.evaluate(() => {
  const g = window.bharat; cancelAnimationFrame(g.frameID); g.audio.enabled = false;
  window.advance = seconds => { for (let i = 0; i < Math.round(seconds / .025); i++) g.tick(.025); g.publish(); };
  g.time = 8; g.followCamera(1); g.renderer.render(g.scene, g.camera); g.publish();
});
await page.waitForTimeout(100);
await page.screenshot({ path: 'artifacts/desktop-final.png' });

await test('Seeded metro world has traffic, pedestrians, vehicles and a hospital', async () => {
  const data = await page.evaluate(() => { const g = window.bharat; return { city: g.city.name, traffic: g.traffic.cars.length, peds: g.peds.people.length, vehicles: g.actors.vehicles.length, hospital: g.world.hospital, calls: g.renderer.info.render.calls }; });
  assert.equal(data.city, 'Mumbai'); assert.equal(data.traffic, 40); assert.equal(data.peds, 60); assert(data.vehicles >= 8); assert(data.calls < 300);
});
await test('Walking is 5.5 units per second', async () => {
  await page.evaluate(() => { const g = window.bharat; g.actors.respawn({ x: 0, z: 25 }); g.input.yaw = 0; });
  await page.keyboard.down('w'); await page.evaluate(() => window.advance(1)); await page.keyboard.up('w');
  const z = await page.evaluate(() => window.bharat.actors.player.z); assert(Math.abs(z - 19.5) < .12, `z = ${z}`);
});
await test('Sprinting is 9 units per second', async () => {
  await page.evaluate(() => window.bharat.actors.respawn({ x: 0, z: 25 }));
  await page.keyboard.down('Shift'); await page.keyboard.down('w'); await page.evaluate(() => window.advance(1)); await page.keyboard.up('w'); await page.keyboard.up('Shift');
  const z = await page.evaluate(() => window.bharat.actors.player.z); assert(Math.abs(z - 16) < .12, `z = ${z}`);
});
await test('Jump reaches about 2.5 units and lands', async () => {
  await page.keyboard.down('Space'); await page.evaluate(() => window.advance(.5));
  const y = await page.evaluate(() => window.bharat.actors.player.y); assert(y > 2.2 && y < 2.7, `height = ${y}`);
  await page.keyboard.up('Space'); await page.evaluate(() => window.advance(1)); assert.equal(await page.evaluate(() => window.bharat.actors.player.y), 0);
});
await test('Buildings block the player and the arch middle stays open', async () => {
  const wall = await page.evaluate(() => { const g = window.bharat, b = g.world.blocks.find(b => b.x === 18 && b.z === 18); g.actors.respawn({ x: b.x - b.w / 2 - .5, z: b.z }); g.input.yaw = 0; g.input.keys.add('KeyD'); window.advance(1); g.input.keys.clear(); return { x: g.actors.player.x, left: b.x - b.w / 2 }; });
  assert(wall.x <= wall.left - .44);
  const passage = await page.evaluate(() => { const g = window.bharat; g.actors.respawn({ x: 0, z: -45 }); g.input.keys.add('KeyW'); window.advance(2); g.input.keys.clear(); return g.actors.player.z; });
  assert(passage < -55, `arch passage z = ${passage}`);
});
await test('Mouse dragging orbits without firing', async () => {
  const before = await page.evaluate(() => ({ yaw: window.bharat.input.yaw, ammo: window.bharat.combat.ammo.pistol.magazine }));
  await page.mouse.move(950, 450); await page.mouse.down(); await page.mouse.move(1100, 455, { steps: 8 }); await page.mouse.up();
  const after = await page.evaluate(() => ({ yaw: window.bharat.input.yaw, ammo: window.bharat.combat.ammo.pistol.magazine }));
  assert(Math.abs(after.yaw - before.yaw) > .5); assert.equal(after.ammo, before.ammo);
});
await test('Nearest parked vehicle can be entered and driven; firing is blocked', async () => {
  await page.evaluate(() => { const g = window.bharat; g.actors.respawn({ x: .8, z: 14 }); g.input.yaw = 0; g.publish(); });
  await page.getByRole('button', { name: 'Enter nearest vehicle' }).click(); await page.evaluate(() => window.advance(.1));
  assert.equal(await page.evaluate(() => window.bharat.actors.current?.kind), 'auto');
  const before = await page.evaluate(() => window.bharat.combat.ammo.pistol.magazine); await page.keyboard.press('f'); await page.evaluate(() => { window.bharat.combat.fire(); });
  assert.equal(await page.evaluate(() => window.bharat.combat.ammo.pistol.magazine), before);
  assert.match(await page.evaluate(() => window.bharat.message), /Gaadi se/);
  await page.keyboard.down('w'); await page.evaluate(() => window.advance(1)); await page.keyboard.up('w');
  assert(await page.evaluate(() => window.bharat.actors.current.speed) > 6);
  await page.keyboard.press('e'); await page.evaluate(() => window.advance(.05)); assert.equal(await page.evaluate(() => window.bharat.actors.current), null);
});
await test('A popular Indian car can be entered and driven', async () => {
  const kind = await page.evaluate(() => {
    const g = window.bharat, popular = ['swift', 'baleno', 'alto', 'nexon', 'creta', 'thar', 'city', 'innova'];
    const vehicle = g.actors.vehicles.find(v => popular.includes(v.kind));
    if (!vehicle) return null;
    g.actors.current = null; g.actors.respawn({ x: vehicle.x, z: vehicle.z + 1 }); g.publish(); return vehicle.kind;
  });
  assert(kind, 'No popular Indian car was parked');
  await page.getByRole('button', { name: 'Enter nearest vehicle' }).click();
  assert.equal(await page.evaluate(() => window.bharat.actors.current?.kind), kind);
  await page.keyboard.down('w'); await page.evaluate(() => window.advance(.6)); await page.keyboard.up('w');
  assert(await page.evaluate(() => window.bharat.actors.current?.speed || 0) > 1);
  await page.keyboard.press('e');
});
await test('Pistol ray hits a pedestrian, shows a hit marker and emits a kill', async () => {
  const first = await page.evaluate(() => {
    const g = window.bharat; g.actors.respawn({ x: 0, z: 10 }); g.input.yaw = 0; g.wanted.clear(); g.police.clear();
    g.peds.people.forEach(p => { p.x = 90; p.z = 90; p.down = -1; });
    [...g.traffic.cars, ...g.actors.vehicles].forEach(v => { v.x = 90; v.z = 90; });
    const p = g.peds.people[0]; Object.assign(p, { x: 0, z: 0, hp: 30, down: -1, idle: 10 });
    g.camera.position.set(0, 1.6, 15); g.camera.lookAt(0, 1.2, 0); g.camera.updateMatrixWorld();
    g.combat.weapon = 'pistol'; g.combat.lastShot = -10; g.combat.reloadingUntil = 0; g.combat.ammo.pistol = { magazine: 12, reserve: 60 }; g.combat.fire();
    return { hp: p.hp, marker: g.combat.marker, ammo: g.combat.ammo.pistol.magazine };
  });
  assert.equal(first.hp, 5); assert(first.marker > 0); assert.equal(first.ammo, 11);
  const killed = await page.evaluate(() => { const g = window.bharat; g.time += .3; g.combat.fire(); return g.peds.people[0].hp; }); assert(killed <= 0);
});
await test('Rifle auto-fires and reload transfers reserve ammunition', async () => {
  await page.keyboard.press('g');
  const data = await page.evaluate(() => { const g = window.bharat; g.input.held.add('fire'); window.advance(1); g.input.held.clear(); const used = 30 - g.combat.ammo.rifle.magazine; g.combat.weapon = 'pistol'; g.combat.ammo.pistol = { magazine: 0, reserve: 60 }; g.combat.reloadingUntil = 0; g.combat.lastShot = -10; g.combat.fire(); window.advance(1.3); return { used, ...g.combat.ammo.pistol }; });
  assert(data.used >= 6 && data.used <= 8, `rifle used ${data.used}`); assert.equal(data.magazine, 12); assert.equal(data.reserve, 48);
});
await test('Aim tightens camera to FOV 50', async () => {
  await page.keyboard.down('q'); await page.evaluate(() => window.advance(1));
  const data = await page.evaluate(() => ({ aim: window.bharat.combat.aiming, fov: window.bharat.camera.fov })); assert(data.aim); assert(data.fov < 50.2); await page.keyboard.up('q');
});
await test('Armour absorbs half a hit, invincibility blocks damage, health regenerates', async () => {
  const data = await page.evaluate(() => { const g = window.bharat; g.wanted.clear(); g.police.clear(); g.combat.health = 100; g.combat.armour = 50; g.combat.invincible = false; g.combat.damagePlayer(20); const damaged = { hp: g.combat.health, armour: g.combat.armour }; g.combat.invincible = true; g.combat.damagePlayer(90); const invincibleHP = g.combat.health; g.combat.invincible = false; window.advance(7.5); return { ...damaged, invincibleHP, regen: g.combat.health }; });
  assert.equal(data.hp, 90); assert.equal(data.armour, 40); assert.equal(data.invincibleHP, 90); assert(data.regen >= 97);
});
await test('Three wanted stars spawn police and nearby officers shoot', async () => {
  const result = await page.evaluate(() => { const g = window.bharat; g.wanted.setStars(3); window.advance(5); const officer = g.police.units.find(u => u.active && u.kind === 'officer'); if (!officer) return { count: g.police.units.filter(u => u.active).length }; const p = g.position(); officer.x = p.x; officer.z = p.z - 12; officer.fireAt = g.time - 1; g.combat.health = 100; g.combat.armour = 50; const random = Math.random; Math.random = () => .5; g.police.update(.025); Math.random = random; return { count: g.police.units.filter(u => u.active).length, hp: g.combat.health, armour: g.combat.armour }; });
  assert(result.count >= 4); assert(result.hp < 100, `officer did not hit: ${JSON.stringify(result)}`); assert(result.armour < 50);
});
await test('Hospital respawn clears wanted, restores health, and exits vehicles', async () => {
  await page.keyboard.press('k'); await page.evaluate(() => { window.advance(2.1); window.bharat.publish(); });
  assert(await page.evaluate(() => window.bharat.combat.dead)); assert(await page.evaluate(() => window.bharat.combat.deathOpacity()) > .95);
  await page.evaluate(() => window.advance(1.3));
  const data = await page.evaluate(() => { const g = window.bharat; return { health: g.combat.health, armour: g.combat.armour, stars: g.wanted.stars, dead: g.combat.dead, x: g.actors.player.x, z: g.actors.player.z, hospital: g.world.hospital }; });
  assert.equal(data.health, 100); assert.equal(data.armour, 0); assert.equal(data.stars, 0); assert.equal(data.dead, false); assert(Math.hypot(data.x - data.hospital.x, data.z - data.hospital.z) < 1);
});
await test('India atlas has 26 selectable cities and loads a selected city', async () => {
  await page.keyboard.press('m'); await page.waitForTimeout(300);
  assert(await page.evaluate(() => window.bharat.paused)); await page.screenshot({ path: 'artifacts/map-final.png' });
  assert.equal(await page.locator('.city-list-item').count(), 26);
  await page.getByRole('textbox', { name: 'Search cities' }).fill('Jaipur'); assert.equal(await page.locator('.city-list-item').count(), 1);
  await page.locator('.city-list-item').click(); await page.getByRole('button', { name: 'EXPLORE THIS CITY' }).click();
  assert.equal(await page.evaluate(() => window.bharat.city.name), 'Jaipur'); assert.equal(await page.evaluate(() => window.bharat.traffic.cars.length), 20);
});
await test('Pause, settings, volume, and quality controls work', async () => {
  await page.keyboard.press('Escape'); await page.getByRole('button', { name: 'Settings', exact: true }).last().click();
  await page.getByRole('button', { name: 'SMOOTH Battery friendly' }).click(); assert.equal(await page.evaluate(() => window.bharat.renderer.getPixelRatio()), 1);
  await page.getByRole('switch', { name: 'Sound effects' }).click(); await page.screenshot({ path: 'artifacts/settings.png' });
  await page.getByRole('button', { name: "ALL SET. LET'S GO." }).click(); assert.equal(await page.evaluate(() => window.bharat.paused), false);
});

await page.evaluate(() => { localStorage.removeItem('bharat.city'); });
await page.close();
const phone = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
phone.on('pageerror', e => errors.push(e.stack));
await phone.goto('http://localhost:5173/', { waitUntil: 'networkidle' }); await phone.waitForFunction(() => !!window.bharat);
await phone.evaluate(() => { const g = window.bharat; cancelAnimationFrame(g.frameID); g.time = 8; g.followCamera(1); g.renderer.render(g.scene, g.camera); g.publish(); });
await phone.waitForTimeout(100); await phone.screenshot({ path: 'artifacts/phone-landscape.png' });
await test('Mobile joystick and orbit use independent pointer controls', async () => {
  const joystick = await phone.locator('.joystick').boundingBox(), client = await phone.context().newCDPSession(phone);
  const x = joystick.x + joystick.width / 2, y = joystick.y + joystick.height / 2;
  const before = await phone.evaluate(() => window.bharat.input.yaw);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 30, id: 1 }] });
  await phone.waitForTimeout(80);
  const input = await phone.evaluate(() => window.bharat.input.joystick.z); assert(input < -.8);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y - 30, id: 1 }, { x: 500, y: 210, id: 2 }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 30, id: 1 }, { x: 570, y: 210, id: 2 }] });
  await phone.waitForTimeout(80);
  assert(Math.abs(await phone.evaluate(() => window.bharat.input.yaw) - before) > .2);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); assert.equal(await phone.evaluate(() => window.bharat.input.joystick.z), 0);
});
await phone.setViewportSize({ width: 390, height: 844 }); await phone.waitForTimeout(200); await phone.evaluate(() => { const g = window.bharat; g.followCamera(1); g.renderer.render(g.scene, g.camera); }); await phone.screenshot({ path: 'artifacts/phone-portrait.png' });
await test('Portrait layout fits the phone and displays rotation guidance', async () => {
  assert(await phone.locator('.rotate-hint').isVisible());
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 390);
  const fire = await phone.getByRole('button', { name: 'FIRE', exact: true }).boundingBox(); assert(fire.x + fire.width <= 390); assert(fire.y + fire.height <= 844);
});
await browser.close();
await writeFile('artifacts/test-results.json', JSON.stringify({ results, errors }, null, 2));
console.log(JSON.stringify({ passed: results.filter(r => r.status === 'passed').length, failed: results.filter(r => r.status === 'failed').length, errors }, null, 2));
if (results.some(r => r.status !== 'passed') || errors.length) process.exitCode = 1;