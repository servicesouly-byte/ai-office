import type { DeptId } from './departments';

export interface Look {
  skin: string;
  hair: string;
  top: string;
  bottom: string;
  /** a head cover drawn instead of hair */
  scarf?: boolean;
}

export interface AgentDef {
  id: string;
  name: string;
  title: string;
  dept: DeptId;
  kind: 'human' | 'assistant' | 'manager' | 'specialist';
  gender: 'm' | 'f';
  role: string;
  skills: string[];
  look: Look;
}

const S1 = '#e0b48c';
const S2 = '#c99a6e';
const S3 = '#a8764f';

export const AGENTS: AgentDef[] = [
  {
    id: 'ceo', name: 'عبدالرحمن', title: 'المدير العام', dept: 'exec', kind: 'human', gender: 'm',
    role: 'يدير سولي للخدمات، يصدر الأوامر ويعتمد القرارات المهمة.',
    skills: ['القيادة', 'اعتماد القرارات'],
    look: { skin: S2, hair: '#1f1a17', top: '#1e293b', bottom: '#111827' },
  },
  {
    id: 'sara', name: 'سارة', title: 'المساعدة التنفيذية', dept: 'exec', kind: 'assistant', gender: 'f',
    role: 'تستقبل أوامر المدير وتقسمها إلى مهام وتوزعها على الأقسام وتعرض عليه ما يحتاج موافقته.',
    skills: ['التخطيط', 'توزيع المهام', 'المتابعة', 'إعداد التقارير'],
    look: { skin: S1, hair: '#3b2a20', top: '#b45309', bottom: '#292524', scarf: true },
  },

  // الأحوال المدنية
  {
    id: 'ahmed', name: 'أحمد العريقي', title: 'مدير قسم الأحوال المدنية', dept: 'civil', kind: 'manager', gender: 'm',
    role: 'يدير معاملات الأحوال المدنية ويوزعها على فريقه ويراجع جودتها.',
    skills: ['الأحوال المدنية', 'إدارة الفريق', 'مراجعة الوثائق'],
    look: { skin: S2, hair: '#111', top: '#15803d', bottom: '#1f2937' },
  },
  {
    id: 'fatima', name: 'فاطمة', title: 'أخصائية شهادات الميلاد والقيد العائلي', dept: 'civil', kind: 'specialist', gender: 'f',
    role: 'تجهز معاملات شهادات الميلاد والدفتر العائلي والبيان والقيد العائلي.',
    skills: ['شهادة الميلاد', 'الدفتر العائلي', 'البيان العائلي', 'القيد العائلي'],
    look: { skin: S1, hair: '#2a1d15', top: '#22c55e', bottom: '#334155', scarf: true },
  },
  {
    id: 'khaled', name: 'خالد', title: 'أخصائي عقود الزواج وتصديقها', dept: 'civil', kind: 'specialist', gender: 'm',
    role: 'يجهز إفادات عقود الزواج وتصديقها وقيد الزواج من اليمن وبيان تعدد الزواجات.',
    skills: ['إفادة عقد الزواج', 'تصديق عقد الزواج', 'قيد الزواج', 'إثبات الزواج للإقامة'],
    look: { skin: S3, hair: '#0f0f0f', top: '#4ade80', bottom: '#1e293b' },
  },
  {
    id: 'maryam', name: 'مريم', title: 'أخصائية الإثباتات', dept: 'civil', kind: 'specialist', gender: 'f',
    role: 'تجهز إثبات العزوبية والقرابة والجنسية للطابو وصحيفة الحالة الجنائية.',
    skills: ['إثبات عزوبية', 'إثبات قرابة', 'إثبات جنسية للطابو', 'الفيش والتشبيه'],
    look: { skin: S2, hair: '#3a2618', top: '#16a34a', bottom: '#3f3f46', scarf: true },
  },

  // الجوازات والتصديقات والترجمة
  {
    id: 'abdullah', name: 'عبدالله الحمادي', title: 'مدير قسم الجوازات والتصديقات', dept: 'docs', kind: 'manager', gender: 'm',
    role: 'يدير معاملات الجوازات والتصديقات والترجمة ويتابع مواعيد السفارة.',
    skills: ['الجوازات', 'التصديقات', 'إدارة الفريق'],
    look: { skin: S1, hair: '#1c1917', top: '#1d4ed8', bottom: '#111827' },
  },
  {
    id: 'noura', name: 'نورة', title: 'أخصائية معاملات الجواز اليمني', dept: 'docs', kind: 'specialist', gender: 'f',
    role: 'تجهز معاملات الجواز اليمني وإفادة تطابق الجوازات.',
    skills: ['الجواز اليمني', 'إفادة تطابق الجوازات'],
    look: { skin: S2, hair: '#20140c', top: '#3b82f6', bottom: '#334155', scarf: true },
  },
  {
    id: 'yousef', name: 'يوسف', title: 'أخصائي تصديقات السفارة بأنقرة', dept: 'docs', kind: 'specialist', gender: 'm',
    role: 'يجهز ملفات تصديق الوثائق والوكالات من السفارة في أنقرة.',
    skills: ['تصديق الوثائق', 'الوكالات', 'مواعيد السفارة'],
    look: { skin: S3, hair: '#0a0a0a', top: '#60a5fa', bottom: '#1f2937' },
  },
  {
    id: 'huda', name: 'هدى', title: 'مترجمة', dept: 'docs', kind: 'specialist', gender: 'f',
    role: 'تترجم الوثائق بين العربية والتركية والإنجليزية وتراجع الترجمات.',
    skills: ['الترجمة', 'العربية', 'التركية', 'الإنجليزية'],
    look: { skin: S1, hair: '#2d1b10', top: '#2563eb', bottom: '#3f3f46', scarf: true },
  },

  // الخدمات العامة
  {
    id: 'amal', name: 'أمل الصبري', title: 'مديرة قسم الخدمات العامة', dept: 'general', kind: 'manager', gender: 'f',
    role: 'تدير المعاملات التعليمية ومعاملات الطيران والتأمينات.',
    skills: ['المعاملات التعليمية', 'الطيران', 'التأمينات', 'إدارة الفريق'],
    look: { skin: S2, hair: '#1a1210', top: '#c2410c', bottom: '#1f2937', scarf: true },
  },
  {
    id: 'omar', name: 'عمر', title: 'أخصائي المعاملات التعليمية', dept: 'general', kind: 'specialist', gender: 'm',
    role: 'يجهز معاملات الشهادات الدراسية ومعادلتها وتصديقها.',
    skills: ['الشهادات الدراسية', 'المعادلة', 'التصديق التعليمي'],
    look: { skin: S1, hair: '#161616', top: '#f97316', bottom: '#334155' },
  },
  {
    id: 'reem', name: 'ريم', title: 'أخصائية معاملات الطيران', dept: 'general', kind: 'specialist', gender: 'f',
    role: 'تجهز الحجوزات ومعاملات الطيران للعملاء.',
    skills: ['حجز الطيران', 'متطلبات السفر'],
    look: { skin: S2, hair: '#2a1a12', top: '#fb923c', bottom: '#292524', scarf: true },
  },
  {
    id: 'sami', name: 'سامي', title: 'أخصائي التأمينات والكشوف البنكية', dept: 'general', kind: 'specialist', gender: 'm',
    role: 'يجهز معاملات التأمين وكشوف الحسابات البنكية.',
    skills: ['التأمين الصحي', 'تأمين السفر', 'كشف حساب بنكي'],
    look: { skin: S3, hair: '#0d0d0d', top: '#ea580c', bottom: '#1e293b' },
  },

  // العملاء والتسويق
  {
    id: 'mohammed', name: 'محمد الشرعبي', title: 'مدير قسم العملاء والتسويق', dept: 'clients', kind: 'manager', gender: 'm',
    role: 'يدير التواصل مع العملاء والتسويق ويراجع كل ما يخرج باسم الشركة.',
    skills: ['خدمة العملاء', 'التسويق', 'إدارة الفريق'],
    look: { skin: S2, hair: '#141414', top: '#7e22ce', bottom: '#111827' },
  },
  {
    id: 'laila', name: 'ليلى', title: 'أخصائية خدمة العملاء عبر واتساب', dept: 'clients', kind: 'specialist', gender: 'f',
    role: 'تستقبل طلبات العملاء على واتساب وتكتب الردود وتتابع المعاملات معهم.',
    skills: ['واتساب', 'كتابة الردود', 'متابعة العملاء'],
    look: { skin: S1, hair: '#24160e', top: '#a855f7', bottom: '#334155', scarf: true },
  },
  {
    id: 'majed', name: 'ماجد', title: 'صانع محتوى ومصمم', dept: 'clients', kind: 'specialist', gender: 'm',
    role: 'يكتب ويصمم المحتوى لإنستغرام ويوتيوب.',
    skills: ['كتابة المحتوى', 'التصميم', 'الفيديو القصير'],
    look: { skin: S1, hair: '#1b1b1b', top: '#c084fc', bottom: '#1f2937' },
  },
  {
    id: 'salma', name: 'سلمى', title: 'أخصائية التسويق الرقمي', dept: 'clients', kind: 'specialist', gender: 'f',
    role: 'تخطط الحملات الإعلانية وتختار الجمهور وتقيس النتائج.',
    skills: ['الإعلانات', 'خطط الحملات', 'تحليل النتائج'],
    look: { skin: S2, hair: '#2b1a10', top: '#9333ea', bottom: '#3f3f46', scarf: true },
  },
];

export const AGENT_IDS = AGENTS.map((a) => a.id);

export function agent(id: string): AgentDef {
  const a = AGENTS.find((x) => x.id === id);
  if (!a) throw new Error(`unknown agent ${id}`);
  return a;
}

export function managerOf(d: DeptId): AgentDef {
  const m = AGENTS.find((a) => a.dept === d && a.kind === 'manager');
  if (!m) throw new Error(`no manager for ${d}`);
  return m;
}

export function firstName(id: string): string {
  return agent(id).name.split(' ')[0];
}
