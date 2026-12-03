// 학습 데이터의 모양(타입)을 정의하는 파일입니다.
// 실제 문제 내용은 src/data 폴더의 JSON 파일에 있습니다.

export interface KeyExpression {
  es: string;
  ko: string;
}

export interface ConversationQuestion {
  id: string;
  prompt: string; // 스페인어 질문
  promptKo: string; // 한국어 질문 번역
  answer: string; // 모범답안 (**굵게** 표시 가능)
  answerKo: string; // 한국어 번역
  keyExpressions: KeyExpression[];
}

export interface Topic {
  id: string;
  name: string; // 한국어 주제명
  nameEs: string; // 스페인어 주제명
  emoji: string;
  questions: ConversationQuestion[];
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface SentenceItem {
  id: string;
  difficulty: Difficulty;
  ko: string; // 한국어 문장
  es: string; // 정답 스페인어 문장 (띄어쓰기 기준으로 카드가 만들어짐)
  distractors?: string[]; // 헷갈리게 하는 가짜 카드 (어려움 난이도)
}

export type GrammarType = 'choice' | 'blank' | 'conjugation' | 'correction';

export interface GrammarItem {
  id: string;
  type: GrammarType;
  question: string; // ___ 부분이 빈칸
  wrongSentence?: string; // 오류 수정 문제의 틀린 문장
  wrongPart?: string; // 틀린 부분 (강조 표시용)
  verb?: string; // 동사 활용 문제의 동사 원형
  hint?: string;
  options?: string[]; // 객관식 / 오류 수정 보기
  answers: string[]; // 정답 (여러 개 허용)
  explanation: string; // 한국어 해설
}

// ===== 작문 (Expresión escrita) =====
// material = study-materials 교재 사진에서 확인한 내용, app = 앱에서 만든 내용
export type SourceTag = 'material' | 'app';
export type WritingTaskId = 'tarea1' | 'tarea2';
export type WritingTextType =
  | 'carta-director'
  | 'carta-organismo'
  | 'carta-reclamacion'
  | 'carta-motivacion'
  | 'carta-solicitud'
  | 'circular'
  | 'resena'
  | 'blog'
  | 'articulo';

export interface WritingFact {
  label: string;
  value: string;
  source: SourceTag;
}

export interface StructureStep {
  title: string;
  titleEs: string;
  desc: string;
  examples: string[];
  source: SourceTag;
}

export interface WritingGuide {
  id: string;
  title: string;
  titleEs: string;
  steps: StructureStep[];
}

export interface WritingChecklist {
  title: string;
  items: string[];
  source: SourceTag;
  note?: string;
}

export interface WritingTaskInfo {
  id: WritingTaskId;
  name: string;
  subtitle: string;
  notice?: string;
  facts: WritingFact[];
  guides: WritingGuide[];
  checklists: WritingChecklist[];
}

export interface WritingBullet {
  es: string;
  ko: string;
  keywords: string[];
}

export interface WritingPrompt {
  id: string;
  taskId: WritingTaskId;
  textType: WritingTextType;
  topic: string;
  title: string;
  titleKo: string;
  situation: string;
  situationKo: string;
  notesTitle?: string;
  notes?: string[];
  bullets: WritingBullet[];
  minWords: number;
  maxWords: number;
  modelAnswer?: string;
  modelAnswerKo?: string;
  templates?: KeyExpression[];
  generated?: boolean;
  purpose?: string; // 작성 목적
  audience?: string; // 작성 대상(독자)
  structure?: { title: string; desc: string }[]; // 글의 구성 가이드
}

export type GeneratorSituation = Omit<WritingPrompt, 'id' | 'taskId' | 'minWords' | 'maxWords'>;

export interface WritingData {
  examInfo: { title: string; facts: WritingFact[] };
  materialTopics: string[];
  tasks: WritingTaskInfo[];
  prompts: WritingPrompt[];
  generator: {
    tarea1: { closingBullets: WritingBullet[]; situations: GeneratorSituation[] };
    tarea2: { situations: GeneratorSituation[] };
  };
}

export interface WritingRules {
  connectors: { es: string; ko: string; group: string }[];
  subjunctiveTriggers: string[];
  indicativeToSubjunctive: Record<string, string>;
  conditionalToSubjunctive: Record<string, string>;
  futureToPresent: Record<string, string>;
  accentWords: Record<string, string>;
  muyAdjectives: Record<string, string>;
  vagueWords: Record<string, string>;
}

export type CorrectionCategory = 'gramatica' | 'vocabulario' | 'estructura' | 'conectores' | 'tarea';

export interface CorrectionItem {
  category: CorrectionCategory;
  original: string; // 내가 쓴 원문 문장
  wrong: string; // 틀린 부분
  correction: string; // 올바른 수정 문장
  explanationKo: string; // 한국어 설명
  betterB2?: string; // B2 수준의 더 자연스러운 표현
  ruleId?: string; // 자동 점검 규칙 id
}

export interface TaskCheck {
  requirement: string;
  met: boolean;
  commentKo: string;
}

export interface CorrectionReport {
  source: 'auto' | 'ai';
  createdAt: string;
  items: CorrectionItem[];
  taskCheck: TaskCheck[];
  summaryKo: string;
  strengths: string[];
  improvements: string[];
  modelAnswer?: string;
  modelAnswerKo?: string;
  templates?: KeyExpression[];
}

// ===== 문장 패턴 (Patrones) =====
export type PatternCategoryId =
  | 'opinion'
  | 'acuerdo'
  | 'causa'
  | 'ejemplo'
  | 'comparacion'
  | 'problema'
  | 'solucion'
  | 'conclusion'
  | 'condicion'
  | 'consecuencia';

export interface PatternCategory {
  id: PatternCategoryId;
  ko: string;
  es: string;
}

export interface Pattern {
  id: string;
  category: PatternCategoryId;
  source: SourceTag;
  es: string; // 표시용 패턴 (예: "Desde mi punto de vista, ...")
  core: string; // 퀴즈에서 완성할 핵심 구절 (예문에 그대로 들어 있음)
  match: string[]; // 모범답안에서 하이라이트할 구절들
  ko: string;
  usage: string;
  structure: string;
  examples: KeyExpression[];
  oral: string;
  written: string;
}

export interface PatternData {
  categories: PatternCategory[];
  patterns: Pattern[];
}

// ===== DELE 실전 회화 (Prueba 4) =====
export interface OralFollowUp {
  type: 'opinion' | 'reason' | 'example' | 'proscons' | 'solution';
  q: string;
  qKo: string;
  a: string;
  aKo: string;
}

export interface OralTask {
  id: string;
  field: string;
  fieldKo: string;
  format: 'tarea1' | 'tarea3';
  title: string;
  titleKo: string;
  situation: string;
  situationKo: string;
  proposals?: KeyExpression[];
  survey?: {
    question: string;
    questionKo: string;
    rows: { label: string; labelKo: string; value: string }[];
  };
  model: string;
  modelKo: string;
  followUps: OralFollowUp[];
}

// ===== 단어 맞추기 (Vocabulario) =====
// hueco 빈칸 · sinonimo 유의어 · expresion 한국어 뜻→표현 · intruso 어울리지 않는 단어 · verbo-prep 동사+전치사 · conector 연결어
export type VocabType = 'hueco' | 'sinonimo' | 'expresion' | 'intruso' | 'verbo-prep' | 'conector';

export interface VocabItem {
  id: string;
  type: VocabType;
  area: 'oral' | 'escrito'; // 회화 / 작문
  topic: string;
  source: string; // 'conv:<질문 id>' 또는 'essay:<예시 id>' — 원문 출처
  before?: string; // 연결어 문제: 바로 앞 문장
  prompt?: string; // 한국어 뜻 (expresion)
  es: string; // ___ 가 들어간 원문 문장
  fill: string; // 원문에서 ___ 자리에 있던 말
  ko: string;
  options: string[];
  answer: string;
  explain: string;
  why: Record<string, string>; // 오답 선택지별 이유
  extra: { es: string; ko: string };
}

export interface Connector {
  id: string;
  es: string;
  ko: string;
  func: string;
  register: string;
  tip: string;
  example: { es: string; ko: string; source: string };
}

export interface VocabData {
  items: VocabItem[];
  connectors: Connector[];
}

// ===== 작문 심화 예시 (350단어) =====
export type CriterionId = 'gramatica' | 'coherencia' | 'adecuacion' | 'lexico' | 'ortografia' | 'cohesion' | 'cumplimiento';

export interface WritingCriterion {
  id: CriterionId;
  es: string;
  ko: string;
  desc: string;
  checklist: string[];
}

export interface ReusableExpr {
  marks: string[]; // 본문에서 [[ ]]로 표시한 부분
  template: string;
  ko: string;
  topics: string;
  example: { es: string; ko: string };
}

export interface Essay {
  id: string;
  field: string;
  fieldKo: string;
  subtopic: string;
  textType: WritingTextType;
  title: string;
  titleKo: string;
  situation: string;
  situationKo: string;
  bullets: { es: string; ko: string }[];
  purpose: string;
  audience: string;
  text: string; // [[ ]] = 보라색 형광펜
  textKo: string;
  reusable: ReusableExpr[];
  criteria: Record<CriterionId, { meets: string; examples: string[]; improve: string }>;
}
