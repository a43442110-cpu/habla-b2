import { useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import { ProgressBar } from './common';

export interface QuizItemProps<T> {
  item: T;
  onResult: (correct: boolean) => void;
  onNext: () => void;
  isLast: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

// 여러 문제를 순서대로 풀게 해 주는 공통 진행 화면
export function QuizRunner<T>({
  items,
  getKey,
  title,
  onExit,
  onResult,
  renderItem,
}: {
  items: T[];
  getKey: (item: T) => string;
  title: string;
  onExit: () => void;
  onResult: (item: T, correct: boolean) => void;
  renderItem: (props: QuizItemProps<T>) => ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [round, setRound] = useState(0);
  const answered = useRef(new Set<string>());

  const restart = () => {
    setIndex(0);
    setCorrectCount(0);
    setFinished(false);
    setRound((r) => r + 1);
    answered.current = new Set();
  };

  if (items.length === 0) {
    return (
      <div className="card center empty">
        <p>풀 문제가 없어요.</p>
        <button className="btn btn-primary" onClick={onExit}>
          돌아가기
        </button>
      </div>
    );
  }

  if (finished) {
    const ratio = correctCount / items.length;
    return (
      <div className="card summary center pop-in">
        <p className="eyebrow">Completado · {title}</p>
        <h2>{ratio === 1 ? '¡Perfecto!' : ratio >= 0.6 ? '¡Muy bien!' : '¡Ánimo!'}</h2>
        <p className="summary-score">
          {correctCount}
          <span> / {items.length}</span>
        </p>
        <p className="muted">
          {ratio === 1 ? '모든 문제를 맞혔어요.' : ratio >= 0.6 ? '잘했어요. 틀린 문제만 한 번 더 확인해 보세요.' : '조금만 더 연습해 봐요.'}
        </p>
        {correctCount < items.length && <p className="muted small">틀린 문제는 오답노트에서 다시 풀 수 있어요.</p>}
        <div className="row-buttons">
          <button className="btn btn-ghost" onClick={restart}>
            <Icon name="repeat" size={16} /> 다시 하기
          </button>
          <button className="btn btn-primary" onClick={onExit}>
            돌아가기
          </button>
        </div>
      </div>
    );
  }

  const item = items[index];
  const key = getKey(item);
  const isLast = index === items.length - 1;

  return (
    <div className="quiz-runner">
      <div className="quiz-top">
        <button className="close-btn" onClick={onExit} aria-label="그만하기">
          <Icon name="x" />
        </button>
        <ProgressBar value={index} max={items.length} />
        <span className="quiz-count">
          {pad(index + 1)}
          <span> / {pad(items.length)}</span>
        </span>
      </div>
      <p className="eyebrow quiz-title">{title}</p>
      <div key={`${round}-${key}`} className="slide-in">
        {renderItem({
          item,
          isLast,
          onResult: (correct) => {
            if (answered.current.has(key)) return;
            answered.current.add(key);
            if (correct) setCorrectCount((c) => c + 1);
            onResult(item, correct);
          },
          onNext: () => (isLast ? setFinished(true) : setIndex((i) => i + 1)),
        })}
      </div>
    </div>
  );
}
