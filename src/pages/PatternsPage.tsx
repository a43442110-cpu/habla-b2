import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { PageHeader, ProgressBar } from '../components/common';
import { QuizRunner } from '../components/QuizRunner';
import { PatternCard } from '../components/patterns/PatternCard';
import { PatternQuiz, makeQuizItems, type PatternQuizItem, type PatternQuizMode } from '../components/patterns/PatternQuiz';
import { SourceBadge } from '../components/writing/WritingUI';
import { HighlightCollection } from '../components/writing/EssayView';
import { essays } from '../data';
import { patternCategories, patterns } from '../data';
import { navigate } from '../lib/router';
import { usePatterns } from '../lib/patterns';
import { XP } from '../lib/progress';

type Filter = 'all' | 'fav' | 'review' | string;

// 라우트: patterns · patterns/<패턴 id> · patterns/hl (작문 예시 형광펜 표현 모음)
export function PatternsPage({ id }: { id?: string }) {
  if (id === 'hl') return <HighlightCollection />;
  const pattern = id ? patterns.find((p) => p.id === id) : undefined;
  if (pattern) {
    const idx = patterns.indexOf(pattern);
    const prev = patterns[idx - 1];
    const next = patterns[idx + 1];
    return (
      <div className="page narrow">
        <PageHeader eyebrow="Patrones · B2" title="표현 카드" onBack={() => navigate('patterns')} />
        <PatternCard pattern={pattern} />
        <div className="row-buttons pc-nav">
          <button className="btn btn-ghost" disabled={!prev} onClick={() => prev && navigate(`patterns/${prev.id}`)}>
            <Icon name="arrowLeft" size={16} /> 이전 표현
          </button>
          <button className="btn btn-ghost" disabled={!next} onClick={() => next && navigate(`patterns/${next.id}`)}>
            다음 표현 <Icon name="arrowRight" size={16} />
          </button>
        </div>
      </div>
    );
  }
  return <PatternList />;
}

