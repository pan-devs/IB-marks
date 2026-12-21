import { DEFAULT_PARAMS } from './constants';
import type { CalculationResult, CandidateRow, Inputs, OptionResult, Params } from './types';

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
export function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}
export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
export function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}
export function normalizeSubject(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}
export function displaySubject(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export function ibSubjectToSpanish(cx: number, p: Params): number {
  // (Cx - Cxm)*(CeM - Cem)/(CxM - Cxm) + Cem
  return ((cx - p.ibMinSubject) * (p.esMax - p.esMin)) / (p.ibMaxSubject - p.ibMinSubject) + p.esMin;
}

export function computeNmb(inputs: Inputs): number | null {
  if (isNum(inputs.nmbManual)) return round2(inputs.nmbManual);
  if (isNum(inputs.bach1) && isNum(inputs.bach2)) return round2((inputs.bach1 + inputs.bach2) / 2);
  return null;
}

function feeVal(v: number | null): number { return v ?? 0; }
function feeMissing(v: number | null): boolean { return v === null || v === undefined; }

export function calculate(inputs: Inputs, params: Params = DEFAULT_PARAMS): CalculationResult {
  const p = params;
  const warnings: string[] = [];

  // --- A. IB access ---
  const ibGrades = inputs.ibSubjects.map(s => s.grade);
  const allIbPresent = ibGrades.length === 6 && ibGrades.every(isNum);
  const ibNums = ibGrades.filter(isNum) as number[];
  const core = isNum(inputs.corePoints) ? inputs.corePoints : 0;
  const ibTotalPoints = allIbPresent ? (ibNums.reduce((a, b) => a + b, 0) + core) : null;
  const ibMinGrade = allIbPresent ? Math.min(...ibNums) : null;
  const ibAverage = allIbPresent ? ibNums.reduce((a, b) => a + b, 0) / ibNums.length : null;

  const ibDiplomaValid = inputs.hasIbDiploma === 'Sí' && allIbPresent && (ibMinGrade as number) >= p.ibMinSubject && (ibTotalPoints as number) >= p.ibMinDiplomaPoints;

  const ibDiplomaAlerts: string[] = [];
  if (inputs.hasIbDiploma !== 'Sí') {
    ibDiplomaAlerts.push('Vía IB no seleccionada.');
  } else if (!allIbPresent) {
    ibDiplomaAlerts.push('Faltan notas IB (introduce las 6 materias).');
  } else {
    const grades = ibNums;
    const hl = inputs.ibSubjects.filter(s => s.level === 'HL');
    const sl = inputs.ibSubjects.filter(s => s.level === 'SL');
    const hlSum = hl.reduce((a, s) => a + (isNum(s.grade) ? s.grade : 0), 0);
    const slSum = sl.reduce((a, s) => a + (isNum(s.grade) ? s.grade : 0), 0);
    const count2 = grades.filter(g => g === 2).length;
    const count3 = grades.filter(g => g === 3).length;
    if ((ibMinGrade as number) < 2) ibDiplomaAlerts.push('⚠️ Alerta IB: alguna nota < 2 (condición eliminatoria del Diploma).');
    if ((ibTotalPoints as number) < p.ibMinDiplomaPoints) ibDiplomaAlerts.push(`⚠️ Alerta IB: total < ${p.ibMinDiplomaPoints} puntos (no obtiene el Diploma).`);
    if (count2 > 2) ibDiplomaAlerts.push('⚠️ Alerta IB: más de dos «2» (posible suspenso del Diploma).');
    if (count3 > 3) ibDiplomaAlerts.push('⚠️ Alerta IB: más de tres «3» (posible suspenso del Diploma).');
    if (hl.length === 3 && hlSum < 12) ibDiplomaAlerts.push('⚠️ Alerta IB: suma de las 3 HL < 12 puntos (condición eliminatoria).');
    if (sl.length === 3 && slSum < 9) ibDiplomaAlerts.push('⚠️ Alerta IB: suma de las 3 SL < 9 puntos (condición eliminatoria).');
    if (hl.length === 4 && slSum < 5) ibDiplomaAlerts.push('⚠️ Alerta IB: suma de las 2 SL < 5 puntos (con 4 HL).');
    if (ibDiplomaAlerts.length === 0) ibDiplomaAlerts.push('OK sin alertas automáticas. Verifica también: sin «E» en TOK/EE, CAS completado y máx. dos «2» / tres «3».');
  }

  const ibAccessGrade = ibDiplomaValid && ibAverage !== null
    ? round3(((ibAverage - p.ibMinSubject) * (p.esMax - p.esMin)) / (p.ibMaxSubject - p.ibMinSubject) + p.esMin)
    : null;

  // --- B. PAU access ---
  const nmbUsed = computeNmb(inputs);
  const pauAvailable = inputs.hasSpanishBachPau === 'Sí' && isNum(nmbUsed) && isNum(inputs.pauObligatoria);
  const pauAccessGrade = pauAvailable ? round3(p.pauBachWeight * (nmbUsed as number) + p.pauExamWeight * (inputs.pauObligatoria as number)) : null;
  const pauAccessOk = pauAccessGrade === null ? null : (pauAccessGrade >= p.minAccessGrade && (inputs.pauObligatoria as number) >= p.pauMinObligatoria);
  let pauAccessMessage = '';
  if (pauAccessGrade !== null) {
    if (pauAccessOk) pauAccessMessage = `OK: CAU ≥ ${p.minAccessGrade} y fase obligatoria ≥ ${p.pauMinObligatoria}.`;
    else if ((inputs.pauObligatoria as number) < p.pauMinObligatoria) pauAccessMessage = `No cumple: fase obligatoria < ${p.pauMinObligatoria} (mínimo habitual PAU).`;
    else pauAccessMessage = `No cumple: CAU < ${p.minAccessGrade}.`;
  }

  // --- B2. PAU admission subjects (for option 1) ---
  const pauRows = inputs.pauSubjects.map(s => {
    const name = displaySubject(s.name);
    const grade = isNum(s.grade) ? s.grade : null;
    const weight = s.weight;
    const value = (name && grade !== null && grade >= p.minGradeToWeight) ? round3(grade * weight) : 0;
    return { name, grade, weight, isOblig: s.isObligatoryModality, value };
  });
  // rank (1 = best) with stable tie by original order
  const pauRanked = pauRows.map((r, i) => ({ ...r, idx: i }));
  const pauSorted = [...pauRanked].sort((a, b) => b.value - a.value || a.idx - b.idx);
  const pauTop2Idx = new Set(pauSorted.filter(r => r.value > 0).slice(0, 2).map(r => r.idx));
  const pauAdmissionSum = round3(pauRows.reduce((acc, r, i) => acc + (pauTop2Idx.has(i) ? r.value : 0), 0));
  const pauAdmissionWinnerNonObligatoryCount = pauRows.filter((r, i) => pauTop2Idx.has(i) && !r.isOblig).length;
  const pauAdmissionNonObligatoryCount = inputs.pauSubjects.filter(s => displaySubject(s.name) && !s.isObligatoryModality).length;

  // --- C. Candidates for Option 3 (IB path extras) ---
  const candidates: CandidateRow[] = [];
  // recognized (6)
  for (const s of inputs.ibSubjects) {
    const subject = (s.requestRecognition && displaySubject(s.name)) ? displaySubject(s.name) : '';
    const grade = (subject && isNum(s.grade)) ? round3(ibSubjectToSpanish(s.grade, p)) : null;
    const weight = s.weight;
    const sourceAdmitted = inputs.uniAcceptsIbRecognition === 'Sí';
    const rawValue = (subject && grade !== null && sourceAdmitted && grade >= p.minGradeToWeight) ? round3(grade * weight) : 0;
    candidates.push({ source: 'Reconocida (IB)', subject, grade, weight, sourceAdmitted, rawValue, valueAfterDedupe: 0, rank: 0, countsAsTop2: false });
  }
  // PCE (6)
  for (const s of inputs.pceSubjects) {
    const subject = displaySubject(s.name);
    const grade = isNum(s.grade) ? s.grade : null;
    const weight = s.weight;
    const sourceAdmitted = inputs.uniAcceptsPce === 'Sí';
    const rawValue = (subject && grade !== null && sourceAdmitted && grade >= p.minGradeToWeight) ? round3(grade * weight) : 0;
    candidates.push({ source: 'PCE', subject, grade, weight, sourceAdmitted, rawValue, valueAfterDedupe: 0, rank: 0, countsAsTop2: false });
  }
  // PAU admission (4) for IB route
  for (const s of inputs.pauSubjects) {
    const subject = displaySubject(s.name);
    const grade = isNum(s.grade) ? s.grade : null;
    const weight = s.weight;
    const sourceAdmitted = s.isObligatoryModality ? false : (inputs.uniAcceptsPauAdmission === 'Sí');
    const rawValue = (subject && grade !== null && sourceAdmitted && grade >= p.minGradeToWeight) ? round3(grade * weight) : 0;
    candidates.push({ source: 'PAU fase admisión', subject, grade, weight, sourceAdmitted, rawValue, valueAfterDedupe: 0, rank: 0, countsAsTop2: false });
  }

  // dedupe: same normalized subject => keep highest rawValue; tie keeps first
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (c.rawValue === 0 || !c.subject) { c.valueAfterDedupe = 0; continue; }
    const norm = normalizeSubject(c.subject);
    let dominated = false;
    for (let j = 0; j < candidates.length; j++) {
      if (i === j) continue;
      const o = candidates[j];
      if (!o.subject) continue;
      if (normalizeSubject(o.subject) !== norm) continue;
      if (o.rawValue > c.rawValue) { dominated = true; break; }
      if (o.rawValue === c.rawValue && j < i) { dominated = true; break; } // earlier equal wins
    }
    c.valueAfterDedupe = dominated ? 0 : c.rawValue;
  }

  // rank candidates by valueAfterDedupe desc, stable
  const candIdx = candidates.map((c, i) => ({ i, v: c.valueAfterDedupe }));
  candIdx.sort((a, b) => b.v - a.v || a.i - b.i);
  const top2Cand = new Set(candIdx.filter(x => x.v > 0).slice(0, 2).map(x => x.i));
  // assign ranks (1-based for positives)
  const sortedForRank = [...candIdx].sort((a, b) => b.v - a.v || a.i - b.i);
  sortedForRank.forEach((item, pos) => {
    candidates[item.i].rank = item.v > 0 ? pos + 1 : 0;
    candidates[item.i].countsAsTop2 = top2Cand.has(item.i);
  });

  const ibExtraSum = round3(candidates.reduce((a, c) => a + (c.countsAsTop2 ? c.valueAfterDedupe : 0), 0));
  const winnerRecognizedCount = candidates.filter(c => c.countsAsTop2 && c.source === 'Reconocida (IB)').length;
  const winnerPceCount = candidates.filter(c => c.countsAsTop2 && c.source === 'PCE').length;
  const winnerPauAdmissionCount = candidates.filter(c => c.countsAsTop2 && c.source === 'PAU fase admisión').length;
  const presentedRecognizedCount = inputs.uniAcceptsIbRecognition === 'Sí'
    ? inputs.ibSubjects.filter(s => displaySubject(s.name) && s.requestRecognition).length : 0;
  const presentedPceCount = inputs.uniAcceptsPce === 'Sí'
    ? inputs.pceSubjects.filter(s => displaySubject(s.name)).length : 0;
  const presentedPauAdmissionNonObligCount = inputs.uniAcceptsPauAdmission === 'Sí' ? pauAdmissionNonObligatoryCount : 0;

  // --- D. Options ---
  const fee = p.fees;
  const missingFees: string[] = [];
  if (feeMissing(fee.unedassisAccreditation)) missingFees.push('Acreditación UNEDasiss');
  if (feeMissing(fee.unedassisRecognitionPerSubject)) missingFees.push('Reconocimiento por asignatura');
  if (feeMissing(fee.unedassisPcePerExam)) missingFees.push('PCE por examen');
  if (feeMissing(fee.pauGeneralMatricula)) missingFees.push('Matrícula PAU (CCAA)');
  if (feeMissing(fee.pauAdmissionPerSubject)) missingFees.push('PAU admisión por materia (CCAA)');
  const feesIncomplete = missingFees.length > 0;

  // Option 1
  const opt1Available = pauAvailable && pauAccessOk === true;
  const opt1Access = opt1Available ? pauAccessGrade : null;
  const opt1Extras = opt1Available ? pauAdmissionSum : null;
  const opt1Adm = (opt1Access !== null && opt1Extras !== null) ? round3(Math.min(p.admissionMax, opt1Access + opt1Extras)) : null;
  const opt1CostReal = opt1Available ? (feeVal(fee.pauGeneralMatricula) + pauAdmissionNonObligatoryCount * feeVal(fee.pauAdmissionPerSubject)) : null;
  const opt1CostWin = opt1Available ? (feeVal(fee.pauGeneralMatricula) + pauAdmissionWinnerNonObligatoryCount * feeVal(fee.pauAdmissionPerSubject)) : null;
  const opt1CostIncomplete = opt1Available && (feeMissing(fee.pauGeneralMatricula) || (pauAdmissionNonObligatoryCount > 0 && feeMissing(fee.pauAdmissionPerSubject)));
  const opt1CostWinIncomplete = opt1Available && (feeMissing(fee.pauGeneralMatricula) || (pauAdmissionWinnerNonObligatoryCount > 0 && feeMissing(fee.pauAdmissionPerSubject)));

  const option1: OptionResult = {
    id: 1, name: 'Opción 1: solo PAU (Bachillerato español)',
    available: opt1Available,
    reason: !pauAvailable ? 'Faltan datos de PAU/NMB.' : (pauAccessOk === false ? pauAccessMessage : undefined),
    accessGrade: opt1Access, extraPoints: opt1Extras, admissionGrade: opt1Adm,
    costReal: opt1CostReal, costWinnersRef: opt1CostWin,
    costRealIncomplete: !!opt1CostIncomplete, costWinnersIncomplete: !!opt1CostWinIncomplete,
    costRealBreakdown: 'Matrícula PAU + todas las materias de admisión no obligatorias presentadas.'
  };

  // Option 2
  const opt2Available = ibDiplomaValid;
  const opt2Access = opt2Available ? ibAccessGrade : null;
  const opt2Extras = opt2Available ? 0 : null;
  const opt2Adm = (opt2Access !== null && opt2Extras !== null) ? round3(Math.min(p.admissionMax, opt2Access + opt2Extras)) : null;
  const opt2CostReal = opt2Available ? feeVal(fee.unedassisAccreditation) : null;
  const opt2CostIncomplete = opt2Available && feeMissing(fee.unedassisAccreditation);
  const option2: OptionResult = {
    id: 2, name: 'Opción 2: solo IB (nota de acceso, sin subir)',
    available: opt2Available,
    reason: !opt2Available ? (inputs.hasIbDiploma !== 'Sí' ? 'Vía IB no seleccionada.' : 'Diploma IB no válido o incompleto.') : undefined,
    accessGrade: opt2Access, extraPoints: opt2Extras, admissionGrade: opt2Adm,
    costReal: opt2CostReal, costWinnersRef: opt2CostReal,
    costRealIncomplete: !!opt2CostIncomplete, costWinnersIncomplete: !!opt2CostIncomplete,
    costRealBreakdown: 'Solo acreditación UNEDasiss.'
  };

  // Option 3
  const opt3Available = ibDiplomaValid;
  const opt3Access = opt3Available ? ibAccessGrade : null;
  const opt3Extras = opt3Available ? ibExtraSum : null;
  const opt3Adm = (opt3Access !== null && opt3Extras !== null) ? round3(Math.min(p.admissionMax, opt3Access + opt3Extras)) : null;
  const opt3CostReal = opt3Available ? (
    feeVal(fee.unedassisAccreditation)
    + presentedRecognizedCount * feeVal(fee.unedassisRecognitionPerSubject)
    + presentedPceCount * feeVal(fee.unedassisPcePerExam)
    + (presentedPauAdmissionNonObligCount > 0 ? (feeVal(fee.pauGeneralMatricula) + presentedPauAdmissionNonObligCount * feeVal(fee.pauAdmissionPerSubject)) : 0)
  ) : null;
  const opt3CostWin = opt3Available ? (
    feeVal(fee.unedassisAccreditation)
    + winnerRecognizedCount * feeVal(fee.unedassisRecognitionPerSubject)
    + winnerPceCount * feeVal(fee.unedassisPcePerExam)
    + (winnerPauAdmissionCount > 0 ? (feeVal(fee.pauGeneralMatricula) + winnerPauAdmissionCount * feeVal(fee.pauAdmissionPerSubject)) : 0)
  ) : null;
  const opt3CostIncomplete = opt3Available && (
    feeMissing(fee.unedassisAccreditation)
    || (presentedRecognizedCount > 0 && feeMissing(fee.unedassisRecognitionPerSubject))
    || (presentedPceCount > 0 && feeMissing(fee.unedassisPcePerExam))
    || (presentedPauAdmissionNonObligCount > 0 && (feeMissing(fee.pauGeneralMatricula) || feeMissing(fee.pauAdmissionPerSubject)))
  );
  const opt3CostWinIncomplete = opt3Available && (
    feeMissing(fee.unedassisAccreditation)
    || (winnerRecognizedCount > 0 && feeMissing(fee.unedassisRecognitionPerSubject))
    || (winnerPceCount > 0 && feeMissing(fee.unedassisPcePerExam))
    || (winnerPauAdmissionCount > 0 && (feeMissing(fee.pauGeneralMatricula) || feeMissing(fee.pauAdmissionPerSubject)))
  );
  const option3: OptionResult = {
    id: 3, name: 'Opción 3: IB + las 2 mejores materias extra',
    available: opt3Available,
    reason: !opt3Available ? (inputs.hasIbDiploma !== 'Sí' ? 'Vía IB no seleccionada.' : 'Diploma IB no válido o incompleto.') : undefined,
    accessGrade: opt3Access, extraPoints: opt3Extras, admissionGrade: opt3Adm,
    costReal: opt3CostReal, costWinnersRef: opt3CostWin,
    costRealIncomplete: !!opt3CostIncomplete, costWinnersIncomplete: !!opt3CostWinIncomplete,
    costRealBreakdown: 'Acreditación UNEDasiss + reconocimientos solicitados + PCE presentadas + (si usas PAU de admisión: matrícula PAU + materias PAU no obligatorias).'
  };

  const options: [OptionResult, OptionResult, OptionResult] = [option1, option2, option3];
  const availableGrades = options.filter(o => o.available && o.admissionGrade !== null).map(o => o.admissionGrade as number);
  const bestGrade = availableGrades.length ? Math.max(...availableGrades) : null;
  const bestOptionIds = bestGrade === null ? [] : options.filter(o => o.available && o.admissionGrade === bestGrade).map(o => o.id);
  const isTie = bestOptionIds.length > 1;

  if (inputs.hasIbDiploma === 'Sí' && inputs.hasSpanishBachPau === 'Sí') {
    warnings.push('Tienes las dos vías: se puede pedir plaza por ambas, pero NO se mezclan (la vía PAU no admite PCE ni asignaturas reconocidas del IB). Se aplica la mejor nota.');
  }
  if (feesIncomplete) warnings.push(`Faltan ${missingFees.length} tasas por confirmar en "Parámetros y tasas": ${missingFees.join(', ')}. El coste mostrado es incompleto (los conceptos pendientes suman 0 €).`);
  if (inputs.uniAcceptsPauAdmission === 'Sí' && inputs.hasIbDiploma === 'Sí') {
    warnings.push('Si usas materias de la fase de admisión de la PAU por la vía IB, recuerda: en Madrid no cuenta la materia de modalidad de la fase obligatoria.');
  }

  return {
    params: p,
    ibDiplomaValid, ibDiplomaAlerts, ibAverage, ibAccessGrade, ibTotalPoints,
    pauAvailable, nmbUsed, pauAccessGrade, pauAccessOk, pauAccessMessage,
    pauAdmissionSum, pauAdmissionNonObligatoryCount, pauAdmissionWinnerNonObligatoryCount,
    candidates, ibExtraSum,
    winnerRecognizedCount, winnerPceCount, winnerPauAdmissionCount,
    presentedRecognizedCount, presentedPceCount, presentedPauAdmissionNonObligCount,
    options, bestOptionIds, bestGrade, isTie, feesIncomplete, missingFeesCount: missingFees.length,
    warnings
  };
}

export function formatNum(n: number | null | undefined, digits = 3): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return 'n/d';
  return n.toLocaleString('es-ES', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function formatEuro(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return 'n/d';
  return n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
}
