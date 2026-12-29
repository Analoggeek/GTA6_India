import { useCallback, useEffect, useRef, useState } from 'react';
import { loadThree } from './game/core';
import { Game } from './game/game';
import { save } from './game/data';
import type { City, HeldAction, Overlay, Snapshot } from './game/types';
import { ActivitiesPanel } from './ui/Activities';
import { Controls } from './ui/Controls';
import { Header } from './ui/Header';
import { Hud } from './ui/Hud';
import { Brand, Icon } from './ui/Icon';
import { IndiaMap } from './ui/IndiaMap';
import { Menus } from './ui/Menus';

export default function App() {
  const host = useRef<HTMLDivElement>(null), game = useRef<Game | null>(null);
  const [state, setState] = useState<Snapshot | null>(null), [overlay, setOverlay] = useState<Overlay>(null), [error, setError] = useState(''), [retry, setRetry] = useState(0), [rotateHint, setRotateHint] = useState(true);
  const requestOverlay = useCallback((value: Overlay) => setOverlay(previous => value === previous || value === 'pause' && previous !== null ? null : value), []);
  useEffect(() => {
    let cancelled = false;
    setError('');
    loadThree().then(T => {
      if (cancelled || !host.current) return;
      try { game.current = new Game(T, host.current, { update: snapshot => { if (!cancelled) setState(snapshot); }, overlay: requestOverlay }); }
      catch (e) { setError(e instanceof Error ? e.message : 'This browser could not start WebGL. Try another browser.'); }
    }).catch(e => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; game.current?.dispose(); game.current = null; };
  }, [retry, requestOverlay]);
  useEffect(() => {
    const current = game.current;
    if (current && overlay !== 'activity') current.activities.close();
    current?.setPaused(!!overlay);
  }, [overlay]);
  const held = useCallback((action: HeldAction, value: boolean) => {
    const g = game.current; if (!g || g.paused) return; g.audio.unlock();
    if (value) g.input.held.add(action); else g.input.held.delete(action);
    if (action === 'fire') { if (value) { g.combat.fire(); g.combat.fireLatch = true; } else if (!g.input.keys.has('KeyF')) g.combat.fireLatch = false; }
    if (action === 'aim') g.combat.aiming = !g.actors.current && (value || g.input.keys.has('KeyQ'));
    if (action === 'jump' && value && !g.actors.current) g.actors.jump();
    g.publish();
  }, []);
  const joystick = useCallback((x: number, z: number) => { if (game.current && !game.current.paused) game.current.input.joystick = { x, z }; }, []);
  const action = useCallback((name: string) => { const g = game.current; if (!g || g.paused) return; g.audio.unlock(); if (name === 'weapon') g.combat.cycle(); if (name === 'horn') g.audio.horn(); if (name === 'enter') g.interact(); if (name === 'reload') g.combat.reload(); g.publish(); }, []);
  const sound = () => { const g = game.current; if (g) { g.audio.setEnabled(!g.audio.enabled); save('sound', g.audio.enabled); g.publish(); } };
  const fullscreen = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { game.current?.notify('Fullscreen is not available in this preview.', 'info'); } };
  const enterCity = (city: City) => { if (game.current && city.name !== game.current.city.name) game.current.createCity(city); setOverlay(null); };
  return <main className="game-app">
    <div className="world-stage" ref={host}/>
    <div className="scene-vignette"/>
    {state && <>
      <Header state={state} overlay={overlay} onOverlay={setOverlay} onSound={sound} onFullscreen={fullscreen}/>
      {!overlay && <><Hud state={state} onEnter={() => action('enter')} onReload={() => action('reload')} onHelp={() => setOverlay('help')}/><Controls state={state} onHeld={held} onAction={action} onJoystick={joystick}/></>}
      {overlay === 'map' && <IndiaMap current={state.city} onEnter={enterCity} onClose={() => setOverlay(null)}/>}
      {overlay === 'activity' && game.current && <ActivitiesPanel game={game.current} onClose={() => { game.current?.activities.close(); setOverlay(null); }}/>}
      {overlay && overlay !== 'map' && overlay !== 'activity' && game.current && <Menus key={overlay} kind={overlay} game={game.current} onClose={() => setOverlay(null)} onNavigate={setOverlay}/>}
      {rotateHint && !overlay && <div className="rotate-hint"><Icon name="rotate" size={19}/><span>More world. Turn your phone sideways.</span><button onClick={() => setRotateHint(false)} aria-label="Dismiss rotation hint"><Icon name="close" size={15}/></button></div>}
    </>}
    {!state && <div className="loading-screen"><Brand large/><span className="eyebrow">A WHOLE COUNTRY. YOUR OWN STORY.</span><h1>The streets are calling.</h1><p>{error || 'Bringing your world to life. Just a moment.'}</p>{error ? <button className="primary-button" onClick={() => setRetry(v => v + 1)}>TRY AGAIN<Icon name="reload" size={18}/></button> : <><div className="loading-progress"><i/></div><span className="loading-detail">BUILDING YOUR NEIGHBOURHOOD</span></>}</div>}
  </main>;
}
