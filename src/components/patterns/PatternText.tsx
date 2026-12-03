// 모범답안의 B2 문장 패턴을 핑크색으로 강조하고, 누르면 학습 카드를 엽니다.
import { Fragment } from 'react';
import { patterns } from '../../data';
import { patternsIn, splitByPatterns } from '../../lib/patternMatch';
import { usePatterns } from '../../lib/patterns';

function Highlighted({ text, bold }: { text: string; bold?: boolean }) {
  const { openPattern } = usePatterns();
  return (
    <>
      {splitByPatterns(text).map((s, i) =>
        s.patternId ? (
          <button key={i} type="button" className="pattern-hl" onClick={() => openPattern(s.patternId!)} title="표현 카드 보기">
            {s.text}
          </button>
        ) : bold ? (
          <strong key={i} className="key-expr">
            {s.text}
          </strong>
        ) : (
          <Fragment key={i}>{s.text}</Fragment>
        ),
      )}
    </>
  );
}

// 한 문단: 기존 데이터의 **굵게** 표시도 함께 처리
export function PatternText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <Highlighted key={i} text={part.slice(2, -2)} bold />
        ) : (
          <Highlighted key={i} text={part} />
        ),
      )}
    </>
  );
}

// 여러 문단 (줄바꿈 기준)
export function PatternParagraphs({ text }: { text: string }) {
  return (
    <div className="paragraphs">
      {text.split(/\n/).map((line, i) =>
        line.trim() ? (
          <p key={i}>
            <PatternText text={line} />
          </p>
        ) : (
          <div key={i} className="para-gap" />
        ),
      )}
    </div>
  );
}

// "이 답안에 쓰인 B2 패턴" 목록
export function UsedPatterns({ texts }: { texts: string[] }) {
  const { openPattern } = usePatterns();
  const ids = patternsIn(...texts);
  if (ids.length === 0) return null;
  return (
    <div className="used-patterns">
      <p className="eyebrow">Patrones · 이 답안에 쓰인 B2 패턴 {ids.length}개</p>
      <div className="chip-wrap">
        {ids.map((id) => {
          const p = patterns.find((x) => x.id === id)!;
          return (
            <button key={id} type="button" className="pattern-chip" onClick={() => openPattern(id)}>
              {p.es}
            </button>
          );
        })}
      </div>
      <p className="muted small">핑크색 표현을 누르면 학습 카드가 열려요.</p>
    </div>
  );
}
