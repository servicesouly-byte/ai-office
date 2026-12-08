import { controller } from '../sim/controller';
import { useStore } from '../sim/store';
import { SourceBadge } from './common';

export function ReportView() {
  const report = useStore((s) => s.report);
  const show = useStore((s) => s.ui.showReport);
  const tasks = useStore((s) => s.tasks);
  const approvals = useStore((s) => s.approvals);
  if (!report || !show) return null;
  const last = approvals[approvals.length - 1];
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-slate-900/50 p-3" data-testid="report">
      <div className="flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start gap-2 border-b border-slate-200 p-4">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-500">التقرير النهائي</div>
            <h2 className="text-lg font-bold" data-testid="report-title">{report.title}</h2>
          </div>
          <SourceBadge source={report.source} />
          <button onClick={() => controller.showReport(false)} aria-label="إغلاق" data-testid="report-close" className="text-slate-400">
            ✕
          </button>
        </div>
        <div className="scroll-thin min-h-0 flex-1 space-y-4 overflow-y-auto p-4 text-sm leading-7">
          <p>{report.summary}</p>
          {last && (
            <p className={`rounded-lg p-2 text-xs ${last.status === 'approved' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
              القرار: {last.title} — {last.status === 'approved' ? 'موافق' : last.status === 'rejected' ? 'مرفوض' : 'بانتظار القرار'}
            </p>
          )}
          <div>
            <h3 className="mb-1 font-bold">ما أُنجز</h3>
            <ul className="list-inside list-disc">
              {report.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 font-bold">الخطوات التالية</h3>
            <ul className="list-inside list-disc">
              {report.nextSteps.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 font-bold">نواتج المهام</h3>
            <div className="space-y-2">
              {tasks
                .filter((t) => t.status === 'done' && t.output)
                .map((t) => (
                  <div key={t.id} className="rounded-lg bg-slate-50 p-2">
                    <div className="font-semibold">{t.output!.title}</div>
                    <div className="text-xs text-slate-600">{t.output!.summary}</div>
                  </div>
                ))}
            </div>
          </div>
        </div>
        <div className="flex gap-2 border-t border-slate-200 p-3">
          <button onClick={() => controller.play()} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm">
            إعادة التشغيل
          </button>
          <button onClick={() => controller.showReport(false)} className="ms-auto rounded-lg bg-slate-900 px-4 py-1.5 text-sm font-bold text-white">
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
