import { memo } from 'react';
import { VEHICLES, WEAPONS } from '../game/data';
import type { Snapshot } from '../game/types';
import { Icon } from './Icon';

type Props = { state: Snapshot; onEnter: () => void; onReload: () => void; onHelp: () => void };
export const Hud = memo(function Hud({ state: s, onEnter, onReload, onHelp }: Props) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], direction = Math.round(s.bearing / 45) % 8;
  const activity = s.activity && !s.vehicle && !s.nearest ? s.activity : null;
  return <div className={`hud ${s.aim ? 'is-aiming' : ''}`}>
    <section className="location-hud" aria-label="Current location">
      <div className="location-eyebrow"><span className="orange-dash"/>INDIA <span className="slash">/</span> {s.city.state.toUpperCase()}</div>
      <h1 className={s.city.name.length > 12 ? 'long-city-name' : undefined}>{s.city.name.toUpperCase()}<span className="city-period">.</span></h1>
      <div className="district-line"><Icon name="pin" size={14}/>{s.district.toUpperCase()}<span className="district-separator"/><span className="free-roam">FREE ROAM</span></div>
    </section>

    <div className="compass-hud" aria-hidden="true"><div className="compass-labels"><span>{directions[(direction + 6) % 8]}</span><b>{directions[direction]}</b><span>{directions[(direction + 2) % 8]}</span></div><div className="compass-ruler"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><div className="compass-pointer"/></div>

    <section className={`wanted-hud ${s.stars ? 'has-wanted' : ''}`} aria-label={`Wanted level ${s.stars} of 5`}>
      <div className="wanted-stars">{Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" size={25} className={i < s.stars ? 'filled-star' : ''}/>)}</div>
      <div className="wanted-label"><span className={s.stars ? 'pursuit-dot' : 'quiet-dot'}/>{s.stars ? s.escaping ? 'LOSING THE HEAT' : 'POLICE KA PURSUIT' : 'KEEP A LOW PROFILE'}</div>
      <div className="heat-track"><span style={{ width: `${s.heat}%` }}/></div>
      <div className="weather-line"><Icon name="sun" size={15}/><span>GOLDEN HOUR</span><i/><span>{s.clock}</span></div>
    </section>

    <div className="enter-control"><button onClick={onEnter} className={s.nearest || s.vehicle || activity ? 'enter-button available' : 'enter-button'} aria-label={activity ? `Open ${activity.name}` : s.vehicle ? 'Exit vehicle' : 'Enter nearest vehicle'}><Icon name={activity ? 'pin' : s.vehicle ? 'exit' : 'car'} size={20}/><span>{activity ? `VISIT ${activity.name.toUpperCase()}` : s.vehicle ? 'EXIT VEHICLE' : 'ENTER VEHICLE'}</span><kbd>E</kbd></button></div>

    {!s.vehicle && <div className={`crosshair ${s.aim ? 'aimed' : ''}`} aria-hidden="true"><i/><i/><i/><i/><b/>{s.hitMarker > 0 && <span className="hit-marker">&#215;</span>}</div>}

    <section className="vitals-hud" aria-label="Player health and armour">
      <div className="player-mode"><span className="orange-dash"/>{s.vehicle ? <span className="vehicle-title">{VEHICLES[s.vehicle].name.toUpperCase()}</span> : 'ON FOOT'}<span className="mode-detail">{s.vehicle ? 'DRIVING' : 'EXPLORING'}</span></div>
      <div className="vital-line health-line"><Icon name="heart" size={15}/><div className="vital-track"><span style={{ width: `${s.health}%` }}/></div><b>{Math.ceil(s.health)}</b></div>
      <div className="vital-line armour-line"><Icon name="shield" size={14}/><div className="vital-track"><span style={{ width: `${s.armour * 2}%` }}/></div><b>{Math.ceil(s.armour)}</b></div>
      {!s.vehicle && <div className="economy-hud" aria-label="Activity progress"><span><small>CASH</small><b>₹{s.cash.toLocaleString('en-IN')}</b></span><span><small>FITNESS</small><b>{s.fitness}%</b></span><span><small>PROPERTIES</small><b>{s.properties.length}/3</b></span></div>}
    </section>

    {s.vehicle ? <section className="vehicle-instruments" aria-label="Vehicle status"><div className="speed-number">{String(s.speed).padStart(2, '0')}<small>KM/H</small></div><div className="vehicle-name">{VEHICLES[s.vehicle].name.toUpperCase()}</div><div className="vehicle-health"><Icon name="car" size={14}/><div><span style={{ width: `${s.vehicleHP}%`, background: s.vehicleHP < 40 ? '#f18b62' : '#d7dac5' }}/></div><span>{Math.ceil(s.vehicleHP)}%</span></div>{s.vehicleHP === 0 && <span className="broken-message">GAADI KHARAB</span>}</section> : <section className="weapon-hud" aria-label={`${WEAPONS[s.weapon].name}, ${s.magazine} rounds, ${s.reserve} reserve`}>
      <div className="weapon-illustration"><Icon name={s.weapon === 'rifle' ? 'rifle' : s.weapon === 'melee' ? 'fist' : 'weapon'} size={57}/></div>
      <div className="weapon-info"><span className="weapon-label">{WEAPONS[s.weapon].name.toUpperCase()}<span className="weapon-slot">0{s.weapon === 'pistol' ? 1 : s.weapon === 'rifle' ? 2 : 3}</span></span><div className="ammo-number">{s.weapon === 'melee' ? <span className="melee-ammo">READY</span> : <>{String(s.magazine).padStart(2, '0')}<span>/ {s.reserve}</span></>}</div><button className={`reload-button ${s.reloading ? 'is-reloading' : ''}`} onClick={onReload} disabled={s.weapon === 'melee'}><Icon name="reload" size={10}/>{s.reloading ? 'RELOADING' : 'RELOAD'}<kbd>R</kbd></button></div>
    </section>}

    <div className="context-hud">{activity ? <button className="ride-prompt activity-prompt" onClick={onEnter}><span className="prompt-icon"><Icon name="pin" size={23}/></span><span><small>OPEN WORLD ACTIVITY</small><strong>Visit {activity.name}</strong></span><kbd>E</kbd></button> : s.nearest && !s.vehicle ? <button className="ride-prompt" onClick={onEnter}><span className="prompt-icon"><Icon name="car" size={23}/></span><span><small>YOUR NEXT RIDE AWAITS</small><strong>Hop in. Head out.</strong></span><kbd>E</kbd></button> : <div className="explore-caption"><span className="orange-dash"/>{s.vehicle ? 'TAKE THE LONG WAY HOME.' : 'NO SET PATH. JUST YOUR NEXT MOVE.'}</div>}</div>

    {s.message && s.messageKind !== 'welcome' && <div className={`game-toast ${s.messageKind}`} role="status"><Icon name={s.messageKind === 'success' ? 'check' : 'info'} size={17}/><span>{s.message}</span></div>}
    {s.stars > 0 && <div className="pursuit-message">{s.escaping ? 'Escape karo: gaadi se door raho' : 'Break their line of sight to lose the heat.'}</div>}

    <footer className="game-footer"><div className="build-label"><span className="footer-dot"/>SANDBOX<span className="footer-slash">/</span>BUILD 0.8</div><div className="keyboard-tips"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> MOVE</span><span><Icon name="compass" size={13}/> DRAG TO LOOK</span><span><kbd>SHIFT</kbd> SPRINT</span><span><kbd>SPACE</kbd> JUMP</span></div><button className="help-link" onClick={onHelp}><Icon name="info" size={13}/>CONTROLS <kbd>F1</kbd></button></footer>

    {s.debug && <div className="debug-panel"><b>BHARAT / DEVELOPER</b><span>{s.fps} FPS &nbsp; {s.calls} DRAW CALLS</span><span>TRAFFIC {s.traffic} / PEDS {s.peds} / POLICE {s.police}</span><span>HP {s.health.toFixed(0)} / ARMOUR {s.armour.toFixed(0)} / HEAT {s.heat.toFixed(1)}</span><span>{s.weapon.toUpperCase()} {s.magazine}/{s.reserve} / GOD {s.invincible ? 'ON' : 'OFF'}</span><small>G Rifle / B Armour / I God / K Respawn<br/>Shift + 1-5 Wanted / F3 Close</small></div>}

    <div className="damage-flash" style={{ opacity: s.damageFlash }} aria-hidden="true"/>
    <div className={`hospital-fade ${s.dead ? 'is-dead' : ''}`} style={{ opacity: s.death }} aria-hidden={!s.dead}>{s.dead && <div className="hospital-content"><Icon name="hospital" size={36}/><span>A SECOND CHANCE</span><h2>Take a breath.</h2><p>Hospital mein ilaaj ho raha hai</p><div className="hospital-loading"><i/></div></div>}</div>
  </div>;
});