import { useMemo, useState } from 'react';
import type { Difficulty, SentenceItem } from '../types';
import { shuffle } from '../lib/utils';
import { Feedback } from './common';
import type { QuizItemProps } from './QuizRunner';

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: '쉬움',
  medium: '보통',
  hard: '어려움',
};

function makeCards(item: SentenceItem): string[] {
  const words = [...item.es.split(' '), ...(item.distractors ?? [])];
  let cards = shuffle(words);
  // 처음부터 정답 순서로 섞이는 것을 방지
  for (let tries = 0; tries < 5 && cards.slice(0, item.es.split(' ').length).join(' ') === item.es; tries++) {
    cards = shuffle(words);
  }
  return cards;
}

export function SentenceQuiz({ item, onResult, onNext, isLast }: QuizItemProps<SentenceItem>) {
  const cards = useMemo(() => makeCards(item), [item]);
  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const locked = status !== 'idle';

  const pick = (i: number) => !locked && setPicked((p) => (p.includes(i) ? p : [...p, i]));
  const unpick = (i: number) => !locked && setPicked((p) => p.filter((x) => x !== i));

  const check = () => {
    const ok = picked.map((i) => cards[i]).join(' ') === item.es;
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok);
  };

  return (
    <div className="quiz card">
      <p className="eyebrow">
        Ordena la frase · {DIFFICULTY_LABEL[item.difficulty]}
      </p>
      <p className="quiz-instruction">이 문장을 스페인어로 완성하세요</p>
      <div className="prompt-block">
        <p>{item.ko}</p>
      </div>

      <div className={`answer-zone ${status}`}>
        {picked.length === 0 && <span className="placeholder">아래 단어 카드를 순서대로 눌러 보세요</span>}
        {picked.map((i) => (
          <button key={i} className="word-card" onClick={() => unpick(i)} disabled={locked}>
            {cards[i]}
          </button>
        ))}
      </div>

      <div className="word-bank">
        {cards.map((word, i) => (
          <button
            key={i}
            className={`word-card ${picked.includes(i) ? 'used' : ''}`}
            disabled={picked.includes(i) || locked}
            onClick={() => pick(i)}
          >
            {word}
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
          {status === 'wrong' && (
            <p>
              정답: <strong>{item.es}</strong>
            </p>
          )}
        </Feedback>
      )}
    </div>
  );
}
