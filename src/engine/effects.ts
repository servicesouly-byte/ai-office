// Effects: a task card flying from one person to another, and a small celebration.

import * as THREE from 'three';
import type { Fx } from '../sim/types';

const PASS_TIME = 1.1; // simulation seconds
const CELEBRATE_TIME = 4;

interface Live {
  fx: Fx;
  obj: THREE.Object3D;
  extra?: { vel: THREE.Vector3[] };
}

export class Effects {
  readonly group = new THREE.Group();
  private live = new Map<number, Live>();
  private cardGeo = new THREE.BoxGeometry(0.34, 0.02, 0.44);
  private cardMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.6 });
  particles = true;

  update(list: Fx[], now: number, posOf: (id: string) => { x: number; z: number } | null): void {
    const seen = new Set<number>();
    for (const fx of list) {
      const age = now - fx.at;
      const life = fx.kind === 'pass' ? PASS_TIME : fx.kind === 'celebrate' ? CELEBRATE_TIME : 0;
      if (age > life || age < 0) continue;
      seen.add(fx.id);
      let l = this.live.get(fx.id);
      if (!l) {
        const made = this.create(fx, posOf);
        if (!made) continue;
        l = made;
        this.live.set(fx.id, l);
        this.group.add(l.obj);
      }
      this.animate(l, age, posOf);
    }
    for (const [id, l] of this.live) {
      if (!seen.has(id)) {
        this.group.remove(l.obj);
        this.live.delete(id);
      }
    }
  }

  private create(fx: Fx, posOf: (id: string) => { x: number; z: number } | null): Live | null {
    if (fx.kind === 'pass') {
      const card = new THREE.Mesh(this.cardGeo, this.cardMat);
      return { fx, obj: card };
    }
    if (fx.kind === 'celebrate' && this.particles) {
      const g = new THREE.Group();
      const vel: THREE.Vector3[] = [];
      const colors = ['#16a34a', '#2563eb', '#ea580c', '#9333ea', '#c9a227'];
      const center = posOf('ceo') ?? { x: 17, z: 3 };
      for (let i = 0; i < 60; i++) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
        p.position.set(center.x, 2.2, center.z);
        vel.push(new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4));
        g.add(p);
      }
      return { fx, obj: g, extra: { vel } };
    }
    return null;
  }

  private animate(l: Live, age: number, posOf: (id: string) => { x: number; z: number } | null): void {
    if (l.fx.kind === 'pass') {
      const a = posOf(l.fx.from ?? '');
      const b = posOf(l.fx.to ?? '');
      if (!a || !b) return;
      const t = Math.min(1, age / PASS_TIME);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      l.obj.position.set(a.x + (b.x - a.x) * e, 1.3 + Math.sin(Math.PI * e) * Math.min(3, 0.6 + dist * 0.25), a.z + (b.z - a.z) * e);
      l.obj.rotation.y = age * 6;
      return;
    }
    if (l.fx.kind === 'celebrate' && l.extra) {
      const center = posOf('ceo') ?? { x: 17, z: 3 };
      l.obj.children.forEach((c, i) => {
        const v = l.extra!.vel[i];
        c.position.set(center.x + v.x * age, Math.max(0.03, 2.2 + v.y * age - 2.45 * age * age), center.z + v.z * age);
        c.rotation.set(age * 5 + i, age * 3, 0);
      });
    }
  }
}
