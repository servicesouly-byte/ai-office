// The drawing layer in Three.js. It reads the world and the store and draws them;
// it never decides anything about the simulation.

import * as THREE from 'three';
import { AGENTS } from '../data/agents';
import { FLOOR } from '../data/layout';
import { controller, tick, world } from '../sim/controller';
import { store } from '../sim/store';
import { CameraRig } from './camera';
import { buildCharacter, poseCharacter, type CharacterView } from './characters';
import { Effects } from './effects';
import { buildOffice, disposeOffice } from './office';
import { overlay } from './overlay';
import { QualityGovernor, settingsFor, type Level } from './quality';

export class OfficeRenderer {
  readonly rig = new CameraRig();
  readonly scene = new THREE.Scene();
  renderer: THREE.WebGLRenderer | null = null;
  webglError: string | null = null;
  frames = 0;
  private views = new Map<string, CharacterView>();
  private effects = new Effects();
  private office: THREE.Group;
  private sun: THREE.DirectionalLight;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private w = 1;
  private h = 1;
  private governor = new QualityGovernor();
  private ro: ResizeObserver;
  private wasRecording = false;
  private sized = false;
  private unsub: () => void;

  constructor(private container: HTMLElement) {
    // the browser must not scroll or zoom the page while fingers move the scene
    container.style.touchAction = 'none';
    try {
      const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.domElement.className = 'block w-full h-full touch-none';
      r.domElement.dataset.testid = 'scene-canvas';
      container.appendChild(r.domElement);
      this.renderer = r;
    } catch (e) {
      this.webglError = String((e as Error)?.message ?? e);
    }

    this.scene.background = new THREE.Color('#dfe7f0');
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#94a3b8', 1.6));
    this.sun = new THREE.DirectionalLight('#ffffff', 1.6);
    this.sun.position.set(FLOOR.w / 2 + 12, 25, FLOOR.d / 2 + 8);
    this.sun.target.position.set(FLOOR.w / 2, 0, FLOOR.d / 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80;
    this.scene.add(this.sun, this.sun.target);

    this.office = buildOffice();
    this.scene.add(this.office);
    for (const a of AGENTS) {
      const v = buildCharacter(a);
      this.views.set(a.id, v);
      this.scene.add(v.root);
    }
    this.scene.add(this.effects.group);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
    this.rig.home(true);
    this.applyLevel(this.levelFromSetting());
    this.bindInput();
    this.unsub = store.subscribe(() => this.onStore());
  }

  start(): void {
    this.last = performance.now();
    const loop = (t: number) => {
      this.raf = requestAnimationFrame(loop);
      const ms = t - this.last;
      this.last = t;
      this.frame(ms);
    };
    this.raf = requestAnimationFrame(loop);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.unsub();
    disposeOffice(this.office);
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }

  private levelFromSetting(): Level {
    const q = store.get().ui.quality;
    return q === 'auto' ? this.governor.level : q;
  }

  private applyLevel(level: Level): void {
    const st = settingsFor(level, window.devicePixelRatio || 1);
    this.governor.level = level;
    if (this.renderer) {
      this.renderer.setPixelRatio(st.pixelRatio);
      this.renderer.shadowMap.enabled = st.shadows;
      this.sun.castShadow = st.shadows;
      this.renderer.setSize(this.w, this.h, false);
    }
    this.effects.particles = st.particles;
    if (store.get().ui.qualityLevel !== level) store.ui({ qualityLevel: level });
  }

  private onStore(): void {
    const s = store.get();
    const want = s.ui.quality === 'auto' ? this.governor.level : s.ui.quality;
    if (want !== s.ui.qualityLevel) this.applyLevel(want);
    if (s.ui.recording !== this.wasRecording) {
      this.wasRecording = s.ui.recording;
      if (!s.ui.recording) {
        this.rig.follow(null);
        this.rig.home();
      }
      // the frame changes size when entering or leaving recording mode
      requestAnimationFrame(() => this.resize());
    }
  }

  resize(): void {
    const r = this.container.getBoundingClientRect();
    this.w = Math.max(1, Math.floor(r.width));
    this.h = Math.max(1, Math.floor(r.height));
    const wasPortrait = this.rig.portrait;
    this.rig.resize(this.w, this.h);
    this.renderer?.setSize(this.w, this.h, false);
    // turning the phone, or a first real size, brings back the view that fits the screen
    if (wasPortrait !== this.rig.portrait || !this.sized) this.rig.home(!this.sized);
    this.sized = this.w > 50 && this.h > 50;
  }

  private frame(ms: number): void {
    const realDt = Math.min(ms, 250) / 1000;
    tick(realDt);
    const s = store.get();
    this.clock += realDt * (s.run === 'running' ? s.speed : 0.3);

    for (const [id, v] of this.views) {
      const c = world.get(id);
      c.status = s.agents[id]?.status ?? 'available';
      poseCharacter(v, c, s.selected === id, this.clock);
    }

    if (s.ui.recording && s.follow) {
      const c = world.get(s.follow);
      this.rig.follow({ x: c.pos.x, z: c.pos.z }, 15);
    } else {
      this.rig.follow(null);
    }
    this.rig.update(realDt);
    this.effects.update(s.fx, s.time, (id) => {
      try {
        return world.get(id).pos;
      } catch {
        return null;
      }
    });
    if (this.renderer) this.renderer.render(this.scene, this.rig.camera);
    overlay.update(this.rig.camera, this.w, this.h);
    this.frames++;
    const changed = this.governor.sample(ms, realDt, s.ui.quality === 'auto');
    if (changed) this.applyLevel(changed);
  }

  // ---- input ----------------------------------------------------------------

  pick(clientX: number, clientY: number): string | undefined {
    const rect = this.container.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.rig.camera);
    const hits = ray.intersectObjects([...this.views.values()].map((v) => v.hit), false);
    return hits[0]?.object.userData.agentId;
  }

