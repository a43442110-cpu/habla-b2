import { useMemo, useState } from 'react';
import type { Pattern } from '../../types';
import { patterns } from '../../data';
import { shuffle } from '../../lib/utils';
import { Feedback } from '../common';
import type { QuizItemProps } from '../QuizRunner';

export type PatternQuizMode = 'meaning' | 'complete';

export interface PatternQuizItem {
  pattern: Pattern;
  mode: PatternQuizMode;
  exampleIdx: number;
}

const L = 'A-Za-zÀ-ÿ';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 스페인어 패턴을 보고 한국어 뜻 고르기
function MeaningQuiz({ item, onResult, onNext, isLast }: QuizItemProps<PatternQuizItem>) {
  const { pattern, exampleIdx } = item;
  const options = useMemo(() => {
    const others = shuffle(patterns.filter((p) => p.id !== pattern.id && p.ko !== pattern.ko)).slice(0, 3);
    return shuffle([pattern.ko, ...others.map((o) => o.ko)]);
  }, [pattern]);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const locked = status !== 'idle';
  const ex = pattern.examples[exampleIdx];

  const check = () => {
    const ok = selected === pattern.ko;
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok);
  };

  return (
    <div className="quiz card">
      <p className="eyebrow">Patrones · 뜻 고르기</p>
      <p className="quiz-instruction">이 표현의 뜻은 무엇일까요?</p>
      <div className="prompt-block">
        <p>{pattern.es}</p>
      </div>
      <p className="muted">
        예문: <em>{ex.es}</em>
      </p>
      <div className="options options-wide">
        {options.map((opt) => {
          let cls = 'option';
          if (selected === opt) cls += ' selected';
          if (locked && opt === pattern.ko) cls += ' correct';
          if (locked && selected === opt && opt !== pattern.ko) cls += ' wrong';
          return (
            <button key={opt} type="button" className={cls} disabled={locked} onClick={() => setSelected(opt)}>
              {opt}
            </button>
          );
        })}
      </div>
      {!locked ? (
        <div className="quiz-actions">
          <button className="btn btn-primary" onClick={check} disabled={!selected}>
            확인
          </button>
        </div>
      ) : (
        <Feedback ok={status === 'correct'} onNext={onNext} isLast={isLast}>
          <p>
            <strong>{pattern.es}</strong> = {pattern.ko}
          </p>
          <p className="small">{ex.ko}</p>
        </Feedback>
      )}
    </div>
  );
}

// 한국어 문장을 보고 스페인어 문장의 빈칸(패턴)을 단어 카드로 완성하기
function CompleteQuiz({ item, onResult, onNext, isLast }: QuizItemProps<PatternQuizItem>) {
  const { pattern, exampleIdx } = item;
  const ex = pattern.examples[exampleIdx];
  const coreWords = pattern.core.toLowerCase().split(' ');
  const cards = useMemo(() => {
    const pool = shuffle(
      patterns
        .filter((p) => p.id !== pattern.id)
        .flatMap((p) => p.core.toLowerCase().split(' '))
        .filter((w) => !coreWords.includes(w) && w.length > 2),
    );
    const distractors = [...new Set(pool)].slice(0, coreWords.length > 2 ? 3 : 2);
    return shuffle([...coreWords, ...distractors]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pattern]);
  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const locked = status !== 'idle';

  const m = new RegExp(`(?<![${L}])${esc(pattern.core)}(?![${L}])`, 'i').exec(ex.es);
  const before = m ? ex.es.slice(0, m.index) : '';
  const after = m ? ex.es.slice(m.index + m[0].length) : ex.es;
  const filled = picked.map((i) => cards[i]).join(' ');

  const check = () => {
    const ok = filled.toLowerCase() === pattern.core.toLowerCase();
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok);
  };

  return (
    <div className="quiz card">
      <p className="eyebrow">Patrones · 문장 완성</p>
      <p className="quiz-instruction">한국어 뜻에 맞게 스페인어 문장을 완성하세요</p>
      <div className="prompt-block">
        <p>{ex.ko}</p>
      </div>
      <p className="grammar-sentence">
        {before}
        <span className={`blank ${filled ? 'filled' : ''}`}>{filled || ' '.repeat(8)}</span>
        {after}
      </p>
      <div className="word-bank">
        {cards.map((w, i) => (
          <button key={i} type="button" className={`word-card ${picked.includes(i) ? 'used' : ''}`} disabled={picked.includes(i) || locked} onClick={() => setPicked((p) => [...p, i])}>
            {w}
          </button>
        ))}
      </div>
      {!locked ? (
        <div className="quiz-actions">
          <button className="btn btn-ghost" onClick={() => setPicked([])} disabled={picked.length === 0}>
            초기화
          </button>
          <button className="btn btn-primary" onClick={check} disabled={picked.length === 0}>
            확인
          </button>
        </div>
      ) : (
        <Feedback ok={status === 'correct'} onNext={onNext} isLast={isLast}>
          <p>
            정답: <strong>{ex.es}</strong>
          </p>
          <p className="small">
            {pattern.es} = {pattern.ko}
          </p>
        </Feedback>
      )}
    </div>
  );
}

export function PatternQuiz(props: QuizItemProps<PatternQuizItem>) {
  return props.item.mode === 'meaning' ? <MeaningQuiz {...props} /> : <CompleteQuiz {...props} />;
}

export function makeQuizItems(list: Pattern[], mode: PatternQuizMode | 'mix', count = 10): PatternQuizItem[] {
  return shuffle(list)
    .slice(0, count)
    .map((p, i) => ({
      pattern: p,
      mode: mode === 'mix' ? (i % 2 === 0 ? 'meaning' : 'complete') : mode,
      exampleIdx: Math.floor(Math.random() * p.examples.length),
    }));
}
