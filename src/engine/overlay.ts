// HTML elements placed over the scene (speech bubbles, names, room labels),
// moved every frame to the screen position of what they belong to.

import * as THREE from 'three';

type Getter = () => { x: number; y: number; z: number } | null;

const items = new Map<string, { el: HTMLElement; get: Getter }>();
const v = new THREE.Vector3();

export const overlay = {
  register(key: string, el: HTMLElement, get: Getter): () => void {
    items.set(key, { el, get });
    return () => {
      if (items.get(key)?.el === el) items.delete(key);
    };
  },
  update(camera: THREE.Camera, w: number, h: number): void {
    for (const { el, get } of items.values()) {
      const p = get();
      if (!p) {
        el.style.visibility = 'hidden';
        continue;
      }
      v.set(p.x, p.y, p.z).project(camera);
      const x = (v.x * 0.5 + 0.5) * w;
      const y = (-v.y * 0.5 + 0.5) * h;
      const off = x < -50 || x > w + 50 || y < -50 || y > h + 50;
      el.style.visibility = off ? 'hidden' : 'visible';
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  },
};
