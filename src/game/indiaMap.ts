import { CITIES } from './data';
import type { City } from './types';

export type CityLabel = { name: string; x: number; y: number };
const OUTLINE = [[68.1,23.8],[69.5,22.5],[70.1,20.8],[72,20.4],[72.8,18.2],[73.5,15.3],[74.8,12.5],[76.5,8.5],[77.6,8.1],[78.3,9.5],[79.8,10.2],[80.3,13],[81.3,16.4],[84.1,18.1],[86.6,20.5],[88.3,21.7],[88.2,23],[89.2,26],[90.8,26.2],[92,24.3],[92.7,22.1],[93.4,23.4],[94.5,25.6],[95.2,26.6],[97.3,28.2],[95.2,29],[94,28.4],[92.5,27.8],[90,26.8],[88,27.8],[86,27.1],[83,27.5],[80.2,29.2],[79.4,31.3],[77.8,32.7],[78.9,34.7],[76.8,35.5],[74.5,35],[73.8,33.4],[74.4,31.8],[73.2,30.1],[71.5,28],[70.5,26.2],[69.2,25.4],[68.1,23.8]];

// ===== world/indiaMap =====
export class IndiaAtlas {
  T: any; host: HTMLElement; scene: any; renderer: any; camera: any; root: any; ring: any; labels: (labels: CityLabel[]) => void;
  selected: City; observer: ResizeObserver; frameID = 0; lastLabels = 0; stopped = false; width = 1; height = 1; rotation = -.15; drag: number | null = null; cleanup: () => void;
  constructor(T: any, host: HTMLElement, selected: City, labels: (labels: CityLabel[]) => void) {
    this.T = T; this.host = host; this.selected = selected; this.labels = labels;
    this.scene = new T.Scene(); this.camera = new T.OrthographicCamera(-55, 55, 50, -50, 1, 400); this.camera.position.set(29, 126, 83); this.camera.lookAt(7, 0, 0);
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); this.renderer.outputEncoding = T.sRGBEncoding; this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = .95; host.appendChild(this.renderer.domElement);
    this.scene.add(new T.HemisphereLight('#e6ead7', '#776956', .8)); const sun = new T.DirectionalLight('#fff3cd', 1); sun.position.set(-40, 80, 30); this.scene.add(sun);
    this.root = new T.Group(); this.scene.add(this.root);
    const shape = new T.Shape(); OUTLINE.forEach(([lon, lat], i) => { const x = (lon - 79) * 3, y = (lat - 22) * 3; if (!i) shape.moveTo(x, y); else shape.lineTo(x, y); });
    const geometry = new T.ExtrudeGeometry(shape, { depth: 2.7, bevelEnabled: true, bevelSize: .35, bevelThickness: .2, bevelSegments: 1, steps: 1 });
    const land = new T.Mesh(geometry, [new T.MeshStandardMaterial({ color: new T.Color('#99ac83').convertSRGBToLinear(), roughness: .9, flatShading: true }), new T.MeshStandardMaterial({ color: new T.Color('#5c6042').convertSRGBToLinear(), roughness: 1 })]); land.rotation.x = -Math.PI / 2; this.root.add(land);
    const outlinePoints = OUTLINE.map(([lon, lat]) => new T.Vector3((lon - 79) * 3, 3.05, -(lat - 22) * 3));
    this.root.add(new T.Line(new T.BufferGeometry().setFromPoints(outlinePoints), new T.LineBasicMaterial({ color: '#e0e5b8', transparent: true, opacity: .65 })));
    const grid = new T.GridHelper(150, 30, '#596251', '#38443e'); grid.position.y = -1; grid.material.transparent = true; grid.material.opacity = .2; this.scene.add(grid);
    const markerGeo = new T.CylinderGeometry(.65, .65, .35, 12), markerMat = new T.MeshBasicMaterial({ color: '#f1e5c7' });
    for (const c of CITIES) { const marker = new T.Mesh(markerGeo, markerMat); marker.position.set((c.lon - 79) * 3, 3.4, -(c.lat - 22) * 3); this.root.add(marker); }
    this.ring = new T.Mesh(new T.TorusGeometry(1.7, .14, 6, 30), new T.MeshBasicMaterial({ color: '#f5975c' })); this.ring.rotation.x = -Math.PI / 2; this.root.add(this.ring); this.select(selected);
    const down = (e: PointerEvent) => { this.drag = e.clientX; host.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (this.drag !== null) { this.rotation += (e.clientX - this.drag) * .006; this.drag = e.clientX; } };
    const up = () => { this.drag = null; };
    host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move); host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
    this.cleanup = () => { host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up); };
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(host); this.resize(); this.frameID = requestAnimationFrame(this.frame);
  }
  select(city: City) { this.selected = city; this.ring.position.set((city.lon - 79) * 3, 3.6, -(city.lat - 22) * 3); }
  resize() { this.width = this.host.clientWidth; this.height = this.host.clientHeight; if (!this.width || !this.height) return; const a = this.width / this.height, extent = Math.max(49, 58 / a); this.camera.left = -extent * a; this.camera.right = extent * a; this.camera.top = extent; this.camera.bottom = -extent; this.camera.updateProjectionMatrix(); this.renderer.setSize(this.width, this.height); }
  frame = (now: number) => {
    if (this.stopped) return;
    this.root.rotation.y = this.rotation + (this.drag === null ? Math.sin(now * .00016) * .035 : 0); this.ring.scale.setScalar(1 + Math.sin(now * .004) * .13); this.root.updateMatrixWorld(true);
    if (now - this.lastLabels > 60) { this.lastLabels = now; this.labels(CITIES.map(c => { const v = new this.T.Vector3((c.lon - 79) * 3, 5, -(c.lat - 22) * 3); this.root.localToWorld(v); v.project(this.camera); return { name: c.name, x: (v.x * .5 + .5) * this.width, y: (-v.y * .5 + .5) * this.height }; })); }
    this.renderer.render(this.scene, this.camera); this.frameID = requestAnimationFrame(this.frame);
  };
  dispose() { this.stopped = true; cancelAnimationFrame(this.frameID); this.cleanup(); this.observer.disconnect(); const geometries = new Set<any>(), materials = new Set<any>(); this.scene.traverse((o: any) => { if (o.geometry) geometries.add(o.geometry); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => materials.add(m)); }); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); this.renderer.dispose(); this.renderer.domElement.remove(); }
}