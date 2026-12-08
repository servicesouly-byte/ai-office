// The office plan in metres. x grows to the east, z grows to the south, y is up.
// A facing angle f means the person looks along (sin f, cos f): 0 = south, PI = north,
// PI/2 = east, -PI/2 = west.

import { AGENTS } from './agents';
import { DEPARTMENTS, WORK_DEPTS, dept, type DeptId, type Rect } from './departments';

export interface Seat {
  x: number;
  z: number;
  facing: number;
}

export interface WallSeg {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  h: number;
  glass?: boolean;
}

export type FurnitureKind =
  | 'desk'
  | 'ceoDesk'
  | 'chair'
  | 'monitor'
  | 'table'
  | 'screen'
  | 'plant'
  | 'sofa'
  | 'cabinet'
  | 'shelf'
  | 'rug'
  | 'sign';

export interface Furniture {
  kind: FurnitureKind;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rot?: number;
  color?: string;
  /** true when people cannot walk through it */
  block: boolean;
}

export interface Zone {
  id: string;
  label: string;
  /** a shorter label for small screens */
  short: string;
  rect: Rect;
  color: string;
  dept?: DeptId;
}

export const FLOOR = { w: 34, d: 26 };
const WALL_H = 1.1;

export const MEETING_ROOM: Rect = { x: 1, z: 1, w: 9, d: 7 };
export const CEO_ROOM: Rect = dept('exec').room;
export const LOUNGE: Rect = { x: 24, z: 1, w: 9, d: 7 };

type Side = 'n' | 's' | 'e' | 'w';

function roomWalls(r: Rect, door: { side: Side; at: number; w: number }, glass = false): WallSeg[] {
  const x1 = r.x, x2 = r.x + r.w, z1 = r.z, z2 = r.z + r.d;
  const sides: Record<Side, [number, number, number, number]> = {
    n: [x1, z1, x2, z1],
    s: [x1, z2, x2, z2],
    w: [x1, z1, x1, z2],
    e: [x2, z1, x2, z2],
  };
  const out: WallSeg[] = [];
  (Object.keys(sides) as Side[]).forEach((s) => {
    const [ax, az, bx, bz] = sides[s];
    if (s !== door.side) {
      out.push({ x1: ax, z1: az, x2: bx, z2: bz, h: WALL_H, glass });
      return;
    }
    const horizontal = az === bz;
    const a = horizontal ? ax : az;
    const b = horizontal ? bx : bz;
    const g1 = door.at - door.w / 2, g2 = door.at + door.w / 2;
    if (g1 > a) out.push(horizontal ? { x1: a, z1: az, x2: g1, z2: az, h: WALL_H, glass } : { x1: ax, z1: a, x2: ax, z2: g1, h: WALL_H, glass });
    if (g2 < b) out.push(horizontal ? { x1: g2, z1: az, x2: b, z2: az, h: WALL_H, glass } : { x1: ax, z1: g2, x2: ax, z2: b, h: WALL_H, glass });
  });
  return out;
}

export const WALLS: WallSeg[] = [
  ...roomWalls(MEETING_ROOM, { side: 's', at: 7.5, w: 1.6 }, true),
  ...roomWalls(CEO_ROOM, { side: 's', at: 17, w: 1.6 }, true),
  ...WORK_DEPTS.flatMap((id) => {
    const r = dept(id).room;
    return roomWalls(r, { side: 'n', at: r.x + r.w / 2, w: 1.6 });
  }),
];

export const ZONES: Zone[] = [
  { id: 'meeting', label: 'غرفة الاجتماعات', short: 'الاجتماعات', rect: MEETING_ROOM, color: '#64748b' },
  { id: 'exec', label: 'مكتب المدير العام', short: 'المدير العام', rect: CEO_ROOM, color: dept('exec').color, dept: 'exec' },
  { id: 'lounge', label: 'الاستقبال', short: 'الاستقبال', rect: LOUNGE, color: '#0d9488' },
  { id: 'hall', label: 'المساعدة التنفيذية', short: 'المساعدة', rect: { x: 12, z: 8.6, w: 10, d: 5.6 }, color: '#a16207' },
  ...WORK_DEPTS.map((id) => ({ id, label: dept(id).name, short: dept(id).short, rect: dept(id).room, color: dept(id).color, dept: id })),
];

