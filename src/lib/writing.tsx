// 작문 기록(임시 저장, 제출한 글, 첨삭 결과, 작문 오류 노트)을 LocalStorage에 저장합니다.
// 기존 학습 기록(habla-b2-progress-v1)과는 따로 'habla-b2-writing-v1'에 저장해요.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { writingData } from '../data';
import type { CorrectionCategory, CorrectionItem, CorrectionReport, CriterionId, WritingPrompt } from '../types';
import { useProgress, XP } from './progress';
import { countWords, runAutoCheck } from './writingCheck';

const STORAGE_KEY = 'habla-b2-writing-v1';

export interface WritingDraft {
  text: string;
  updatedAt: string;
  revisionOf?: string;
}

export interface WritingSubmission {
  id: string;
  promptId: string;
  text: string;
  wordCount: number;
  createdAt: string;
  revisionOf?: string;
  autoReport: CorrectionReport;
  aiReport?: CorrectionReport;
  reviewed: { auto?: boolean; ai?: boolean };
  // 7개 기준 자기 평가 체크리스트 (직접 체크 · AI 평가 아님). 예전 글에는 없음
  selfEval?: Partial<Record<CriterionId, boolean[]>>;
}

export interface ErrorOccurrence {
  submissionId: string;
  original: string;
  wrong: string;
  correction: string;
  date: string;
}

export interface WritingErrorNote {
  key: string;
  category: CorrectionCategory;
  ruleId?: string;
  explanationKo: string;
  betterB2?: string;
  occurrences: ErrorOccurrence[]; // 최신이 마지막
  resolved: boolean;
  lastAttempt?: string;
}

interface WritingState {
  drafts: Record<string, WritingDraft>;
  submissions: WritingSubmission[];
  errors: WritingErrorNote[];
  customPrompts: WritingPrompt[];
}

const empty: WritingState = { drafts: {}, submissions: [], errors: [], customPrompts: [] };

function load(): WritingState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

function errorKey(item: CorrectionItem): string {
  if (item.ruleId) return `rule:${item.ruleId}`;
  return `${item.category}:${item.wrong.trim().toLowerCase().replace(/\s+/g, ' ')}`;
}

// 문법·어휘 오류만 오답노트에 저장
function mergeErrors(errors: WritingErrorNote[], items: CorrectionItem[], submissionId: string): WritingErrorNote[] {
  const next = [...errors];
  const now = new Date().toISOString();
  for (const item of items) {
    if (item.category !== 'gramatica' && item.category !== 'vocabulario') continue;
    if (!item.wrong.trim()) continue;
    // 같은 글에서 자동 점검과 Claude 첨삭이 같은 실수를 찾은 경우 한 번만 저장
    const wrongLower = item.wrong.trim().toLowerCase();
    const dup = next.some((e) => e.occurrences.some((o) => o.submissionId === submissionId && o.wrong.trim().toLowerCase() === wrongLower));
    if (dup && !item.ruleId) continue;
    const key = errorKey(item);
    const occ: ErrorOccurrence = { submissionId, original: item.original, wrong: item.wrong, correction: item.correction, date: now };
    const idx = next.findIndex((e) => e.key === key);
    if (idx >= 0) {
      const e = next[idx];
      // 같은 글의 같은 문장은 중복 저장하지 않음
      if (e.occurrences.some((o) => o.submissionId === submissionId && o.original === item.original)) continue;
      next[idx] = { ...e, occurrences: [...e.occurrences, occ], resolved: false, explanationKo: item.explanationKo, betterB2: item.betterB2 ?? e.betterB2 };
    } else {
      next.unshift({ key, category: item.category, ruleId: item.ruleId, explanationKo: item.explanationKo, betterB2: item.betterB2, occurrences: [occ], resolved: false });
    }
  }
  return next;
}

interface WritingContextValue {
  state: WritingState;
  allPrompts: WritingPrompt[];
  findPrompt: (id: string) => WritingPrompt | undefined;
  saveDraft: (promptId: string, text: string, revisionOf?: string) => void;
  clearDraft: (promptId: string) => void;
  submit: (prompt: WritingPrompt, text: string, revisionOf?: string) => string;
  setAiReport: (submissionId: string, report: CorrectionReport) => void;
  markReviewed: (submissionId: string, source: 'auto' | 'ai') => void;
  addCustomPrompt: (prompt: WritingPrompt) => void;
  deleteSubmission: (submissionId: string) => void;
  recordFixAttempt: (key: string, attempt: string, success: boolean) => void;
  deleteError: (key: string) => void;
  setSelfEval: (submissionId: string, criterion: CriterionId, index: number, checked: boolean) => void;
}

const WritingContext = createContext<WritingContextValue | null>(null);

