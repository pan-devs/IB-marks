import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GraduationCap, Calculator, AlertTriangle, CheckCircle2, Info, ChevronDown, Copy, ExternalLink, BookOpen, SlidersHorizontal, Plus, Trash2, Trophy, Scale } from 'lucide-react';
import { calculate, formatNum, formatEuro, normalizeSubject } from './domain/calc';
import { DEFAULT_PARAMS, SUBJECT_CATALOG, WEIGHT_OPTIONS, defaultInputs, emptyPauSubject, emptyPceSubject } from './domain/constants';
import type { Inputs, Params, YesNo } from './domain/types';

const fade = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.28 } };

function num(v: string): number | '' { if (v === '' || v === '-' || v === '.' || v === ',') return ''; const n = Number(v.replace(',', '.')); return Number.isFinite(n) ? n : ''; }
function cls(...a: (string | false | undefined | null)[]) { return a.filter(Boolean).join(' '); }

const inputCls = "input-glass";
const labelCls = "block text-sm font-medium text-[var(--ink)] mb-1";
const helpCls = "text-xs text-[var(--muted)] mt-1";
const cardCls = "rounded-2xl glass";

function Section({ id, icon, title, subtitle, children, defaultOpen=true }: { id?: string; icon: React.ReactNode; title: string; subtitle?: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section id={id} className={cardCls + " overflow-hidden transition-shadow duration-200 " + (open ? "shadow-[0_10px_30px_rgba(30,60,50,0.10),inset_0_1px_0_rgba(255,255,255,0.95)]" : "")}>
      <button type="button" onClick={() => setOpen(o=>!o)} className="w-full flex items-start gap-3 p-4 sm:p-5 text-left hover:bg-white/25 transition-all duration-200 active:bg-white/35">
        <div className="mt-0.5 shrink-0 text-[var(--brand)]">{icon}</div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold leading-tight">{title}</h2>
          {subtitle && <p className="text-sm text-[var(--muted)] mt-1">{subtitle}</p>}
        </div>
        <div className={cls("shrink-0 mt-0.5 rounded-full p-1.5 transition-all duration-200", open ? "bg-white/45 rotate-180" : "bg-white/25")}>
          <ChevronDown className="text-[var(--muted)]" size={18} />
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && <motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={{duration:0.26, ease:[0.22,1,0.36,1]}} className="overflow-hidden">
          <div className="px-4 sm:px-5 pb-5 pt-4 border-t border-white/50 bg-[linear-gradient(180deg,rgba(255,255,255,0.28),rgba(255,255,255,0.10))]">{children}</div>
        </motion.div>}
      </AnimatePresence>
    </section>
  );
}

