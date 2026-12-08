import { useEffect, useState } from 'react';
import { controller } from '../sim/controller';
import { useStore } from '../sim/store';
import { SourceBadge } from './common';
import { SPEEDS } from './TopBar';

/** the short caption at the bottom of the frame */
export function Caption() {
  const caption = useStore((s) => s.caption);
  const visible = useStore((s) => !!s.caption && s.time - s.caption.at < 6);
  const recording = useStore((s) => s.ui.recording);
  const mode = useStore((s) => s.mode);
  if (!caption || !visible) return null;
  return (
    <div className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4 ${recording ? 'bottom-[6%]' : 'bottom-3'}`} data-testid="caption">
      <div key={caption.at} className="caption-in rounded-2xl bg-slate-900/80 px-5 py-2 text-center text-white shadow-lg backdrop-blur">
        <div className={`${recording ? 'text-xl' : 'text-sm'} font-bold`}>{caption.text}</div>
        {caption.sub && <div className={`${recording ? 'text-sm' : 'text-xs'} text-amber-300`}>{caption.sub}</div>}
        {recording && <SourceBadge source={mode} className="mt-1" />}
      </div>
    </div>
  );
}

/** controls shown in recording mode; they disappear after a few seconds without movement */
export function RecordingControls() {
  const ui = useStore((s) => s.ui);
  const run = useStore((s) => s.run);
  const speed = useStore((s) => s.speed);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let timer = window.setTimeout(() => setVisible(false), 3000);
    const wake = () => {
      setVisible(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setVisible(false), 3000);
    };
    window.addEventListener('mousemove', wake);
    window.addEventListener('touchstart', wake);
    window.addEventListener('keydown', wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('mousemove', wake);
      window.removeEventListener('touchstart', wake);
      window.removeEventListener('keydown', wake);
    };
  }, []);

  return (
    <div
      className={`fixed inset-x-0 top-2 z-[60] flex justify-center transition-opacity duration-500 ${visible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      data-testid="recording-controls"
      data-visible={visible}
    >
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-900/90 px-2 py-1.5 text-xs text-white shadow-xl">
        <span className="me-1 flex items-center gap-1 text-red-400">● تصوير</span>
        <button data-testid="rec-play" onClick={() => controller.togglePlay()} className="rounded-md bg-amber-500 px-2 py-1 font-bold text-slate-900">
          {run === 'running' ? '⏸' : '▶'}
        </button>
        {SPEEDS.map((sp) => (
          <button key={sp} onClick={() => controller.setSpeed(sp)} className={`rounded-md px-1.5 py-1 ${speed === sp ? 'bg-white text-slate-900' : ''}`}>
            {sp}×
          </button>
        ))}
        <button data-testid="rec-aspect" onClick={() => controller.setAspect(ui.aspect === '16:9' ? '9:16' : '16:9')} className="rounded-md border border-slate-600 px-2 py-1">
          {ui.aspect}
        </button>
        <label className="flex items-center gap-1 px-1">
          <input type="checkbox" checked={ui.autoApprove} onChange={(e) => controller.setAutoApprove(e.target.checked)} />
          موافقة تلقائية
        </label>
        <button data-testid="recording-off" onClick={() => controller.setRecording(false)} className="rounded-md bg-slate-700 px-2 py-1">
          خروج (Esc)
        </button>
      </div>
    </div>
  );
}
