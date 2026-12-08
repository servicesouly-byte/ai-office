// Path finding: a grid over the office floor with the cells of walls and furniture
// marked, an A* search over it, then smoothing of the path by line of sight.

import { FLOOR, FURNITURE, WALLS } from '../data/layout';

export interface P {
  x: number;
  z: number;
}

export const CELL = 0.2;
/** how far a person keeps from walls and furniture */
export const RADIUS = 0.22;

export class NavGrid {
  readonly cols: number;
  readonly rows: number;
  readonly blocked: Uint8Array;

  constructor(w = FLOOR.w, d = FLOOR.d) {
    this.cols = Math.ceil(w / CELL);
    this.rows = Math.ceil(d / CELL);
    this.blocked = new Uint8Array(this.cols * this.rows);
    // the edge of the floor
    for (let c = 0; c < this.cols; c++) {
      this.blocked[c] = 1;
      this.blocked[(this.rows - 1) * this.cols + c] = 1;
    }
    for (let r = 0; r < this.rows; r++) {
      this.blocked[r * this.cols] = 1;
      this.blocked[r * this.cols + this.cols - 1] = 1;
    }
    for (const wl of WALLS) {
      const t = 0.08 + RADIUS;
      this.markRect(Math.min(wl.x1, wl.x2) - t, Math.min(wl.z1, wl.z2) - t, Math.max(wl.x1, wl.x2) + t, Math.max(wl.z1, wl.z2) + t);
    }
    for (const f of FURNITURE) {
      if (!f.block) continue;
      const rot = f.rot ?? 0;
      const swap = Math.abs(Math.sin(rot)) > 0.7;
      const hw = (swap ? f.d : f.w) / 2 + RADIUS;
      const hd = (swap ? f.w : f.d) / 2 + RADIUS;
      this.markRect(f.x - hw, f.z - hd, f.x + hw, f.z + hd);
    }
  }

  private markRect(x1: number, z1: number, x2: number, z2: number): void {
    const c1 = Math.max(0, Math.floor(x1 / CELL)), c2 = Math.min(this.cols - 1, Math.floor(x2 / CELL));
    const r1 = Math.max(0, Math.floor(z1 / CELL)), r2 = Math.min(this.rows - 1, Math.floor(z2 / CELL));
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) this.blocked[r * this.cols + c] = 1;
  }

  cellOf(p: P): [number, number] {
    return [Math.min(this.cols - 1, Math.max(0, Math.floor(p.x / CELL))), Math.min(this.rows - 1, Math.max(0, Math.floor(p.z / CELL)))];
  }

  isBlocked(c: number, r: number): boolean {
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return true;
    return this.blocked[r * this.cols + c] === 1;
  }

  blockedAt(p: P): boolean {
    const [c, r] = this.cellOf(p);
    return this.isBlocked(c, r);
  }

  center(c: number, r: number): P {
    return { x: (c + 0.5) * CELL, z: (r + 0.5) * CELL };
  }

  /** the nearest free cell to a point (breadth-first) */
  nearestFree(p: P): [number, number] {
    const [c0, r0] = this.cellOf(p);
    if (!this.isBlocked(c0, r0)) return [c0, r0];
    for (let rad = 1; rad < 40; rad++) {
      let best: [number, number] | null = null;
      let bestD = Infinity;
      for (let dr = -rad; dr <= rad; dr++)
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
          const c = c0 + dc, r = r0 + dr;
          if (this.isBlocked(c, r)) continue;
          const q = this.center(c, r);
          const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
          if (d < bestD) (bestD = d), (best = [c, r]);
        }
      if (best) return best;
    }
    return [c0, r0];
  }

  /** true when a straight walk from a to b crosses no blocked cell */
  lineFree(a: P, b: P): boolean {
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(len / (CELL * 0.5)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (this.blockedAt({ x: a.x + dx * t, z: a.z + dz * t })) return false;
    }
    return true;
  }

  /** A* over the grid, 8 directions without cutting corners, then line-of-sight smoothing */
  findPath(from: P, to: P): P[] {
    const [sc, sr] = this.nearestFree(from);
    const [gc, gr] = this.nearestFree(to);
    const N = this.cols * this.rows;
    const start = sr * this.cols + sc, goal = gr * this.cols + gc;
    const g = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const heap = new MinHeap();
    const h = (i: number) => {
      const c = i % this.cols, r = (i / this.cols) | 0;
      const dx = Math.abs(c - gc), dy = Math.abs(r - gr);
      return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
    };
    g[start] = 0;
    heap.push(start, h(start));
    let found = start === goal;
    while (heap.size && !found) {
      const cur = heap.pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      if (cur === goal) {
        found = true;
        break;
      }
      const c = cur % this.cols, r = (cur / this.cols) | 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nc = c + dc, nr = r + dr;
          if (this.isBlocked(nc, nr)) continue;
          if (dr && dc && (this.isBlocked(c + dc, r) || this.isBlocked(c, r + dr))) continue;
          const ni = nr * this.cols + nc;
          if (closed[ni]) continue;
          const ng = g[cur] + (dr && dc ? Math.SQRT2 : 1);
          if (ng < g[ni]) {
            g[ni] = ng;
            came[ni] = cur;
            heap.push(ni, ng + h(ni));
          }
        }
    }
    if (!found) return [to];
    const cells: P[] = [];
    for (let i = goal; i !== -1; i = came[i]) {
      cells.push(this.center(i % this.cols, (i / this.cols) | 0));
      if (i === start) break;
    }
    cells.reverse();
    // the exact end point when it is reachable from the last cell
    const last = cells[cells.length - 1];
    if (!this.blockedAt(to) || this.lineFree(last, to)) cells.push({ x: to.x, z: to.z });
    return this.smooth([{ x: from.x, z: from.z }, ...cells]);
  }

  smooth(pts: P[]): P[] {
    if (pts.length <= 2) return pts.slice(1);
    const out: P[] = [];
    let anchor = pts[0];
    let i = 1;
    while (i < pts.length) {
      let j = i;
      // walk forward while the anchor still sees the point
      while (j + 1 < pts.length && this.lineFree(anchor, pts[j + 1])) j++;
      out.push(pts[j]);
      anchor = pts[j];
      i = j + 1;
    }
    return out;
  }
}

class MinHeap {
  private ids: number[] = [];
  private keys: number[] = [];
  get size(): number {
    return this.ids.length;
  }
  push(id: number, key: number): void {
    this.ids.push(id);
    this.keys.push(key);
    let i = this.ids.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.keys[p] <= this.keys[i]) break;
      this.swap(i, p);
      i = p;
    }
  }
  pop(): number {
    const top = this.ids[0];
    const lastId = this.ids.pop()!;
    const lastKey = this.keys.pop()!;
    if (this.ids.length) {
      this.ids[0] = lastId;
      this.keys[0] = lastKey;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < this.ids.length && this.keys[l] < this.keys[m]) m = l;
        if (r < this.ids.length && this.keys[r] < this.keys[m]) m = r;
        if (m === i) break;
        this.swap(i, m);
        i = m;
      }
    }
    return top;
  }
  private swap(a: number, b: number): void {
    [this.ids[a], this.ids[b]] = [this.ids[b], this.ids[a]];
    [this.keys[a], this.keys[b]] = [this.keys[b], this.keys[a]];
  }
}