function PatternList() {
  const { state } = usePatterns();
  const [filter, setFilter] = useState<Filter>('all');
  const [mode, setMode] = useState<PatternQuizMode | 'mix'>('mix');
  const [quiz, setQuiz] = useState<PatternQuizItem[] | null>(null);
  const { recordQuiz } = usePatterns();

  // 복습 대상: 퀴즈에서 틀린 적이 있는 표현
  const reviewIds = Object.entries(state.stats)
    .filter(([, s]) => s.wrong > 0)
    .map(([pid]) => pid);

  const list = useMemo(() => {
    if (filter === 'all') return patterns;
    if (filter === 'fav') return patterns.filter((p) => state.favorites.includes(p.id));
    if (filter === 'review') return patterns.filter((p) => reviewIds.includes(p.id));
    return patterns.filter((p) => p.category === filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, state.favorites, state.stats]);

  if (quiz) {
    return (
      <div className="page narrow">
        <QuizRunner
          items={quiz}
          getKey={(q) => `${q.pattern.id}-${q.mode}`}
          title={`Patrones · ${mode === 'meaning' ? '뜻 고르기' : mode === 'complete' ? '문장 완성' : '섞어서'}`}
          onExit={() => setQuiz(null)}
          onResult={(q, ok) => recordQuiz(q.pattern.id, ok)}
          renderItem={(p) => <PatternQuiz {...p} />}
        />
      </div>
    );
  }

  const learnedCount = state.learned.length;
  const filterLabel =
    filter === 'all' ? '전체' : filter === 'fav' ? '즐겨찾기' : filter === 'review' ? '틀린 표현' : patternCategories.find((c) => c.id === filter)?.ko;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Patrones · B2"
        title="표현"
        subtitle="회화와 작문 모범답안에서 뽑은 B2 문장 패턴이에요. 카드로 익히고, 퀴즈로 확인하고, 모범답안에서 핑크색으로 다시 만나요."
      />

      <div className="two-col">
        <section className="card">
          <p className="eyebrow">Progreso</p>
          <h2>표현 학습 진행률</h2>
          <div className="sp-head">
            <span>학습 완료</span>
            <span className="num">
              {learnedCount} / {patterns.length}
            </span>
          </div>
          <ProgressBar value={learnedCount} max={patterns.length} />
          <div className="mini-stats">
            <div>
              <strong>{state.favorites.length}</strong>
              <small>즐겨찾기</small>
            </div>
            <div>
              <strong>{reviewIds.length}</strong>
              <small>틀린 적 있는 표현</small>
            </div>
            <div>
              <strong>{patterns.filter((p) => p.source === 'material').length}</strong>
              <small>교재에서 뽑은 표현</small>
            </div>
          </div>
          <p className="muted small num">
            XP · 카드 학습 완료 +{XP.patternLearned} · 퀴즈 정답 +{XP.patternQuiz}. 퀴즈에서 틀린 표현은 오답노트에 저장돼요.
          </p>
        </section>

        <section className="card">
          <p className="eyebrow">Práctica</p>
          <h2>표현 퀴즈</h2>
          <div className="mode-pick" role="radiogroup" aria-label="퀴즈 종류">
            {(
              [
                ['mix', '섞어서'],
                ['meaning', '스페인어 → 한국어 뜻'],
                ['complete', '한국어 → 스페인어 완성'],
              ] as const
            ).map(([m, label]) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className={`chip-btn ${mode === m ? 'on' : ''}`} onClick={() => setMode(m)}>
                {label}
              </button>
            ))}
          </div>
          <p className="muted small">
            지금 선택한 목록(<strong>{filterLabel}</strong>, {list.length}개)에서 최대 10문제가 나와요.
          </p>
          <button className="btn btn-primary full" disabled={list.length === 0} onClick={() => setQuiz(makeQuizItems(list, mode))}>
            <Icon name="repeat" size={16} /> 퀴즈 시작
          </button>
        </section>
      </div>

      <button className="card essay-banner" onClick={() => navigate('patterns/hl')}>
        <div>
          <p className="eyebrow">Expresiones reutilizables</p>
          <h2>형광펜 표현 모음 · {essays.reduce((n, e) => n + e.reusable.length, 0)}</h2>
          <p className="muted small">
            작문 심화 예시에서 <mark className="essay-hl">보라색</mark>으로 표시한 문장 틀을 분야별로 모아 복습해요.
          </p>
        </div>
        <span className="go">
          모아 보기 <Icon name="arrowRight" size={16} />
        </span>
      </button>

      <div className="filter-row" role="tablist" aria-label="표현 분류">
        <button className={`chip-btn ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>
          전체 {patterns.length}
        </button>
        <button className={`chip-btn ${filter === 'fav' ? 'on' : ''}`} onClick={() => setFilter('fav')}>
          <Icon name="star" size={13} /> 즐겨찾기 {state.favorites.length}
        </button>
        <button className={`chip-btn ${filter === 'review' ? 'on' : ''}`} onClick={() => setFilter('review')}>
          <Icon name="repeat" size={13} /> 틀린 표현 {reviewIds.length}
        </button>
        {patternCategories.map((c) => (
          <button key={c.id} className={`chip-btn ${filter === c.id ? 'on' : ''}`} onClick={() => setFilter(c.id)}>
            {c.ko}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="card center empty">
          <p className="muted">{filter === 'fav' ? '즐겨찾기한 표현이 없어요. 카드의 별을 눌러 추가하세요.' : '아직 퀴즈에서 틀린 표현이 없어요.'}</p>
        </div>
      ) : (
        <ul className="pattern-list">
          {list.map((p) => {
            const learned = state.learned.includes(p.id);
            const fav = state.favorites.includes(p.id);
            return (
              <li key={p.id}>
                <button className="pattern-item" onClick={() => navigate(`patterns/${p.id}`)}>
                  <span className="pi-main">
                    <strong>{p.es}</strong>
                    <small>{p.ko}</small>
                  </span>
                  <span className="pi-meta">
                    <SourceBadge source={p.source} />
                    {fav && <Icon name="star" size={14} className="filled fav-on" />}
                    {learned && (
                      <span className="done-badge">
                        <Icon name="check" size={13} /> 학습
                      </span>
                    )}
                    <Icon name="arrowRight" size={15} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
