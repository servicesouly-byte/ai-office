// Builds the rooms and the furniture from the lists in the office plan.
// The drawing is only a layer over the plan: change the plan and the drawing follows.

import * as THREE from 'three';
import { FLOOR, FURNITURE, WALLS, ZONES, type Furniture } from '../data/layout';

const mats = new Map<string, THREE.Material>();
function mat(color: string, opts: { opacity?: number; emissive?: string; rough?: number } = {}): THREE.Material {
  const key = `${color}|${opts.opacity ?? 1}|${opts.emissive ?? ''}|${opts.rough ?? 0.8}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.rough ?? 0.8,
      metalness: 0.05,
      transparent: (opts.opacity ?? 1) < 1,
      opacity: opts.opacity ?? 1,
      emissive: new THREE.Color(opts.emissive ?? '#000000'),
      emissiveIntensity: opts.emissive ? 0.6 : 0,
      depthWrite: (opts.opacity ?? 1) >= 1,
    });
    mats.set(key, m);
  }
  return m;
}

function box(w: number, h: number, d: number, m: THREE.Material, shadows = true): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  return mesh;
}

function piece(f: Furniture): THREE.Object3D {
  const g = new THREE.Group();
  const color = f.color ?? '#9ca3af';
  switch (f.kind) {
    case 'desk':
    case 'ceoDesk': {
      const top = box(f.w, 0.06, f.d, mat(color, { rough: 0.5 }));
      top.position.y = f.h - 0.03;
      g.add(top);
      const legM = mat(f.kind === 'ceoDesk' ? '#3f2a15' : '#94a3b8');
      if (f.kind === 'ceoDesk') {
        const body = box(f.w * 0.96, f.h - 0.06, f.d * 0.9, legM);
        body.position.y = (f.h - 0.06) / 2;
        g.add(body);
      } else {
        for (const sx of [-1, 1]) {
          const leg = box(0.05, f.h - 0.06, f.d * 0.9, legM);
          leg.position.set(sx * (f.w / 2 - 0.05), (f.h - 0.06) / 2, 0);
          g.add(leg);
        }
      }
      break;
    }
    case 'chair': {
      const seat = box(f.w, 0.08, f.d, mat(color));
      seat.position.y = 0.46;
      const back = box(f.w, 0.5, 0.07, mat(color));
      back.position.set(0, 0.75, -f.d / 2 + 0.035);
      const stem = box(0.06, 0.42, 0.06, mat('#334155'));
      stem.position.y = 0.21;
      g.add(seat, back, stem);
      break;
    }
    case 'monitor': {
      const screen = box(f.w, f.h, 0.04, mat('#0f172a', { emissive: '#1e3a8a', rough: 0.3 }), false);
      screen.position.y = 0.78 + 0.08 + f.h / 2;
      const stand = box(0.05, 0.1, 0.05, mat('#334155'), false);
      stand.position.y = 0.78 + 0.05;
      g.add(screen, stand);
      break;
    }
    case 'table': {
      const top = box(f.w, 0.06, f.d, mat(color, { rough: 0.4 }));
      top.position.y = f.h - 0.03;
      const base = box(Math.min(f.w, f.d) * 0.4, f.h - 0.06, Math.min(f.w, f.d) * 0.4, mat('#64748b'));
      base.position.y = (f.h - 0.06) / 2;
      g.add(top, base);
      break;
    }
    case 'screen': {
      const s = box(f.d, f.h * 0.6, 0.06, mat('#0b1220', { emissive: '#0ea5e9', rough: 0.2 }));
      s.position.y = 1.4;
      g.add(s);
      g.userData.screen = s;
      break;
    }
    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(f.w * 0.4, f.w * 0.32, 0.4, 10), mat('#a8a29e'));
      pot.position.y = 0.2;
      const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(f.w * 0.75, 0), mat('#15803d'));
      leaves.position.y = 0.4 + (f.h - 0.4) * 0.55;
      leaves.scale.y = (f.h - 0.3) / (f.w * 1.4);
      pot.castShadow = leaves.castShadow = true;
      g.add(pot, leaves);
      break;
    }
    case 'sofa': {
      const base = box(f.w, 0.42, f.d, mat(color));
      base.position.y = 0.21;
      const long = f.w >= f.d;
      const back = box(long ? f.w : 0.18, 0.38, long ? 0.18 : f.d, mat(color));
      back.position.set(long ? 0 : f.w / 2 - 0.09, 0.6, long ? -f.d / 2 + 0.09 : 0);
      g.add(base, back);
      break;
    }
    case 'cabinet':
    case 'shelf': {
      const b = box(f.w, f.h, f.d, mat(color));
      b.position.y = f.h / 2;
      g.add(b);
      if (f.kind === 'shelf') {
        for (let i = 1; i < 4; i++) {
          const row = box(f.w * 0.9, 0.18, 0.05, mat(['#b91c1c', '#1d4ed8', '#15803d'][i - 1]), false);
          row.position.set(0, (f.h / 4) * i, f.d / 2 + 0.01);
          g.add(row);
        }
      }
      break;
    }
    case 'rug': {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.d), mat(color, { rough: 1 }));
      r.rotation.x = -Math.PI / 2;
      r.position.y = 0.012;
      r.receiveShadow = true;
      g.add(r);
      break;
    }
    case 'sign': {
      const b = box(f.w, f.h, f.d, mat(color));
      b.position.y = f.h / 2;
      const stripe = box(f.w * 0.8, 0.12, 0.02, mat('#c9a227', { emissive: '#c9a227' }), false);
      stripe.position.set(0, f.h * 0.75, f.d / 2 + 0.01);
      g.add(b, stripe);
      break;
    }
  }
  g.position.set(f.x, 0, f.z);
  g.rotation.y = f.rot ?? 0;
  return g;
}

export function buildOffice(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'office';

  const slab = box(FLOOR.w, 0.3, FLOOR.d, mat('#e2e8f0', { rough: 0.95 }));
  slab.position.set(FLOOR.w / 2, -0.15, FLOOR.d / 2);
  slab.castShadow = false;
  root.add(slab);

  for (const z of ZONES) {
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(z.rect.w, z.rect.d), mat(z.color, { opacity: 0.18, rough: 1 }));
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(z.rect.x + z.rect.w / 2, 0.005, z.rect.z + z.rect.d / 2);
    tile.receiveShadow = true;
    root.add(tile);
  }

  for (const w of WALLS) {
    const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
    const m = w.glass ? mat('#bae6fd', { opacity: 0.35, rough: 0.1 }) : mat('#f8fafc');
    const wall = box(len, w.h, 0.12, m, !w.glass);
    wall.position.set((w.x1 + w.x2) / 2, w.h / 2, (w.z1 + w.z2) / 2);
    wall.rotation.y = -Math.atan2(w.z2 - w.z1, w.x2 - w.x1);
    root.add(wall);
    const cap = box(len, 0.04, 0.14, mat('#94a3b8'), false);
    cap.position.set(wall.position.x, w.h + 0.02, wall.position.z);
    cap.rotation.y = wall.rotation.y;
    root.add(cap);
  }

  for (const f of FURNITURE) root.add(piece(f));
  return root;
}

export function disposeOffice(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) o.geometry.dispose();
  });
}