export function WritingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WritingState>(load);
  const ref = useRef(state);
  const { awardXp } = useProgress();

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const update = useCallback((fn: (s: WritingState) => WritingState) => {
    ref.current = fn(ref.current);
    setState(ref.current);
  }, []);

  const allPrompts = [...writingData.prompts, ...state.customPrompts];
  const findPrompt = useCallback(
    (id: string) => writingData.prompts.find((p) => p.id === id) ?? ref.current.customPrompts.find((p) => p.id === id),
    [],
  );

  const saveDraft = useCallback(
    (promptId: string, text: string, revisionOf?: string) =>
      update((s) => ({ ...s, drafts: { ...s.drafts, [promptId]: { text, updatedAt: new Date().toISOString(), revisionOf } } })),
    [update],
  );

  const clearDraft = useCallback(
    (promptId: string) =>
      update((s) => {
        const drafts = { ...s.drafts };
        delete drafts[promptId];
        return { ...s, drafts };
      }),
    [update],
  );

  const submit = useCallback(
    (prompt: WritingPrompt, text: string, revisionOf?: string) => {
      const id = `w-${Date.now().toString(36)}`;
      const autoReport = runAutoCheck(text, prompt);
      const sub: WritingSubmission = {
        id,
        promptId: prompt.id,
        text,
        wordCount: countWords(text),
        createdAt: new Date().toISOString(),
        revisionOf,
        autoReport,
        reviewed: {},
      };
      update((s) => {
        const drafts = { ...s.drafts };
        delete drafts[prompt.id];
        return { ...s, drafts, submissions: [sub, ...s.submissions], errors: mergeErrors(s.errors, autoReport.items, id) };
      });
      awardXp(XP.writingComplete);
      return id;
    },
    [update, awardXp],
  );

  const setAiReport = useCallback(
    (submissionId: string, report: CorrectionReport) =>
      update((s) => ({
        ...s,
        submissions: s.submissions.map((x) => (x.id === submissionId ? { ...x, aiReport: report, reviewed: { ...x.reviewed, ai: false } } : x)),
        errors: mergeErrors(s.errors, report.items, submissionId),
      })),
    [update],
  );

  const markReviewed = useCallback(
    (submissionId: string, source: 'auto' | 'ai') => {
      const sub = ref.current.submissions.find((x) => x.id === submissionId);
      if (!sub || sub.reviewed[source]) return;
      update((s) => ({
        ...s,
        submissions: s.submissions.map((x) => (x.id === submissionId ? { ...x, reviewed: { ...x.reviewed, [source]: true } } : x)),
      }));
      awardXp(XP.writingReview);
    },
    [update, awardXp],
  );

  const addCustomPrompt = useCallback(
    (prompt: WritingPrompt) => update((s) => ({ ...s, customPrompts: [prompt, ...s.customPrompts] })),
    [update],
  );

  const deleteSubmission = useCallback(
    (submissionId: string) => update((s) => ({ ...s, submissions: s.submissions.filter((x) => x.id !== submissionId) })),
    [update],
  );

  const recordFixAttempt = useCallback(
    (key: string, attempt: string, success: boolean) => {
      update((s) => ({
        ...s,
        errors: s.errors.map((e) => (e.key === key ? { ...e, lastAttempt: attempt, resolved: success || e.resolved } : e)),
      }));
      if (success) awardXp(XP.writingFix);
    },
    [update, awardXp],
  );

  const deleteError = useCallback(
    (key: string) => update((s) => ({ ...s, errors: s.errors.filter((e) => e.key !== key) })),
    [update],
  );

  const setSelfEval = useCallback(
    (submissionId: string, criterion: CriterionId, index: number, checked: boolean) =>
      update((s) => ({
        ...s,
        submissions: s.submissions.map((x) => {
          if (x.id !== submissionId) return x;
          const list = [...(x.selfEval?.[criterion] ?? [])];
          list[index] = checked;
          return { ...x, selfEval: { ...x.selfEval, [criterion]: list } };
        }),
      })),
    [update],
  );

  return (
    <WritingContext.Provider
      value={{ state, allPrompts, findPrompt, saveDraft, clearDraft, submit, setAiReport, markReviewed, addCustomPrompt, deleteSubmission, recordFixAttempt, deleteError, setSelfEval }}
    >
      {children}
    </WritingContext.Provider>
  );
}

export function useWriting(): WritingContextValue {
  const ctx = useContext(WritingContext);
  if (!ctx) throw new Error('useWriting must be used inside WritingProvider');
  return ctx;
}

// 새 문제 만들기: 자료와 같은 유형의 상황 은행에서 무작위로 조합
export function generatePrompt(taskId: 'tarea1' | 'tarea2', exclude: string[] = []): WritingPrompt {
  const g = writingData.generator;
  const pool = taskId === 'tarea1' ? g.tarea1.situations : g.tarea2.situations;
  const fresh = pool.filter((s) => !exclude.includes(s.title));
  const base = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length ? fresh.length : pool.length))];
  const bullets =
    taskId === 'tarea1'
      ? [
          { es: 'presentarse;', ko: '자기소개하기', keywords: ['soy', 'me llamo', 'vivo', 'vecino', 'vecina', 'lector', 'lectora'] },
          ...base.bullets,
          g.tarea1.closingBullets[Math.floor(Math.random() * g.tarea1.closingBullets.length)],
        ]
      : base.bullets;
  return {
    ...base,
    id: `gen-${Date.now().toString(36)}`,
    taskId,
    bullets,
    minWords: 150,
    maxWords: 180,
    generated: true,
  };
}
