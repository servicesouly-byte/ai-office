// The characters in the office: position, destination, path, seated or not, and status.
// Everything moves in simulation time, so pause and speed are exact.

import { AGENTS } from '../data/agents';
import { APPROVAL_SPOT, MEETING_SEATING, MEETING_SEATS, homeSeat, type Seat } from '../data/layout';
import type { AgentStatus, WalkTarget } from '../sim/types';
import { NavGrid, type P } from './nav';

export const WALK_SPEED = 1.5; // metres per simulation second

export interface Character {
  id: string;
  pos: P;
  heading: number;
  dest?: Seat;
  path: P[];
  seated: boolean;
  status: AgentStatus;
  /** distance walked, drives the walking animation */
  stride: number;
  /** where the character is "parked" now */
  place: 'home' | 'meeting' | 'ceo' | 'near';
}

type ArriveFn = (id: string) => void;

export class World {
  readonly nav = new NavGrid();
  readonly chars = new Map<string, Character>();
  onArrive: ArriveFn = () => {};

  constructor() {
    this.reset();
  }

  reset(): void {
    this.chars.clear();
    for (const a of AGENTS) {
      const s = homeSeat(a.id);
      this.chars.set(a.id, {
        id: a.id,
        pos: { x: s.x, z: s.z },
        heading: s.facing,
        path: [],
        seated: true,
        status: 'available',
        stride: 0,
        place: 'home',
      });
    }
  }

  get(id: string): Character {
    const c = this.chars.get(id);
    if (!c) throw new Error(`no character ${id}`);
    return c;
  }

  isMoving(id: string): boolean {
    return this.get(id).path.length > 0;
  }

  /** the seat a target means for a given person */
  resolve(id: string, to: WalkTarget, group: string[] = [id]): Seat {
    if (to === 'home') return homeSeat(id);
    if (to === 'ceo') return APPROVAL_SPOT;
    if (to === 'meeting') {
      const used = new Set<number>();
      for (const c of this.chars.values()) if (c.place === 'meeting' && c.id !== id) used.add(MEETING_SEATING[c.id] ?? -1);
      const fixed = MEETING_SEATING[id];
      if (fixed !== undefined) return MEETING_SEATS[fixed];
      // others take the first seat no one else in the group or the room uses
      const taken = new Set([...used, ...group.map((g) => MEETING_SEATING[g]).filter((x) => x !== undefined)]);
      const free = MEETING_SEATS.findIndex((_, i) => !taken.has(i));
      return MEETING_SEATS[free === -1 ? MEETING_SEATS.length - 1 : free];
    }
    // near another person: stand in front of them
    const other = this.get(to.near);
    const f = other.heading;
    const idx = group.indexOf(id);
    const side = idx <= 0 ? 0 : (idx % 2 ? 1 : -1) * Math.ceil(idx / 2) * 0.7;
    const target = {
      x: other.pos.x + Math.sin(f) * 0.95 + Math.cos(f) * side,
      z: other.pos.z + Math.cos(f) * 0.95 - Math.sin(f) * side,
    };
    const [c, r] = this.nav.nearestFree(target);
    const p = this.nav.blockedAt(target) ? this.nav.center(c, r) : target;
    return { x: p.x, z: p.z, facing: Math.atan2(other.pos.x - p.x, other.pos.z - p.z) };
  }

  walk(id: string, to: WalkTarget, group?: string[]): void {
    const c = this.get(id);
    const seat = this.resolve(id, to, group);
    c.dest = seat;
    c.seated = false;
    c.place = to === 'home' ? 'home' : to === 'meeting' ? 'meeting' : to === 'ceo' ? 'ceo' : 'near';
    c.path = this.nav.findPath(c.pos, seat);
    if (c.path.length === 0) c.path = [{ x: seat.x, z: seat.z }];
  }

  /** advance by dt simulation seconds */
  tick(dt: number): void {
    if (dt <= 0) return;
    for (const c of this.chars.values()) {
      if (!c.path.length) continue;
      let budget = WALK_SPEED * dt;
      while (budget > 0 && c.path.length) {
        const tgt = c.path[0];
        const dx = tgt.x - c.pos.x, dz = tgt.z - c.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 1e-4) c.heading = turnToward(c.heading, Math.atan2(dx, dz), 0.5);
        if (d <= budget) {
          c.pos = { x: tgt.x, z: tgt.z };
          c.stride += d;
          budget -= d;
          c.path.shift();
        } else {
          c.pos = { x: c.pos.x + (dx / d) * budget, z: c.pos.z + (dz / d) * budget };
          c.stride += budget;
          budget = 0;
        }
      }
      if (!c.path.length) {
        if (c.dest) c.heading = c.dest.facing;
        c.seated = c.place === 'home' || c.place === 'meeting';
        this.onArrive(c.id);
      }
    }
  }
}

function turnToward(cur: number, target: number, amount: number): number {
  let d = target - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return cur + d * Math.min(1, amount + 0.5);
}
