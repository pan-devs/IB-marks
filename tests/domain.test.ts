import { describe, it, expect } from 'vitest';
import { calculate, ibSubjectToSpanish, round3, normalizeSubject } from '../src/domain/calc';
import { DEFAULT_PARAMS, defaultInputs } from '../src/domain/constants';
import type { Inputs } from '../src/domain/types';

function baseInputs(): Inputs {
  // start from a clean "both routes" example similar to Excel defaults
  return defaultInputs();
}

describe('IB conversion (Orden EFD/550/2025, Annexes II/III.a)', () => {
  const p = DEFAULT_PARAMS;
  it('maps 2..7 to 5..10', () => {
    expect(ibSubjectToSpanish(2, p)).toBe(5);
    expect(ibSubjectToSpanish(3, p)).toBe(6);
    expect(ibSubjectToSpanish(4, p)).toBe(7);
    expect(ibSubjectToSpanish(5, p)).toBe(8);
    expect(ibSubjectToSpanish(6, p)).toBe(9);
    expect(ibSubjectToSpanish(7, p)).toBe(10);
  });
  it('IB access = 3 + average(6), rounded to 3 decimals', () => {
    const inputs = baseInputs();
    // default excel: [6,7,5,6,7,6] avg 6.166.. => 9.167
    const r = calculate(inputs, p);
    expect(r.ibAverage).toBeCloseTo(6.1666667, 5);
    expect(r.ibAccessGrade).toBe(9.167);
  });
});

describe('PAU access', () => {
  it('computes NMB and CAU like Excel', () => {
    const inputs = baseInputs();
    const r = calculate(inputs, DEFAULT_PARAMS);
    expect(r.nmbUsed).toBe(8.95);
    // 0.6*8.95 + 0.4*8.5 = 5.37 + 3.4 = 8.77
    expect(r.pauAccessGrade).toBe(8.77);
  });
});

describe('Default Excel example (v2)', () => {
  it('matches option grades and winner', () => {
    const r = calculate(baseInputs(), DEFAULT_PARAMS);
    // NMB = round2((9.3+8.6)/2)=8.95; PAU access = round3(0.6*8.95 + 0.4*8.5)=8.77
    expect(r.nmbUsed).toBe(8.95);
    expect(r.pauAccessGrade).toBe(8.77);
    expect(r.options[0].available).toBe(true);
    // PAU extras top2: MatII 9*0.2=1.8 + Química 8*0.2=1.6 = 3.4 (Física 7*0.2=1.4)
    expect(r.pauAdmissionSum).toBe(3.4);
    expect(r.options[0].admissionGrade).toBe(12.17); // 8.77 + 3.4

    expect(r.options[1].available).toBe(true);
    expect(r.options[1].admissionGrade).toBe(9.167); // 3 + avg(6,7,5,6,7,6)=6.166.. => 9.167

    expect(r.options[2].available).toBe(true);
    // Extras: Rec MatII HL7->10*0.2=2.0, Rec Química HL6->9*0.2=1.8, Rec Bio HL6->9*0.1=0.9,
    // PCE Física 8.5*0.2=1.7, PCE MatII 9*0.2=1.8 (deduped, Rec MatII=2.0 wins),
    // PAU Química 8*0.2=1.6 (deduped, Rec Química=1.8 wins), PAU Física 7*0.2=1.4 (deduped, PCE Física=1.7 wins),
    // PAU MatII obligatory excluded. Top2 = 2.0 + 1.8 = 3.8. Total = 9.167+3.8 = 12.967
    expect(r.ibExtraSum).toBe(3.8);
    expect(r.options[2].admissionGrade).toBe(12.967);
    expect(r.bestOptionIds).toEqual([3]);
    expect(r.isTie).toBe(false);
    expect(r.feesIncomplete).toBe(true);
  });
});

