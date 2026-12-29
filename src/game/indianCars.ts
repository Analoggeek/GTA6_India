import type { IndianCarKind, VehicleDefinition } from './types';

// A deliberately small first catalogue: original procedural interpretations,
// not downloaded models, photographs, logos, or copied texture assets.
export const INDIAN_CAR_KINDS: IndianCarKind[] = ['swift', 'baleno', 'alto', 'nexon', 'creta', 'thar', 'city', 'innova'];

export const INDIAN_CAR_DEFINITIONS: Record<IndianCarKind, VehicleDefinition> = {
  swift: { name: 'Maruti Suzuki Swift', brand: 'Maruti Suzuki', w: 1.68, h: .62, l: 3.65, color: '#e0ad3f', maxSpeed: 32, accel: 13, brake: 23, reverse: 8, grip: .92, turnRate: 2, mass: 1, maxHP: 100, distance: 9, height: 4 },
  baleno: { name: 'Maruti Suzuki Baleno', brand: 'Maruti Suzuki', w: 1.74, h: .65, l: 3.95, color: '#356f9f', maxSpeed: 33, accel: 14, brake: 24, reverse: 8, grip: .94, turnRate: 1.95, mass: 1.05, maxHP: 105, distance: 9.5, height: 4.2 },
  alto: { name: 'Maruti Suzuki Alto 800', brand: 'Maruti Suzuki', w: 1.55, h: .68, l: 3.35, color: '#d9d9c8', maxSpeed: 28, accel: 10, brake: 21, reverse: 8, grip: .88, turnRate: 2.15, mass: .85, maxHP: 90, distance: 8.5, height: 3.8 },
  nexon: { name: 'Tata Nexon', brand: 'Tata', w: 1.8, h: .78, l: 4, color: '#c65f49', maxSpeed: 31, accel: 12, brake: 23, reverse: 8, grip: .9, turnRate: 1.85, mass: 1.15, maxHP: 115, distance: 10, height: 4.6 },
  creta: { name: 'Hyundai Creta', brand: 'Hyundai', w: 1.86, h: .82, l: 4.25, color: '#5c6f78', maxSpeed: 32, accel: 12.5, brake: 23, reverse: 8, grip: .91, turnRate: 1.8, mass: 1.3, maxHP: 125, distance: 10.5, height: 4.8 },
  thar: { name: 'Mahindra Thar', brand: 'Mahindra', w: 1.84, h: .88, l: 3.9, color: '#c77b32', maxSpeed: 30, accel: 11, brake: 22, reverse: 9, grip: .86, turnRate: 2, mass: 1.4, maxHP: 130, distance: 10, height: 5 },
  city: { name: 'Honda City', brand: 'Honda', w: 1.75, h: .65, l: 4.25, color: '#e6e1d2', maxSpeed: 34, accel: 14, brake: 24, reverse: 8, grip: .94, turnRate: 1.9, mass: 1.1, maxHP: 110, distance: 10, height: 4.2 },
  innova: { name: 'Toyota Innova Crysta', brand: 'Toyota', w: 1.86, h: .9, l: 4.65, color: '#8a3f36', maxSpeed: 27, accel: 9, brake: 20, reverse: 8, grip: .84, turnRate: 1.65, mass: 1.8, maxHP: 155, distance: 11.5, height: 5.3 },
};
