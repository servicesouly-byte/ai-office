// HTML elements placed over the scene (speech bubbles, names, room labels),
// moved every frame to the screen position of what they belong to.
// Room labels never overlap: a label that would cover one placed before it is
// nudged up or down, and hidden only when there is no room at all.

import * as THREE from 'three';

type Getter = () => { x: number; y: number; z: number } | null;

interface Item {
  el: HTMLElement;
  get: Getter;
  /** labels of the same group avoid each other; lower priority is placed first */
  group?: string;
  priority: number;
}

const items = new Map<string, Item>();
const v = new THREE.Vector3();

interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
const hits = (a: Box, b: Box) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;

export const overlay = {
  register(key: string, el: HTMLElement, get: Getter, opts: { group?: string; priority?: number } = {}): () => void {
    items.set(key, { el, get, group: opts.group, priority: opts.priority ?? 0 });
    return () => {
      if (items.get(key)?.el === el) items.delete(key);
    };
  },
  update(camera: THREE.Camera, w: number, h: number): void {
    const placed = new Map<string, Box[]>();
    const list = [...items.values()].sort((a, b) => a.priority - b.priority);
    for (const it of list) {
      const { el } = it;
      const p = it.get();
      if (!p) {
        el.style.visibility = 'hidden';
        continue;
      }
      v.set(p.x, p.y, p.z).project(camera);
      const x = (v.x * 0.5 + 0.5) * w;
      let y = (-v.y * 0.5 + 0.5) * h;
      let visible = !(x < -50 || x > w + 50 || y < -50 || y > h + 50);
      if (visible && it.group) {
        const inner = el.firstElementChild as HTMLElement | null;
        const bw = inner?.offsetWidth ?? 0, bh = inner?.offsetHeight ?? 0;
        const taken = placed.get(it.group) ?? [];
        const boxAt = (yy: number): Box => ({ x1: x - bw / 2 - 2, y1: yy - bh - 1, x2: x + bw / 2 + 2, y2: yy + 1 });
        const tries = [0, -(bh + 3), bh + 3, -2 * (bh + 3), 2 * (bh + 3)];
        const free = tries.find((d) => !taken.some((t) => hits(t, boxAt(y + d))));
        if (free === undefined) visible = false;
        else {
          y += free;
          taken.push(boxAt(y));
          placed.set(it.group, taken);
        }
      }
      el.style.visibility = visible ? 'visible' : 'hidden';
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  },
};
