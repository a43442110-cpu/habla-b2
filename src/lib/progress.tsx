// 학습 기록(XP, 레벨, 푼 문제, 오답노트)을 LocalStorage에 저장·관리합니다.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

// pattern = 표현(문장 패턴) 퀴즈에서 틀린 표현
// vocab = 단어 맞추기에서 틀린 문제 · connector = 직접 저장한 자주 나오는 연결어
export type WrongType = 'sentence' | 'grammar' | 'pattern' | 'vocab' | 'connector';

export interface WrongNote {
  key: string; // 예: "grammar:g-c1"
  type: WrongType;
  refId: string;
  addedAt: string;
  wrongCount: number;
}

export interface Progress {
  xp: number;
  xpByDate: Record<string, number>;
  streak: number;
  lastActiveDate: string | null;
  viewedConversation: string[];
  solvedSentences: string[];
  solvedGrammar: string[];
  solvedVocab: string[]; // 단어 맞추기에서 맞힌 문제 (예전 기록에는 없어서 기본값 [])
  wrongNotes: WrongNote[];
}

const STORAGE_KEY = 'habla-b2-progress-v1';
export const DAILY_GOAL = 50;
export const XP_PER_LEVEL = 100;
export const XP = {
  conversation: 5,
  grammar: 10,
  retry: 5,
  sentence: { easy: 10, medium: 15, hard: 20 },
  writingComplete: 20, // 작문 완료
  writingReview: 10, // 첨삭 확인 (자동 점검 / Claude 첨삭 각각)
  writingFix: 5, // 작문 오류 고쳐 쓰기 성공
  oralTask: 15, // DELE 실전 회화 한 세트 완료
  patternLearned: 5, // 표현 카드 학습 완료
  patternQuiz: 5, // 표현 퀴즈 정답
  vocab: 5, // 단어 맞추기 정답
} as const;

const emptyProgress: Progress = {
  xp: 0,
  xpByDate: {},
  streak: 0,
  lastActiveDate: null,
  viewedConversation: [],
  solvedSentences: [],
  solvedGrammar: [],
  solvedVocab: [],
  wrongNotes: [],
};

export function dateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dateKey(d);
}

function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress;
    return { ...emptyProgress, ...JSON.parse(raw) };
  } catch {
    return emptyProgress;
  }
}

const LEVEL_TITLES = ['Principiante', 'Explorador', 'Conversador', 'Hablante', 'Aspirante B2', 'Maestro B2'];

export function levelInfo(xp: number) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const current = xp % XP_PER_LEVEL;
  const title = LEVEL_TITLES[Math.min(Math.floor((level - 1) / 3), LEVEL_TITLES.length - 1)];
  return { level, current, needed: XP_PER_LEVEL, title };
}

export function currentStreak(p: Progress): number {
  if (p.lastActiveDate === dateKey() || p.lastActiveDate === yesterdayKey()) return p.streak;
  return 0;
}

function withXp(p: Progress, amount: number): Progress {
  if (amount <= 0) return p;
  const today = dateKey();
  let streak = p.streak;
  if (p.lastActiveDate !== today) {
    streak = p.lastActiveDate === yesterdayKey() ? p.streak + 1 : 1;
  }
  return {
    ...p,
    xp: p.xp + amount,
    xpByDate: { ...p.xpByDate, [today]: (p.xpByDate[today] ?? 0) + amount },
    streak,
    lastActiveDate: today,
  };
}

function addUnique(list: string[], id: string): string[] {
  return list.includes(id) ? list : [...list, id];
}

function addWrong(p: Progress, type: WrongType, refId: string): Progress {
  const key = `${type}:${refId}`;
  const now = new Date().toISOString();
  const exists = p.wrongNotes.some((n) => n.key === key);
  const wrongNotes = exists
    ? p.wrongNotes.map((n) =>
        n.key === key ? { ...n, wrongCount: n.wrongCount + 1, addedAt: now } : n,
      )
    : [{ key, type, refId, addedAt: now, wrongCount: 1 }, ...p.wrongNotes];
  return { ...p, wrongNotes };
}

