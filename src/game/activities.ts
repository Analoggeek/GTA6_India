import { solve } from './core';
import { clamp, hash, readSave, save, seeded } from './data';
import type { Game } from './game';
import type { ActivityKind } from './types';

export type ActivitySite = { id: string; kind: ActivityKind; name: string; description: string; x: number; z: number; color: string };
export type PropertyOffer = { id: string; name: string; price: number; description: string };

export const PROPERTY_OFFERS: PropertyOffer[] = [
  { id: 'bandra-studio', name: 'Bandra Studio', price: 1200, description: 'A compact city base with a private rooftop.' },
  { id: 'juhu-villa', name: 'Juhu Villa', price: 2200, description: 'A spacious villa for long city weekends.' },
  { id: 'bandra-penthouse', name: 'Bandra Penthouse', price: 3200, description: 'The city skyline from your own terrace.' },
];

const SITE_DEFINITIONS: ActivitySite[] = [
  { id: 'property-desk', kind: 'property', name: 'Bandra Property Desk', description: 'Find a place to call your own.', x: 7.2, z: 7.2, color: '#e6ad72' },
  { id: 'iron-house-gym', kind: 'gym', name: 'Iron House Gym', description: 'Train, build fitness and feel stronger.', x: -7.2, z: 7.2, color: '#a8c69b' },
  { id: 'golden-hour-casino', kind: 'casino', name: 'Golden Hour Casino', description: 'Practice with fictional chips, not real money.', x: 7.2, z: 50.2, color: '#d8bd78' },
];

// Original open-world activities. All currency and outcomes are fictional game state.
export class Activities {
  g: Game; root: any; sites: ActivitySite[]; markers = new Map<string, any>(); nearby: ActivitySite | null = null; active: ActivitySite | null = null;
  cash: number; fitness: number; chips: number; properties: string[]; lastResult = ''; rng: () => number;

  constructor(g: Game) {
    this.g = g; this.root = new g.T.Group(); g.scene.add(this.root); this.rng = seeded(hash(g.city.name + 'activities'));
    const savedNumber = (key: string, fallback: number) => { const value = Number(readSave<unknown>(key, fallback)); return Number.isFinite(value) ? value : fallback; };
    this.cash = Math.max(0, savedNumber('cash', 5000));
    this.fitness = clamp(savedNumber('fitness', 0), 0, 100);
    this.chips = Math.max(0, savedNumber('casinoChips', 500));
    const savedProperties = readSave<unknown>('properties', []);
    this.properties = Array.isArray(savedProperties) ? savedProperties.filter((id, index, all): id is string => typeof id === 'string' && PROPERTY_OFFERS.some(offer => offer.id === id) && all.indexOf(id) === index) : [];
    this.sites = SITE_DEFINITIONS.map(site => { const point = { x: site.x, z: site.z }; solve(point, .65, g.world.blocks); return { ...site, ...point }; });
    this.sites.forEach((site, index) => this.makeMarker(site, index));
    this.update(0);
  }

