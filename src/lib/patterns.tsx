// 문장 패턴 학습 기록(즐겨찾기, 학습 완료, 퀴즈 기록)을 저장합니다.
// 기존 기록과 섞이지 않도록 'habla-b2-patterns-v1'에 따로 저장해요.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useProgress, XP } from './progress';

const STORAGE_KEY = 'habla-b2-patterns-v1';

export interface PatternState {
  favorites: string[];
  learned: string[];
  stats: Record<string, { correct: number; wrong: number }>;
}

const empty: PatternState = { favorites: [], learned: [], stats: {} };

function load(): PatternState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

interface PatternContextValue {
  state: PatternState;
  toggleFavorite: (id: string) => void;
  markLearned: (id: string) => void;
  recordQuiz: (id: string, correct: boolean) => void;
  openPattern: (id: string | null) => void; // 하이라이트를 누르면 카드 열기
  openId: string | null;
}

const PatternContext = createContext<PatternContextValue | null>(null);

export function PatternProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PatternState>(load);
  const [openId, setOpenId] = useState<string | null>(null);
  const ref = useRef(state);
  const { awardXp, recordAnswer } = useProgress();

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const update = useCallback((fn: (s: PatternState) => PatternState) => {
    ref.current = fn(ref.current);
    setState(ref.current);
  }, []);

  const toggleFavorite = useCallback(
    (id: string) =>
      update((s) => ({
        ...s,
        favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id],
      })),
    [update],
  );

  const markLearned = useCallback(
    (id: string) => {
      if (ref.current.learned.includes(id)) return;
      update((s) => ({ ...s, learned: [...s.learned, id] }));
      awardXp(XP.patternLearned);
    },
    [update, awardXp],
  );

  // 퀴즈 결과: 틀리면 기존 오답노트(progress)에 'pattern' 유형으로 저장
  const recordQuiz = useCallback(
    (id: string, correct: boolean) => {
      update((s) => {
        const prev = s.stats[id] ?? { correct: 0, wrong: 0 };
        return { ...s, stats: { ...s.stats, [id]: correct ? { ...prev, correct: prev.correct + 1 } : { ...prev, wrong: prev.wrong + 1 } } };
      });
      recordAnswer('pattern', id, correct, correct ? XP.patternQuiz : 0);
    },
    [update, recordAnswer],
  );

  return (
    <PatternContext.Provider value={{ state, toggleFavorite, markLearned, recordQuiz, openPattern: setOpenId, openId }}>
      {children}
    </PatternContext.Provider>
  );
}

export function usePatterns(): PatternContextValue {
  const ctx = useContext(PatternContext);
  if (!ctx) throw new Error('usePatterns must be used inside PatternProvider');
  return ctx;
}
