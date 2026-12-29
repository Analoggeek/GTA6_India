import { useState } from 'react';
import { PROPERTY_OFFERS } from '../game/activities';
import type { Game } from '../game/game';
import { Brand, Icon } from './Icon';

type Props = { game: Game; onClose: () => void };

export function ActivitiesPanel({ game, onClose }: Props) {
  const activities = game.activities, site = activities.active;
  const [result, setResult] = useState(activities.lastResult);
  if (!site) return null;
  const refresh = () => { game.publish(); setResult(activities.lastResult); };
  const close = () => { activities.close(); onClose(); };
  return <div className="menu-shade overlay-enter" role="dialog" aria-modal="true" aria-label={`${site.name} activity`}>
    <section className="menu-panel activity-panel">
      <div className="menu-top"><Brand/><button className="close-button" onClick={close} aria-label="Close activity"><Icon name="close" size={20}/></button></div>
      <span className="eyebrow">OPEN WORLD ACTIVITY</span><h2>{site.name}</h2><p className="menu-description">{site.description}</p>
      <div className="activity-wallet"><span><small>CASH</small><b>₹{activities.cash.toLocaleString('en-IN')}</b></span><span><small>FITNESS</small><b>{activities.fitness}%</b></span><span><small>PRACTICE CHIPS</small><b>{activities.chips}</b></span></div>
      {site.kind === 'property' && <div className="activity-section"><h3>PROPERTIES</h3>{PROPERTY_OFFERS.map(offer => { const owned = activities.properties.includes(offer.id); return <div className="property-offer" key={offer.id}><div><strong>{offer.name}</strong><p>{offer.description}</p><small>₹{offer.price.toLocaleString('en-IN')}</small></div><button className="activity-action" disabled={owned || activities.cash < offer.price} onClick={() => { activities.buyProperty(offer.id); refresh(); }}>{owned ? 'OWNED' : 'BUY PROPERTY'}</button></div>; })}</div>}
      {site.kind === 'gym' && <div className="activity-section"><h3>TRAINING</h3><div className="fitness-card"><div><strong>Current fitness</strong><b>{activities.fitness}%</b></div><div className="fitness-track"><span style={{ width: `${activities.fitness}%` }}/></div><p>Each session costs ₹250, adds 10% fitness and restores 10 health.</p><button className="primary-button" disabled={activities.cash < 250 || activities.fitness >= 100} onClick={() => { activities.train(); refresh(); }}><span>TRAIN NOW · ₹250</span><Icon name="arrow" size={18}/></button></div></div>}
      {site.kind === 'casino' && <div className="activity-section"><h3>PRACTICE TABLE</h3><p className="activity-note">Fictional chips only. No real money or purchases.</p><button className="activity-action secondary-action" disabled={activities.cash < 500} onClick={() => { activities.buyChips(100); refresh(); }}>BUY 100 CHIPS · ₹500</button><div className="bet-row">{[50, 100, 250].map(bet => <button key={bet} className="bet-button" disabled={activities.chips < bet} onClick={() => { activities.play(bet); refresh(); }}><span>BET</span><b>{bet}</b><small>CHIPS</small></button>)}</div>{result && <p className="activity-result" role="status">{result}</p>}</div>}
      <button className="primary-button activity-done" onClick={close}><span>BACK TO THE CITY</span><Icon name="arrow" size={18}/></button>
    </section>
  </div>;
}