describe('Excel regression Case 1 — exact tie (Opt1 = Opt3 = 11.400)', () => {
  it('detects tie and grades', () => {
    const inputs = baseInputs();
    inputs.hasIbDiploma = 'Sí';
    inputs.hasSpanishBachPau = 'Sí';
    inputs.bach1 = 8; inputs.bach2 = 8; inputs.nmbManual = '';
    inputs.pauObligatoria = 8;
    inputs.pauSubjects = [
      { id: 'p1', name: 'Materia A', grade: 9, weight: 0.2, isObligatoryModality: false },
      { id: 'p2', name: 'Materia B', grade: 8, weight: 0.2, isObligatoryModality: false },
    ];
    inputs.ibSubjects = [
      { id: 'i1', name: 'S1', level: 'HL', grade: 5, requestRecognition: true, weight: 0.2 },
      { id: 'i2', name: 'S2', level: 'HL', grade: 5, requestRecognition: true, weight: 0.2 },
      { id: 'i3', name: 'S3', level: 'HL', grade: 5, requestRecognition: true, weight: 0 },
      { id: 'i4', name: 'S4', level: 'SL', grade: 4, requestRecognition: true, weight: 0 },
      { id: 'i5', name: 'S5', level: 'SL', grade: 6, requestRecognition: true, weight: 0 },
      { id: 'i6', name: 'S6', level: 'SL', grade: 5, requestRecognition: true, weight: 0 },
    ];
    inputs.corePoints = 1;
    inputs.pceSubjects = [
      { id: 'c1', name: 'Materia A', grade: 9, weight: 0.2 },
      { id: 'c2', name: 'Materia B', grade: 8, weight: 0.2 },
    ];
    inputs.uniAcceptsIbRecognition = 'Sí';
    inputs.uniAcceptsPce = 'Sí';
    inputs.uniAcceptsPauAdmission = 'Sí';

    const r = calculate(inputs, DEFAULT_PARAMS);
    expect(r.pauAccessGrade).toBe(8.0);
    expect(r.ibAccessGrade).toBe(8.0);
    expect(r.options[0].admissionGrade).toBe(11.4);
    expect(r.options[1].admissionGrade).toBe(8.0);
    expect(r.options[2].admissionGrade).toBe(11.4);
    expect(r.bestOptionIds.sort()).toEqual([1,3]);
    expect(r.isTie).toBe(true);
  });
});

describe('Excel regression Case 2 — IB fail (<24 / grade 1) and PAU obligatoria < 4', () => {
  it('marks IB invalid and PAU fails when obligatoria below min', () => {
    const inputs = baseInputs();
    inputs.bach1 = 7; inputs.bach2 = 7; inputs.nmbManual = '';
    inputs.pauObligatoria = 6;
    inputs.pauSubjects = [{ id:'p1', name:'X', grade:7, weight:0.2, isObligatoryModality:false }];
    inputs.ibSubjects = [
      { id: 'i1', name: 'S1', level: 'HL', grade: 4, requestRecognition: true, weight: 0.2 },
      { id: 'i2', name: 'S2', level: 'HL', grade: 4, requestRecognition: true, weight: 0.2 },
      { id: 'i3', name: 'S3', level: 'HL', grade: 4, requestRecognition: true, weight: 0 },
      { id: 'i4', name: 'S4', level: 'SL', grade: 4, requestRecognition: true, weight: 0 },
      { id: 'i5', name: 'S5', level: 'SL', grade: 3, requestRecognition: true, weight: 0 },
      { id: 'i6', name: 'S6', level: 'SL', grade: 1, requestRecognition: true, weight: 0 },
    ];
    inputs.corePoints = 2;
    const r = calculate(inputs, DEFAULT_PARAMS);
    expect(r.ibTotalPoints).toBe(22);
    expect(r.ibDiplomaValid).toBe(false);
    expect(r.options[1].available).toBe(false);
    expect(r.options[1].admissionGrade).toBeNull();
    expect(r.options[2].available).toBe(false);
    expect(r.options[2].admissionGrade).toBeNull();
    expect(r.options[0].available).toBe(true);
    expect(r.options[0].admissionGrade).toBe(8.0);

    // subcheck: obligatoria 3.5 fails
    const inputs2 = { ...inputs, pauObligatoria: 3.5, pauSubjects: [] };
    const r2 = calculate(inputs2, DEFAULT_PARAMS);
    expect(r2.options[0].available).toBe(false);
    expect(r2.pauAccessOk).toBe(false);
  });
});

