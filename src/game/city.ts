import { Batcher, Kit, canvasSign } from './core';
import { ROAD, hash, seeded } from './data';
import type { Block, City, Point } from './types';

// ===== world/cityGen =====
export class CityWorld {
  kit: Kit; root: any; blocks: Block[] = []; rng: () => number; city: City;
  hospital: Point = { x: 54, z: 5.5 }; spawn: Point = { x: .8, z: 14 };
  hospitalCell: Point; parks: Point[] = []; shopFronts: Point[] = [];
  intersections: Point[] = []; birds: any; water: any; palms: any; elapsed = 0;
  signs: any[] = []; private batch: Batcher;
  constructor(kit: Kit, scene: any, city: City) {
    this.kit = kit; this.city = city; this.rng = seeded(hash(city.name)); this.root = new kit.T.Group(); scene.add(this.root);
    this.hospitalCell = [{ x: 54, z: 18 }, { x: -54, z: 18 }, { x: 54, z: 54 }, { x: -54, z: 54 }][hash(city.name) % 4];
    this.hospital = { x: this.hospitalCell.x, z: this.hospitalCell.z - 12.5 };
    this.batch = new Batcher(kit, this.root);
    this.ground(); this.neighborhoods(); this.landmarks(); this.makeHospital(); this.streetFurniture(); this.distantSkyline();
    this.batch.build(); this.batch.focus(this.spawn.x, this.spawn.z); this.makeBirds();
  }
  box(color: string, x: number, y: number, z: number, w: number, h: number, d: number, solid = false, ry = 0) {
    this.batch.add('box', color, x, y, z, w, h, d, ry);
    if (solid) this.blocks.push({ x, z, w, d, h: y + h / 2 });
  }
  ground() {
    const b = this.batch;
    b.add('box:ground', '#c2b69a', 0, -.28, 0, 800, .5, 800);
    b.add('box:ground', '#718587', -272, -.15, 0, 200, .18, 700);
    b.add('box:ground', '#d1bd91', -163, -.03, 0, 20, .12, 350);
    for (let n = -4; n <= 4; n++) {
      const p = n * ROAD, width = n === 0 ? 15 : 10;
      b.add('box:ground', '#727574', p, .012, 0, width, .08, 302);
      b.add('box:ground', '#797b76', 0, .018, p, 302, .08, 10);
      for (let k = -145; k < 145; k += 8) {
        if (Math.abs(k % ROAD) < 7 || Math.abs(k % ROAD) > 29) continue;
        b.add('box:ground', '#dfce9b', p - .16, .064, k, .12, .015, 3.7);
        b.add('box:ground', '#dfce9b', p + .16, .064, k, .12, .015, 3.7);
        b.add('box:ground', '#d4c8a9', k, .07, p, 3.7, .014, .18);
      }
      for (let m = -4; m <= 4; m++) {
        const q = m * ROAD; this.intersections.push({ x: p, z: q });
        if (Math.abs(n) > 2 || Math.abs(m) > 2) continue;
        for (let stripe = -3; stripe <= 3; stripe++) {
          b.add('box:ground', '#e0d8bd', p + stripe * .94, .074, q + 7.8, .48, .012, 2.4);
          b.add('box:ground', '#e0d8bd', p + 7.8, .075, q + stripe * .94, 2.4, .012, .48);
        }
      }
    }
  }
  neighborhoods() {
    const rng = this.rng;
    const palettes = ['#d5bf96', '#b8b69c', '#dbccb0', '#a5b7ac', '#d6a88b', '#b5aaa0', '#cfb88f'];
    for (let ix = -4; ix < 4; ix++) for (let iz = -4; iz < 4; iz++) {
      const x = ix * ROAD + 18, z = iz * ROAD + 18;
      this.batch.add('box:ground', '#b9af98', x, .12, z, 26, .25, 26);
      for (let curb = -12; curb <= 12; curb += 2) {
        const color = (curb / 2) % 2 === 0 ? '#d8ba59' : '#3f4540';
        this.box(color, x - 13, .18, z + curb, .28, .35, 1.9);
        this.box(color, x + 13, .18, z + curb, .28, .35, 1.9);
        this.box(color, x + curb, .18, z - 13, 1.9, .35, .28);
        this.box(color, x + curb, .18, z + 13, 1.9, .35, .28);
      }
      if ((ix === -1 && iz === -2) || (ix === 1 && iz === -2) || (x === this.hospitalCell.x && z === this.hospitalCell.z)) continue;
      const district = rng();
      if (district > .83 && Math.abs(ix) > 0) { this.park(x, z); continue; }
      const central = ix === 0 || ix === -1;
      const industrial = Math.abs(ix) > 2 && district < .3;
      const basti = !central && district > .65;
      const count = central ? 1 : basti ? 4 : 2;
      for (let j = 0; j < count; j++) {
        const bx = x + (count === 1 ? 0 : count === 2 ? -5.7 + j * 11.4 : (j % 2) * 11.5 - 5.75);
        const bz = z + (count === 4 ? Math.floor(j / 2) * 11.5 - 5.75 : 0);
        const w = count === 1 ? 20 : 10.2, d = count === 4 ? 10 : 21;
        const tier = this.city.tier === 'metro' ? 1.4 : this.city.tier === 'big' ? 1 : .7;
        const floors = industrial ? 1 : basti ? 1 + Math.floor(rng() * 2) : central ? 2 + Math.floor(rng() * 3) : 2 + Math.floor(rng() * 5 * tier);
        const h = industrial ? 7 : floors * 2.75;
        const color = basti ? ['#b49c75', '#8baba2', '#c3a58b'][j % 3] : palettes[Math.floor(rng() * palettes.length)];
        this.building(bx, bz, w, d, h, color, central);
      }
      if (central && Math.abs(iz) < 3) this.shop(x, z, ix === 0);
      if (rng() > .35) this.tree(x - 10.9, z + 10.7, central);
      if (rng() > .4) this.tree(x + 10.9, z - 10.7, central);
    }
  }
  building(x: number, z: number, w: number, d: number, h: number, color: string, central: boolean) {
    this.box(color, x, h / 2 + .2, z, w, h, d, true);
    this.box('#d9d0b6', x, h + .3, z, w + .65, .42, d + .65);
    this.box('#ded0b5', x, .5, z, w + .3, .65, d + .3);
    this.box('#6f7d79', x, h + .7, z, w - 1, .4, d - 1);
    const floors = Math.floor(h / 2.75);
    for (let f = 0; f < floors; f++) {
      const y = 1.85 + f * 2.75;
      for (let j = 0; j < Math.floor(w / 3); j++) {
        const wx = x - w / 2 + 1.7 + j * 3;
        this.box('#536564', wx, y, z + d / 2 + .035, 1.15, 1.42, .06);
        this.box('#596965', wx, y, z - d / 2 - .035, 1.15, 1.42, .06);
        this.box('#c9c0a7', wx, y + .82, z + d / 2 + .13, 1.5, .14, .3);
      }
      for (let j = 0; j < Math.floor(d / 3); j++) {
        const wz = z - d / 2 + 1.7 + j * 3;
        this.box('#506665', x - w / 2 - .035, y, wz, .06, 1.4, 1.18);
        this.box('#566760', x + w / 2 + .035, y, wz, .06, 1.4, 1.18);
        if (central && f > 0) {
          this.box('#b7b29f', x - w / 2 - .38, y - .85, wz, .8, .15, 1.8);
          this.box('#737e73', x - w / 2 - .7, y - .5, wz, .08, .55, 1.8);
        }
      }
      if (f > 0) this.box('#c4b89d', x, y - 1.22, z, w + .14, .13, d + .14);
    }
    if (this.rng() > .3) {
      this.batch.add('cylinder', '#3b4641', x + w * .22, h + 1.3, z + d * .22, .95, 1.5, .95);
      this.batch.add('cylinder', '#303a37', x + w * .22, h + 2.1, z + d * .22, 1.03, .12, 1.03);
    }
    if (h > 10) { this.box('#908c77', x - w * .2, h + 1.1, z, .08, 2, .08); this.box('#908c77', x - w * .2, h + 1.7, z, 1.1, .05, .05); }
  }
  shop(x: number, z: number, right: boolean) {
    const side = right ? -1 : 1, sx = x + side * 10.12;
    this.shopFronts.push({ x: sx + side * 1.4, z });
    const names = right ? ['BANDRA CHAI', 'APNA STORES', 'ROYAL TAILORS', 'CAFE CORNER', 'SUNRISE BOOKS'] : ['BOMBAY BAKERY', 'NAYA BAZAAR', 'KIRANA STORE', 'CITY CYCLES', 'MASALA HOUSE'];
    const idx = Math.abs(Math.round(z / 36 + 2)) % names.length;
    const colors = ['#2e6561', '#a95436', '#787c50', '#a26a43', '#415f6b'];
    this.box('#3e5750', sx, 1.45, z, .15, 2.5, 11);
    for (let j = -4; j <= 4; j += 2) this.box('#b6b19b', sx + side * .1, 1.35, z + j, .12, 2.5, .09);
    for (let j = 0; j < 10; j++) this.box(j % 2 ? '#e9d4ab' : colors[idx], sx + side * .8, 3.1, z - 5.4 + j * 1.2, 1.9, .16, 1.17);
    const hindi = ['\u092c\u093e\u0902\u0926\u094d\u0930\u093e \u091a\u093e\u092f', '\u0905\u092a\u0928\u093e \u0938\u094d\u091f\u094b\u0930', '\u0938\u093f\u0932\u093e\u0908 \u0918\u0930', '\u0915\u093e\u092b\u0947', '\u0915\u093f\u0924\u093e\u092c\u0947\u0902'];
    const mesh = new this.kit.T.Mesh(new this.kit.T.PlaneGeometry(11.8, 1.38), canvasSign(this.kit, `${names[idx]}|${hindi[idx]}`, colors[idx]));
    mesh.position.set(sx + side * .15, 3.95, z); mesh.rotation.y = side * Math.PI / 2; this.root.add(mesh); this.signs.push(mesh);
    this.box('#8f6441', sx + side * 1.35, .53, z + 3.5, .7, .8, 1.7);
    this.batch.add('sphere', '#9bba55', sx + side * 1.35, 1.08, z + 3.5, .45, .3, .65);
  }
  tree(x: number, z: number, palm = false) {
    const b = this.batch, height = palm ? 6 + this.rng() * 2 : 3.7;
    b.add('cylinder', '#8a7855', x, height / 2, z, palm ? .19 : .25, height, palm ? .19 : .25, 0, palm ? .04 : 0);
    if (palm) {
      for (let j = 0; j < 7; j++) {
        const a = j / 7 * Math.PI * 2;
        b.add('leaf', j % 2 ? '#64844f' : '#476e45', x + Math.sin(a) * 1.1, height - .1, z + Math.cos(a) * 1.1, .75, .26, 1.7, a, 0, .18 + j % 2 * .2);
      }
      b.add('sphere', '#7f8d52', x, height + .1, z, .8, .5, .8);
    } else {
      b.add('sphere', '#7d8c57', x, height + .5, z, 1.8, 1.6, 1.8);
      b.add('sphere', '#87925f', x + .5, height + 1.2, z - .3, 1.4, 1.4, 1.4);
    }
  }
  park(x: number, z: number) {
    this.parks.push({ x, z });
    this.batch.add('box:ground', '#92966a', x, .27, z, 24.5, .12, 24.5);
    this.batch.add('box:ground', '#c8bc9e', x, .35, z, 2.4, .06, 24);
    this.batch.add('box:ground', '#c8bc9e', x, .35, z, 24, .06, 2.4);
    for (let j = 0; j < 5; j++) this.tree(x - 8 + this.rng() * 16, z - 8 + this.rng() * 16);
    this.box('#806744', x + 5, .85, z + 4, 3, .25, 1);
    this.box('#806744', x + 5, 1.25, z + 4.45, 3, .8, .16);
  }
  landmarks() {
    // The open middle of the arch has no ground-level collider.
    const x = 0, z = -53, color = this.city.name === 'Jaipur' ? '#c88772' : '#ceb48c';
    this.box('#b4a68b', x, .2, z, 25, .4, 24);
    for (const side of [-1, 1]) {
      this.box(color, x + side * 6.1, 4.2, z, 3.8, 8.4, 6, true);
      this.box('#dfcaa5', x + side * 6.1, 8.6, z, 4.5, .65, 6.7);
      this.batch.add('cylinder', color, x + side * 6.1, 10, z, 1.65, 2.3, 1.65);
      this.batch.add('sphere', '#c5a577', x + side * 6.1, 11.4, z, 1.9, 1.2, 1.9);
      this.batch.add('cone', '#9d875f', x + side * 6.1, 12.5, z, .25, 1.6, .25);
    }
    this.box(color, x, 8.3, z, 9, 3.2, 5.4);
    this.blocks.push({ x, z, w: 9, d: 5.4, h: 10, minY: 6.7 });
    this.box('#dcc29a', x, 10.1, z, 17, .6, 6.6);
    this.batch.add('sphere', '#c8ac7f', x, 10.5, z, 3.2, 1.4, 2.6);
    // A clock-tower silhouette is the second landmark.
    const tx = 54, tz = -54;
    this.box('#d5c3a0', tx, 5, tz, 6, 10, 6, true);
    this.box('#cab087', tx, 13, tz, 4.5, 6, 4.5, true);
    this.box('#e3d5b8', tx, 16.4, tz, 6, .8, 6);
    this.batch.add('cone', '#8f8976', tx, 19.5, tz, 3.3, 5.6, 3.3);
    for (let side = -1; side <= 1; side += 2) {
      this.box('#e9e0c7', tx, 13.8, tz + side * 2.28, 2.4, 2.4, .07);
      this.box('#646a5d', tx, 13.8, tz + side * 2.33, .12, 1.8, .07);
      this.box('#646a5d', tx + .4, 13.5, tz + side * 2.35, .9, .1, .07);
    }
    this.park(54, -54);
  }
  // ===== entities/hospital =====
  makeHospital() {
    const { x, z } = this.hospitalCell;
    this.box('#e1e0d0', x, 4.3, z + 2, 22, 8.3, 18, true);
    this.box('#c4c8ba', x, 8.7, z + 2, 23, .5, 19);
    for (let j = -2; j <= 2; j++) this.box('#809c98', x + j * 3.7, 5.5, z - 7.07, 2.2, 2, .1);
    this.box('#587b79', x, 1.8, z - 7.15, 4, 3.3, .2);
    this.box('#ba5143', x, 7, z - 7.2, 2.2, .6, .15);
    this.box('#ba5143', x, 7, z - 7.25, .6, 2.2, .15);
    const sign = new this.kit.T.Mesh(new this.kit.T.PlaneGeometry(8, 1.2), canvasSign(this.kit, 'HOSPITAL', '#d6dbcd', '#55706b'));
    sign.position.set(x, 3.8, z - 7.25); sign.rotation.y = Math.PI; this.root.add(sign); this.signs.push(sign);
    this.box('#b5b7a6', x, .22, z - 10, 6, .4, 6);
  }
  streetFurniture() {
    for (let n = -3; n <= 3; n++) for (const side of [-1, 1]) {
      const x = side * 7.3, z = n * ROAD + 12;
      this.box('#56645d', x, 3, z, .13, 6, .13);
      this.box('#56645d', x - side * .65, 5.95, z, 1.4, .1, .1);
      this.box('#d8cba8', x - side * 1.2, 5.86, z, .5, .14, .4);
      this.tree(side * 7.1, z + 11, true);
      if (n % 2 === 0) {
        this.box('#65715c', x, .65, z - 3, .7, 1.2, .7);
        this.box('#3a4c42', x, 1.3, z - 3, .8, .12, .8);
      }
    }
    // Thin overhead wires add a familiar street silhouette.
    const T = this.kit.T;
    for (let n = -2; n <= 1; n++) {
      const points = [new T.Vector3(-9.7, 7.3, n * 36), new T.Vector3(0, 6.6, n * 36), new T.Vector3(9.7, 7.3, n * 36)];
      const curve = new T.CatmullRomCurve3(points);
      const mesh = new T.Mesh(new T.TubeGeometry(curve, 12, .022, 3, false), this.kit.mc('#646354'));
      this.root.add(mesh);
    }
  }
  distantSkyline() {
    for (let i = 0; i < 35; i++) {
      const x = -145 + i * 9, h = 15 + this.rng() * 55;
      this.batch.add('box:skyline', '#acb5ac', x, h / 2, -167 - this.rng() * 35, 6 + this.rng() * 7, h, 8);
      if (i % 4 === 0) this.box('#a8b2a6', x, h + 3, -180, .25, 8, .25);
    }
  }
  makeBirds() {
    this.birds = new this.kit.T.Group(); this.root.add(this.birds);
    for (let j = 0; j < 7; j++) {
      const bird = new this.kit.T.Group();
      const a = this.kit.mk(bird, '#777d70', -.25, 0, 0, .6, .025, .14); a.rotation.z = -.25;
      const b = this.kit.mk(bird, '#777d70', .25, 0, 0, .6, .025, .14); b.rotation.z = .25;
      bird.position.set(j * 2.5, 25 + j % 3 * 1.2, -65 + j % 2 * 3); this.birds.add(bird);
    }
  }
  update(time: number, position: Point = this.spawn) {
    this.elapsed = time;
    this.batch.focus(position.x, position.z);
    this.birds.position.x = Math.sin(time * .025) * 45;
    this.birds.position.z = Math.cos(time * .025) * 20;
    this.birds.children.forEach((b: any, i: number) => { b.children[0].rotation.z = Math.sin(time * 3 + i) * .3; b.children[1].rotation.z = -Math.sin(time * 3 + i) * .3; });
  }
  getDistrict(x: number, z: number) {
    if (Math.abs(x - this.hospitalCell.x) < 18 && Math.abs(z - this.hospitalCell.z) < 18) return 'Hospital Road';
    if (z < -40 && Math.abs(x) < 35) return this.city.name === 'Mumbai' ? 'Heritage Quarter' : 'Old Town';
    if (Math.abs(x) > 80) return x > 0 ? 'Industrial Estate' : 'Riverside';
    return this.city.district;
  }
  roadPoint(rng: () => number): Point {
    const main = (Math.floor(rng() * 7) - 3) * ROAD, along = (rng() * 6 - 3) * ROAD;
    return rng() > .5 ? { x: main + (rng() > .5 ? 2 : -2), z: along } : { x: along, z: main + (rng() > .5 ? 2 : -2) };
  }
  dispose() {
    this.root.parent?.remove(this.root);
    this.signs.forEach(s => { s.material.map?.dispose(); s.material.dispose(); this.kit.materials.forEach((m, key) => { if (m === s.material) this.kit.materials.delete(key); }); });
    const shared = new Set(this.kit.geometries.values());
    this.root.traverse((o: any) => { if (o.isInstancedMesh) o.dispose?.(); if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); });
  }
}