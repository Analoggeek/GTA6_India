import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { HeldAction, Snapshot } from '../game/types';
import { Icon } from './Icon';

type Props = { state: Snapshot; onHeld: (action: HeldAction, held: boolean) => void; onAction: (action: string) => void; onJoystick: (x: number, z: number) => void };

function HoldButton({ action, icon, label, keyLabel, className, onHeld, onTap }: { action?: HeldAction; icon: string; label: string; keyLabel?: string; className: string; onHeld: Props['onHeld']; onTap?: () => void }) {
  const release = (e: ReactPointerEvent<HTMLButtonElement>) => { e.preventDefault(); if (action) onHeld(action, false); };
  return <button className={`action-button ${className}`} aria-label={label} title={`${label}${keyLabel ? ` (${keyLabel})` : ''}`} onPointerDown={e => { e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); if (action) onHeld(action, true); if (onTap) onTap(); }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
    <Icon name={icon} size={className.includes('fire-button') ? 28 : 23}/><span>{label}</span>{keyLabel && <kbd>{keyLabel}</kbd>}
  </button>;
}

export function Controls({ state, onHeld, onAction, onJoystick }: Props) {
  const joystick = useRef<HTMLDivElement>(null), pointer = useRef<number | null>(null);
  const [thumb, setThumb] = useState({ x: 0, y: 0 });
  const update = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = joystick.current!.getBoundingClientRect(), dx = e.clientX - (rect.left + rect.width / 2), dy = e.clientY - (rect.top + rect.height / 2), distance = Math.hypot(dx, dy), max = rect.width * .31, ratio = distance > max ? max / distance : 1;
    const x = dx * ratio, y = dy * ratio; setThumb({ x, y }); onJoystick(x / max, y / max);
  };
  const reset = () => { pointer.current = null; setThumb({ x: 0, y: 0 }); onJoystick(0, 0); };
  return <div className={`game-controls ${state.vehicle ? 'driving-controls' : ''}`}>
    <div className="joystick-wrap"><div className="joystick-label"><span className="joystick-dot"/>{state.vehicle ? 'STEER' : 'MOVE'}</div><div ref={joystick} className={`joystick ${pointer.current !== null ? 'engaged' : ''}`} role="group" aria-label={state.vehicle ? 'Vehicle throttle and steering joystick' : 'Movement joystick'} onPointerDown={e => { e.preventDefault(); pointer.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); update(e); }} onPointerMove={e => { if (pointer.current === e.pointerId) update(e); }} onPointerUp={reset} onPointerCancel={reset} onLostPointerCapture={reset}>
      <div className="joystick-ring"/><span className="joy-tick north"/><span className="joy-tick east"/><span className="joy-tick south"/><span className="joy-tick west"/>
      <div className="joystick-thumb" style={{ transform: `translate(${thumb.x}px, ${thumb.y}px)` }}><svg width="21" height="24" viewBox="0 0 21 24" fill="none" aria-hidden="true"><path d="m4 14 6.5-7L17 14M7 18l3.5-4L14 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
    </div><span className="joystick-helper">{state.vehicle ? 'THROTTLE + DIRECTION' : 'GO ANYWHERE'}</span></div>

    <div className="camera-hint"><Icon name="compass" size={14}/><span>DRAG TO LOOK AROUND</span></div>

    <div className="action-cluster">
      {!state.vehicle && <HoldButton icon="weapon" label="WEAPON" keyLabel="1-3" className="weapon-button" onHeld={onHeld} onTap={() => onAction('weapon')}/>}
      <HoldButton action="jump" icon={state.vehicle ? 'brake' : 'jump'} label={state.vehicle ? 'BRAKE' : 'JUMP'} keyLabel="SPACE" className="jump-button" onHeld={onHeld}/>
      <HoldButton action={state.vehicle ? undefined : 'sprint'} icon={state.vehicle ? 'horn' : 'sprint'} label={state.vehicle ? 'HORN' : 'SPRINT'} keyLabel={state.vehicle ? 'H' : 'SHIFT'} className="sprint-button" onHeld={onHeld} onTap={state.vehicle ? () => onAction('horn') : undefined}/>
      {!state.vehicle && <><HoldButton action="aim" icon="aim" label="AIM" keyLabel="Q" className="aim-button" onHeld={onHeld}/><HoldButton action="fire" icon="aim" label="FIRE" keyLabel="F" className="fire-button" onHeld={onHeld}/></>}
    </div>
  </div>;
}