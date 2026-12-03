import type { ReactNode } from 'react';
import { Icon } from './Icon';

// **굵게** 표시된 부분을 B2 핵심 표현으로 강조합니다.
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={i} className="key-expr">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function ProgressBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const pct = max === 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  onBack,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  onBack?: () => void;
}) {
  return (
    <header className="page-header">
      {onBack && (
        <button className="back-btn" onClick={onBack} aria-label="뒤로 가기">
          <Icon name="arrowLeft" />
        </button>
      )}
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
    </header>
  );
}

export function Feedback({
  ok,
  children,
  onNext,
  isLast,
}: {
  ok: boolean;
  children?: ReactNode;
  onNext: () => void;
  isLast: boolean;
}) {
  return (
    <div className={`feedback ${ok ? 'ok' : 'bad'}`}>
      <div className="feedback-title">
        <Icon name={ok ? 'check' : 'x'} />
        {ok ? '정답이에요' : '아쉬워요 · 오답노트에 저장했어요'}
      </div>
      {children}
      <button type="button" className={`btn ${ok ? 'btn-success' : 'btn-danger'}`} onClick={onNext} autoFocus>
        {isLast ? '결과 보기' : '다음'}
        <Icon name="arrowRight" size={16} />
      </button>
    </div>
  );
}