  private makeMarker(site: ActivitySite, index: number) {
    const T = this.g.T, kit = this.g.kit, group = new T.Group(); group.position.set(site.x, 0, site.z); this.root.add(group);
    kit.mk(group, site.color, 0, .12, 0, 1.1, .18, 1.1, 'cylinder', { pbr: 'metal' });
    kit.mk(group, '#46554d', 0, 1.25, 0, .08, 2.2, .08, 'cylinder', { pbr: 'metal' });
    const icon = new T.Group(); icon.position.y = 2.55; group.add(icon);
    if (site.kind === 'property') {
      kit.mk(icon, site.color, 0, 0, 0, .75, .5, .65, 'rounded', { pbr: 'paint' });
      kit.mk(icon, '#e7d7b5', 0, .38, 0, .9, .22, .8, 'cone', { pbr: 'matte' });
      kit.mk(icon, '#455955', 0, -.05, .34, .18, .25, .04, 'box', { pbr: 'glass' });
    } else if (site.kind === 'gym') {
      const bar = kit.mk(icon, '#b4b09a', 0, 0, 0, .12, .9, .12, 'cylinder', { pbr: 'metal' }); bar.rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) kit.mk(icon, site.color, side * .45, 0, 0, .28, .5, .28, 'rounded', { pbr: 'metal' });
    } else {
      for (const side of [-1, 1]) { const card = kit.mk(icon, '#e8dfc8', side * .18, 0, 0, .38, .52, .04, 'box', { pbr: 'matte' }); card.rotation.z = side * .25; }
      kit.mk(icon, site.color, 0, -.35, 0, .42, .12, .42, 'cylinder', { pbr: 'emissive', emissive: site.color, emissiveIntensity: .65 });
    }
    const ring = kit.mk(group, site.color, 0, 2.55, 0, 1.25, 1.25, 1.25, 'torus', { pbr: 'emissive', emissive: site.color, emissiveIntensity: .65 });
    ring.rotation.x = Math.PI / 2;
    this.markers.set(site.id, { group, icon, ring, phase: index * 1.7 });
  }

  update(time = 0) {
    if (!this.g.actors) return;
    const player = this.g.actors.player; let nearest: ActivitySite | null = null, best = 3.4;
    if (!this.g.actors.current) for (const site of this.sites) {
      const distance = Math.hypot(player.x - site.x, player.z - site.z);
      if (distance < best) { best = distance; nearest = site; }
    }
    this.nearby = nearest;
    this.markers.forEach((marker, id) => {
      marker.icon.rotation.y = time * .7 + marker.phase;
      marker.icon.position.y = 2.55 + Math.sin(time * 2 + marker.phase) * .12;
      marker.ring.rotation.z = time * .4 + marker.phase;
      marker.group.visible = true;
      if (id === this.nearby?.id) marker.icon.position.y += .18;
    });
  }

  interact() {
    if (this.g.combat.dead || !this.nearby || this.g.actors.current) return false;
    this.active = this.nearby; this.g.callbacks.overlay('activity'); this.g.publish(); return true;
  }
  close() { this.active = null; }

  private persist() {
    save('cash', this.cash); save('fitness', this.fitness); save('casinoChips', this.chips); save('properties', this.properties);
  }
  private changed(message: string, kind = 'success') { this.persist(); this.g.notify(message, kind); this.g.publish(); }

  buyProperty(id: string) {
    const offer = PROPERTY_OFFERS.find(property => property.id === id); if (!offer) return false;
    if (this.properties.includes(id)) { this.g.notify('You already own this property.', 'info'); return false; }
    if (this.cash < offer.price) { this.g.notify(`You need ₹${offer.price - this.cash} more for ${offer.name}.`, 'warning'); return false; }
    this.cash -= offer.price; this.properties = [...this.properties, id];
    this.changed(`${offer.name} is now yours.`, 'success'); return true;
  }

  train() {
    if (this.fitness >= 100) { this.g.notify('You are already at peak fitness.', 'info'); return false; }
    if (this.cash < 250) { this.g.notify('A training session costs ₹250.', 'warning'); return false; }
    this.cash -= 250; this.fitness = clamp(this.fitness + 10, 0, 100); this.g.combat.health = clamp(this.g.combat.health + 10, 0, 100);
    this.changed(`Workout complete. Fitness ${this.fitness}%.`, 'success'); return true;
  }

  buyChips(amount = 100) {
    amount = Math.floor(amount);
    if (!Number.isFinite(amount) || amount <= 0) { this.g.notify('Choose a valid practice-chip amount.', 'warning'); return false; }
    const cost = amount * 5;
    if (this.cash < cost) { this.g.notify(`Buying ${amount} chips costs ₹${cost}.`, 'warning'); return false; }
    this.cash -= cost; this.chips += amount; this.lastResult = `${amount} practice chips added.`;
    this.changed(this.lastResult, 'success'); return true;
  }

  play(bet: number) {
    bet = Math.floor(bet);
    if (!Number.isFinite(bet) || bet <= 0 || this.chips < bet) { this.g.notify('Choose a bet within your chip balance.', 'warning'); return null; }
    this.chips -= bet; const win = this.rng() < .48, payout = win ? bet * 2 : 0; this.chips += payout;
    this.lastResult = win ? `You won ${payout} practice chips.` : `You lost ${bet} practice chips.`;
    this.changed(this.lastResult, win ? 'success' : 'warning'); return { win, payout, chips: this.chips };
  }

  dispose() { this.root.parent?.remove(this.root); this.markers.clear(); this.nearby = null; this.active = null; }
}
