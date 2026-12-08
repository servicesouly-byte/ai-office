// The departments of Souly Service, and the "exec" group for the CEO and the assistant.
// Rooms run from east to west (right to left on screen), matching the Arabic reading order.
// room is the department's room on the office plan, in metres (x to the east, z to the south).

export type DeptId = 'exec' | 'civil' | 'docs' | 'general' | 'clients';

export interface Rect {
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface Dept {
  id: DeptId;
  name: string;
  short: string;
  color: string;
  room: Rect;
}

export const DEPARTMENTS: Dept[] = [
  { id: 'exec', name: 'الإدارة', short: 'الإدارة', color: '#c9a227', room: { x: 12, z: 1, w: 10, d: 7 } },
  { id: 'civil', name: 'الأحوال المدنية', short: 'الأحوال المدنية', color: '#16a34a', room: { x: 25, z: 15, w: 7.5, d: 10 } },
  { id: 'docs', name: 'الجوازات والتصديقات والترجمة', short: 'الجوازات', color: '#2563eb', room: { x: 17, z: 15, w: 7.5, d: 10 } },
  { id: 'general', name: 'الخدمات العامة', short: 'الخدمات العامة', color: '#ea580c', room: { x: 9, z: 15, w: 7.5, d: 10 } },
  { id: 'clients', name: 'العملاء والتسويق', short: 'العملاء والتسويق', color: '#9333ea', room: { x: 1, z: 15, w: 7.5, d: 10 } },
];

export const WORK_DEPTS: DeptId[] = ['civil', 'docs', 'general', 'clients'];

export function dept(id: DeptId): Dept {
  const d = DEPARTMENTS.find((x) => x.id === id);
  if (!d) throw new Error(`unknown department ${id}`);
  return d;
}
