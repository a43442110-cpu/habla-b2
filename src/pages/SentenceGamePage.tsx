import { useMemo } from 'react';
import { PageHeader, ProgressBar } from '../components/common';
import { QuizRunner } from '../components/QuizRunner';
import { DIFFICULTY_LABEL, SentenceQuiz } from '../components/SentenceQuiz';
import { sentences } from '../data';
import { navigate } from '../lib/router';
import { useProgress, XP } from '../lib/progress';
import { shuffle } from '../lib/utils';
import type { Difficulty } from '../types';

const LEVELS: { id: Difficulty; es: string; desc: string }[] = [
  { id: 'easy', es: 'Nivel I', desc: '기본 현재·미래 문장' },
  { id: 'medium', es: 'Nivel II', desc: '과거 시제와 접속법 맛보기' },
  { id: 'hard', es: 'Nivel III', desc: 'B2 접속법 · 가정문 + 함정 카드' },
];

export function SentenceGamePage({ difficulty }: { difficulty?: string }) {
  const { progress, recordAnswer } = useProgress();
  const level = LEVELS.find((l) => l.id === difficulty);
  const items = useMemo(
    () => (level ? shuffle(sentences.filter((s) => s.difficulty === level.id)) : []),
    [level],
  );

  if (level) {
    return (
      <div className="page narrow">
        <QuizRunner
          items={items}
          getKey={(s) => s.id}
          title={`Ordenar frases · ${DIFFICULTY_LABEL[level.id]}`}
          onExit={() => navigate('sentences')}
          onResult={(s, ok) => recordAnswer('sentence', s.id, ok, XP.sentence[s.difficulty])}
          renderItem={(p) => <SentenceQuiz {...p} />}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Ordenar frases"
        title="문장 배열"
        subtitle="한국어 문장을 보고 스페인어 단어 카드를 순서대로 눌러 문장을 완성해요."
      />
      <div className="level-grid">
        {LEVELS.map((l) => {
          const list = sentences.filter((s) => s.difficulty === l.id);
          const done = list.filter((s) => progress.solvedSentences.includes(s.id)).length;
          return (
            <button key={l.id} className="level-card" onClick={() => navigate(`sentences/${l.id}`)}>
              <span className="topic-index">{l.es}</span>
              <strong>{DIFFICULTY_LABEL[l.id]}</strong>
              <small>{l.desc}</small>
              <span className="xp-badge">정답당 +{XP.sentence[l.id]} XP</span>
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
