import { useMemo, useState } from 'react';
import type { Connector, VocabItem, VocabType } from '../../types';
import { connectors, essays, topics } from '../../data';
import { shuffle } from '../../lib/utils';
import { useProgress } from '../../lib/progress';
import { Feedback } from '../common';
import { Icon } from '../Icon';
import type { QuizItemProps } from '../QuizRunner';

export const VOCAB_TYPE: Record<VocabType, { ko: string; es: string; instruction: string; desc: string }> = {
  hueco: { ko: '빈칸 단어', es: 'Huecos', instruction: '빈칸에 들어갈 가장 알맞은 말을 고르세요', desc: '스페인어 문장 속 빈칸에 맞는 단어 고르기' },
  sinonimo: { ko: '유의어', es: 'Sinónimos', instruction: '밑줄 친 말과 문맥상 뜻이 가장 가까운 것을 고르세요', desc: '문맥 속에서 같은 뜻의 표현 찾기' },
  expresion: { ko: '뜻 → 표현', es: 'Expresiones', instruction: '한국어 뜻에 맞는 스페인어 표현을 고르세요', desc: '한국어 의미를 보고 스페인어 표현 완성하기' },
  intruso: { ko: '어울리지 않는 말', es: 'El intruso', instruction: '빈칸에 들어갈 수 없는 것을 하나 고르세요', desc: '문장에 맞지 않는 단어 찾기' },
  'verbo-prep': { ko: '동사 + 전치사', es: 'Verbo + preposición', instruction: '빈칸에 알맞은 전치사를 고르세요', desc: 'soñar con, tardar en 같은 짝 익히기' },
  conector: { ko: '연결어', es: 'Conectores', instruction: '앞 문장과 논리가 맞는 연결어를 고르세요', desc: '작문·회화의 논리를 잇는 연결어' },
};

export const AREA_LABEL = { oral: '회화', escrito: '작문' } as const;

// 출처 표시: 회화 질문 또는 작문 예시 제목
export function sourceLabel(source: string): string {
  const [kind, id] = source.split(':');
  if (kind === 'essay') {
    const e = essays.find((x) => x.id === id);
    return e ? `작문 예시 · ${e.title}` : '작문 예시';
  }
  for (const t of topics) {
    if (t.questions.some((q) => q.id === id)) return `회화 · ${t.name}`;
  }
  return '회화';
}

// 연결어 문제의 정답과 같은 연결어 카드 찾기 (오답노트 저장용)
export function connectorFor(answer: string): Connector | undefined {
  const a = answer.toLowerCase();
  return connectors.find((c) => c.es.toLowerCase().split(/\s*[/…]\s*/).some((part) => part.trim() === a));
}

function SaveConnectorButton({ connector }: { connector: Connector }) {
  const { saveToNotes, isInNotes } = useProgress();
  const saved = isInNotes('connector', connector.id);
  return (
    <button type="button" className="btn btn-ghost small-btn save-note-btn" disabled={saved} onClick={() => saveToNotes('connector', connector.id)}>
      <Icon name={saved ? 'check' : 'notebook'} size={15} />
      {saved ? `‘${connector.es}’ 오답노트에 저장됨` : `‘${connector.es}’ 오답노트에 저장`}
    </button>
  );
}