// ---- seats ----------------------------------------------------------------

const seats: Record<string, Seat> = {};
const furniture: Furniture[] = [];

// CEO office
seats.ceo = { x: 17, z: 2.3, facing: 0 };
furniture.push({ kind: 'ceoDesk', x: 17, z: 3.2, w: 2.6, d: 1.0, h: 0.78, color: '#5b3a1e', block: true });
furniture.push({ kind: 'chair', x: 17, z: 2.25, w: 0.6, d: 0.6, h: 1.1, rot: 0, color: '#1f2937', block: false });
furniture.push({ kind: 'monitor', x: 17.6, z: 3.0, w: 0.6, d: 0.05, h: 0.4, rot: 0, block: false });
furniture.push({ kind: 'shelf', x: 14, z: 1.35, w: 2.6, d: 0.45, h: 1.6, color: '#7c5a3a', block: true });
furniture.push({ kind: 'shelf', x: 20, z: 1.35, w: 2.6, d: 0.45, h: 1.6, color: '#7c5a3a', block: true });
furniture.push({ kind: 'sofa', x: 20.8, z: 5.6, w: 0.8, d: 2.0, h: 0.75, color: '#78350f', block: true });
furniture.push({ kind: 'plant', x: 12.6, z: 7.3, w: 0.5, d: 0.5, h: 1.2, block: true });
furniture.push({ kind: 'rug', x: 17, z: 4.6, w: 4, d: 3, h: 0.01, color: '#7f1d1d', block: false });

/** Where the assistant stands in front of the CEO's desk to present an approval. */
export const APPROVAL_SPOT: Seat = { x: 17, z: 4.55, facing: Math.PI };

// Executive assistant desk in the hall, in front of the CEO's office
seats.sara = { x: 17, z: 10.0, facing: 0 };
furniture.push({ kind: 'desk', x: 17, z: 10.85, w: 1.8, d: 0.8, h: 0.75, color: '#a16207', block: true });
furniture.push({ kind: 'chair', x: 17, z: 9.95, w: 0.55, d: 0.55, h: 0.95, rot: 0, color: '#1f2937', block: false });
furniture.push({ kind: 'monitor', x: 17, z: 10.7, w: 0.55, d: 0.05, h: 0.36, rot: 0, block: false });
furniture.push({ kind: 'plant', x: 15.4, z: 9.0, w: 0.45, d: 0.45, h: 1.0, block: true });

// Department rooms: four desks facing each other
for (const id of WORK_DEPTS) {
  const r = dept(id).room;
  const cx = r.x + r.w / 2;
  const cz = r.z + r.d / 2 + 0.6;
  const team = AGENTS.filter((a) => a.dept === id).sort((a, b) => (a.kind === 'manager' ? -1 : b.kind === 'manager' ? 1 : 0));
  const spots: Seat[] = [
    { x: cx - 0.7, z: cz - 1.3, facing: 0 },
    { x: cx + 0.7, z: cz - 1.3, facing: 0 },
    { x: cx - 0.7, z: cz + 1.3, facing: Math.PI },
    { x: cx + 0.7, z: cz + 1.3, facing: Math.PI },
  ];
  team.forEach((a, i) => (seats[a.id] = spots[i]));
  const deskColor = '#e7e5e4';
  for (const s of spots) {
    const north = s.facing === 0;
    const dz = north ? cz - 0.4 : cz + 0.4;
    furniture.push({ kind: 'desk', x: s.x, z: dz, w: 1.35, d: 0.8, h: 0.75, color: deskColor, block: true });
    furniture.push({ kind: 'monitor', x: s.x, z: north ? dz - 0.12 : dz + 0.12, w: 0.5, d: 0.05, h: 0.34, rot: north ? 0 : Math.PI, block: false });
    furniture.push({ kind: 'chair', x: s.x, z: s.z + (north ? -0.05 : 0.05), w: 0.52, d: 0.52, h: 0.95, rot: s.facing, color: dept(id).color, block: false });
  }
  furniture.push({ kind: 'cabinet', x: r.x + 0.5, z: r.z + r.d - 0.6, w: 0.6, d: 0.9, h: 1.3, color: '#cbd5e1', block: true });
  furniture.push({ kind: 'cabinet', x: r.x + r.w - 0.5, z: r.z + r.d - 0.6, w: 0.6, d: 0.9, h: 1.3, color: '#cbd5e1', block: true });
  furniture.push({ kind: 'plant', x: r.x + 0.6, z: r.z + 0.7, w: 0.45, d: 0.45, h: 1.1, block: true });
}

