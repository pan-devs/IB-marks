import type { Inputs, Params } from './types';

export const DEFAULT_PARAMS: Params = {
  ibMinSubject: 2,
  ibMaxSubject: 7,
  esMin: 5,
  esMax: 10,
  admissionMax: 14,
  minGradeToWeight: 5,
  pauBachWeight: 0.6,
  pauExamWeight: 0.4,
  minAccessGrade: 5,
  ibMinDiplomaPoints: 24,
  pauMinObligatoria: 4,
  fees: {
    unedassisAccreditation: null, // PENDIENTE
    unedassisRecognitionPerSubject: null, // PENDIENTE
    unedassisPcePerExam: null, // PENDIENTE
    unedassisOfficialCertificate: 35.86, // orientativo, NO se suma
    pauGeneralMatricula: null, // PENDIENTE (CCAA)
    pauAdmissionPerSubject: null, // PENDIENTE (CCAA)
  },
};

export const SUBJECT_CATALOG = [
  'Alemán','Análisis Musical','Artes Escénicas','Biología','Ciencias Generales','Coro y Técnica Vocal','Cultura Audiovisual','Dibujo Artístico','Dibujo Técnico','Dibujo Técnico Aplicado a Artes','Diseño','Economía','Educación Física','Empresa y Diseño de Modelos de Negocio','Francés','Fundamentos Artísticos','Física','Geografía','Geología y Ciencias Ambientales','Griego','Historia','Historia de España','Historia de la Filosofía','Historia de la Música y de la Danza','Historia del Arte','Informática / Computer Science','Inglés','Italiano','Latín','Lengua Castellana y Literatura','Lengua Extranjera','Lengua y Literatura','Literatura Dramática','Matemáticas Aplicadas a las CCSS','Matemáticas II','Movimientos Culturales y Artísticos','Música','Portugués','Psicología','Química','Segunda Lengua Extranjera','Técnicas de Expresión Gráfico-Plástica','Tecnología e Ingeniería'
] as const;

export const WEIGHT_OPTIONS = [0, 0.1, 0.2] as const;

let _id = 0;
export const uid = () => `id_${++_id}_${Math.random().toString(36).slice(2, 7)}`;
export const resetUid = () => { _id = 0; };

export function defaultInputs(): Inputs {
  resetUid();
  return {
    hasIbDiploma: 'Sí',
    hasSpanishBachPau: 'Sí',
    uniAcceptsIbRecognition: 'Sí',
    uniAcceptsPce: 'Sí',
    uniAcceptsPauAdmission: 'Sí',
    bach1: 9.3,
    bach2: 8.6,
    nmbManual: '',
    pauObligatoria: 8.5,
    pauSubjects: [
      { id: uid(), name: 'Química', grade: 8, weight: 0.2, isObligatoryModality: false },
      { id: uid(), name: 'Física', grade: 7, weight: 0.2, isObligatoryModality: false },
      { id: uid(), name: 'Matemáticas II', grade: 9, weight: 0.2, isObligatoryModality: true },
    ],
    ibSubjects: [
      { id: uid(), name: 'Lengua y Literatura', level: 'SL', grade: 6, requestRecognition: true, weight: 0 },
      { id: uid(), name: 'Inglés', level: 'SL', grade: 7, requestRecognition: true, weight: 0 },
      { id: uid(), name: 'Historia', level: 'SL', grade: 5, requestRecognition: true, weight: 0 },
      { id: uid(), name: 'Biología', level: 'HL', grade: 6, requestRecognition: true, weight: 0.1 },
      { id: uid(), name: 'Matemáticas II', level: 'HL', grade: 7, requestRecognition: true, weight: 0.2 },
      { id: uid(), name: 'Química', level: 'HL', grade: 6, requestRecognition: true, weight: 0.2 },
    ],
    corePoints: 2,
    pceSubjects: [
      { id: uid(), name: 'Física', grade: 8.5, weight: 0.2 },
      { id: uid(), name: 'Matemáticas II', grade: 9, weight: 0.2 },
    ],
  };
}

export function emptyPauSubject(): import('./types').PauSubject {
  return { id: uid(), name: '', grade: '', weight: 0.2, isObligatoryModality: false };
}
export function emptyPceSubject(): import('./types').PceSubject {
  return { id: uid(), name: '', grade: '', weight: 0.2 };
}