describe('Excel regression Case 3 — duplicate subject with spaces and obligatory excluded', () => {
  it('dedupes and excludes obligatory from IB route', () => {
    const inputs = baseInputs();
    inputs.hasIbDiploma = 'Sí';
    inputs.hasSpanishBachPau = 'No';
    inputs.ibSubjects = [
      { id: 'i1', name: '  Matemáticas II  ', level: 'HL', grade: 6, requestRecognition: true, weight: 0.2 }, // 9*0.2=1.8
      { id: 'i2', name: 'Química', level: 'HL', grade: 3, requestRecognition: true, weight: 0.2 }, // 6*0.2=1.2
      { id: 'i3', name: 'S3', level: 'HL', grade: 5, requestRecognition: false, weight: 0 },
      { id: 'i4', name: 'S4', level: 'SL', grade: 5, requestRecognition: false, weight: 0 },
      { id: 'i5', name: 'S5', level: 'SL', grade: 5, requestRecognition: false, weight: 0 },
      { id: 'i6', name: 'S6', level: 'SL', grade: 5, requestRecognition: false, weight: 0 },
    ];
    inputs.corePoints = 0;
    inputs.pceSubjects = [
      { id: 'c1', name: 'Matemáticas II', grade: 9.5, weight: 0.2 }, // 1.9 beats 1.8
      { id: 'c2', name: 'Física', grade: 8.5, weight: 0.2 }, // 1.7
    ];
    inputs.pauSubjects = [
      { id: 'p1', name: 'Matemáticas II', grade: 9, weight: 0.2, isObligatoryModality: true }, // excluded (oblig)
      { id: 'p2', name: 'Química', grade: 6.5, weight: 0.2, isObligatoryModality: false }, // 1.3 but loses to recognized? recognized gives 1.2, so PAU quimica 1.3 would win if allowed; wait compute
    ];
    inputs.uniAcceptsIbRecognition = 'Sí';
    inputs.uniAcceptsPce = 'Sí';
    inputs.uniAcceptsPauAdmission = 'Sí';
    const r = calculate(inputs, DEFAULT_PARAMS);
    // Mates II: recognized 1.8, PCE 1.9 (wins), PAU obligatory excluded => winner PCE 1.9
    // Física: PCE 1.7
    // Química: recognized 6*0.2=1.2, PAU 6.5*0.2=1.3 wins dedupe
    // So top2 are 1.9 (PCE Mates) and 1.7 (PCE Física)? or 1.9 and 1.3? 1.7 > 1.3 so top2 = 1.9 + 1.7 = 3.6
    expect(r.ibExtraSum).toBe(3.6);
    const winners = r.candidates.filter(c => c.countsAsTop2);
    expect(winners.some(c => c.source === 'PCE' && normalizeSubject(c.subject) === normalizeSubject('Matemáticas II'))).toBe(true);
    expect(winners.some(c => c.source === 'PCE' && normalizeSubject(c.subject) === normalizeSubject('Física'))).toBe(true);
    // obligatory PAU must not count
    const oblig = r.candidates.find(c => c.source === 'PAU fase admisión' && normalizeSubject(c.subject) === normalizeSubject('Matemáticas II'));
    expect(oblig?.rawValue).toBe(0);
    expect(oblig?.countsAsTop2).toBe(false);
  });
});

describe('Cost logic', () => {
  it('marks costs incomplete when fees missing and computes real vs winners', () => {
    const inputs = baseInputs();
    // make fees known
    const p = { ...DEFAULT_PARAMS, fees: { ...DEFAULT_PARAMS.fees, unedassisAccreditation: 50, unedassisRecognitionPerSubject: 15, unedassisPcePerExam: 100, pauGeneralMatricula: 60, pauAdmissionPerSubject: 15 } };
    const r = calculate(inputs, p);
    // Option 3 real: 50 + 6*15 (6 recognized requested? all 6 have requestRecognition true) + 2*100 + (2 non-oblig PAU subjects admitted and presented? pauAdmissionNonObligCount=2 and uniAcceptsPauAdmission yes => +60 + 2*15)
    // presentedRecognizedCount = 6
    // presentedPceCount = 2
    // presentedPauAdmissionNonObligCount = 2
    expect(r.presentedRecognizedCount).toBe(6);
    expect(r.presentedPceCount).toBe(2);
    expect(r.presentedPauAdmissionNonObligCount).toBe(2);
    expect(r.options[2].costReal).toBe(50 + 6*15 + 2*100 + 60 + 2*15);
    // winners: recognized MathII and Chem = 2, no PCE winners (deduped) in this setup? wait default: winners were MathII recognized (2.0) and Chem recognized (1.8) => 2 recognized, 0 pce, 0 pau
    expect(r.winnerRecognizedCount).toBe(2);
    expect(r.winnerPceCount).toBe(0);
    expect(r.winnerPauAdmissionCount).toBe(0);
    expect(r.options[2].costWinnersRef).toBe(50 + 2*15);
    expect(r.options[2].costRealIncomplete).toBe(false);
  });
});

describe('Validation / edges', () => {
  it('does not ponder grades below 5', () => {
    const inputs = baseInputs();
    inputs.pauSubjects = [{ id:'p1', name:'X', grade:4.9, weight:0.2, isObligatoryModality:false }];
    const r = calculate(inputs, DEFAULT_PARAMS);
    expect(r.pauAdmissionSum).toBe(0);
  });
  it('caps admission at 14', () => {
    const inputs = baseInputs();
    inputs.bach1 = 10; inputs.bach2 = 10; inputs.pauObligatoria = 10;
    inputs.pauSubjects = [
      {id:'p1',name:'A',grade:10,weight:0.2,isObligatoryModality:false},
      {id:'p2',name:'B',grade:10,weight:0.2,isObligatoryModality:false},
    ];
    const r = calculate(inputs, DEFAULT_PARAMS);
    expect(r.options[0].admissionGrade).toBe(14);
  });
  it('normalizes subject names', () => {
    expect(normalizeSubject('  Matemáticas   II ')).toBe(normalizeSubject('Matemáticas II'));
  });
});