// Meeting room
const MT = { x: MEETING_ROOM.x + 4.6, z: MEETING_ROOM.z + 3.5 };
furniture.push({ kind: 'table', x: MT.x, z: MT.z, w: 4.4, d: 1.5, h: 0.75, color: '#f5f5f4', block: true });
furniture.push({ kind: 'screen', x: MEETING_ROOM.x + 0.25, z: MT.z, w: 0.1, d: 2.6, h: 1.5, rot: Math.PI / 2, block: true });
furniture.push({ kind: 'plant', x: MEETING_ROOM.x + 8.4, z: MEETING_ROOM.z + 0.6, w: 0.45, d: 0.45, h: 1.1, block: true });

export const MEETING_SEATS: Seat[] = [
  { x: MT.x + 2.75, z: MT.z, facing: -Math.PI / 2 }, // head, facing the screen
  { x: MT.x - 1.4, z: MT.z - 1.25, facing: 0 },
  { x: MT.x, z: MT.z - 1.25, facing: 0 },
  { x: MT.x + 1.4, z: MT.z - 1.25, facing: 0 },
  { x: MT.x - 1.4, z: MT.z + 1.25, facing: Math.PI },
  { x: MT.x, z: MT.z + 1.25, facing: Math.PI },
  { x: MT.x + 1.4, z: MT.z + 1.25, facing: Math.PI },
];
for (const s of MEETING_SEATS) {
  furniture.push({ kind: 'chair', x: s.x, z: s.z + (s.facing === 0 ? -0.05 : s.facing === Math.PI ? 0.05 : 0), w: 0.5, d: 0.5, h: 0.95, rot: s.facing, color: '#475569', block: false });
}

/** Who sits where in the meeting room. Anyone else takes the next free seat. */
export const MEETING_SEATING: Record<string, number> = {
  sara: 0,
  ahmed: 1,
  abdullah: 2,
  amal: 4,
  mohammed: 5,
  ceo: 3,
};

// Lounge / reception
furniture.push({ kind: 'sofa', x: 26, z: 3.2, w: 2.4, d: 0.8, h: 0.75, color: '#0f766e', block: true });
furniture.push({ kind: 'sofa', x: 26, z: 6.2, w: 2.4, d: 0.8, h: 0.75, color: '#0f766e', block: true });
furniture.push({ kind: 'table', x: 26, z: 4.7, w: 1.2, d: 0.8, h: 0.4, color: '#d6d3d1', block: true });
furniture.push({ kind: 'sign', x: 30.5, z: 1.4, w: 3, d: 0.2, h: 1.6, color: '#0f172a', block: true });
furniture.push({ kind: 'plant', x: 32.4, z: 7.4, w: 0.5, d: 0.5, h: 1.3, block: true });
furniture.push({ kind: 'plant', x: 24.5, z: 1.6, w: 0.5, d: 0.5, h: 1.3, block: true });
furniture.push({ kind: 'plant', x: 1.6, z: 13.6, w: 0.5, d: 0.5, h: 1.3, block: true });
furniture.push({ kind: 'plant', x: 32.4, z: 13.6, w: 0.5, d: 0.5, h: 1.3, block: true });

export const SEATS: Record<string, Seat> = seats;
export const FURNITURE: Furniture[] = furniture;

export function homeSeat(id: string): Seat {
  const s = SEATS[id];
  if (!s) throw new Error(`no seat for ${id}`);
  return s;
}

/** Every employee must have a seat. Used by the tests. */
export function checkLayout(): string[] {
  const problems: string[] = [];
  for (const a of AGENTS) if (!SEATS[a.id]) problems.push(`no seat for ${a.id}`);
  for (const d of DEPARTMENTS) if (d.room.x + d.room.w > FLOOR.w || d.room.z + d.room.d > FLOOR.d) problems.push(`room ${d.id} outside floor`);
  return problems;
}
