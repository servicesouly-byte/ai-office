// An isometric camera that moves smoothly: pan, zoom toward the pointer, rotate,
// follow a character, and go back to the whole view.

import * as THREE from 'three';
import { FLOOR } from '../data/layout';

const ISO = Math.atan(1 / Math.SQRT2); // the classic isometric angle
/** a phone held upright looks from the south, a little steeper, so the office fills the width */
const PORTRAIT_EL = (50 * Math.PI) / 180;
const DIST = 80;

interface View {
  tx: number;
  tz: number;
  az: number;
  zoom: number; // metres shown from top to bottom of the screen
  el: number; // camera elevation
}

export class CameraRig {
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  private cur: View;
  private want: View;
  private aspect = 1;
  private followPos: { x: number; z: number } | null = null;

  constructor() {
    this.cur = { tx: FLOOR.w / 2, tz: FLOOR.d / 2, az: Math.PI / 4, zoom: 24, el: ISO };
    this.want = { ...this.cur };
  }

  resize(w: number, h: number): void {
    this.aspect = w / Math.max(1, h);
  }

  get portrait(): boolean {
    return this.aspect < 0.85;
  }

  /** the view that shows the whole office: the centre and zoom that fit the rooms on screen */
  private fit(az: number, el: number): { tx: number; tz: number; zoom: number } {
    // fit the rooms, not the empty edge of the floor slab
    const x1 = 0.8, x2 = FLOOR.w - 0.8, z1 = 0.6, z2 = FLOOR.d - 0.6;
    const pts: [number, number, number][] = [];
    for (const x of [x1, x2]) for (const z of [z1, z2]) for (const y of [0, 1.3]) pts.push([x, y, z]);
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const up = new THREE.Vector3().crossVectors(right, dir).multiplyScalar(-1).normalize();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const c = new THREE.Vector3((x1 + x2) / 2, 0, (z1 + z2) / 2);
    for (const [x, y, z] of pts) {
      const p = new THREE.Vector3(x, y, z).sub(c);
      const sx = p.dot(right), sy = p.dot(up);
      minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
    }
    const margin = this.portrait ? 1.02 : 1.06;
    const zoom = Math.max(maxY - minY + 1.2, (maxX - minX) / this.aspect) * margin;
    // move the centre so the projected box sits in the middle of the screen
    const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
    const off = right.clone().multiplyScalar(midX).add(new THREE.Vector3(-Math.sin(az), 0, -Math.cos(az)).multiplyScalar(midY / Math.sin(el)));
    return { tx: c.x + off.x, tz: c.z + off.z, zoom };
  }

  home(instant = false): void {
    const az = this.portrait ? 0 : Math.PI / 4;
    const el = this.portrait ? PORTRAIT_EL : ISO;
    this.want = { ...this.fit(az, el), az, el };
    if (instant) this.cur = { ...this.want };
  }

  /** a copy of the current view, for the tests */
  get view(): View {
    return { ...this.cur };
  }

  /** pan by a number of screen pixels */
  pan(dx: number, dy: number, screenH: number): void {
    const m = this.want.zoom / Math.max(1, screenH);
    const az = this.want.az;
    // screen right and screen up, on the ground
    const rx = Math.cos(az), rz = -Math.sin(az);
    const ux = -Math.sin(az), uz = -Math.cos(az);
    const k = 1 / Math.sin(this.want.el);
    this.want.tx -= (rx * dx - ux * dy * k) * m;
    this.want.tz -= (rz * dx - uz * dy * k) * m;
    this.clamp();
  }

  rotate(dAngle: number): void {
    this.want.az += dAngle;
  }

  /** zoom by a factor (>1 zooms out) keeping the ground point under the pointer in place */
  zoomAt(factor: number, ndcX: number, ndcY: number): void {
    const before = this.groundAt(ndcX, ndcY, this.want);
    this.want.zoom = Math.min(60, Math.max(5, this.want.zoom * factor));
    const after = this.groundAt(ndcX, ndcY, this.want);
    this.want.tx += before.x - after.x;
    this.want.tz += before.z - after.z;
    this.clamp();
  }

  follow(p: { x: number; z: number } | null, zoom?: number): void {
    this.followPos = p;
    if (p && zoom) this.want.zoom = zoom;
  }

  private clamp(): void {
    this.want.tx = Math.min(FLOOR.w + 4, Math.max(-4, this.want.tx));
    this.want.tz = Math.min(FLOOR.d + 4, Math.max(-4, this.want.tz));
  }

  private groundAt(ndcX: number, ndcY: number, v: View): { x: number; z: number } {
    const halfH = v.zoom / 2;
    const halfW = halfH * this.aspect;
    const dir = new THREE.Vector3(Math.sin(v.az) * Math.cos(v.el), Math.sin(v.el), Math.cos(v.az) * Math.cos(v.el));
    const right = new THREE.Vector3(Math.cos(v.az), 0, -Math.sin(v.az));
    const up = new THREE.Vector3().crossVectors(right, dir).multiplyScalar(-1).normalize();
    const origin = new THREE.Vector3(v.tx, 0, v.tz)
      .addScaledVector(dir, DIST)
      .addScaledVector(right, ndcX * halfW)
      .addScaledVector(up, ndcY * halfH);
    const t = origin.y / dir.y;
    return { x: origin.x - dir.x * t, z: origin.z - dir.z * t };
  }

  update(dt: number): void {
    if (this.followPos) {
      this.want.tx = this.followPos.x;
      this.want.tz = this.followPos.z;
    }
    const k = 1 - Math.exp(-dt * 6);
    this.cur.tx += (this.want.tx - this.cur.tx) * k;
    this.cur.tz += (this.want.tz - this.cur.tz) * k;
    this.cur.az += (this.want.az - this.cur.az) * k;
    this.cur.zoom += (this.want.zoom - this.cur.zoom) * k;
    this.cur.el += (this.want.el - this.cur.el) * k;
    const v = this.cur;
    const halfH = v.zoom / 2, halfW = halfH * this.aspect;
    const c = this.camera;
    c.left = -halfW; c.right = halfW; c.top = halfH; c.bottom = -halfH;
    c.position.set(
      v.tx + Math.sin(v.az) * Math.cos(v.el) * DIST,
      Math.sin(v.el) * DIST,
      v.tz + Math.cos(v.az) * Math.cos(v.el) * DIST,
    );
    c.lookAt(v.tx, 0, v.tz);
    c.updateProjectionMatrix();
  }

  get zoom(): number {
    return this.cur.zoom;
  }
}
