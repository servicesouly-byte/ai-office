// Simple characters made of basic shapes, drawn from the world's list.

import * as THREE from 'three';
import type { AgentDef } from '../data/agents';
import { dept } from '../data/departments';
import { STATUS_COLOR } from '../sim/types';
import type { Character } from './world';

export interface CharacterView {
  root: THREE.Group;
  body: THREE.Group;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  ring: THREE.Mesh;
  orb: THREE.Mesh;
  hit: THREE.Mesh;
  selected: THREE.Mesh;
}

function m(color: string, emissive?: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, emissive: emissive ?? '#000', emissiveIntensity: emissive ? 0.8 : 0 });
}

export function buildCharacter(def: AgentDef): CharacterView {
  const root = new THREE.Group();
  root.name = `agent:${def.id}`;
  const body = new THREE.Group();
  root.add(body);
  const L = def.look;
  const shrink = def.gender === 'f' ? 0.95 : 1;

  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  };

  // legs pivot at the hip
  const legGeo = new THREE.BoxGeometry(0.13, 0.5, 0.14);
  legGeo.translate(0, -0.25, 0);
  const legL = mk(legGeo, m(L.bottom));
  const legR = mk(legGeo, m(L.bottom));
  legL.position.set(-0.09, 0.52, 0);
  legR.position.set(0.09, 0.52, 0);

  const torsoGeo = def.gender === 'f' ? new THREE.CylinderGeometry(0.17, 0.25, 0.62, 12) : new THREE.CylinderGeometry(0.2, 0.18, 0.6, 12);
  const torso = mk(torsoGeo, m(L.top));
  torso.position.y = 0.52 + 0.3;

  const armGeo = new THREE.BoxGeometry(0.09, 0.48, 0.1);
  armGeo.translate(0, -0.22, 0);
  const armL = mk(armGeo, m(L.top));
  const armR = mk(armGeo, m(L.top));
  armL.position.set(-0.25, 1.06, 0);
  armR.position.set(0.25, 1.06, 0);

  const head = mk(new THREE.SphereGeometry(0.15, 16, 12), m(L.skin));
  head.position.y = 1.3;
  body.add(legL, legR, torso, armL, armR, head);

  if (L.scarf) {
    const scarf = mk(new THREE.SphereGeometry(0.168, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), m(L.hair === '#3b2a20' ? '#7c2d12' : darken(L.top)));
    scarf.position.y = 1.31;
    scarf.rotation.x = -0.35;
    const drape = mk(new THREE.CylinderGeometry(0.15, 0.2, 0.22, 12), scarf.material as THREE.Material);
    drape.position.set(0, 1.12, -0.02);
    body.add(scarf, drape);
  } else {
    const hair = mk(new THREE.SphereGeometry(0.157, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), m(L.hair));
    hair.position.y = 1.32;
    hair.rotation.x = -0.25;
    body.add(hair);
  }
  // a face direction marker (nose) so heading reads clearly
  const nose = mk(new THREE.BoxGeometry(0.04, 0.05, 0.05), m(L.skin));
  nose.position.set(0, 1.29, 0.15);
  body.add(nose);
  if (def.kind === 'human') {
    const tie = mk(new THREE.BoxGeometry(0.05, 0.3, 0.02), m('#b91c1c'));
    tie.position.set(0, 0.95, 0.19);
    body.add(tie);
  }
  body.scale.setScalar(shrink);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.38, 32),
    new THREE.MeshBasicMaterial({ color: STATUS_COLOR.available, transparent: true, opacity: 0.9, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  root.add(ring);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: STATUS_COLOR.available }));
  orb.position.y = 1.62;
  root.add(orb);

  const selected = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.5, 32),
    new THREE.MeshBasicMaterial({ color: dept(def.dept).color, transparent: true, opacity: 0.95, depthWrite: false }),
  );
  selected.rotation.x = -Math.PI / 2;
  selected.position.y = 0.025;
  selected.visible = false;
  root.add(selected);

  // a bigger invisible shape that makes clicking easy
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.9;
  hit.userData.agentId = def.id;
  root.add(hit);

  return { root, body, legL, legR, armL, armR, ring, orb, hit, selected };
}

function darken(hex: string): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(0.6);
  return `#${c.getHexString()}`;
}

/** put the character where the world says, in the right pose */
export function poseCharacter(v: CharacterView, c: Character, isSelected: boolean, clock: number): void {
  v.root.position.set(c.pos.x, 0, c.pos.z);
  v.root.rotation.y = c.heading;
  const walking = c.path.length > 0;
  const swing = walking ? Math.sin(c.stride * 5.5) * 0.6 : 0;
  if (c.seated) {
    v.body.position.y = -0.06;
    v.legL.rotation.x = v.legR.rotation.x = -Math.PI / 2;
    v.legL.position.y = v.legR.position.y = 0.52;
    v.body.position.z = -0.05;
  } else {
    v.body.position.y = walking ? Math.abs(Math.sin(c.stride * 5.5)) * 0.04 : 0;
    v.body.position.z = 0;
    v.legL.rotation.x = swing;
    v.legR.rotation.x = -swing;
  }
  const typing = c.status === 'working' && c.seated;
  v.armL.rotation.x = walking ? -swing : typing ? -1.1 + Math.sin(clock * 14) * 0.08 : 0;
  v.armR.rotation.x = walking ? swing : typing ? -1.1 + Math.cos(clock * 15) * 0.08 : 0;
  const color = STATUS_COLOR[c.status];
  (v.ring.material as THREE.MeshBasicMaterial).color.set(color);
  (v.orb.material as THREE.MeshBasicMaterial).color.set(color);
  v.orb.position.y = 1.62 + (c.seated ? -0.06 : 0) + Math.sin(clock * 3 + c.pos.x) * 0.03;
  v.selected.visible = isSelected;
}
