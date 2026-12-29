import { INDIAN_CAR_DEFINITIONS, INDIAN_CAR_KINDS } from './indianCars';
import type { City, VehicleDefinition, VehicleKind, WeaponKind } from './types';

// ===== world/cities =====
export const CITIES: City[] = [
  { name: 'Mumbai', state: 'Maharashtra', lat: 19.08, lon: 72.88, tier: 'metro', district: 'Bandra West', color: '#ed9d69', tagline: 'A million stories. Make one yours.' },
  { name: 'New Delhi', state: 'Delhi', lat: 28.61, lon: 77.21, tier: 'metro', district: 'Connaught Place', color: '#cda278', tagline: 'Old soul. Endless possibilities.' },
  { name: 'Bengaluru', state: 'Karnataka', lat: 12.97, lon: 77.59, tier: 'metro', district: 'Indiranagar', color: '#a6b68c', tagline: 'Find your rhythm in the garden city.' },
  { name: 'Kolkata', state: 'West Bengal', lat: 22.57, lon: 88.36, tier: 'metro', district: 'Park Street', color: '#d7ac73', tagline: 'Every street has a story.' },
  { name: 'Chennai', state: 'Tamil Nadu', lat: 13.08, lon: 80.27, tier: 'metro', district: 'Marina Beach', color: '#d6b77c', tagline: 'Follow the coast. Find your freedom.' },
  { name: 'Hyderabad', state: 'Telangana', lat: 17.38, lon: 78.49, tier: 'metro', district: 'Old City', color: '#d0ad95', tagline: 'History around every corner.' },
  { name: 'Jaipur', state: 'Rajasthan', lat: 26.91, lon: 75.79, tier: 'big', district: 'Pink City', color: '#d88f87', tagline: 'Paint your own adventure.' },
  { name: 'Ahmedabad', state: 'Gujarat', lat: 23.02, lon: 72.57, tier: 'big', district: 'Navrangpura', color: '#cdbd94', tagline: 'The river leads the way.' },
  { name: 'Pune', state: 'Maharashtra', lat: 18.52, lon: 73.86, tier: 'big', district: 'Koregaon Park', color: '#b3b393', tagline: 'New roads. New beginnings.' },
  { name: 'Surat', state: 'Gujarat', lat: 21.17, lon: 72.83, tier: 'big', district: 'Adajan', color: '#cfb68e', tagline: 'A city that keeps moving.' },
  { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.85, lon: 80.95, tier: 'big', district: 'Hazratganj', color: '#d5c49e', tagline: 'A little grace. A little adventure.' },
  { name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.26, lon: 77.41, tier: 'big', district: 'Lake View', color: '#afbf9c', tagline: 'Take the scenic route.' },
  { name: 'Indore', state: 'Madhya Pradesh', lat: 22.72, lon: 75.86, tier: 'big', district: 'Rajwada', color: '#d4aa88', tagline: 'Discover what is around the corner.' },
  { name: 'Patna', state: 'Bihar', lat: 25.59, lon: 85.14, tier: 'big', district: 'Gandhi Maidan', color: '#bfc7a6', tagline: 'By the river. Beyond the ordinary.' },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.69, lon: 83.22, tier: 'big', district: 'Beach Road', color: '#acbcb9', tagline: 'The ocean is calling.' },
  { name: 'Bhubaneswar', state: 'Odisha', lat: 20.30, lon: 85.82, tier: 'big', district: 'Old Town', color: '#c09d77', tagline: 'Ancient roots. Open roads.' },
  { name: 'Guwahati', state: 'Assam', lat: 26.14, lon: 91.74, tier: 'big', district: 'Pan Bazaar', color: '#a5b595', tagline: 'Your gateway to the northeast.' },
  { name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.32, lon: 82.97, tier: 'small', district: 'Assi Ghat', color: '#d7a46b', tagline: 'Timeless streets. Your own journey.' },
  { name: 'Chandigarh', state: 'Chandigarh', lat: 30.73, lon: 76.78, tier: 'small', district: 'Sector 17', color: '#b5bcb2', tagline: 'Space to find your own way.' },
  { name: 'Shimla', state: 'Himachal Pradesh', lat: 31.10, lon: 77.17, tier: 'small', district: 'Mall Road', color: '#b5a593', tagline: 'A little closer to the clouds.' },
  { name: 'Srinagar', state: 'Jammu & Kashmir', lat: 34.08, lon: 74.80, tier: 'small', district: 'Dal Lake', color: '#b0bca5', tagline: 'Slow down. Look a little further.' },
  { name: 'Jodhpur', state: 'Rajasthan', lat: 26.24, lon: 73.02, tier: 'small', district: 'Blue City', color: '#94b2be', tagline: 'Lose yourself in a little blue.' },
  { name: 'Panaji', state: 'Goa', lat: 15.49, lon: 73.83, tier: 'small', district: 'Fontainhas', color: '#d8b36a', tagline: 'No hurry. Just the open road.' },
  { name: 'Mysuru', state: 'Karnataka', lat: 12.30, lon: 76.64, tier: 'small', district: 'Palace Road', color: '#c6b182', tagline: 'A royal city. A free spirit.' },
  { name: 'Kochi', state: 'Kerala', lat: 9.93, lon: 76.27, tier: 'small', district: 'Fort Kochi', color: '#b4b694', tagline: 'Let the coast lead you.' },
  { name: 'Thiruvananthapuram', state: 'Kerala', lat: 8.52, lon: 76.94, tier: 'small', district: 'East Fort', color: '#c8ad8a', tagline: 'Adventure at the southern edge.' },
];

