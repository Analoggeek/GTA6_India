import type { CSSProperties } from 'react';

const paths: Record<string, React.ReactNode> = {
  map: <><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z"/><path d="M9 3v16M15 5v16"/></>,
  pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/></>,
  pause: <><path d="M8 5v14M16 5v14" strokeWidth="3"/></>,
  play: <path d="m9 5 11 7-11 7V5Z"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  back: <path d="M20 12H5m6-6-6 6 6 6"/>,
  chevron: <path d="m8 5 7 7-7 7"/>,
  settings: <><path d="m10 3-.6 2.1-2 .9-2-.6L3 9l1.5 1.5v2.8L3 15l2.3 3.5 2-.6 2 .9L10 21h4l.6-2.2 2-.9 2 .6L21 15l-1.5-1.7v-2.8L21 9l-2.3-3.6-2 .6-2-.9L14 3h-4Z"/><circle cx="12" cy="12" r="3"/></>,
  sound: <><path d="M11 4 6 8H3v8h3l5 4V4ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></>,
  muted: <><path d="M11 4 6 8H3v8h3l5 4V4ZM16 9l6 6m0-6-6 6"/></>,
  keyboard: <><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 16h10" strokeWidth="2.2"/></>,
  star: <path d="m12 2 3 6.1 6.7 1-4.9 4.8 1.2 6.7-6-3.2-6 3.2 1.2-6.7L2.3 9.1l6.7-1L12 2Z"/>,
  heart: <path d="M20.8 4.8a5.5 5.5 0 0 0-7.8 0L12 5.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.4a5.5 5.5 0 0 0 0-7.8Z"/>,
  shield: <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/>,
  car: <><path d="m4 10 2-6h12l2 6M3 10h18v8H3zM5 18v3m14-3v3M6 14h2m8 0h2M3 10l-1-2m19 2 1-2"/></>,
  exit: <><path d="M10 4H4v16h6m3-12 4 4-4 4m-5-4h13"/></>,
  jump: <><path d="M12 19V4m-6 6 6-6 6 6M4 20h16"/></>,
  sprint: <><circle cx="15" cy="4" r="2"/><path d="m12 8-4 4-4-1m8-3 5 4h4m-9-4-2 7 5 3 2 4M10 15l-4 6H2"/></>,
  aim: <><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/></>,
  fire: <><path d="M14 3c1 6-4 6-2 11 3-1 4-3 4-5 4 4 4 8 1 11-3 3-8 3-11-1-4-6 3-9 3-14 1 2 2 3 3 4 1-2 2-4 2-6Z"/></>,
  brake: <><circle cx="12" cy="12" r="7"/><path d="M4 3a12 12 0 0 0 0 18M20 3a12 12 0 0 1 0 18M10 8v8m4-8v8"/></>,
  horn: <><path d="m4 9 11-5v16L4 15H2V9h2Zm2 7 1 5h4l-2-4m10-9 3-2m-3 10 3 2m-3-6h4"/></>,
  weapon: <><path d="M3 7h18v5h-9l-3 7H5l2-7H3V7Zm9 5v3h4v-3M18 7V5"/></>,
  rifle: <><path d="M2 9h13l2-2h5v4H11l-2 3 1 5H6l-1-7H2V9Zm10 2-1 5h3l2-5M20 7V5"/></>,
  fist: <><path d="M5 12V7a2 2 0 0 1 4 0v4-7a2 2 0 0 1 4 0v7-6a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v7l-5 6H9l-6-6a2 2 0 0 1 2-3Z"/></>,
  reload: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 6a8 8 0 0 1 13 3M4.9 15a8 8 0 0 0 13 3"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6h14M5 18h14"/></>,
  fullscreen: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/></>,
  check: <path d="m5 12 4 4L20 5"/>,
  hospital: <><path d="M4 4h16v17H4zM2 21h20M9 8h6m-3-3v6M8 15h8v6"/></>,
  rotate: <><rect x="6" y="2" width="12" height="20" rx="2" transform="rotate(25 12 12)"/><path d="m2 6 1-4 4 1M22 18l-1 4-4-1"/></>,
  walk: <><circle cx="13" cy="4" r="2"/><path d="m9 9 3-2 3 4 4 2M12 8l-1 7-4 7m4-7 5 7M8 12l-3 2"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/></>,
};

export function Icon({ name, size = 22, className = '', style }: { name: string; size?: number; className?: string; style?: CSSProperties }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden="true">{paths[name] || paths.info}</svg>;
}

export function Brand({ large = false }: { large?: boolean }) {
  return <div className={`brand ${large ? 'brand-large' : ''}`}><svg className="brand-mark" viewBox="0 0 36 40" fill="none" aria-hidden="true"><path d="m20 2 14 8-6 10 6 9-14 9H3L14 20 3 2h17Z" fill="currentColor"/><path d="m19 9 7 4-4 7 4 7-7 4 6-11-6-11Z" fill="#1b2021"/></svg><span><strong>BHARAT<span className="brand-dot">.</span></strong><small>OPEN WORLD</small></span></div>;
}