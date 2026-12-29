import { Brand, Icon } from './Icon';
import type { Overlay, Snapshot } from '../game/types';

type Props = { state: Snapshot; overlay: Overlay; onOverlay: (overlay: Overlay) => void; onSound: () => void; onFullscreen: () => void };
export function Header({ state, overlay, onOverlay, onSound, onFullscreen }: Props) {
  return <header className="topbar">
    <button className="brand-button" aria-label="Bharat Open World, return to game" onClick={() => onOverlay(null)}><Brand /></button>
    <nav className="main-nav" aria-label="Game navigation">
      <button className={!overlay ? 'nav-item active' : 'nav-item'} onClick={() => onOverlay(null)}><span className="play-dot"/>PLAY</button>
      <button className={`nav-item ${overlay === 'map' ? 'active' : ''}`} onClick={() => onOverlay(overlay === 'map' ? null : 'map')}><Icon name="map" size={16}/><span>EXPLORE INDIA</span><kbd>M</kbd></button>
      <button className={`nav-item ${overlay === 'help' ? 'active' : ''}`} onClick={() => onOverlay(overlay === 'help' ? null : 'help')}><Icon name="keyboard" size={17}/><span>HOW TO PLAY</span></button>
    </nav>
    <div className="topbar-right">
      <div className="session-status"><i/><span>LIVE WORLD</span><span className="session-divider">/</span><span className="session-city">{state.city.name.toUpperCase()}</span></div>
      <div className="header-actions">
        <button className="icon-button sound-button" onClick={onSound} aria-label={state.audio ? 'Mute sound' : 'Enable sound'} title={state.audio ? 'Mute sound' : 'Enable sound'}><Icon name={state.audio ? 'sound' : 'muted'} size={18}/></button>
        <button className="icon-button fullscreen-button" onClick={onFullscreen} aria-label="Toggle fullscreen" title="Toggle fullscreen"><Icon name="fullscreen" size={18}/></button>
        <button className={`icon-button ${overlay === 'settings' ? 'selected' : ''}`} onClick={() => onOverlay(overlay === 'settings' ? null : 'settings')} aria-label="Settings" title="Settings"><Icon name="settings" size={19}/></button>
        <button className={`icon-button pause-button ${overlay === 'pause' ? 'selected' : ''}`} onClick={() => onOverlay(overlay ? null : 'pause')} aria-label={overlay ? 'Resume game' : 'Pause game'} title="Pause (Esc)"><Icon name={overlay ? 'play' : 'pause'} size={18}/></button>
      </div>
    </div>
  </header>;
}