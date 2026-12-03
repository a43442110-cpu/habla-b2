import { useState } from 'react';
import type { Essay } from '../../types';
import { essays, writingCriteria } from '../../data';
import { navigate } from '../../lib/router';
import { useWriting, type WritingSubmission } from '../../lib/writing';
import { Icon } from '../Icon';
import { PageHeader, ProgressBar } from '../common';
import { textTypeLabel } from './PromptCard';

// [[ ]] 로 표시한 부분을 보라색 형광펜으로 그립니다.
export function HighlightText({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\])/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('[[') ? (
          <mark key={i} className="essay-hl">
            {part.slice(2, -2)}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function EssayParagraphs({ text, title }: { text: string; title?: string }) {
  return (
    <div className="paragraphs essay-text">
      {text
        .split(/\n/)
        .map((line, i) =>
          !line.trim() ? (
            <div key={i} className="para-gap" />
          ) : i === 0 && title && line.trim() === title ? (
            <h3 key={i} className="essay-title">
              {line}
            </h3>
          ) : (
            <p key={i}>
              <HighlightText text={line} />
            </p>
          ),
        )}
    </div>
  );
}

export function essayWordCount(e: Essay): number {
  return e.text.replace(/\[\[|\]\]/g, '').split(/\s+/).filter((w) => /[A-Za-zÀ-ÿ0-9]/.test(w)).length;
}

const FIELDS = [...new Set(essays.map((e) => e.field))];

export function EssayList() {
  const [field, setField] = useState<string>('all');
  const list = field === 'all' ? essays : essays.filter((e) => e.field === field);
  return (
    <div className="page">
      <PageHeader
        eyebrow="Modelos · 심화 학습"
        title="작문 심화 예시"
        subtitle="8개 분야 24편 · 각 약 350단어. 보라색 형광펜은 다른 주제에도 그대로 쓸 수 있는 문장 틀이에요."
        onBack={() => navigate('writing')}
      />
      <p className="notice">
        <Icon name="info" size={16} />
        <span>
          실제 DELE B2 작문은 과제당 <strong>150–180단어</strong>예요. 이 예시들은 표현과 구조를 넉넉히 익히기 위한 <strong>심화 학습용(약 350단어)</strong>이고, 각 글의 ‘과제 수행’ 분석에 시험 분량으로 줄이는 방법을 적어 두었어요.
        </span>
      </p>
      <div className="filter-row" role="tablist" aria-label="분야">
        <button className={`chip-btn ${field === 'all' ? 'on' : ''}`} onClick={() => setField('all')}>
          전체 {essays.length}
        </button>
        {FIELDS.map((f) => (
          <button key={f} className={`chip-btn ${field === f ? 'on' : ''}`} onClick={() => setField(f)}>
            {essays.find((e) => e.field === f)!.fieldKo} · {f}
          </button>
        ))}
      </div>
      <div className="writing-prompt-list">
        {list.map((e) => (
          <button key={e.id} className="writing-prompt-item" onClick={() => navigate(`writing/e/${e.id}`)}>
            <div>
              <p className="eyebrow plain" style={{ margin: 0 }}>
                {e.fieldKo} · {e.subtopic} · {textTypeLabel(e.textType)}
              </p>
              <strong>{e.title}</strong>
              <small className="muted">{e.titleKo}</small>
            </div>
            <div className="wp-status">
              <span className="tag essay-tag">형광펜 {e.reusable.length}</span>
              <span className="muted small num">{essayWordCount(e)}단어</span>
              <span className="go">
                읽기 <Icon name="arrowRight" size={15} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function EssayDetail({ id }: { id: string }) {
  const essay = essays.find((e) => e.id === id);
  const [showKo, setShowKo] = useState(false);
  if (!essay) {
    return (
      <div className="page">
        <div className="card center empty">
          <p>예시를 찾을 수 없어요.</p>
          <button className="btn btn-primary" onClick={() => navigate('writing/e')}>
            예시 목록으로
          </button>
        </div>
      </div>
    );
  }
  const idx = essays.indexOf(essay);
  const prev = essays[idx - 1];
  const next = essays[idx + 1];
  const isArticle = !essay.text.startsWith('Estimad') && !essay.text.startsWith('Señor');

  return (
    <div className="page narrow">
      <PageHeader eyebrow={`${essay.fieldKo} · ${essay.field} · ${essay.subtopic}`} title={essay.titleKo} onBack={() => navigate('writing/e')} />

      <section className="card prompt-card">
        <p className="eyebrow">
          {textTypeLabel(essay.textType)} · 심화 학습용 약 {essayWordCount(essay)}단어 <span className="muted">(시험은 150–180단어)</span>
        </p>
        <p className="es-situation">{essay.situation}</p>
        <ul className="bullet-list essay-bullets">
          {essay.bullets.map((b) => (
            <li key={b.es}>
              {b.es} <small className="muted">{b.ko}</small>
            </li>
          ))}
        </ul>
        <p className="small muted">{essay.situationKo}</p>
        <dl className="purpose-box">
          <div>
            <dt>목적</dt>
            <dd>{essay.purpose}</dd>
          </div>
          <div>
            <dt>독자</dt>
            <dd>{essay.audience}</dd>
          </div>
        </dl>
      </section>

      <section className="card model-es">
        <div className="essay-toolbar">
          <span className="hl-legend">
            <mark className="essay-hl">보라색 형광펜</mark> = 다른 주제에도 쓰는 문장 틀
          </span>
          <button className="btn btn-ghost small-btn" onClick={() => setShowKo((v) => !v)}>
            {showKo ? '번역 숨기기' : '한국어 번역 보기'}
          </button>
        </div>
        <EssayParagraphs text={essay.text} title={isArticle ? essay.title : undefined} />
        {showKo && (
          <div className="essay-ko">
            <p className="eyebrow plain">한국어 번역</p>
            <div className="paragraphs">
              {essay.textKo.split(/\n/).map((l, i) => (l.trim() ? <p key={i}>{l}</p> : <div key={i} className="para-gap" />))}
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <p className="eyebrow">Expresiones reutilizables</p>
        <h2>재사용 표현 {essay.reusable.length}개</h2>
        <ol className="reuse-list">
          {essay.reusable.map((r) => (
            <ReusableItem key={r.template} r={r} />
          ))}
        </ol>
      </section>

      <section className="card">
        <p className="eyebrow">Análisis · 7개 기준</p>
        <h2>이 글은 기준을 어떻게 충족할까?</h2>
        <p className="muted small">요청하신 7개 학습 기준으로 분석했어요. 같은 기준으로 내 글을 자기 평가할 수 있어요(작문 제출 후 첨삭 화면).</p>
        <div className="criteria-list">
          {writingCriteria.map((c) => {
            const a = essay.criteria[c.id];
            return (
              <details key={c.id} className="guide criterion">
                <summary>
                  <strong>{c.es}</strong> <span className="muted">{c.ko}</span>
                </summary>
                <p className="small muted">{c.desc}</p>
                <p>
                  <span className="crit-label ok">충족</span> {a.meets}
                </p>
                <div className="crit-examples">
                  {a.examples.map((ex) => (
                    <p key={ex} className="example">
                      {ex}
                    </p>
                  ))}
                </div>
                <p>
                  <span className="crit-label up">더 좋게</span> {a.improve}
                </p>
              </details>
            );
          })}
        </div>
      </section>

      <div className="row-buttons pc-nav">
        <button className="btn btn-ghost" disabled={!prev} onClick={() => prev && navigate(`writing/e/${prev.id}`)}>
          <Icon name="arrowLeft" size={16} /> 이전 예시
        </button>
        <button className="btn btn-ghost" disabled={!next} onClick={() => next && navigate(`writing/e/${next.id}`)}>
          다음 예시 <Icon name="arrowRight" size={16} />
        </button>
      </div>
    </div>
  );
}

function ReusableItem({ r, essay }: { r: Essay['reusable'][number]; essay?: Essay }) {
  return (
    <li className="reuse-item">
      <p className="reuse-template">
        <mark className="essay-hl">{r.template}</mark>
      </p>
      <p className="small">
        <strong>{r.ko}</strong>
      </p>
      <p className="small muted">어울리는 주제: {r.topics}</p>
      <div className="reuse-example">
        <p className="es">{r.example.es}</p>
        <p className="small muted">{r.example.ko}</p>
      </div>
      {essay && (
        <button className="link-btn small" onClick={() => navigate(`writing/e/${essay.id}`)}>
          원문: {essay.title} <Icon name="arrowRight" size={13} />
        </button>
      )}
    </li>
  );
}

// 표현 메뉴 > 형광펜 표현 모음: 24편의 재사용 표현을 한곳에서 복습
export function HighlightCollection() {
  const [field, setField] = useState<string>('all');
  const [hideKo, setHideKo] = useState(false);
  const list = (field === 'all' ? essays : essays.filter((e) => e.field === field)).flatMap((e) => e.reusable.map((r) => ({ r, e })));
  return (
    <div className="page">
      <PageHeader
        eyebrow="Expresiones reutilizables"
        title="형광펜 표현 모음"
        subtitle="작문 심화 예시 24편에서 보라색으로 표시한 문장 틀을 모았어요. 다른 주제에 바꿔 넣는 연습을 해 보세요."
        onBack={() => navigate('patterns')}
      />
      <div className="filter-row" role="tablist" aria-label="분야">
        <button className={`chip-btn ${field === 'all' ? 'on' : ''}`} onClick={() => setField('all')}>
          전체 {essays.reduce((n, e) => n + e.reusable.length, 0)}
        </button>
        {FIELDS.map((f) => (
          <button key={f} className={`chip-btn ${field === f ? 'on' : ''}`} onClick={() => setField(f)}>
            {essays.find((e) => e.field === f)!.fieldKo}
          </button>
        ))}
        <button className={`chip-btn ${hideKo ? 'on' : ''}`} onClick={() => setHideKo((v) => !v)}>
          <Icon name="repeat" size={13} /> {hideKo ? '뜻 보이기' : '뜻 가리고 복습'}
        </button>
      </div>
      <ol className={`reuse-list collection ${hideKo ? 'hide-ko' : ''}`}>
        {list.map(({ r, e }) => (
          <ReusableItem key={`${e.id}-${r.template}`} r={r} essay={e} />
        ))}
      </ol>
    </div>
  );
}

// 내가 쓴 글 자기 평가 (AI 평가 아님)
export function SelfEvaluation({ submission }: { submission: WritingSubmission }) {
  const { setSelfEval } = useWriting();
  const total = writingCriteria.reduce((n, c) => n + c.checklist.length, 0);
  const checked = writingCriteria.reduce((n, c) => n + (submission.selfEval?.[c.id] ?? []).filter(Boolean).length, 0);
  return (
    <section className="card self-eval">
      <p className="eyebrow">Autoevaluación · 7개 기준</p>
      <h2>자기 평가 체크리스트</h2>
      <p className="notice">
        <Icon name="info" size={16} />
        <span>
          내 글을 다시 읽으며 <strong>직접 체크</strong>하는 목록이에요. 앱이나 AI가 채점한 점수가 아니에요. 체크 내용은 이 글과 함께 저장돼요.
        </span>
      </p>
      <div className="sp-head">
        <span>체크한 항목</span>
        <span className="num">
          {checked} / {total}
        </span>
      </div>
      <ProgressBar value={checked} max={total} />
      <div className="criteria-list">
        {writingCriteria.map((c) => {
          const marks = submission.selfEval?.[c.id] ?? [];
          const done = marks.filter(Boolean).length;
          return (
            <details key={c.id} className="guide criterion">
              <summary>
                <strong>{c.es}</strong> <span className="muted">{c.ko}</span>
                <span className={`crit-count ${done === c.checklist.length ? 'full' : ''}`}>
                  {done}/{c.checklist.length}
                </span>
              </summary>
              <p className="small muted">{c.desc}</p>
              <ul className="self-checks">
                {c.checklist.map((item, i) => (
                  <li key={item}>
                    <label>
                      <input type="checkbox" checked={!!marks[i]} onChange={(ev) => setSelfEval(submission.id, c.id, i, ev.target.checked)} />
                      <span>{item}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
      <button className="btn btn-ghost full" onClick={() => navigate('writing/e')}>
        <Icon name="file" size={16} /> 7개 기준을 잘 지킨 심화 예시 보기
      </button>
    </section>
  );
}