  /** where a point of the office is on the page */
  projectPoint(x: number, y: number, z: number): { x: number; y: number } {
    const v = new THREE.Vector3(x, y, z).project(this.rig.camera);
    const rect = this.container.getBoundingClientRect();
    return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height };
  }

  /** where a character is on the page, for the tests and the interface */
  screenOf(id: string): { x: number; y: number } {
    const c = world.get(id);
    const v = new THREE.Vector3(c.pos.x, c.seated ? 0.9 : 1.0, c.pos.z).project(this.rig.camera);
    const rect = this.container.getBoundingClientRect();
    return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height };
  }

  home(): void {
    this.rig.home();
  }

  private bindInput(): void {
    const el = this.container;
    const pointers = new Map<number, { x: number; y: number }>();
    let down: { x: number; y: number; t: number; moved: number; rotate: boolean } | null = null;
    let pinch: { dist: number; angle: number; mx: number; my: number } | null = null;

    const ndcOf = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      return [((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1] as const;
    };
    const twoInfo = () => {
      const [a, b] = [...pointers.values()];
      return { dist: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    };

    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, rotate: e.button === 2 || e.shiftKey || e.ctrlKey };
      } else if (pointers.size === 2) {
        pinch = twoInfo();
        if (down) down.moved = 99;
      }
    });
    el.addEventListener('pointermove', (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pointers.size === 2 && pinch) {
        const n = twoInfo();
        const [nx, ny] = ndcOf(n.mx, n.my);
        if (n.dist > 0 && pinch.dist > 0) this.rig.zoomAt(pinch.dist / n.dist, nx, ny);
        this.rig.rotate(-(n.angle - pinch.angle));
        this.rig.pan(n.mx - pinch.mx, n.my - pinch.my, this.h);
        pinch = n;
        return;
      }
      if (!down) return;
      down.moved += Math.abs(dx) + Math.abs(dy);
      if (down.moved < 4) return;
      if (down.rotate) this.rig.rotate(-dx * 0.008);
      else this.rig.pan(dx, dy, this.h);
    });
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (down && pointers.size === 0) {
        if (down.moved < 6 && performance.now() - down.t < 500) {
          const id = this.pick(e.clientX, e.clientY);
          controller.selectAgent(id);
        }
        down = null;
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const [nx, ny] = ndcOf(e.clientX, e.clientY);
        this.rig.zoomAt(Math.exp(e.deltaY * 0.0012), nx, ny);
      },
      { passive: false },
    );
    el.addEventListener('dblclick', () => this.rig.home());
  }
}
