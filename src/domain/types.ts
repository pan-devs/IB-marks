export type YesNo = 'Sí' | 'No';
export type HL = 'HL' | 'SL';

export interface PauSubject {
  id: string;
  name: string;
  grade: number | '';
  weight: number; // 0 | 0.1 | 0.2
  isObligatoryModality: boolean; // counts in Option 1, excluded from Option 3
}

export interface IbSubject {
  id: string;
  name: string;
  level: HL;
  grade: number | ''; // 1-7
  requestRecognition: boolean;
  weight: number; // 0 | 0.1 | 0.2
}

export interface PceSubject {
  id: string;
  name: string;
  grade: number | '';
  weight: number;
}

export interface Inputs {
  hasIbDiploma: YesNo;
  hasSpanishBachPau: YesNo;
  uniAcceptsIbRecognition: YesNo;
  uniAcceptsPce: YesNo;
  uniAcceptsPauAdmission: YesNo;

  bach1: number | '';
  bach2: number | '';
  nmbManual: number | '';
  pauObligatoria: number | '';
  pauSubjects: PauSubject[];

  ibSubjects: IbSubject[]; // 6
  corePoints: number | ''; // 0-3

  pceSubjects: PceSubject[]; // up to 6
}

export interface Params {
  ibMinSubject: number; // Cxm
  ibMaxSubject: number; // CxM
  esMin: number; // Cem
  esMax: number; // CeM
  admissionMax: number; // 14
  minGradeToWeight: number; // 5
  pauBachWeight: number; // 0.6
  pauExamWeight: number; // 0.4
  minAccessGrade: number; // 5
  ibMinDiplomaPoints: number; // 24
  pauMinObligatoria: number; // 4
  fees: {
    unedassisAccreditation: number | null;
    unedassisRecognitionPerSubject: number | null;
    unedassisPcePerExam: number | null;
    unedassisOfficialCertificate: number | null; // informational, not added
    pauGeneralMatricula: number | null;
    pauAdmissionPerSubject: number | null;
  };
}

export interface CandidateRow {
  source: 'Reconocida (IB)' | 'PCE' | 'PAU fase admisión';
  subject: string;
  grade: number | null;
  weight: number;
  sourceAdmitted: boolean;
  rawValue: number;
  valueAfterDedupe: number;
  rank: number;
  countsAsTop2: boolean;
}

export interface OptionResult {
  id: 1 | 2 | 3;
  name: string;
  available: boolean;
  reason?: string;
  accessGrade: number | null;
  extraPoints: number | null;
  admissionGrade: number | null; // capped 14
  costReal: number | null;
  costWinnersRef: number | null;
  costRealIncomplete: boolean;
  costWinnersIncomplete: boolean;
  costRealBreakdown: string;
}

export interface CalculationResult {
  params: Params;
  // IB access
  ibDiplomaValid: boolean;
  ibDiplomaAlerts: string[];
  ibAverage: number | null;
  ibAccessGrade: number | null;
  ibTotalPoints: number | null;
  // PAU access
  pauAvailable: boolean;
  nmbUsed: number | null;
  pauAccessGrade: number | null;
  pauAccessOk: boolean | null;
  pauAccessMessage: string;
  // PAU admission subjects
  pauAdmissionSum: number;
  pauAdmissionNonObligatoryCount: number;
  pauAdmissionWinnerNonObligatoryCount: number;
  // IB extra candidates
  candidates: CandidateRow[];
  ibExtraSum: number;
  winnerRecognizedCount: number;
  winnerPceCount: number;
  winnerPauAdmissionCount: number;
  presentedRecognizedCount: number;
  presentedPceCount: number;
  presentedPauAdmissionNonObligCount: number;
  // options
  options: [OptionResult, OptionResult, OptionResult];
  bestOptionIds: (1 | 2 | 3)[];
  bestGrade: number | null;
  isTie: boolean;
  feesIncomplete: boolean;
  missingFeesCount: number;
  warnings: string[];
}
