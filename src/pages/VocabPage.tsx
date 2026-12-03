import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { PageHeader, ProgressBar } from '../components/common';
import { QuizRunner } from '../components/QuizRunner';
import { AREA_LABEL, VOCAB_TYPE, VocabQuiz, sourceLabel } from '../components/vocab/VocabQuiz';
import { connectors, vocabItems } from '../data';
import { navigate } from '../lib/router';
import { shuffle } from '../lib/utils';
import { useProgress, XP } from '../lib/progress';
import type { VocabItem, VocabType } from '../types';

type Area = 'all' | 'oral' | 'escrito';
const TYPES = Object.keys(VOCAB_TYPE) as VocabType[];

// 라우트: vocab (문제) · vocab/connectors (자주 나오는 연결어)
export function VocabPage({ tab }: { tab?: string }) {
  const { progress, recordAnswer } = useProgress();
  const [area, setArea] = useState<Area>('all');
  const [quiz, setQuiz] = useState<{ items: VocabItem[]; title: string } | null>(null);

  const pool = useMemo(() => (area === 'all' ? vocabItems : vocabItems.filter((i) => i.area === area)), [area]);
  const solved = new Set(progress.solvedVocab);
  const wrongIds = new Set(progress.wrongNotes.filter((n) => n.type === 'vocab').map((n) => n.refId));

  if (quiz) {
    return (
      <div className="page narrow">
        <QuizRunner
          items={quiz.items}
          getKey={(i) => i.id}
          title={quiz.title}
          onExit={() => setQuiz(null)}
          onResult={(i, ok) => recordAnswer('vocab', i.id, ok, ok ? XP.vocab : 0)}
          renderItem={(p) => <VocabQuiz {...p} />}
        />
      </div>
    );
  }

  const start = (items: VocabItem[], title: string) => setQuiz({ items: shuffle(items), title });
  const areaLabel = area === 'all' ? '전체' : AREA_LABEL[area];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Vocabulario · 단어 맞추기"
        title="어휘"
        subtitle="모든 문제는 이 앱의 회화 모범답안과 작문 예시 문장에서 그대로 가져왔어요. 틀린 문제는 오답노트에 자동 저장돼요."
      />

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab !== 'connectors'} className={`tab ${tab !== 'connectors' ? 'active' : ''}`} onClick={() => navigate('vocab')}>
          <strong>단어 맞추기 · {vocabItems.length}</strong>
          <small>6가지 유형</small>
        </button>
        <button role="tab" aria-selected={tab === 'connectors'} className={`tab ${tab === 'connectors' ? 'active' : ''}`} onClick={() => navigate('vocab/connectors')}>
          <strong>자주 나오는 연결어 · {connectors.length}</strong>
          <small>오답노트에 저장해 복습</small>
        </button>
      </div>

      {tab === 'connectors' ? (
        <ConnectorList />
      ) : (
        <>
          <div className="two-col">
            <section className="card">
              <p className="eyebrow">Progreso</p>
              <h2>단어 맞추기 진행률</h2>
              <div className="sp-head">
                <span>맞힌 문제</span>
                <span className="num">
                  {solved.size} / {vocabItems.length}
                </span>
              </div>
              <ProgressBar value={solved.size} max={vocabItems.length} />
              <div className="mini-stats">
                <div>
                  <strong>{vocabItems.filter((i) => i.area === 'oral').length}</strong>
                  <small>회화 문장</small>
                </div>
                <div>
                  <strong>{vocabItems.filter((i) => i.area === 'escrito').length}</strong>
                  <small>작문 문장</small>
                </div>
                <div>
                  <strong>{wrongIds.size}</strong>
                  <small>오답노트</small>
                </div>
              </div>
              <p className="muted small num">XP · 정답 +{XP.vocab} · 오답노트에서 다시 맞히면 +{XP.retry}</p>
            </section>

            <section className="card">
              <p className="eyebrow">Práctica</p>
              <h2>바로 풀기</h2>
              <div className="mode-pick" role="radiogroup" aria-label="영역">
                {(
                  [
                    ['all', '전체'],
                    ['oral', '회화 문장'],
                    ['escrito', '작문 문장'],
                  ] as const
                ).map(([a, label]) => (
                  <button key={a} type="button" role="radio" aria-checked={area === a} className={`chip-btn ${area === a ? 'on' : ''}`} onClick={() => setArea(a)}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="muted small">
                <strong>{areaLabel}</strong> {pool.length}문제 중에서 유형을 섞어 10문제가 나와요.
              </p>
              <button className="btn btn-primary full" onClick={() => start(shuffle(pool).slice(0, 10), `Vocabulario · ${areaLabel} 섞어서`)}>
                <Icon name="shuffle" size={16} /> 섞어서 10문제
              </button>
              <button
                className="btn btn-ghost full"
                style={{ marginTop: 10 }}
                disabled={pool.every((i) => solved.has(i.id))}
                onClick={() => start(pool.filter((i) => !solved.has(i.id)), `Vocabulario · 아직 못 맞힌 문제`)}
              >
                아직 못 맞힌 문제만 · {pool.filter((i) => !solved.has(i.id)).length}
              </button>
            </section>
          </div>

          <div className="section-head" style={{ marginTop: 44 }}>
            <div>
              <p className="eyebrow">Tipos</p>
              <h2>유형별 연습</h2>
              <p className="muted small">유형을 누르면 그 유형의 문제({areaLabel})를 모두 풀어요.</p>
            </div>
          </div>
          <div className="topic-grid">
            {TYPES.map((t) => {
              const items = pool.filter((i) => i.type === t);
              const done = items.filter((i) => solved.has(i.id)).length;
              return (
                <button key={t} className="topic-card" disabled={items.length === 0} onClick={() => start(items, `Vocabulario · ${VOCAB_TYPE[t].ko}`)}>
                  <span className="eyebrow plain" style={{ margin: 0 }}>
                    {VOCAB_TYPE[t].es}
                  </span>
                  <strong>{VOCAB_TYPE[t].ko}</strong>
                  <small>{VOCAB_TYPE[t].desc}</small>
                  <small className="num">
                    {done} / {items.length} 맞힘
                  </small>
                  <ProgressBar value={done} max={items.length} />
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function ConnectorList() {
  const { saveToNotes, isInNotes, removeWrongNote } = useProgress();
  const savedCount = connectors.filter((c) => isInNotes('connector', c.id)).length;
  return (
    <>
      <p className="notice">
        <Icon name="info" size={16} />
        <span>
          회화 모범답안과 작문 예시에서 자주 쓰인 연결어예요. 외우고 싶은 연결어를 <strong>오답노트에 저장</strong>하면, 오답노트에서 뜻 고르기 퀴즈로 복습할 수 있어요. (지금 {savedCount}개 저장됨)
        </span>
      </p>
      <ul className="connector-list">
        {connectors.map((c) => {
          const saved = isInNotes('connector', c.id);
          return (
            <li key={c.id} className="card connector-card">
              <div className="cc-head">
                <div>
                  <strong className="cc-es">{c.es}</strong>
                  <span className="cc-ko">{c.ko}</span>
                </div>
                <div className="note-tags">
                  <span className="tag tag-accent">{c.func}</span>
                  <span className="tag">{c.register}</span>
                </div>
              </div>
              <p className="example">{c.example.es}</p>
              <p className="small muted">{c.example.ko}</p>
              <p className="small">{c.tip}</p>
              <div className="cc-foot">
                <small className="muted">출처: {sourceLabel(c.example.source)}</small>
                {saved ? (
                  <button className="btn btn-ghost small-btn" onClick={() => removeWrongNote(`connector:${c.id}`)}>
                    <Icon name="check" size={15} /> 저장됨 · 빼기
                  </button>
                ) : (
                  <button className="btn btn-primary small-btn" onClick={() => saveToNotes('connector', c.id)}>
                    <Icon name="notebook" size={15} /> 오답노트에 저장
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {savedCount > 0 && (
        <button className="btn btn-primary full" onClick={() => navigate('notes')}>
          <Icon name="repeat" size={16} /> 저장한 연결어 오답노트에서 복습하기
        </button>
      )}
    </>
  );
}
