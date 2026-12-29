import { useState } from 'react';
import { readSave, save } from '../game/data';
import type { Game } from '../game/game';
import type { Overlay } from '../game/types';
import { Brand, Icon } from './Icon';

type Props = { kind: Exclude<Overlay, 'map' | 'activity' | null>; game: Game; onClose: () => void; onNavigate: (overlay: Overlay) => void };
const KEYBOARD = [['W A S D / ARROWS', 'Walk or drive'], ['DRAG', 'Orbit the camera'], ['SHIFT', 'Hold to sprint'], ['SPACE', 'Jump / handbrake'], ['E', 'Enter a vehicle or visit a nearby activity'], ['F / CLICK', 'Fire weapon'], ['Q / RIGHT CLICK', 'Hold to aim'], ['R', 'Reload weapon'], ['1 / 2 / 3', 'Pistol / rifle / melee'], ['H', 'Horn in a vehicle'], ['M / ESC', 'India map / pause']];
const TOUCH = [['LEFT JOYSTICK', 'Walk or steer. Up to accelerate.'], ['RIGHT-SIDE DRAG', 'Orbit the camera'], ['SPRINT', 'Hold to run faster'], ['JUMP / BRAKE', 'Jump on foot. Hold to drift in a vehicle.'], ['ENTER VEHICLE', 'Enter a parked ride within 6 metres'], ['FIRE', 'Tap pistol. Hold for automatic rifle.'], ['AIM', 'Hold for a tighter shot'], ['WEAPON', 'Cycle available weapons'], ['HORN', 'Let the street know you are coming'], ['MAP', 'Explore 26 cities across India']];

export function Menus({ kind, game, onClose, onNavigate }: Props) {
  const [tab, setTab] = useState('keyboard'), [debugOpen, setDebugOpen] = useState(false);
  const [sound, setSound] = useState(game.audio.enabled), [volume, setVolume] = useState(game.audio.volume), [quality, setQuality] = useState(readSave('quality', 'balanced'));
  const changeSound = () => { game.audio.setEnabled(!sound); save('sound', !sound); setSound(!sound); game.publish(); };
  const practice = () => { game.combat.giveRifle(); game.combat.armour = 50; game.wanted.setStars(3); game.debug = true; onClose(); };
  return <div className="menu-shade overlay-enter" role="dialog" aria-modal="true" aria-label={kind === 'pause' ? 'Game paused' : kind === 'settings' ? 'Game settings' : 'How to play'}>
    <section className={`menu-panel ${kind === 'help' ? 'controls-panel' : ''}`}>
      <div className="menu-top"><Brand/><button className="close-button" onClick={onClose} aria-label="Close menu"><Icon name="close" size={20}/></button></div>
      {kind === 'pause' && <>
        <span className="eyebrow">TAKE YOUR TIME</span><h2>Streets can wait.</h2><p className="menu-description">Your story is right where you left it.</p>
        <div className="pause-location"><Icon name="pin" size={17}/>{game.city.name} <span>/ {game.world.getDistrict(game.position().x, game.position().z)}</span></div>
        <button className="primary-button" onClick={onClose}><span>BACK TO THE STREETS</span><Icon name="play" size={18}/></button>
        <div className="pause-links"><button onClick={() => onNavigate('map')}><Icon name="map" size={19}/><span>Explore India</span><Icon name="chevron" size={17}/></button><button onClick={() => onNavigate('help')}><Icon name="keyboard" size={19}/><span>How to play</span><Icon name="chevron" size={17}/></button><button onClick={() => onNavigate('settings')}><Icon name="settings" size={19}/><span>Settings</span><Icon name="chevron" size={17}/></button></div>
        <div className="menu-footnote"><i/>LOCAL SESSION SAVED AUTOMATICALLY</div>
      </>}
      {kind === 'settings' && <>
        <span className="eyebrow">MAKE YOURSELF AT HOME</span><h2>Your kind of world.</h2><p className="menu-description">A few little things to get the feel just right.</p>
        <div className="settings-section"><h3>AUDIO</h3><div className="setting-row"><span><Icon name={sound ? 'sound' : 'muted'} size={20}/>Sound effects</span><button role="switch" aria-checked={sound} aria-label="Sound effects" className={`toggle-switch ${sound ? 'on' : ''}`} onClick={changeSound}><i/></button></div><label className="volume-row"><span>Master volume <b>{Math.round(volume * 100)}%</b></span><input type="range" min="0" max="1" step=".05" value={volume} onChange={e => { const v = Number(e.target.value); setVolume(v); game.audio.setVolume(v); save('volume', v); }} aria-label="Master volume"/></label></div>
        <div className="settings-section"><h3>PERFORMANCE</h3><div className="quality-options">{['low', 'balanced', 'high'].map(q => <button key={q} className={q === quality ? 'active' : ''} onClick={() => { setQuality(q); game.setQuality(q); }}><span>{q === 'low' ? 'SMOOTH' : q.toUpperCase()}</span><small>{q === 'low' ? 'Battery friendly' : q === 'balanced' ? 'Recommended' : 'Best detail'}</small></button>)}</div><p className="setting-hint">High adds bloom, volumetric fog and depth of field on desktop. Choose Smooth for the best experience on mobile.</p></div>
        <button className="primary-button" onClick={onClose}><span>ALL SET. LET'S GO.</span><Icon name="arrow" size={20}/></button>
      </>}
      {kind === 'help' && <>
        <span className="eyebrow">GET YOUR BEARINGS</span><h2>The city is yours.</h2><p className="menu-description">Explore on foot. Borrow a ride. Find your own way.</p>
        <div className="control-tabs"><button className={tab === 'keyboard' ? 'active' : ''} onClick={() => setTab('keyboard')}><Icon name="keyboard" size={17}/>KEYBOARD + MOUSE</button><button className={tab === 'touch' ? 'active' : ''} onClick={() => setTab('touch')}><Icon name="rotate" size={17}/>TOUCH CONTROLS</button></div>
        <div className="control-table">{(tab === 'keyboard' ? KEYBOARD : TOUCH).map(([key, value]) => <div key={key}><kbd>{key}</kbd><span>{value}</span></div>)}</div>
        <button className="debug-disclosure" onClick={() => setDebugOpen(!debugOpen)}><Icon name="settings" size={14}/><span>PHASE 07 / DEVELOPER SHORTCUTS</span><Icon name="chevron" size={14} style={{ transform: debugOpen ? 'rotate(90deg)' : undefined }}/></button>
        {debugOpen && <div className="developer-content"><p><kbd>G</kbd> Give rifle <kbd>I</kbd> Invincibility <kbd>K</kbd> Hospital respawn <kbd>F3</kbd> Debug info <kbd>SHIFT + 1-5</kbd> Wanted level. Armour: B while debug is open.</p><button className="practice-button" onClick={practice}>TRY COMBAT: RIFLE + ARMOUR + 3 STARS<Icon name="arrow" size={16}/></button></div>}
        <button className="primary-button" onClick={onClose}><span>LET'S EXPLORE</span><Icon name="arrow" size={19}/></button>
      </>}
    </section>
  </div>;
}