function markSolved(p: Progress, type: WrongType, id: string): Progress {
  if (type === 'pattern' || type === 'connector') return p; // 표현 학습 기록은 lib/patterns.tsx에 따로 저장
  if (type === 'vocab') return { ...p, solvedVocab: addUnique(p.solvedVocab, id) };
  return type === 'sentence'
    ? { ...p, solvedSentences: addUnique(p.solvedSentences, id) }
    : { ...p, solvedGrammar: addUnique(p.solvedGrammar, id) };
}

export interface Toast {
  id: number;
  text: string;
  kind: 'xp' | 'level';
}

interface ProgressContextValue {
  progress: Progress;
  toasts: Toast[];
  markConversationViewed: (id: string) => void;
  markOralTaskDone: (id: string) => void; // DELE 실전 회화 완료 (viewedConversation에 함께 저장)
  recordAnswer: (type: WrongType, id: string, correct: boolean, xp: number) => void;
  resolveWrongNote: (note: WrongNote) => void;
  removeWrongNote: (key: string) => void;
  awardXp: (amount: number) => void; // 작문 등 다른 기능에서 XP 지급
  saveToNotes: (type: WrongType, id: string) => void; // 틀리지 않아도 직접 오답노트에 저장 (연결어 등)
  isInNotes: (type: WrongType, id: string) => boolean;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const ref = useRef(progress);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  const pushToast = useCallback((text: string, kind: Toast['kind']) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2200);
  }, []);

  // 상태 변경 + (선택) XP 지급 + 알림
  const apply = useCallback(
    (fn: (p: Progress) => Progress, xp = 0) => {
      const before = ref.current.xp;
      const next = withXp(fn(ref.current), xp);
      ref.current = next;
      setProgress(next);
      if (xp > 0) {
        pushToast(`+${xp} XP`, 'xp');
        const newLevel = levelInfo(before + xp).level;
        if (newLevel > levelInfo(before).level) pushToast(`레벨 업 · Lv.${newLevel}`, 'level');
      }
    },
    [pushToast],
  );

  const markConversationViewed = useCallback(
    (id: string) => {
      if (ref.current.viewedConversation.includes(id)) return;
      apply((p) => ({ ...p, viewedConversation: addUnique(p.viewedConversation, id) }), XP.conversation);
    },
    [apply],
  );

  const markOralTaskDone = useCallback(
    (id: string) => {
      if (ref.current.viewedConversation.includes(id)) return;
      apply((p) => ({ ...p, viewedConversation: addUnique(p.viewedConversation, id) }), XP.oralTask);
    },
    [apply],
  );

  const recordAnswer = useCallback(
    (type: WrongType, id: string, correct: boolean, xp: number) => {
      if (correct) apply((p) => markSolved(p, type, id), xp);
      else apply((p) => addWrong(p, type, id));
    },
    [apply],
  );

  const resolveWrongNote = useCallback(
    (note: WrongNote) => {
      apply(
        (p) => ({
          ...markSolved(p, note.type, note.refId),
          wrongNotes: p.wrongNotes.filter((n) => n.key !== note.key),
        }),
        XP.retry,
      );
    },
    [apply],
  );

  const removeWrongNote = useCallback(
    (key: string) => apply((p) => ({ ...p, wrongNotes: p.wrongNotes.filter((n) => n.key !== key) })),
    [apply],
  );

  const awardXp = useCallback((amount: number) => apply((p) => p, amount), [apply]);

  const saveToNotes = useCallback(
    (type: WrongType, id: string) => {
      if (ref.current.wrongNotes.some((n) => n.key === `${type}:${id}`)) return;
      apply((p) => addWrong(p, type, id));
    },
    [apply],
  );

  const isInNotes = useCallback(
    (type: WrongType, id: string) => progress.wrongNotes.some((n) => n.key === `${type}:${id}`),
    [progress.wrongNotes],
  );

  return (
    <ProgressContext.Provider
      value={{ progress, toasts, markConversationViewed, markOralTaskDone, recordAnswer, resolveWrongNote, removeWrongNote, awardXp, saveToNotes, isInNotes }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
