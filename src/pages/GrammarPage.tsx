import { useMemo } from 'react';
import { PageHeader, ProgressBar } from '../components/common';
import { GRAMMAR_TYPE_LABEL, GrammarQuiz } from '../components/GrammarQuiz';
import { QuizRunner } from '../components/QuizRunner';
import { grammarItems } from '../data';
import { navigate } from '../lib/router';
import { useProgress, XP } from '../lib/progress';
import { shuffle } from '../lib/utils';
import type { GrammarType } from '../types';

const CATEGORIES: { id: GrammarType | 'all'; es: string; desc: string }[] = [
  { id: 'all', es: 'Mezcla', desc: '모든 유형을 섞어서' },
  { id: 'choice', es: 'Opción múltiple', desc: '알맞은 보기 고르기' },
  { id: 'blank', es: 'Rellenar huecos', desc: '전치사·접속사 채우기' },
  { id: 'conjugation', es: 'Conjugación', desc: '시제·법에 맞게 활용' },
  { id: 'correction', es: 'Corrección', desc: '틀린 문장 고치기' },
];

export function GrammarPage({ type }: { type?: string }) {
  const { progress, recordAnswer } = useProgress();
  const category = CATEGORIES.find((c) => c.id === type);
  const items = useMemo(() => {
    if (!category) return [];
    const list = category.id === 'all' ? grammarItems : grammarItems.filter((g) => g.type === category.id);
    return shuffle(list);
  }, [category]);

  if (category) {
    return (
      <div className="page narrow">
        <QuizRunner
          items={items}
          getKey={(g) => g.id}
          title={`Gramática · ${category.id === 'all' ? '전체' : GRAMMAR_TYPE_LABEL[category.id]}`}
          onExit={() => navigate('grammar')}
          onResult={(g, ok) => recordAnswer('grammar', g.id, ok, XP.grammar)}
          renderItem={(p) => <GrammarQuiz {...p} />}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Gramática"
        title="B2 문법"
        subtitle={`유형을 골라 풀어 보세요. 정답마다 +${XP.grammar} XP, 문제마다 한국어 해설이 있어요.`}
      />
      <div className="topic-grid">
        {CATEGORIES.map((c) => {
          const list = c.id === 'all' ? grammarItems : grammarItems.filter((g) => g.type === c.id);
          const done = list.filter((g) => progress.solvedGrammar.includes(g.id)).length;
          return (
            <button key={c.id} className="topic-card" onClick={() => navigate(`grammar/${c.id}`)}>
              <span className="topic-index">{c.es}</span>
              <strong>{c.id === 'all' ? '전체 섞기' : GRAMMAR_TYPE_LABEL[c.id]}</strong>
              <small>{c.desc}</small>
              <ProgressBar value={done} max={list.length} />
              <span className="card-foot">
                <span>
                  {done} / {list.length} 완료
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
