# Bharat Open World

An original, mobile-first Three.js sandbox. This is a playable Phase 8 prototype, not a recreation of any commercial game or a geographically exact street map.

## Run

- Development: `npm install` then `npm run dev`.
- Build: `npm run build`.
- Standalone game: open `dist/index.html` in a browser. App code, CSS, and the pinned Three.js r128 engine are bundled locally; no CDN connection is needed.
- The React entry point is `src/App.tsx`. Game systems live in `src/game/`, and the interface lives in `src/ui/`.

No external images, fonts, music, or models are used. All city geometry, characters, vehicles, signs, effects, and sounds are procedural. City layouts are seeded by city name. The game starts in Mumbai, or the last selected city.

## Procedural modelling

- `src/game/core.ts` generates rounded boxes, tapered limbs, wheels, smooth spheres, domes, and foliage at runtime.
- PBR material presets provide roughness/metalness, procedural roughness/normal/displacement maps, clearcoat vehicle paint, and a procedural HDR equirectangular sky for environment reflections without external texture assets.
- Popular Indian cars—Maruti Suzuki Swift, Baleno and Alto 800, Tata Nexon, Hyundai Creta, Mahindra Thar, Honda City and Toyota Innova Crysta—use original procedural low-poly interpretations in traffic and as parked, drivable vehicles. No copied models, photographs, logos or texture assets are used.
- A quality-aware planar wet-road reflector adds planar reflections; High desktop quality enables procedural volumetric fog, depth of field, and subtle bloom for emissive lights and signs.
- Emissive materials light street bulbs, traffic signals, vehicle lamps, and alternating police light bars; pooled instanced smoke, tracers, and gravity-driven sparks provide procedural effects.
- Shadow mapping uses PCF soft shadows with quality-aware resolution and a player-following shadow camera; Smooth disables shadows for battery saving.
- `src/game/models.ts` builds an articulated player, police officer, and detailed car, auto-rickshaw, bike, and bus models. Static parts are merged into vertex-coloured geometry to keep draw calls controlled.
- `src/game/peds.ts` uses instanced procedural bodies, heads, arms, hair, legs, and shoes.
- `src/game/city.ts` adds seeded facades, balconies, rooftop equipment, parks, landmarks, hospital details, and street furniture. Detail randomness is separate from the base city layout.

## Play

- WASD / arrows: move or drive. Drag the world to orbit. Mouse wheel adjusts camera distance.
- Shift: sprint. Space: jump, or hold to handbrake in a vehicle.
- E: enter or exit a parked vehicle, or visit a nearby activity. H: horn. M: 26-city India map. Escape: pause.
- Visit the glowing property desk, gym, and casino markers around the city. Property purchases, gym fitness, and practice chips are saved locally. Casino chips are fictional only; there are no real-money purchases.
- F / mouse click: fire. Q / right mouse button: hold to aim. R: reload.
- 1 / 2 / 3: pistol / rifle / melee. Rifle starts locked.
- Touch: use the left joystick and right action buttons. Camera drag and joystick accept independent pointers.

## Developer Controls

- G: give rifle. I: invincibility. K: test hospital respawn.
- F3, backtick, or a short D tap: debug information. Hold D to strafe normally.
- B while debug is open: give 50 armour. Shift + 1 through 5: set wanted level.
- How To Play > Developer Shortcuts includes a touch-accessible combat test with a rifle, armour, and three wanted stars.

## Verification

`node scripts/verify.mjs` runs browser gameplay, menu, camera, and mobile-pointer checks. `node scripts/verify-systems.mjs` checks vehicle balance, traffic lights, combat occlusion, wanted rules, deterministic generation, and blocked browser APIs. Screenshots and reports are saved in `artifacts/`.

Mobile layouts and simultaneous touch pointers are tested in Chromium emulation. Actual Android/iPhone Safari frame rate, device audio, vibration, and safe-area rendering still require physical-device testing. The Smooth graphics option reduces rendering resolution and disables shadows and planar reflections; volumetric fog, depth of field, and bloom are reserved for High desktop quality.

## Five-Point Phone Checklist

1. Fire the pistol at a pedestrian: tracers and a brief hit marker appear, and a character at zero HP falls without gore.
2. Give the rifle using Developer Shortcuts: holding Fire repeats shots, and holding Aim tightens the camera.
3. At three wanted stars, approach an officer: gunfire flashes the screen red and armour absorbs half the damage.
4. Test zero HP: the screen fades out, the hospital message appears, and the player returns on foot with full health and no stars.
5. Enter a vehicle: combat buttons hide, firing is blocked, and driving and firefights remain smooth with police nearby.

Missions, traditional shops, pickups, a minimap, and shooting from vehicles are intentionally not included in this phase. The activity phase adds original property, fitness, and fictional-chip interactions rather than copying GTA 5 content.