export function VocabQuiz({ item, onResult, onNext, isLast }: QuizItemProps<VocabItem>) {
  const options = useMemo(() => shuffle(item.options), [item]);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const locked = status !== 'idle';
  const meta = VOCAB_TYPE[item.type];
  const [before, after] = item.es.split('___');
  const full = item.es.replace('___', item.fill);
  const conn = item.type === 'conector' ? connectorFor(item.answer) : undefined;

  const check = () => {
    const ok = selected === item.answer;
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok);
  };

  // 빈칸 자리: 유의어 문제는 원래 단어를 밑줄로, 나머지는 선택한 답(또는 빈칸)
  const slot =
    item.type === 'sinonimo' ? (
      <span className="vocab-target">{item.fill}</span>
    ) : (
      <span className={`blank ${selected && item.type !== 'intruso' ? 'filled' : ''}`}>
        {item.type !== 'intruso' && selected ? selected : ' '.repeat(8)}
      </span>
    );

  return (
    <div className="quiz card">
      <div className="vocab-head">
        <p className="eyebrow" style={{ margin: 0 }}>
          {meta.es} · {meta.ko}
        </p>
        <span className={`area-tag area-${item.area}`}>{AREA_LABEL[item.area]}</span>
      </div>
      <p className="quiz-instruction">{meta.instruction}</p>
      {item.prompt && (
        <div className="prompt-block">
          <p>{item.prompt}</p>
        </div>
      )}
      {item.before && <p className="vocab-before">{item.before}</p>}
      <p className="grammar-sentence">
        {before}
        {slot}
        {after}
      </p>
      <div className="options options-wide">
        {options.map((opt) => {
          let cls = 'option';
          if (selected === opt) cls += ' selected';
          if (locked && opt === item.answer) cls += ' correct';
          if (locked && selected === opt && opt !== item.answer) cls += ' wrong';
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
            정답: <strong>{item.answer}</strong> — {item.explain}
          </p>
          <div className="vocab-full">
            <p className="es">{full}</p>
            <p className="small">{item.ko}</p>
          </div>
          <ul className="why-list">
            {item.options
              .filter((o) => o !== item.answer)
              .map((o) => (
                <li key={o}>
                  <strong>{o}</strong> {item.type === 'intruso' ? '(들어갈 수 있음)' : '✕'} — {item.why[o]}
                </li>
              ))}
          </ul>
          <div className="vocab-extra">
            <p className="eyebrow plain">추가 예문</p>
            <p className="es">{item.extra.es}</p>
            <p className="small">{item.extra.ko}</p>
          </div>
          <p className="muted small">
            출처: {sourceLabel(item.source)} · 주제: {item.topic}
          </p>
          {conn && <SaveConnectorButton connector={conn} />}
        </Feedback>
      )}
    </div>
  );
}

export interface ConnectorQuizItem {
  connector: Connector;
}

// 오답노트에 저장한 연결어 복습: 연결어를 보고 뜻·기능 고르기
export function ConnectorQuiz({ item, onResult, onNext, isLast }: QuizItemProps<ConnectorQuizItem>) {
  const c = item.connector;
  const label = (x: Connector) => `${x.ko} (${x.func})`;
  const options = useMemo(() => {
    // 기능이 같은 계열(추가 ↔ 추가(부정적), 결과 ↔ 결과·방법)은 헷갈리므로 오답 보기에서 제외
    const family = (f: string) => f.split(/[·(]/)[0].trim();
    const others = shuffle(connectors.filter((x) => x.id !== c.id && family(x.func) !== family(c.func))).slice(0, 3);
    return shuffle([c, ...others]);
  }, [c]);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const locked = status !== 'idle';

  const check = () => {
    const ok = selected === c.id;
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok);
  };

  return (
    <div className="quiz card">
      <p className="eyebrow">Conectores · 연결어 복습</p>
      <p className="quiz-instruction">이 연결어의 뜻과 기능은 무엇일까요?</p>
      <div className="prompt-block">
        <p>{c.es}</p>
      </div>
      <div className="options options-wide">
        {options.map((o) => {
          let cls = 'option';
          if (selected === o.id) cls += ' selected';
          if (locked && o.id === c.id) cls += ' correct';
          if (locked && selected === o.id && o.id !== c.id) cls += ' wrong';
          return (
            <button key={o.id} type="button" className={cls} disabled={locked} onClick={() => setSelected(o.id)}>
              {label(o)}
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
            <strong>{c.es}</strong> = {label(c)}
          </p>
          <div className="vocab-full">
            <p className="es">{c.example.es}</p>
            <p className="small">{c.example.ko}</p>
          </div>
          <p className="small">{c.tip}</p>
        </Feedback>
      )}
    </div>
  );
}
