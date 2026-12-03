import { useMemo, useRef, useState, type FormEvent } from 'react';
import type { GrammarItem, GrammarType } from '../types';
import { normalizeAnswer, shuffle } from '../lib/utils';
import { Feedback } from './common';
import { Icon } from './Icon';
import type { QuizItemProps } from './QuizRunner';

export const GRAMMAR_TYPE_LABEL: Record<GrammarType, string> = {
  choice: '객관식',
  blank: '빈칸 채우기',
  conjugation: '동사 활용',
  correction: '오류 수정',
};

const ACCENTS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü'];

function SentenceWithBlank({ text, fill }: { text: string; fill?: string }) {
  const [before, after] = text.split('___');
  if (after === undefined) return <>{text}</>;
  return (
    <>
      {before}
      <span className={`blank ${fill ? 'filled' : ''}`}>{fill || '     '}</span>
      {after}
    </>
  );
}

function Highlighted({ text, part }: { text: string; part?: string }) {
  if (!part || !text.includes(part)) return <>{text}</>;
  const idx = text.indexOf(part);
  return (
    <>
      {text.slice(0, idx)}
      <mark className="wrong-mark">{part}</mark>
      {text.slice(idx + part.length)}
    </>
  );
}

export function GrammarQuiz({ item, onResult, onNext, isLast }: QuizItemProps<GrammarItem>) {
  const isChoice = item.type === 'choice' || item.type === 'correction';
  const options = useMemo(() => (item.options ? shuffle(item.options) : []), [item]);
  const [selected, setSelected] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);
  const locked = status !== 'idle';
  const given = isChoice ? selected ?? '' : text;

  const check = (e?: FormEvent) => {
    e?.preventDefault();
    if (!given.trim() || locked) return;
    const ok = item.answers.some((a) => normalizeAnswer(a) === normalizeAnswer(given));
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok);
  };

  const insertChar = (ch: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + ch + text.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + 1, start + 1);
    });
  };

  return (
    <form className="quiz card" onSubmit={check}>
      <p className="eyebrow">Gramática · {GRAMMAR_TYPE_LABEL[item.type]}</p>

      {item.type === 'correction' ? (
        <>
          <p className="quiz-instruction">{item.question}</p>
          <p className="grammar-sentence wrong-sentence">
            <Highlighted text={item.wrongSentence ?? ''} part={item.wrongPart} />
          </p>
        </>
      ) : (
        <>
          <p className="quiz-instruction">
            {item.type === 'choice' && '빈칸에 알맞은 것을 고르세요'}
            {item.type === 'blank' && '빈칸에 알맞은 단어를 쓰세요'}
            {item.type === 'conjugation' && '괄호 속 동사를 알맞게 활용하세요'}
          </p>
          <p className="grammar-sentence">
            <SentenceWithBlank text={item.question} fill={isChoice ? selected ?? undefined : text} />
          </p>
          {(item.verb || item.hint) && (
            <div className="hint-row">
              {item.verb && (
                <span className="chip">
                  동사 <strong>{item.verb}</strong>
                </span>
              )}
              {item.hint && <span className="chip chip-soft">{item.hint}</span>}
            </div>
          )}
        </>
      )}

      {isChoice ? (
        <div className={`options ${item.type === 'correction' ? 'options-wide' : ''}`}>
          {options.map((opt) => {
            const isAnswer = item.answers.includes(opt);
            let cls = 'option';
            if (selected === opt) cls += ' selected';
            if (locked && isAnswer) cls += ' correct';
            if (locked && selected === opt && !isAnswer) cls += ' wrong';
            return (
              <button type="button" key={opt} className={cls} disabled={locked} onClick={() => setSelected(opt)}>
                {opt}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="text-answer">
          <input
            ref={inputRef}
            className="text-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={locked}
            placeholder="여기에 입력하세요"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <div className="accent-row">
            {ACCENTS.map((ch) => (
              <button type="button" key={ch} className="accent-btn" disabled={locked} onClick={() => insertChar(ch)}>
                {ch}
              </button>
            ))}
          </div>
        </div>
      )}

      {!locked ? (
        <div className="quiz-actions">
          <button type="submit" className="btn btn-primary" disabled={!given.trim()}>
            확인
          </button>
        </div>
      ) : (
        <Feedback ok={status === 'correct'} onNext={onNext} isLast={isLast}>
          {status === 'wrong' && (
            <p>
              정답: <strong>{item.answers.join(' / ')}</strong>
            </p>
          )}
          <p className="explanation">
            <Icon name="bulb" size={16} />
            <span>{item.explanation}</span>
          </p>
        </Feedback>
      )}
    </form>
  );
}
