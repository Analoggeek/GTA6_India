import { Activities } from './activities';
import { Actors } from './actors';
import { GameAudio } from './audio';
import { CityWorld } from './city';
import { Combat } from './combat';
import { Kit } from './core';
import { CITIES, Events, VEHICLES, angleLerp, clamp, lerp, readSave, save } from './data';
import { Effects } from './effects';
import { installInput } from './input';
import { Pedestrians } from './peds';
import { Police } from './police';
import { Traffic } from './traffic';
import type { City, GameCallbacks, InputState, Snapshot } from './types';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RenderPipeline } from './postprocessing';
import { Wanted } from './wanted';

// ===== main =====
export class Game {
  T: any; kit: Kit; scene: any; camera: any; renderer: any; sun: any; sky: any; cameraTarget: any; cameraDesired: any; cameraPivot: any; cameraDirection: any; cameraProbe: any; cameraBox: any; cameraHit: any;
  host: HTMLElement; callbacks: GameCallbacks; city: City; world!: CityWorld; actors!: Actors; traffic!: Traffic; peds!: Pedestrians; police!: Police; combat!: Combat; effects!: Effects; wanted!: Wanted; activities!: Activities; planarReflection: any; pipeline: any;
  audio = new GameAudio(); events = new Events();
  input: InputState = { keys: new Set(), joystick: { x: 0, z: 0 }, held: new Set(), yaw: .23, dragging: false };
  paused = false; debug = false; time = 0; zoom = 0; cameraManualAt = 0; fps = 60; frameID = 0; lastTime = 0; lastSnapshot = -1; frames = 0; fpsTime = 0; destroyed = false; needsRender = true; booted = false;
  shadowQuality = ''; shadowMobile = false;
  message = ''; messageKind = 'info'; messageUntil = 0; cleanupInput: () => void; observer: ResizeObserver; boundVisibility: () => void;
  constructor(T: any, host: HTMLElement, callbacks: GameCallbacks) {
    this.T = T; this.host = host; this.callbacks = callbacks; this.kit = new Kit(T);
    this.city = CITIES.find(c => c.name === readSave('city', 'Mumbai')) || CITIES[0];
    this.scene = new T.Scene(); this.scene.environment = this.kit.environment; this.scene.background = this.kit.environment; this.scene.fog = new T.Fog('#d4c7ad', 65, 198);
    this.camera = new T.PerspectiveCamera(60, 1, .12, 520); this.cameraTarget = new T.Vector3(); this.cameraDesired = new T.Vector3();
    this.cameraPivot = new T.Vector3(); this.cameraDirection = new T.Vector3(); this.cameraProbe = new T.Ray(); this.cameraBox = new T.Box3(); this.cameraHit = new T.Vector3();
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65)); this.renderer.outputEncoding = T.sRGBEncoding;
    this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    host.appendChild(this.renderer.domElement); this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D open world. Use WASD to move and drag to look around.');
    this.lighting(); this.makeSky(); this.createCity(this.city); this.makePlanarReflection();
    this.pipeline = new RenderPipeline(this.renderer, this.scene, this.camera, this.host.clientWidth || innerWidth, this.host.clientHeight || innerHeight, [this.planarReflection]);
    this.audio.enabled = readSave('sound', true); this.audio.volume = readSave('volume', .3);
    this.cleanupInput = installInput(this, this.renderer.domElement); this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(host); this.resize(); this.setQuality(readSave('quality', 'balanced'));
    this.boundVisibility = () => { if (document.hidden) { this.input.keys.clear(); this.input.held.clear(); this.callbacks.overlay('pause'); } };
    document.addEventListener('visibilitychange', this.boundVisibility);
    this.notify('The city is yours. Go make a little history.', 'welcome');
    this.tick(0); this.renderFrame(0); this.effects.markRendered(); this.booted = true; this.fpsTime = performance.now(); this.publish();
    this.frameID = requestAnimationFrame(this.frame); window.bharat = this;
  }
  lighting() {
    const T = this.T;
    this.scene.add(new T.HemisphereLight('#d7e0ee', '#a17f64', .6));
    this.scene.add(new T.AmbientLight('#f5debc', .15));
    this.sun = new T.DirectionalLight('#ffe2bc', 1.35); this.sun.position.set(-35, 65, 35); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(innerWidth < 800 ? 1024 : 2048, innerWidth < 800 ? 1024 : 2048);
    Object.assign(this.sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 170 }); this.sun.shadow.camera.updateProjectionMatrix(); this.sun.shadow.bias = -.00025; this.sun.shadow.normalBias = .035; this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target);
  }
  makeSky() {
    const T = this.T;
    this.sky = new T.Mesh(new T.SphereGeometry(460, 20, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
      uniforms: { topColor: { value: new T.Color('#9fb9c5').convertSRGBToLinear() }, bottomColor: { value: new T.Color('#efd4b3').convertSRGBToLinear() } },
      vertexShader: 'varying vec3 vWorld; void main(){vec4 p=modelMatrix*vec4(position,1.0);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: 'uniform vec3 topColor;uniform vec3 bottomColor;varying vec3 vWorld;void main(){float h=max(normalize(vWorld-cameraPosition).y,0.0);vec3 c=mix(bottomColor,topColor,smoothstep(0.0,.55,h));gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }));
    this.sky.visible = false; this.scene.add(this.sky);
  }
  makePlanarReflection() {
    const T = this.T;
    const shader = {
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, opacity: { value: .34 } },
      vertexShader: Reflector.ReflectorShader.vertexShader,
      fragmentShader: `uniform vec3 color;uniform sampler2D tDiffuse;uniform float opacity;varying vec4 vUv;
        void main(){vec4 base=texture2DProj(tDiffuse,vUv);vec3 reflected=mix(base.rgb,color,.28);gl_FragColor=vec4(reflected,opacity);}`,
    };
    const reflection = new Reflector(new T.PlaneGeometry(8, 12), { clipBias: .003, textureWidth: 512, textureHeight: 512, color: '#607b80', shader });
    reflection.name = 'planar-road-reflection'; reflection.rotation.x = -Math.PI / 2; reflection.position.set(0, .095, -12);
    reflection.material.transparent = true; reflection.material.depthWrite = false; reflection.renderOrder = 1;
    this.scene.add(reflection); this.planarReflection = reflection;
  }
  updatePlanarReflection(quality: string) {
    if (!this.planarReflection) return;
    this.planarReflection.visible = quality !== 'low';
    const mobile = innerWidth < 800, size = quality === 'high' ? (mobile ? 512 : 1024) : (mobile ? 256 : 512);
    this.planarReflection.getRenderTarget().setSize(size, size);
  }
  createCity(city: City) {
    const prior = this.combat ? { hasRifle: this.combat.hasRifle, ammo: this.combat.ammo, weapon: this.combat.weapon } : null;
    if (this.world) { this.activities.dispose(); this.actors.dispose(); this.traffic.dispose(); this.peds.dispose(); this.police.dispose(); this.effects.dispose(); this.world.dispose(); this.events = new Events(); }
    this.city = city; this.world = new CityWorld(this.kit, this.scene, city); this.effects = new Effects(this.kit, this.scene); this.wanted = new Wanted(this);
    this.actors = new Actors(this); this.traffic = new Traffic(this); this.peds = new Pedestrians(this); this.police = new Police(this); this.combat = new Combat(this); this.activities = new Activities(this);
    this.renderer.shadowMap.needsUpdate = true;
    if (prior) Object.assign(this.combat, prior);
    this.input.yaw = .23; this.input.keys.clear(); this.input.held.clear(); this.input.joystick = { x: 0, z: 0 }; this.zoom = 0;
    const p = this.position(); this.camera.position.set(p.x + 5, 8, p.z + 14); this.cameraTarget.set(p.x, 1.2, p.z); this.camera.lookAt(this.cameraTarget);
    save('city', city.name); this.notify(`Welcome to ${city.name}. Your story starts here.`, 'welcome'); this.publish();
  }
  axes() {
    const k = this.input.keys;
    return { x: clamp(this.input.joystick.x + (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), -1, 1), z: clamp(this.input.joystick.z + (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0), -1, 1) };
  }
  position() { return this.actors.current || this.actors.player; }
  interact() {
    if (this.actors.current || this.actors.nearest()) { this.actors.enterExit(); return; }
    if (!this.activities.interact()) this.actors.enterExit();
  }
  velocity() { const p = this.position(); return { x: p.vx, z: p.vz }; }
  setPaused(value: boolean) { this.paused = value; this.needsRender = true; this.input.keys.clear(); this.input.held.clear(); this.input.joystick = { x: 0, z: 0 }; if (value) this.audio.updateSiren(this.time, false); this.publish(); }
  notify(message: string, kind = 'info') { this.message = message; this.messageKind = kind; this.messageUntil = this.time + (kind === 'welcome' ? 12 : 4.5); }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    if (this.sun && this.shadowQuality) this.configureShadows(this.shadowQuality);
    this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.pipeline?.setSize(w, h, this.renderer.getPixelRatio()); this.needsRender = true;
  }
  followCamera(dt: number) {
    const p = this.position(), v = this.actors.current, aiming = this.combat.aiming;
    if (v && v.speed > 8 && !this.input.dragging && this.time - this.cameraManualAt > 2) this.input.yaw = angleLerp(this.input.yaw, v.heading + Math.PI, Math.min(1, dt * .8));
    const intro = Math.max(0, 1 - this.time / 4), distance = (v ? VEHICLES[v.kind].distance : aiming ? 3.5 : 8.2) + this.zoom + intro * 5;
    const height = v ? VEHICLES[v.kind].height : aiming ? 1.9 : 3.5 + intro * 2;
    const targetY = v ? 1.2 : (aiming ? 1.5 : 1.6) + this.actors.player.y;
    this.cameraDesired.set(p.x + Math.sin(this.input.yaw) * distance + (aiming ? Math.cos(this.input.yaw) : 0), height + (v ? 0 : this.actors.player.y), p.z + Math.cos(this.input.yaw) * distance - (aiming ? Math.sin(this.input.yaw) : 0));
    this.cameraPivot.set(p.x, targetY, p.z); this.cameraDirection.copy(this.cameraDesired).sub(this.cameraPivot);
    let clearance = this.cameraDirection.length(); this.cameraDirection.normalize(); this.cameraProbe.set(this.cameraPivot, this.cameraDirection);
    for (const b of this.world.blocks) {
      this.cameraBox.min.set(b.x - b.w / 2, b.minY || 0, b.z - b.d / 2); this.cameraBox.max.set(b.x + b.w / 2, b.h, b.z + b.d / 2);
      const hit = this.cameraProbe.intersectBox(this.cameraBox, this.cameraHit);
      if (hit) clearance = Math.min(clearance, Math.max(.25, hit.distanceTo(this.cameraPivot) - .3));
    }
    this.cameraDesired.copy(this.cameraPivot).addScaledVector(this.cameraDirection, clearance);
    const lookAhead = aiming ? 50 : v ? 10 : 13.5;
    this.camera.position.lerp(this.cameraDesired, Math.min(1, dt * 6)); this.cameraTarget.lerp(this.cameraDesired.set(p.x - Math.sin(this.input.yaw) * lookAhead, targetY, p.z - Math.cos(this.input.yaw) * lookAhead), Math.min(1, dt * 10)); this.camera.lookAt(this.cameraTarget);
    const fov = aiming ? 50 : v ? 60 + clamp(v.speed / VEHICLES[v.kind].maxSpeed, 0, 1) * 10 : 60;
    this.camera.fov = lerp(this.camera.fov, fov, Math.min(1, dt * 5)); this.camera.updateProjectionMatrix();
    this.sun.position.set(p.x - 35, 65, p.z + 35); this.sun.target.position.set(p.x, 0, p.z); this.sun.target.updateMatrixWorld(); this.sky.position.set(p.x, 0, p.z);
  }
  renderFrame(dt = 0) {
    if (this.pipeline?.usesPostProcessing()) this.pipeline.render(dt, this.time, this.camera.position.distanceTo(this.cameraPivot));
    else this.renderer.render(this.scene, this.camera);
  }
  frame = (now: number) => {
    if (this.destroyed) return;
    const dt = Math.min(.25, this.lastTime ? (now - this.lastTime) / 1000 : .016); this.lastTime = now;
    if (!this.paused) {
      // Small steps keep collisions stable when a phone briefly drops frames.
      let remaining = dt; while (remaining > .0001) { const step = Math.min(1 / 30, remaining); this.tick(step); remaining -= step; }
    }
    if (!this.paused || this.needsRender) { this.renderFrame(dt); this.effects.markRendered(); this.needsRender = false; } this.frames++;
    if (now - this.fpsTime > 1000) { this.fps = Math.round(this.frames * 1000 / (now - this.fpsTime)); this.frames = 0; this.fpsTime = now; }
    if (!this.paused && now - this.lastSnapshot > 70) { this.lastSnapshot = now; this.publish(); }
    this.frameID = requestAnimationFrame(this.frame);
  };
  tick(dt: number) {
    this.time += dt; this.actors.update(dt); this.activities.update(this.time); this.traffic.update(dt); this.peds.update(dt); this.police.update(dt); this.wanted.update(dt); this.combat.update(dt); this.effects.update(dt); this.world.update(this.time, this.position()); this.followCamera(dt);
    if (this.time > this.messageUntil) this.message = '';
  }
  publish() {
    if (!this.combat || !this.booted) return;
    const c = this.combat, v = this.actors.current, ammo = c.ammo[c.weapon], p = this.position(), nearestVehicle = !v ? this.actors.nearest() : null;
    const minute = 17 * 60 + 42 + Math.floor(this.time / 8), clock = `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
    const snapshot: Snapshot = { ready: true, city: this.city, district: this.world.getDistrict(p.x, p.z), health: c.health, armour: c.armour, weapon: c.weapon, magazine: ammo.magazine, reserve: ammo.reserve, reloading: c.reloadingUntil > 0, hasRifle: c.hasRifle, vehicle: v?.kind || null, vehicleHP: v ? v.hp / VEHICLES[v.kind].maxHP * 100 : 100, speed: v ? Math.round(v.speed * 3.5) : 0, stars: this.wanted.stars, heat: this.wanted.heat, escaping: this.wanted.escaping, message: this.message, messageKind: this.messageKind, hitMarker: c.marker, damageFlash: c.flash, death: c.deathOpacity(), dead: c.dead, fps: this.fps, calls: this.renderer.info.render.calls, debug: this.debug, invincible: c.invincible, traffic: this.traffic.cars.length, peds: this.peds.people.length, police: this.police.units.filter(u => u.active).length, nearest: nearestVehicle?.kind || '', aim: c.aiming, clock, audio: this.audio.enabled, paused: this.paused, bearing: ((-this.input.yaw * 180 / Math.PI) % 360 + 360) % 360, cash: this.activities.cash, fitness: this.activities.fitness, chips: this.activities.chips, properties: [...this.activities.properties], activity: !nearestVehicle && this.activities.nearby ? { kind: this.activities.nearby.kind, name: this.activities.nearby.name } : null };
    this.callbacks.update(snapshot);
  }
  configureShadows(quality: string) {
    const mobile = innerWidth < 800;
    if (this.shadowQuality === quality && this.shadowMobile === mobile) return;
    this.shadowQuality = quality; this.shadowMobile = mobile;
    const low = quality === 'low', high = quality === 'high';
    const desired = low ? 512 : high ? (mobile ? 2048 : 4096) : (mobile ? 1024 : 2048);
    const maxSize = this.renderer.capabilities.maxTextureSize || 4096;
    const size = Math.min(desired, maxSize);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.renderer.shadowMap.enabled = !low;
    this.renderer.shadowMap.type = this.T.PCFSoftShadowMap;
    this.sun.castShadow = !low;
    this.sun.shadow.mapSize.set(size, size);
    const extent = high ? 42 : low ? 68 : 55;
    Object.assign(this.sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: high ? 150 : 170 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias = high ? -.00015 : -.00025;
    this.sun.shadow.normalBias = high ? .02 : .035;
    this.sun.shadow.radius = high ? 4 : 3;
    this.renderer.shadowMap.needsUpdate = true; this.needsRender = true;
  }
  setQuality(quality: string) {
    this.renderer.setPixelRatio(quality === 'low' ? 1 : Math.min(devicePixelRatio || 1, quality === 'high' ? 2 : 1.65));
    this.configureShadows(quality);
    this.updatePlanarReflection(quality);
    this.pipeline?.setQuality(quality, this.shadowMobile);
    this.resize(); save('quality', quality);
  }
  dispose() {
    this.destroyed = true; cancelAnimationFrame(this.frameID); this.cleanupInput(); this.observer.disconnect(); document.removeEventListener('visibilitychange', this.boundVisibility);
    this.activities.dispose(); this.actors.dispose(); this.traffic.dispose(); this.peds.dispose(); this.police.dispose(); this.effects.dispose(); this.world.dispose(); this.audio.dispose();
    this.sky.geometry.dispose(); this.sky.material.dispose();
    this.planarReflection?.parent?.remove(this.planarReflection); this.planarReflection?.geometry.dispose(); this.planarReflection?.material.dispose(); this.planarReflection?.getRenderTarget().dispose();
    this.pipeline?.dispose(); this.kit.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); if (window.bharat === this) window.bharat = null;
  }
}