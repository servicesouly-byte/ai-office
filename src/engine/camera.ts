// An isometric camera that moves smoothly: pan, zoom toward the pointer, rotate,
// follow a character, and go back to the whole view.

import * as THREE from 'three';
import { FLOOR } from '../data/layout';

const ELEV = Math.atan(1 / Math.SQRT2); // the classic isometric angle
const DIST = 80;

interface View {
  tx: number;
  tz: number;
  az: number;
  zoom: number; // metres shown from top to bottom of the screen
}

export class CameraRig {
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  private cur: View;
  private want: View;
  private aspect = 1;
  private followPos: { x: number; z: number } | null = null;

  constructor() {
    this.cur = { tx: FLOOR.w / 2, tz: FLOOR.d / 2, az: Math.PI / 4, zoom: 24 };
    this.want = { ...this.cur };
  }

  resize(w: number, h: number): void {
    this.aspect = w / Math.max(1, h);
  }

  /** the zoom that shows the whole floor at an angle */
  private fitZoom(az: number): number {
    const corners = [
      [0, 0], [FLOOR.w, 0], [0, FLOOR.d], [FLOOR.w, FLOOR.d],
    ];
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    const fwd = new THREE.Vector3(-Math.sin(az), 0, -Math.cos(az));
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, z] of corners) {
      const p = new THREE.Vector3(x - FLOOR.w / 2, 0, z - FLOOR.d / 2);
      const sx = p.dot(right);
      const sy = p.dot(fwd) * Math.sin(ELEV);
      minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
    }
    const h = maxY - minY + 2.5;
    const w = maxX - minX + 1;
    return Math.max(h, w / this.aspect) * 1.04;
  }

  home(instant = false): void {
    const az = Math.PI / 4;
    this.want = { tx: FLOOR.w / 2, tz: FLOOR.d / 2 + 0.6, az, zoom: this.fitZoom(az) };
    if (instant) this.cur = { ...this.want };
  }

  /** pan by a number of screen pixels */
  pan(dx: number, dy: number, screenH: number): void {
    const m = this.want.zoom / Math.max(1, screenH);
    const az = this.want.az;
    // screen right and screen up, on the ground
    const rx = Math.cos(az), rz = -Math.sin(az);
    const ux = -Math.sin(az), uz = -Math.cos(az);
    const k = 1 / Math.sin(ELEV);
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
    const dir = new THREE.Vector3(Math.sin(v.az) * Math.cos(ELEV), Math.sin(ELEV), Math.cos(v.az) * Math.cos(ELEV));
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
    const v = this.cur;
    const halfH = v.zoom / 2, halfW = halfH * this.aspect;
    const c = this.camera;
    c.left = -halfW; c.right = halfW; c.top = halfH; c.bottom = -halfH;
    c.position.set(
      v.tx + Math.sin(v.az) * Math.cos(ELEV) * DIST,
      Math.sin(ELEV) * DIST,
      v.tz + Math.cos(v.az) * Math.cos(ELEV) * DIST,
    );
    c.lookAt(v.tx, 0, v.tz);
    c.updateProjectionMatrix();
  }

  get zoom(): number {
    return this.cur.zoom;
  }
}
