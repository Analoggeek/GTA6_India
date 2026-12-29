import { clamp } from './data';
import type { Game } from './game';

// ===== core/input =====
export function installInput(g: Game, canvas: HTMLCanvasElement) {
  let pointer: { id: number; x: number; y: number; startX: number; startY: number; time: number; mouse: boolean; button: number } | null = null;
  const keyTimes = new Map<string, number>();
  const unlock = () => g.audio.unlock();
  const clear = () => { g.input.keys.clear(); g.input.held.clear(); g.input.joystick = { x: 0, z: 0 }; g.input.dragging = false; pointer = null; };
  const down = (e: PointerEvent) => {
    unlock(); if (g.paused || g.combat.dead || (e.pointerType !== 'mouse' && e.clientX < innerWidth * .4)) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, time: performance.now(), mouse: e.pointerType === 'mouse', button: e.button };
    canvas.setPointerCapture(e.pointerId); if (e.button === 2) g.input.held.add('aim');
  };
  const move = (e: PointerEvent) => {
    if (!pointer || pointer.id !== e.pointerId || g.paused) return;
    const dx = e.clientX - pointer.x; pointer.x = e.clientX; pointer.y = e.clientY;
    if (Math.hypot(e.clientX - pointer.startX, e.clientY - pointer.startY) > 4) { g.input.dragging = true; g.input.yaw -= dx * .0045; g.cameraManualAt = g.time; }
  };
  const up = (e: PointerEvent) => {
    if (!pointer || pointer.id !== e.pointerId) return;
    if (!g.input.dragging && pointer.mouse && pointer.button === 0 && performance.now() - pointer.time < 450) g.combat.fire();
    g.input.held.delete('aim'); g.input.dragging = false; pointer = null;
  };
  const keydown = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.matches('input, textarea, select')) return;
    unlock();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F3'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keyTimes.set(e.code, performance.now());
    if (e.code === 'KeyM') { g.callbacks.overlay('map'); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') { g.callbacks.overlay('pause'); return; }
    if (e.code === 'F1') { e.preventDefault(); g.callbacks.overlay('help'); return; }
    if (e.code === 'F3' || e.code === 'Backquote') { g.debug = !g.debug; return; }
    if (g.paused) return;
    g.input.keys.add(e.code);
    if (e.code === 'KeyF') { g.combat.fire(); g.combat.fireLatch = true; }
    if (e.code === 'KeyQ' && !g.actors.current) g.combat.aiming = true;
    if (e.code === 'Space' && !g.actors.current) g.actors.jump();
    if (e.code === 'KeyE') g.actors.enterExit();
    if (e.code === 'KeyH') g.audio.horn();
    if (e.code === 'KeyR') g.combat.reload();
    if (e.code === 'KeyG') g.combat.giveRifle();
    if (e.code === 'KeyI') { g.combat.invincible = !g.combat.invincible; g.notify(`Invincibility ${g.combat.invincible ? 'on' : 'off'}.`, 'info'); }
    if (e.code === 'KeyK') g.combat.die();
    if (e.code === 'KeyB' && g.debug) { g.combat.armour = 50; g.notify('Debug: armour restored.', 'success'); }
    if (e.shiftKey && /^Digit[1-5]$/.test(e.code)) { g.wanted.setStars(Number(e.code.slice(-1))); return; }
    if (e.code === 'Digit1') g.combat.select('pistol');
    if (e.code === 'Digit2') g.combat.select('rifle');
    if (e.code === 'Digit3') g.combat.select('melee');
    if (e.code === 'Digit4' || e.code === 'Digit5') g.wanted.setStars(Number(e.code.slice(-1)));
    g.publish();
  };
  const keyup = (e: KeyboardEvent) => {
    g.input.keys.delete(e.code);
    if (e.code === 'KeyF' && !g.input.held.has('fire')) g.combat.fireLatch = false;
    if (e.code === 'KeyQ' && !g.input.held.has('aim')) g.combat.aiming = false;
    if (e.code === 'KeyD' && performance.now() - (keyTimes.get(e.code) || 0) < 160 && g.input.keys.size === 0) g.debug = !g.debug;
  };
  const wheel = (e: WheelEvent) => { if (!g.paused) { e.preventDefault(); g.zoom = clamp(g.zoom + e.deltaY * .005, -2, 5); } };
  const context = (e: Event) => e.preventDefault();
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', context); canvas.addEventListener('wheel', wheel, { passive: false });
  document.addEventListener('pointerdown', unlock); window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup); window.addEventListener('blur', clear);
  return () => { clear(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('contextmenu', context); canvas.removeEventListener('wheel', wheel); document.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', clear); };
}