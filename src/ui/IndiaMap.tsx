import { useEffect, useMemo, useRef, useState } from 'react';
import { CITIES } from '../game/data';
import { IndiaAtlas } from '../game/indiaMap';
import type { CityLabel } from '../game/indiaMap';
import type { City } from '../game/types';
import { Brand, Icon } from './Icon';

export function IndiaMap({ current, onEnter, onClose }: { current: City; onEnter: (city: City) => void; onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null), atlas = useRef<IndiaAtlas | null>(null);
  const [selected, setSelected] = useState(current), [labels, setLabels] = useState<CityLabel[]>([]), [search, setSearch] = useState(''), [error, setError] = useState(false);
  const filtered = useMemo(() => CITIES.filter(c => `${c.name} ${c.state}`.toLowerCase().includes(search.toLowerCase())), [search]);
  useEffect(() => {
    if (!host.current || !window.THREE) return;
    try { atlas.current = new IndiaAtlas(window.THREE, host.current, current, setLabels); } catch { setError(true); }
    return () => { atlas.current?.dispose(); atlas.current = null; };
  }, [current]);
  useEffect(() => { atlas.current?.select(selected); }, [selected]);
  return <section className="map-overlay overlay-enter" role="dialog" aria-modal="true" aria-label="Explore India, choose a city">
    <div className="map-topline"><div><span className="eyebrow">THE OPEN ROAD IS CALLING</span><h2>One country.<br/><em>Endless stories.</em></h2></div><button className="close-button" onClick={onClose} aria-label="Close India map"><Icon name="close"/><kbd>M</kbd></button></div>
    <aside className="city-browser"><div className="city-browser-title"><h3>FIND YOUR CITY</h3><span>26</span></div><label className="city-search"><Icon name="search" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search a city or state" aria-label="Search cities"/></label><div className="city-list">{filtered.length ? filtered.map((city, i) => <button key={city.name} className={`city-list-item ${selected.name === city.name ? 'selected' : ''}`} onClick={() => setSelected(city)}><span className="city-list-index">{String(i + 1).padStart(2, '0')}</span><span><strong>{city.name}</strong><small>{city.state}</small></span>{current.name === city.name ? <i className="current-city-dot" title="You are here"/> : <Icon name="chevron" size={15}/>}</button>) : <p className="no-cities">No cities found. Try another name.</p>}</div><div className="city-browser-bottom"><i/>26 ORIGINAL CITY SANDBOXES</div></aside>
    <div className="atlas-wrap"><div className="atlas-heading"><Icon name="globe" size={16}/><span>BHARAT / INDIA</span><small>3D ATLAS</small></div><div className="atlas-north"><span>N</span><Icon name="compass" size={25}/></div><div ref={host} className="atlas-canvas"/>
      <div className="atlas-markers">{labels.map(label => <button key={label.name} style={{ left: label.x, top: label.y }} className={`city-map-marker ${selected.name === label.name ? 'is-selected' : ''}`} onClick={() => setSelected(CITIES.find(c => c.name === label.name)!)} title={label.name} aria-label={`Select ${label.name}`}><i/><span className="city-map-label">{label.name}</span></button>)}</div>
      {error && <div className="atlas-error"><Icon name="map" size={44}/><p>Choose any city from the list to explore.</p></div>}
      <div className="atlas-caption"><span className="orange-dash"/>DRAG TO ROTATE<span className="atlas-caption-separator"/>TAP A CITY TO EXPLORE</div>
    </div>
    <div className="city-details"><div className="city-details-top"><Icon name="pin" size={18}/><span>{selected.state.toUpperCase()}</span><span className="city-tier">{selected.tier === 'metro' ? 'METROPOLIS' : selected.tier === 'big' ? 'BIG CITY' : 'SMALL CITY'}</span></div><h3>{selected.name}<span>.</span></h3><p>{selected.tagline}</p><div className="city-detail-note"><Icon name="sun" size={17}/><span>Golden-hour streets. Your own pace.</span></div><button className="primary-button explore-city-button" onClick={() => onEnter(selected)}><span>{selected.name === current.name ? 'BACK TO THE STREETS' : 'EXPLORE THIS CITY'}</span><Icon name="arrow" size={20}/></button><small className="city-coordinate">{selected.lat.toFixed(2)}&#176; N &nbsp; {selected.lon.toFixed(2)}&#176; E</small></div>
    <div className="map-bottom-brand"><Brand/><span>A WHOLE COUNTRY. YOUR OWN STORY.</span></div>
  </section>;
}