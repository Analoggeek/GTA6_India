import { clamp } from './data';
import type { Game } from './game';

// ===== systems/wanted =====
export class Wanted {
  g: Game; heat = 0; stars = 0; lastCrime = -20; escaping = false; clearAt = 0;
  constructor(g: Game) {
    this.g = g;
    g.events.on('hit', data => this.crime(data.kind === 'ped' ? 5 : 8));
    g.events.on('kill', data => this.crime(data.kind === 'police' ? 15 : 10));
  }
  crime(amount: number) { if (this.g.combat?.dead) return; this.lastCrime = this.g.time; this.heat = clamp(this.heat + amount, 0, 100); this.calculate(); }
  calculate() {
    const next = this.heat >= 100 ? 5 : this.heat >= 70 ? 4 : this.heat >= 45 ? 3 : this.heat >= 25 ? 2 : this.heat >= 10 ? 1 : 0;
    if (next !== this.stars) {
      const before = this.stars; this.stars = next;
      this.g.events.emit('wanted', { stars: next, heat: this.heat });
      if (next > before) this.g.notify(next > 2 ? 'Police ka pursuit. Find a way out.' : 'You are wanted. Stay out of sight.', 'warning');
      if (next === 0) { this.clearAt = this.g.time; if (before > 0) this.g.notify('Pursuit evaded. You are off the radar.', 'success'); }
    }
  }
  update(dt: number) {
    const p = this.g.position();
    const seen = this.g.police.units.some(u => u.active && u.hp > 0 && Math.hypot(u.x - p.x, u.z - p.z) < 45);
    this.escaping = this.heat > 0 && !seen && this.g.time - this.lastCrime > 10;
    if (this.escaping) { this.heat = Math.max(0, this.heat - 5 * dt); this.calculate(); }
  }
  setStars(stars: number) { this.lastCrime = this.g.time; this.heat = [0, 10, 25, 45, 70, 100][clamp(stars, 0, 5)]; this.calculate(); }
  clear() { this.heat = 0; this.calculate(); this.escaping = false; this.clearAt = this.g.time; }
  busted() {
    this.clear(); this.g.police.clear(); this.g.actors.respawn({ x: 0, z: 0 });
    this.g.events.emit('busted'); this.g.notify('Pakde gaye! Police ne pakad liya.', 'warning');
  }
}