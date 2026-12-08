// Quality that adapts to the machine: measure how long a frame takes and, when it grows,
// lower the effects first and then the drawing resolution.

export type Level = 'high' | 'medium' | 'low';
export const LEVELS: Level[] = ['high', 'medium', 'low'];

export interface LevelSettings {
  shadows: boolean;
  particles: boolean;
  /** cap on the device pixel ratio */
  pixelRatio: number;
}

export function settingsFor(level: Level, dpr: number): LevelSettings {
  if (level === 'high') return { shadows: true, particles: true, pixelRatio: Math.min(dpr, 2) };
  if (level === 'medium') return { shadows: false, particles: true, pixelRatio: Math.min(dpr, 1.25) };
  return { shadows: false, particles: false, pixelRatio: Math.min(dpr, 0.85) };
}

export class QualityGovernor {
  private avg = 16;
  private slowFor = 0;
  private fastFor = 0;
  level: Level = 'high';

  /** feed the time of the last frame in ms; returns the new level when it changes */
  sample(ms: number, seconds: number, auto: boolean): Level | null {
    if (!auto) return null;
    ms = Math.min(ms, 250);
    this.avg += (ms - this.avg) * 0.08;
    if (this.avg > 30) {
      this.slowFor += seconds;
      this.fastFor = 0;
    } else if (this.avg < 18) {
      this.fastFor += seconds;
      this.slowFor = 0;
    } else {
      this.slowFor = this.fastFor = 0;
    }
    const i = LEVELS.indexOf(this.level);
    if (this.slowFor > 2 && i < LEVELS.length - 1) {
      this.level = LEVELS[i + 1];
      this.slowFor = 0;
      return this.level;
    }
    if (this.fastFor > 8 && i > 0) {
      this.level = LEVELS[i - 1];
      this.fastFor = 0;
      return this.level;
    }
    return null;
  }

  get frameMs(): number {
    return this.avg;
  }
}
