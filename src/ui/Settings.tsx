import { activeRenderer } from './Scene';
import { controller } from '../sim/controller';
import { useStore } from '../sim/store';
import type { Quality } from '../sim/types';

const QUALITY: { id: Quality; label: string }[] = [
  { id: 'auto', label: 'تلقائية' },
  { id: 'high', label: 'عالية' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'low', label: 'منخفضة' },
];

const LEVEL_LABEL = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };

export function Settings({ onClose }: { onClose: () => void }) {
  const ui = useStore((s) => s.ui);
  return (
    <div className="absolute end-2 top-full z-30 mt-1 w-72 rounded-xl bg-white p-4 text-slate-900 shadow-2xl" data-testid="settings-panel">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold">الإعدادات</h3>
        <button onClick={onClose} aria-label="إغلاق" className="text-slate-400">✕</button>
      </div>
      <label className="mb-1 block text-xs font-semibold text-slate-500">جودة الرسم</label>
      <div className="mb-1 grid grid-cols-4 gap-1">
        {QUALITY.map((q) => (
          <button key={q.id} onClick={() => controller.setQuality(q.id)} className={`rounded-md border px-1 py-1 text-xs ${ui.quality === q.id ? 'border-amber-500 bg-amber-50 font-bold' : 'border-slate-200'}`}>
            {q.label}
          </button>
        ))}
      </div>
      <p className="mb-3 text-[11px] text-slate-500" data-testid="quality-level">
        المستوى الحالي: {LEVEL_LABEL[ui.qualityLevel]}
      </p>
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={ui.autoApprove} onChange={(e) => controller.setAutoApprove(e.target.checked)} data-testid="auto-approve" />
        موافقة تلقائية (لمن يصوّر وحده)
      </label>
      <label className="mb-1 block text-xs font-semibold text-slate-500">إطار التصوير</label>
      <div className="mb-3 grid grid-cols-2 gap-1">
        {(['16:9', '9:16'] as const).map((a) => (
          <button key={a} onClick={() => controller.setAspect(a)} className={`rounded-md border px-2 py-1 text-xs ${ui.aspect === a ? 'border-amber-500 bg-amber-50 font-bold' : 'border-slate-200'}`}>
            {a === '16:9' ? '16:9 يوتيوب' : '9:16 إنستغرام'}
          </button>
        ))}
      </div>
      <button onClick={() => activeRenderer?.home()} className="w-full rounded-md bg-slate-100 py-1.5 text-sm">
        عرض المكتب كاملًا (H)
      </button>
      <p className="mt-3 text-[11px] leading-5 text-slate-500">
        اسحب لتحريك المشهد، والعجلة أو إصبعان للتكبير، والزر الأيمن أو Shift للتدوير، والنقر المزدوج للعودة. اختصارات: مسافة = تشغيل/إيقاف، R = تصوير، 1–4 = السرعة.
      </p>
    </div>
  );
}