function Field({ label, help, children, className }: { label: string; help?: string; children: React.ReactNode; className?: string }) {
  return <div className={className}><label className={labelCls}>{label}</label>{children}{help && <p className={helpCls}>{help}</p>}</div>;
}
function NumInput({ value, onChange, min, max, step=0.1, placeholder, ariaLabel }: { value: number | ''; onChange: (v:number|'')=>void; min:number; max:number; step?:number; placeholder?:string; ariaLabel: string }) {
  return <input aria-label={ariaLabel} className={inputCls} inputMode="decimal" type="number" min={min} max={max} step={step} value={value} placeholder={placeholder} onChange={e=>onChange(num(e.target.value))} />;
}
function GlassSegmented<T extends string|number>({ value, onChange, options, ariaLabel, size='md' }: { value: T; onChange:(v:T)=>void; options: {value:T; label:string}[]; ariaLabel:string; size?:'sm'|'md' }) {
  return (
    <div aria-label={ariaLabel} role="radiogroup" className={cls("glass-segmented", size==='sm' && "glass-segmented-sm")}>
      {options.map((opt) => {
        const active = String(value) === String(opt.value);
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cls("glass-segmented-btn", active && "is-active")}
          >
            {active && <motion.span layoutId={`seg-${ariaLabel}`} className="glass-segmented-pill" transition={{ type: 'spring', stiffness: 500, damping: 38, mass: 0.7 }} />}
            <span className="relative z-[1]">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Toggle({ value, onChange, label }: { value: YesNo; onChange: (v:YesNo)=>void; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm text-[var(--ink)] pr-2">{label}</span>
      <GlassSegmented
        ariaLabel={label}
        value={value}
        onChange={(v)=>onChange(v as YesNo)}
        options={[{value:'Sí', label:'Sí'}, {value:'No', label:'No'}]}
      />
    </div>
  );
}

function Select<T extends string|number>({ value, onChange, options, ariaLabel }: { value: T; onChange:(v:T)=>void; options: {value:T; label:string}[]; ariaLabel:string }) {
  return <GlassSegmented ariaLabel={ariaLabel} value={value} onChange={onChange} options={options} size={options.length > 2 ? 'sm' : 'md'} />;
}

export default function App() {
  const [inputs, setInputs] = useState<Inputs>(()=>defaultInputs());
  const [params, setParams] = useState<Params>(()=>structuredClone(DEFAULT_PARAMS));
  const [showParams, setShowParams] = useState(false);
  const [copied, setCopied] = useState(false);

  const r = useMemo(() => calculate(inputs, params), [inputs, params]);

  const set = <K extends keyof Inputs>(key: K, val: Inputs[K]) => setInputs(p => ({...p, [key]: val}));
  const setFee = (key: keyof Params['fees'], val: string) => {
    const n = val.trim() === '' ? null : Number(val.replace(',', '.'));
    setParams(p => ({...p, fees: { ...p.fees, [key]: (n===null || !Number.isFinite(n)) ? null : n }}));
  };

  const updatePau = (id:string, patch: Partial<Inputs['pauSubjects'][number]>) => setInputs(p=>({...p, pauSubjects: p.pauSubjects.map(s=>s.id===id?{...s,...patch}:s)}));
  const updateIb = (id:string, patch: Partial<Inputs['ibSubjects'][number]>) => setInputs(p=>({...p, ibSubjects: p.ibSubjects.map(s=>s.id===id?{...s,...patch}:s)}));
  const updatePce = (id:string, patch: Partial<Inputs['pceSubjects'][number]>) => setInputs(p=>({...p, pceSubjects: p.pceSubjects.map(s=>s.id===id?{...s,...patch}:s)}));

  const copySummary = async () => {
    const lines: string[] = [];
    lines.push('CALCULADORA IB vs PAU/EBAU — Resumen (orientativo, 2026/2027)');
    lines.push('');
    for (const o of r.options) {
      lines.push(`${o.name}`);
      lines.push(`  Disponible: ${o.available ? 'Sí' : 'No'}${o.reason ? ` (${o.reason})` : ''}`);
      lines.push(`  Nota acceso: ${formatNum(o.accessGrade)} | Extras: ${formatNum(o.extraPoints)} | Admisión: ${formatNum(o.admissionGrade)} / 14`);
      lines.push(`  Coste real estimado: ${formatEuro(o.costReal)}${o.costRealIncomplete ? ' (INCOMPLETO: faltan tasas)' : ''}`);
      lines.push(`  Coste solo ganadoras (ref.): ${formatEuro(o.costWinnersRef)}${o.costWinnersIncomplete ? ' (INCOMPLETO)' : ''}`);
    }
    lines.push('');
    if (r.bestGrade !== null) {
      lines.push(r.isTie ? `EMPATE: ${r.bestOptionIds.map(id=>'Opción '+id).join(' + ')} con ${formatNum(r.bestGrade)} / 14.` : `MEJOR OPCIÓN: Opción ${r.bestOptionIds[0]} con ${formatNum(r.bestGrade)} / 14.`);
    } else {
      lines.push('No hay ninguna opción disponible con los datos actuales.');
    }
    if (r.feesIncomplete) lines.push('AVISO: Faltan tasas por confirmar; el coste es orientativo e incompleto.');
    lines.push('Aviso: herramienta orientativa. Contrasta con UNEDasiss, tu CCAA y tu universidad.');
    const text = lines.join('\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(()=>setCopied(false), 1800); }
    catch { const ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); setCopied(true); setTimeout(()=>setCopied(false), 1800); }
  };

  const clearAll = () => {
    setInputs({
      hasIbDiploma: 'Sí', hasSpanishBachPau: 'No',
      uniAcceptsIbRecognition: 'Sí', uniAcceptsPce: 'Sí', uniAcceptsPauAdmission: 'Sí',
      bach1: '', bach2: '', nmbManual: '', pauObligatoria: '',
      pauSubjects: [emptyPauSubject()],
      ibSubjects: defaultInputs().ibSubjects.map(s=>({ ...s, name:'', grade:'', requestRecognition:false, weight:0 })),
      corePoints: '',
      pceSubjects: [emptyPceSubject()],
    });
  };

  const best = r.bestOptionIds;

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      {/* Top banner */}
      <div className="max-w-7xl mx-auto px-4 pt-3">
        <div className="glass-soft rounded-2xl px-4 py-2.5 text-sm flex gap-2 items-start text-[#6a4308] border border-amber-200/50 bg-[linear-gradient(135deg,rgba(255,248,225,0.78),rgba(255,255,255,0.45))]">
          <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
          <p><strong>Datos vigentes para el curso 2026/2027 (admisión 2027/2028, orientativo).</strong> Normativa base: RD 534/2024 y Orden EFD/550/2025. Si cambian normativas, tablas de conversión o tasas, abre un issue/PR en el repositorio de GitHub.</p>
        </div>
      </div>

      <header className="border-b border-white/50 bg-transparent">
        <div className="max-w-7xl mx-auto px-4 py-8 sm:py-10">
          <div className="flex items-start gap-4">
            <div className="hidden sm:flex h-14 w-14 rounded-2xl overflow-hidden shadow-sm shrink-0 border border-white/70 bg-white/60">
              <img src="./cas-logo-256.png" alt="Logo CAS" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-wide text-[var(--brand)] uppercase">España · UNEDasiss · PAU/EBAU · PCE</p>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mt-1 leading-[1.1]">Calcula tu mejor nota<br className="hidden sm:block" /> <span className="text-[var(--brand)]">IB vs. PAU</span></h1>
                  <p className="mt-3 text-base sm:text-lg text-[var(--muted)] max-w-3xl">Compara tu <strong className="text-[var(--ink)]">nota de admisión sobre 14</strong> y quédate con la vía que más te convenga: solo PAU, solo IB, o IB + las 2 mejores materias extra de la fase de admisión (PAU voluntaria, PCE o reconocidas). Orientativa y <strong className="text-[var(--ink)]">100% en tu navegador</strong>.</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button type="button" onClick={()=>setInputs(defaultInputs())} className="btn-primary">
                      <Calculator size={16}/>Cargar ejemplo
                    </button>
                    <button type="button" onClick={clearAll} className="btn-glass">
                      Limpiar notas
                    </button>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    <span className="pill-glass text-[var(--muted)]"><CheckCircle2 size={13} className="text-[var(--ok)]"/>Cálculo local</span>
                    <span className="pill-glass text-[var(--muted)]"><Scale size={13} className="text-[var(--brand)]"/>Sin mezclar vías</span>
                    <span className="pill-glass text-[var(--muted)]"><Info size={13} className="text-[var(--brand-2)]"/>Orientativa, no oficial</span>
                  </div>
                </div>
                <div className="lg:pt-8 shrink-0">
                  <button type="button" onClick={() => document.getElementById('como-funciona')?.scrollIntoView({behavior:'smooth', block:'start'})} className="btn-glass">
                    <BookOpen size={16}/>¿Cómo funciona?
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sticky live score bar */}
      <div className="sticky top-2 z-30 max-w-7xl mx-auto px-4 mt-4 mb-2">
        <div className="glass-sticky rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="glass-sticky-blur" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-[var(--muted)] font-semibold">Tu mejor nota (en vivo)</p>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl sm:text-3xl font-bold text-[var(--ink)] tabular-nums">{r.bestGrade !== null ? formatNum(r.bestGrade) : '—'}</span>
              <span className="text-sm text-[var(--muted)]">/ 14</span>
              {r.bestGrade !== null && (
                <span className="text-xs sm:text-sm font-medium text-[var(--brand)] truncate">
                  {r.isTie ? `Empate: ${r.bestOptionIds.map(id=>'Opción '+id).join(' + ')}` : (r.options.find(o=>o.id===r.bestOptionIds[0])?.name.replace('Opción ','Op. ') ?? '')}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={copySummary} className="hidden sm:inline-flex btn-primary !py-2 !px-3 !text-sm">
              <Copy size={15}/>{copied ? 'Copiado' : 'Copiar'}
            </button>
            <button type="button" onClick={() => { const el = Array.from(document.querySelectorAll('[data-result-panel]')).find(n => (n as HTMLElement).offsetParent !== null) as HTMLElement | undefined; el?.scrollIntoView({behavior:'smooth', block:'start'}); }} className="btn-glass !py-2 !px-3 !text-sm">
              Ver detalle
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
          {/* LEFT: form */}
          <div className="space-y-5 min-w-0">

            <Section icon={<BookOpen size={20}/>} title="1. Tus vías y qué admite tu universidad" subtitle="Marca lo que tienes y lo que acepta la universidad de destino (esto cambia el cálculo).">
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1 mt-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)] mb-2">Vías que tienes</p>
                  <Toggle label="Tengo el Diploma IB" value={inputs.hasIbDiploma} onChange={v=>set('hasIbDiploma',v)} />
                  <Toggle label="Tengo Bachillerato español + PAU (fase obligatoria)" value={inputs.hasSpanishBachPau} onChange={v=>set('hasSpanishBachPau',v)} />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)] mb-2 mt-3 sm:mt-0">Si accedes por IB, la uni admite…</p>
                  <Toggle label="Materias reconocidas por UNEDasiss" value={inputs.uniAcceptsIbRecognition} onChange={v=>set('uniAcceptsIbRecognition',v)} />
                  <Toggle label="PCE (Pruebas de Competencias Específicas)" value={inputs.uniAcceptsPce} onChange={v=>set('uniAcceptsPce',v)} />
                  <Toggle label="Materias de la fase de admisión de la PAU" value={inputs.uniAcceptsPauAdmission} onChange={v=>set('uniAcceptsPauAdmission',v)} />
                </div>
              </div>
              <p className="help mt-3 text-xs text-[var(--muted)] glass-soft rounded-xl p-3"><Info size={14} className="inline mr-1 -mt-0.5"/>Confírmalo en la universidad/CCAA de destino. Ej.: las públicas de Madrid suelen admitir las 3 fuentes en acceso IB. <strong>La vía PAU no admite PCE ni asignaturas reconocidas del IB.</strong></p>
            </Section>

            <Section icon={<Calculator size={20}/>} title="2. Bachillerato español y PAU/EBAU" subtitle="Nota media de bachillerato (NMB), fase obligatoria y materias de admisión (voluntarias).">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                <Field label="Nota 1º Bachillerato (0–10)"><NumInput ariaLabel="Nota 1º Bachillerato" value={inputs.bach1} onChange={v=>set('bach1',v)} min={0} max={10} step={0.01} placeholder="Ej. 9,3" /></Field>
                <Field label="Nota 2º Bachillerato (0–10)"><NumInput ariaLabel="Nota 2º Bachillerato" value={inputs.bach2} onChange={v=>set('bach2',v)} min={0} max={10} step={0.01} placeholder="Ej. 8,6" /></Field>
                <Field label="NMB oficial (opcional)" help="Si la rellenas, sustituye la media de 1º y 2º."><NumInput ariaLabel="Nota media bachillerato oficial" value={inputs.nmbManual} onChange={v=>set('nmbManual',v)} min={0} max={10} step={0.01} placeholder="Vacío = auto" /></Field>
                <Field label="Fase obligatoria PAU (0–10)" help="Mínimo habitual: 4,00."><NumInput ariaLabel="Nota fase obligatoria PAU" value={inputs.pauObligatoria} onChange={v=>set('pauObligatoria',v)} min={0} max={10} step={0.01} placeholder="Ej. 8,5" /></Field>
              </div>
              <div className="mt-4 p-3 rounded-xl glass-soft text-sm flex flex-wrap gap-x-4 gap-y-1">
                <span><span className="text-[var(--muted)]">NMB usada:</span> <strong>{formatNum(r.nmbUsed,2)}</strong></span>
                <span><span className="text-[var(--muted)]">Acceso PAU (0,6·NMB + 0,4·PAU):</span> <strong>{formatNum(r.pauAccessGrade)}</strong></span>
                {r.pauAccessMessage && <span className={r.pauAccessOk ? "text-[var(--ok)]" : "text-[var(--danger)]"}>{r.pauAccessMessage}</span>}
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-semibold text-base">Materias de la fase de admisión (PAU)</h3>
                  <button type="button" className="btn-glass !py-1.5 !px-3 !text-sm !gap-1" onClick={()=>setInputs(p=>({...p, pauSubjects:[...p.pauSubjects, emptyPauSubject()]}))}><Plus size={16}/>Añadir</button>
                </div>
                <p className="text-xs text-[var(--muted)] mb-3">Máx. 2 cuentan (las 2 mejores que ponderen). Si marcas “Troncal/modalidad de la fase obligatoria”, cuenta en Opción 1 pero se <strong>excluye de la Opción 3</strong> (y no genera tasa extra de admisión).</p>
                <div className="space-y-3">
                  {inputs.pauSubjects.map((s, idx) => (
                    <div key={s.id} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3 items-start p-3 rounded-xl bg-white/35 border border-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                      <div className="sm:col-span-2 xl:col-span-3 min-w-0">
                        <label className={labelCls}>Materia</label>
                        <input list="subject-catalog" className={inputCls} value={s.name} placeholder="Ej. Química" onChange={e=>updatePau(s.id,{name:e.target.value})} />
                      </div>
                      <div className="sm:col-span-1 xl:col-span-2 min-w-0">
                        <label className={labelCls}>Nota (0–10)</label>
                        <NumInput ariaLabel={`Nota PAU ${idx+1}`} value={s.grade} onChange={v=>updatePau(s.id,{grade:v})} min={0} max={10} step={0.1} />
                      </div>
                      <div className="sm:col-span-1 xl:col-span-3 min-w-0">
                        <label className={labelCls}>Ponderación</label>
                        <div className="pt-0.5">
                          <GlassSegmented ariaLabel={`Ponderación PAU ${idx+1}`} value={s.weight} onChange={v=>updatePau(s.id,{weight:Number(v)})} options={WEIGHT_OPTIONS.map(w=>({value:w,label:w.toLocaleString('es-ES')}))} />
                        </div>
                      </div>
                      <div className="sm:col-span-1 xl:col-span-3 min-w-0">
                        <label className={labelCls}>¿Troncal de la obligatoria?</label>
                        <div className="pt-0.5">
                          <GlassSegmented ariaLabel={`Troncal obligatoria ${idx+1}`} value={s.isObligatoryModality ? 'Sí':'No'} onChange={v=>updatePau(s.id,{isObligatoryModality:v==='Sí'})} options={[{value:'No',label:'No'},{value:'Sí',label:'Sí'}]} />
                        </div>
                        <p className="text-xs text-[var(--muted)] mt-2 leading-snug">{s.isObligatoryModality ? 'Cuenta en Opción 1, excluida de Opción 3.' : 'Admisión (puede contar en O3).'}</p>
                      </div>
                      <div className="sm:col-span-1 xl:col-span-1 flex xl:justify-end xl:pt-7 items-end">
                        <button type="button" aria-label="Eliminar materia PAU" className="icon-btn" onClick={()=>setInputs(p=>({...p, pauSubjects:p.pauSubjects.filter(x=>x.id!==s.id)}))}><Trash2 size={18}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Section>

            <Section icon={<GraduationCap size={20}/>} title="3. Diploma IB (6 materias + TOK/EE)" subtitle="Notas IB 1–7. La nota de acceso IB es la media de las 6 convertidas a 5–10 (TOK/EE no suma en acceso).">
              {/* Mobile cards */}
              <div className="mt-4 space-y-3 md:hidden">
                {inputs.ibSubjects.map((s, idx) => (
                  <div key={s.id} className="p-3 rounded-xl bg-white/35 border border-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                    <p className="text-xs font-semibold text-[var(--muted)] mb-2">Materia IB {idx+1}</p>
                    <div className="grid grid-cols-1 gap-2">
                      <div>
                        <label className={labelCls}>Materia</label>
                        <input list="subject-catalog" className={inputCls} value={s.name} placeholder={`Materia ${idx+1}`} onChange={e=>updateIb(s.id,{name:e.target.value})} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={labelCls}>Nivel</label>
                          <GlassSegmented ariaLabel={`Nivel IB ${idx+1} móvil`} value={s.level} onChange={v=>updateIb(s.id,{level:v as any})} options={[{value:'HL',label:'HL'},{value:'SL',label:'SL'}]} />
                        </div>
                        <div>
                          <label className={labelCls}>Nota (1–7)</label>
                          <NumInput ariaLabel={`Nota IB ${idx+1}`} value={s.grade} onChange={v=>updateIb(s.id,{grade:v})} min={1} max={7} step={1} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={labelCls}>¿Reconocida UNED?</label>
                          <GlassSegmented ariaLabel={`Reconocida ${idx+1} móvil`} value={s.requestRecognition ? 'Sí':'No'} onChange={v=>updateIb(s.id,{requestRecognition:v==='Sí'})} options={[{value:'Sí',label:'Sí'},{value:'No',label:'No'}]} />
                        </div>
                        <div>
                          <label className={labelCls}>Ponderación</label>
                          <GlassSegmented ariaLabel={`Ponderación IB ${idx+1} móvil`} value={s.weight} onChange={v=>updateIb(s.id,{weight:Number(v)})} options={WEIGHT_OPTIONS.map(w=>({value:w,label:w.toLocaleString('es-ES')}))} />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {/* Desktop table */}
              <div className="mt-4 overflow-x-auto -mx-1 px-1 hidden md:block">
                <table className="w-full min-w-[700px] text-sm border-separate border-spacing-y-2">
                  <thead>
                    <tr className="text-left text-[var(--muted)]">
                      <th className="font-medium px-2">Materia (catálogo)</th>
                      <th className="font-medium px-2 w-24">Nivel</th>
                      <th className="font-medium px-2 w-28">Nota (1–7)</th>
                      <th className="font-medium px-2 w-36">¿Reconocida UNED?</th>
                      <th className="font-medium px-2 w-32">Ponderación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inputs.ibSubjects.map((s, idx) => (
                      <tr key={s.id} className="bg-[#fbfdfc]">
                        <td className="px-2 py-1.5"><input list="subject-catalog" className={inputCls} value={s.name} placeholder={`Materia ${idx+1}`} onChange={e=>updateIb(s.id,{name:e.target.value})} /></td>
                        <td className="px-2 py-1.5"><GlassSegmented ariaLabel={`Nivel IB ${idx+1}`} value={s.level} onChange={v=>updateIb(s.id,{level:v as any})} options={[{value:'HL',label:'HL'},{value:'SL',label:'SL'}]} size="sm" /></td>
                        <td className="px-2 py-1.5"><NumInput ariaLabel={`Nota IB ${idx+1}`} value={s.grade} onChange={v=>updateIb(s.id,{grade:v})} min={1} max={7} step={1} /></td>
                        <td className="px-2 py-1.5"><GlassSegmented ariaLabel={`Reconocida ${idx+1}`} value={s.requestRecognition ? 'Sí':'No'} onChange={v=>updateIb(s.id,{requestRecognition:v==='Sí'})} options={[{value:'Sí',label:'Sí'},{value:'No',label:'No'}]} size="sm" /></td>
                        <td className="px-2 py-1.5"><GlassSegmented ariaLabel={`Ponderación IB ${idx+1}`} value={s.weight} onChange={v=>updateIb(s.id,{weight:Number(v)})} options={WEIGHT_OPTIONS.map(w=>({value:w,label:w.toLocaleString('es-ES')}))} size="sm" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <datalist id="subject-catalog">
                {SUBJECT_CATALOG.map(s => <option key={s} value={s} />)}
              </datalist>
              <div className="grid sm:grid-cols-3 gap-4 mt-4">
                <Field label="Puntos Core (TOK + EE, 0–3)" help="No entran en la nota de acceso, pero sí en el total del Diploma."><NumInput ariaLabel="Puntos core TOK EE" value={inputs.corePoints} onChange={v=>set('corePoints',v)} min={0} max={3} step={1} /></Field>
                <div className="p-3 rounded-xl glass-soft">
                  <p className="text-xs text-[var(--muted)]">Total IB (informativo, /45)</p>
                  <p className="text-xl font-semibold mt-1">{r.ibTotalPoints ?? '—'}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">{`Distribución: ${inputs.ibSubjects.filter(s=>s.level==='HL').length} HL + ${inputs.ibSubjects.filter(s=>s.level==='SL').length} SL`}</p>
                </div>
                <div className="p-3 rounded-xl glass-soft">
                  <p className="text-xs text-[var(--muted)]">Nota de acceso IB (calculada)</p>
                  <p className="text-xl font-semibold mt-1">{formatNum(r.ibAccessGrade)}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">= 3 + media de las 6 (redondeo 3 dec.)</p>
                </div>
              </div>
              <div className={cls("mt-4 p-3 rounded-xl border text-sm", r.ibDiplomaValid ? "bg-[#f2fbf7] border-[#cfe8da] text-[#145a3a]" : "bg-[#fffaf2] border-[#f2dfbf] text-[#7a4b00]")}>
                <p className="font-medium mb-1">{r.ibDiplomaValid ? 'Diploma IB: válido para el cálculo' : 'Diploma IB: no válido / incompleto para el cálculo'}</p>
                <ul className="list-disc pl-5 space-y-0.5">
                  {r.ibDiplomaAlerts.map((a,i)=><li key={i}>{a}</li>)}
                </ul>
              </div>
            </Section>

            <Section icon={<Scale size={20}/>} title="4. PCE (Pruebas de Competencias Específicas)" subtitle="Solo cuentan en la Opción 3 y solo si tu universidad admite PCE. Máx. 2 cuentan (las 2 mejores).">
              <div className="flex items-center justify-between gap-2 mt-4 mb-2">
                <p className="text-xs text-[var(--muted)]">Añade las PCE que has hecho o vas a hacer (máx. 6 por convocatoria UNEDasiss).</p>
                <button type="button" className="btn-glass !py-1.5 !px-3 !text-sm !gap-1" onClick={()=>setInputs(p=> p.pceSubjects.length>=6 ? p : ({...p, pceSubjects:[...p.pceSubjects, emptyPceSubject()]}))}><Plus size={16}/>Añadir</button>
              </div>
              <div className="space-y-3">
                {inputs.pceSubjects.map((s, idx) => (
                  <div key={s.id} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3 items-start p-3 rounded-xl bg-white/35 border border-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                    <div className="sm:col-span-2 xl:col-span-5 min-w-0">
                      <label className={labelCls}>Materia PCE</label>
                      <input list="subject-catalog" className={inputCls} value={s.name} placeholder="Ej. Física" onChange={e=>updatePce(s.id,{name:e.target.value})} />
                    </div>
                    <div className="sm:col-span-1 xl:col-span-2 min-w-0">
                      <label className={labelCls}>Nota (0–10)</label>
                      <NumInput ariaLabel={`Nota PCE ${idx+1}`} value={s.grade} onChange={v=>updatePce(s.id,{grade:v})} min={0} max={10} step={0.1} />
                    </div>
                    <div className="sm:col-span-1 xl:col-span-4 min-w-0">
                      <label className={labelCls}>Ponderación</label>
                      <div className="pt-0.5">
                        <GlassSegmented ariaLabel={`Ponderación PCE ${idx+1}`} value={s.weight} onChange={v=>updatePce(s.id,{weight:Number(v)})} options={WEIGHT_OPTIONS.map(w=>({value:w,label:w.toLocaleString('es-ES')}))} />
                      </div>
                    </div>
                    <div className="sm:col-span-2 xl:col-span-1 flex xl:justify-end xl:pt-7 items-end">
                      <button type="button" aria-label="Eliminar PCE" className="icon-btn" onClick={()=>setInputs(p=>({...p, pceSubjects:p.pceSubjects.filter(x=>x.id!==s.id)}))}><Trash2 size={18}/></button>
                    </div>
                  </div>
                ))}
                {inputs.pceSubjects.length === 0 && <p className="text-sm text-[var(--muted)] p-3 border border-dashed border-[var(--line)] rounded-xl">No has añadido PCE. Pulsa “Añadir” si vas a examinarte.</p>}
              </div>
            </Section>

            <Section icon={<SlidersHorizontal size={20}/>} title="5. Parámetros y tasas (avanzado, editable)" subtitle="Precios orientativos. Los importes UNEDasiss/CCAA pueden cambiar: confirma antes de pagar." defaultOpen={false}>
              <div className="mt-4 grid sm:grid-cols-2 gap-4">
                <Field label="Acreditación UNEDasiss (€)" help="PENDIENTE de confirmar (web UNEDasiss). Déjalo vacío si no lo sabes.">
                  <input className={inputCls} inputMode="decimal" value={params.fees.unedassisAccreditation ?? ''} onChange={e=>setFee('unedassisAccreditation', e.target.value)} placeholder="Pendiente" />
                </Field>
                <Field label="Reconocimiento por asignatura UNEDasiss (€)" help="PENDIENTE de confirmar.">
                  <input className={inputCls} inputMode="decimal" value={params.fees.unedassisRecognitionPerSubject ?? ''} onChange={e=>setFee('unedassisRecognitionPerSubject', e.target.value)} placeholder="Pendiente" />
                </Field>
                <Field label="PCE por examen UNEDasiss (€)" help="PENDIENTE de confirmar.">
                  <input className={inputCls} inputMode="decimal" value={params.fees.unedassisPcePerExam ?? ''} onChange={e=>setFee('unedassisPcePerExam', e.target.value)} placeholder="Pendiente" />
                </Field>
                <Field label="Matrícula general PAU/CCAA (€)" help="PENDIENTE (depende de tu comunidad autónoma).">
                  <input className={inputCls} inputMode="decimal" value={params.fees.pauGeneralMatricula ?? ''} onChange={e=>setFee('pauGeneralMatricula', e.target.value)} placeholder="Pendiente" />
                </Field>
                <Field label="PAU admisión por materia/CCAA (€)" help="PENDIENTE (depende de tu comunidad autónoma).">
                  <input className={inputCls} inputMode="decimal" value={params.fees.pauAdmissionPerSubject ?? ''} onChange={e=>setFee('pauAdmissionPerSubject', e.target.value)} placeholder="Pendiente" />
                </Field>
                <Field label="Certificado oficial acreditación (€) — informativo" help="NO se suma al coste (solo si lo pides).">
                  <input className={inputCls} inputMode="decimal" value={params.fees.unedassisOfficialCertificate ?? ''} onChange={e=>setFee('unedassisOfficialCertificate', e.target.value)} placeholder="35,86" />
                </Field>
              </div>
              <p className="text-xs text-[var(--muted)] mt-4">Nota: los costes son orientativos. El “coste real” suma todas las materias solicitadas/presentadas (incluye matrícula PAU si usas fase de admisión PAU en Opción 3). “Solo ganadoras” es una referencia teórica de las 2 que cuentan.</p>
            </Section>

            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={copySummary} className="btn-primary">
                <Copy size={16}/>{copied ? '¡Copiado!' : 'Copiar resumen / checklist'}
              </button>
            </div>

            {/* Mobile result summary (visible on small screens above fold of right column) */}
            <div className="lg:hidden scroll-mt-28" id="resultado" data-result-panel>
              <ResultPanel r={r} best={best} />
            </div>
          </div>

          {/* RIGHT: result + sidebar */}
          <div className="space-y-5 lg:sticky lg:top-4">
            <div className="hidden lg:block scroll-mt-28" data-result-panel>
              <ResultPanel r={r} best={best} />
            </div>

            <aside className={cardCls + " p-5"} aria-labelledby="otros-proyectos">
              <h2 id="otros-proyectos" className="text-lg font-semibold flex items-center gap-2"><BookOpen size={18} className="text-[var(--brand)]"/>Otros proyectos útiles</h2>
              <ul className="mt-3 space-y-3 text-sm">
                <li className="p-3 rounded-xl glass-soft">
                  <a className="font-medium text-[var(--brand-2)] hover:underline inline-flex items-center gap-1" href="https://ibcalculator.com/" target="_blank" rel="noopener noreferrer">IB Grade Calculator and Predictor <ExternalLink size={14}/></a>
                  <p className="text-[var(--muted)] mt-1">Calcula/predice tu nota final del Diploma IB (6 asignaturas + TOK/EE) sobre 45.</p>
                </li>
                <li className="p-3 rounded-xl glass-soft">
                  <a className="font-medium text-[var(--brand-2)] hover:underline inline-flex items-center gap-1" href="https://github.com/pan-devs/pancalc-tools" target="_blank" rel="noopener noreferrer">PanCalc Tools (pan-devs) <ExternalLink size={14}/></a>
                  <p className="text-[var(--muted)] mt-1">Repositorio open-source con utilidades de cálculo de PanDevs.</p>
                </li>
                <li className="p-3 rounded-xl glass-soft">
                  <a className="font-medium text-[var(--brand-2)] hover:underline inline-flex items-center gap-1" href="https://ibpredict.org/" target="_blank" rel="noopener noreferrer">IB Predict <ExternalLink size={14}/></a>
                  <p className="text-[var(--muted)] mt-1">Predictor de notas IB con comparación frente a grade boundaries históricos.</p>
                </li>
              </ul>
            </aside>

            <div className={cardCls + " p-5"}>
              <h2 className="text-base font-semibold">Avisos importantes</h2>
              <ul className="mt-2 text-sm text-[var(--muted)] space-y-2 list-disc pl-5">
                <li><strong className="text-[var(--ink)]">Orientativa, no oficial.</strong> Contrasta con UNEDasiss, el BOE/tu CCAA y la universidad de destino.</li>
                <li><strong className="text-[var(--ink)]">Dos vías no se mezclan.</strong> Puedes pedir plaza por ambas, pero se aplica la mejor; la vía PAU no admite PCE ni reconocidas del IB.</li>
                <li><strong className="text-[var(--ink)]">PCE y reconocimientos (vía IB):</strong> validez habitual 2 cursos académicos (confirma; hay matices en UNEDasiss). La acreditación UNEDasiss: vigencia según normativa vigente (confirmar).</li>
                <li><strong className="text-[var(--ink)]">Ponderaciones 0/0,1/0,2</strong> dependen del grado y la universidad. Solo cuentan materias con nota ≥ 5 y máximo 2.</li>
                <li><strong className="text-[var(--ink)]">Privacidad:</strong> todo se calcula en tu navegador. No se guardan ni envían tus notas.</li>
              </ul>
            </div>
          </div>
        </div>

        <section id="como-funciona" className="mt-10 scroll-mt-28">
          <div className="glass rounded-2xl p-5 sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">Guía rápida</p>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1">¿Cómo funciona esta calculadora?</h2>
            <p className="mt-3 text-[var(--muted)] max-w-3xl">La idea es simple: pones tus notas y la web te enseña, de forma orientativa, <strong className="text-[var(--ink)]">qué vía te daría más nota de admisión</strong> (sobre 14). Todo se calcula en tu navegador: tus notas no se envían a ningún sitio.</p>

            <div className="mt-6 grid md:grid-cols-3 gap-4">
              <div className="glass-soft rounded-2xl p-4">
                <p className="text-sm font-semibold text-[var(--ink)]">1. Tu nota de acceso</p>
                <p className="text-sm text-[var(--muted)] mt-2">Es la base (hasta 10).<br/><span className="text-[var(--ink)]">PAU:</span> combina tu nota media de bachillerato y la fase obligatoria.<br/><span className="text-[var(--ink)]">IB:</span> se convierte tu media del IB a la escala española (fórmula oficial).</p>
              </div>
              <div className="glass-soft rounded-2xl p-4">
                <p className="text-sm font-semibold text-[var(--ink)]">2. Tus puntos extra (hasta +4)</p>
                <p className="text-sm text-[var(--muted)] mt-2">Puedes sumar hasta <strong className="text-[var(--ink)]">2 materias</strong> que te salgan bien. Cada una aporta según lo que pondere el grado: 0, 0,1 o 0,2 por punto (y solo si sacas al menos un 5).</p>
              </div>
              <div className="glass-soft rounded-2xl p-4">
                <p className="text-sm font-semibold text-[var(--ink)]">3. Comparamos 3 caminos</p>
                <p className="text-sm text-[var(--muted)] mt-2"><strong className="text-[var(--ink)]">Opción 1:</strong> solo PAU. <strong className="text-[var(--ink)]">Opción 2:</strong> solo IB. <strong className="text-[var(--ink)]">Opción 3:</strong> IB + tus 2 mejores materias extra de la fase de admisión (voluntaria de PAU, PCE o reconocidas), las que admita tu uni. Te marcamos la mejor.</p>
              </div>
            </div>

            <div className="mt-5 grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl p-4 bg-white/30 border border-white/60">
                <p className="text-sm font-semibold text-[var(--ink)]">Qué debes saber (sin líos)</p>
                <ul className="mt-2 text-sm text-[var(--muted)] space-y-1.5 list-disc pl-5">
                  <li><strong className="text-[var(--ink)]">No se mezclan vías.</strong> PAU e IB son caminos distintos; puedes pedir plaza por ambos, pero la uni aplica la nota de la vía que corresponda.</li>
                  <li><strong className="text-[var(--ink)]">Solo cuentan las 2 mejores.</strong> Aunque tengas más materias, el máximo extra es 4 puntos.</li>
                  <li><strong className="text-[var(--ink)]">La misma materia no cuenta dos veces.</strong> Si aparece por dos sitios, usamos la que más te suma.</li>
                  <li><strong className="text-[var(--ink)]">Depende de tu universidad/grado.</strong> Qué materias admiten y cuánto ponderan (0,1 o 0,2) lo decide cada estudio.</li>
                </ul>
              </div>
              <div className="rounded-2xl p-4 bg-white/30 border border-white/60">
                <p className="text-sm font-semibold text-[var(--ink)]">Sobre el coste y el resultado</p>
                <ul className="mt-2 text-sm text-[var(--muted)] space-y-1.5 list-disc pl-5">
                  <li><strong className="text-[var(--ink)]">Coste orientativo.</strong> Es una estimación. Algunas tasas cambian según comunidad/UNEDasiss y pueden estar “pendientes”.</li>
                  <li><strong className="text-[var(--ink)]">Resultado orientativo.</strong> Te ayuda a comparar, pero la referencia final es siempre la oficial (UNEDasiss / tu CCAA / tu universidad).</li>
                  <li><strong className="text-[var(--ink)]">Privacidad.</strong> Nada se guarda ni se envía: es solo una calculadora en tu navegador.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-10 pt-6 border-t border-[var(--line)] text-sm text-[var(--muted)] space-y-3">
          <p><strong className="text-[var(--ink)]">Fuentes base (a verificar en la convocatoria oficial):</strong> RD 534/2024 y Orden EFD/550/2025 (BOE, conversión notas IB); UNEDasiss (acreditación, PCE, reconocimientos); guías de admisión UCM/CCAA. Fechas/plazos UNEDasiss 2027 consultados en web UNEDasiss (acreditación abre 4 feb, cierra 30 nov; PCE mayo/jun 16 mar–28 abr; exámenes 24–28 mayo; PCE sep 1–22 jul). <strong>Las tasas UNEDasiss/CCAA están pendientes de confirmación</strong> en esta herramienta.</p>
          <p><strong className="text-[var(--ink)]">Transparencia:</strong> proyecto ideado y supervisado por su autor, con asistencia de IA. Cálculos revisados de forma orientativa; no sustituye la información oficial. Licencia prevista: <strong>CC BY-NC 4.0</strong> (atribución, no comercial, sin garantía / “AS IS”).</p>
          <p>© 2026 · Calculadora IB vs PAU/EBAU (orientativa). <a className="text-[var(--brand-2)] hover:underline" href="https://github.com/pan-devs/IB-marks" target="_blank" rel="noopener noreferrer">Código abierto en GitHub (pan-devs/IB-marks)</a>.</p>
        </footer>
      </main>
    </div>
  );
}

function ResultPanel({ r, best }: { r: ReturnType<typeof calculate>; best: (1|2|3)[] }) {
  const bestGrade = r.bestGrade;
  return (
    <motion.div {...fade} className={cardCls + " p-5 border-[color:#cfe3da]"} aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">Resultado</p>
          <h2 className="text-xl font-semibold mt-1">Tu mejor nota de admisión</h2>
        </div>
        <div className="shrink-0 rounded-xl bg-[#eef8f4] text-[var(--brand)] p-2"><Trophy size={20}/></div>
      </div>

      {bestGrade === null ? (
        <p className="mt-4 text-sm text-[var(--muted)]">Completa los datos para ver las opciones disponibles.</p>
      ) : (
        <div className="mt-4 p-4 rounded-xl bg-[#f3fbf7] border border-[#cfe8da]">
          {r.isTie ? (
            <p className="font-semibold text-[#145a3a]">EMPATE ({best.length} vías): {best.map(id=>`Opción ${id}`).join(' + ')} <span className="text-[var(--muted)] font-normal">— compara el coste real.</span></p>
          ) : (
            <p className="font-semibold text-[#145a3a]">Mejor opción: {r.options.find(o=>o.id===best[0])?.name}</p>
          )}
          <p className="text-3xl font-bold mt-1 text-[var(--ink)]">{formatNum(bestGrade)} <span className="text-base font-medium text-[var(--muted)]">/ 14</span></p>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {r.options.map(o => {
          const isBest = best.includes(o.id);
          return (
            <div key={o.id} className={cls("rounded-xl border p-3 transition", isBest ? "border-[#9fd3bf] bg-[#f6fcf9]" : "border-[var(--line)] bg-white", !o.available && "opacity-75")}
                 >
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-sm leading-snug pr-2">{o.name}</p>
                {isBest && bestGrade !== null && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#dff3ea] text-[#145a3a] shrink-0">{r.isTie ? 'EMPATE' : 'MEJOR'}</span>}
                {!o.available && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#f3f4f6] text-[#666] shrink-0">No disponible</span>}
              </div>
              {!o.available && o.reason && <p className="text-xs text-[var(--muted)] mt-1">{o.reason}</p>}
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-[#f8faf9] p-2"><p className="text-[11px] text-[var(--muted)]">Acceso</p><p className="font-semibold text-sm">{formatNum(o.accessGrade)}</p></div>
                <div className="rounded-lg bg-[#f8faf9] p-2"><p className="text-[11px] text-[var(--muted)]">Extras</p><p className="font-semibold text-sm">{formatNum(o.extraPoints)}</p></div>
                <div className="rounded-lg bg-[#f8faf9] p-2"><p className="text-[11px] text-[var(--muted)]">Admisión</p><p className="font-semibold text-sm">{formatNum(o.admissionGrade)}</p></div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                <span>Coste real: <strong className={cls("text-[var(--ink)]", o.costRealIncomplete && "text-[#a35a00]")}>{formatEuro(o.costReal)}</strong>{o.costRealIncomplete && ' *'}</span>
                <span>Solo ganadoras: <strong className="text-[var(--ink)]">{formatEuro(o.costWinnersRef)}</strong>{o.costWinnersIncomplete && ' *'}</span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--muted)]">{o.costRealBreakdown}</p>
              {/* bar */}
              {o.available && o.admissionGrade !== null && (
                <div className="mt-2 h-2 rounded-full bg-[#e9efec] overflow-hidden" aria-hidden="true">
                  <div className="h-full rounded-full bg-[var(--brand)] transition-all" style={{ width: `${Math.max(0, Math.min(100, (o.admissionGrade / 14) * 100))}%` }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {r.feesIncomplete && (
        <div className="mt-4 p-3 rounded-xl bg-[#fff8ed] border border-[#f2ddb8] text-xs text-[#7a4b00] flex gap-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5"/>
          <p><strong>Coste incompleto:</strong> faltan {r.missingFeesCount} tasas por confirmar. Los conceptos pendientes suman 0 € hasta que los rellenes en “Parámetros y tasas”.</p>
        </div>
      )}

      {r.warnings.length > 0 && (
        <div className="mt-3 space-y-2">
          {r.warnings.map((w,i)=>(
            <p key={i} className="text-xs text-[var(--muted)] flex gap-2"><Info size={14} className="shrink-0 mt-0.5 text-[var(--brand-2)]"/><span>{w}</span></p>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 rounded-xl bg-[#f7faf9] border border-[var(--line)]">
        <p className="text-xs font-semibold text-[var(--ink)] mb-1">Checklist rápido (orientativo)</p>
        <ul className="text-xs text-[var(--muted)] space-y-1 list-disc pl-4">
          <li>Confirma ponderaciones del grado en la universidad destino (0,1/0,2).</li>
          {r.options[0].available && <li>Vía PAU: matrícula fase general + (si aplica) tasas de materias de admisión.</li>}
          {(r.options[1].available || r.options[2].available) && <li>Vía IB: solicitud de acreditación UNEDasiss (y reconocimiento de asignaturas si las usas).</li>}
          {r.presentedPceCount > 0 && <li>PCE: inscripción por materia en UNEDasiss (solo si tu uni las admite por vía IB).</li>}
          <li>Revisa plazos oficiales (UNEDasiss/CCAA) antes de pagar.</li>
        </ul>
      </div>
    </motion.div>
  );
}