// ===== entities/vehicle =====
export const VEHICLES: Record<VehicleKind, VehicleDefinition> = {
  car: { name: 'City Cruiser', w: 1.8, h: .7, l: 3.6, color: '#ba503c', maxSpeed: 30, accel: 12, brake: 22, reverse: 8, grip: .9, turnRate: 1.8, mass: 1, maxHP: 100, distance: 9, height: 4 },
  auto: { name: 'Auto Rickshaw', w: 1.4, h: 1.2, l: 2.4, color: '#3e8057', maxSpeed: 18, accel: 8, brake: 18, reverse: 8, grip: .7, turnRate: 2.4, mass: .8, maxHP: 80, distance: 7, height: 3.5 },
  bike: { name: 'Street Runner', w: .5, h: .9, l: 2, color: '#35414b', maxSpeed: 35, accel: 17, brake: 26, reverse: 8, grip: .95, turnRate: 2.8, mass: .4, maxHP: 45, distance: 6, height: 3 },
  bus: { name: 'City Bus', w: 2.4, h: 2.8, l: 7, color: '#a64332', maxSpeed: 20, accel: 5, brake: 13, reverse: 8, grip: .8, turnRate: 1, mass: 4, maxHP: 300, distance: 13, height: 6 },
  ...INDIAN_CAR_DEFINITIONS,
};

export const VEHICLE_KINDS: VehicleKind[] = ['car', ...INDIAN_CAR_KINDS, 'auto', 'bike', 'bus'];

// ===== systems/combat =====
export const WEAPONS: Record<WeaponKind, { name: string; damage: number; range: number; rate: number; magazine: number; reserve: number; spread: number }> = {
  pistol: { name: 'Pistol', damage: 25, range: 60, rate: 4, magazine: 12, reserve: 60, spread: .02 },
  rifle: { name: 'Rifle', damage: 35, range: 120, rate: 8, magazine: 30, reserve: 120, spread: .01 },
  melee: { name: 'Unarmed', damage: 20, range: 2.5, rate: 2, magazine: 0, reserve: 0, spread: 0 },
};
export const ROAD = 36;
export const EXTENT = 144;
export const SHIRTS = ['#d28b46', '#e5d2aa', '#8197a1', '#b96e62', '#60765d', '#9b82a3'];

// ===== core/rng =====
export function hash(text: string) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function seeded(seed: number) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function angleLerp(a: number, b: number, t: number) { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t; }
export function pickVehicle(n: number): VehicleKind {
  if (n < .28) return 'car';
  if (n < .72) {
    const index = Math.min(INDIAN_CAR_KINDS.length - 1, Math.floor((n - .28) / .44 * INDIAN_CAR_KINDS.length));
    return INDIAN_CAR_KINDS[index];
  }
  return n < .87 ? 'auto' : n < .95 ? 'bike' : 'bus';
}

// ===== systems/save =====
let memory: Record<string, unknown> = {};
export function readSave<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(`bharat.${key}`); return v ? JSON.parse(v) : fallback; } catch { return (memory[key] as T) ?? fallback; } }
export function save(key: string, value: unknown) { memory[key] = value; try { localStorage.setItem(`bharat.${key}`, JSON.stringify(value)); } catch { /* Preview storage can be unavailable. */ } }

// ===== systems/events =====
export class Events {
  private listeners = new Map<string, Set<(data: any) => void>>();
  on(name: string, fn: (data: any) => void) { if (!this.listeners.has(name)) this.listeners.set(name, new Set()); this.listeners.get(name)!.add(fn); return () => this.listeners.get(name)?.delete(fn); }
  emit(name: string, data: any = {}) { this.listeners.get(name)?.forEach(fn => fn(data)); }
}