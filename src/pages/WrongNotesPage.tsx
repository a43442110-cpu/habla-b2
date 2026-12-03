import { useState } from 'react';
import { PageHeader } from '../components/common';
import { Icon } from '../components/Icon';
import { GRAMMAR_TYPE_LABEL, GrammarQuiz } from '../components/GrammarQuiz';
import { QuizRunner } from '../components/QuizRunner';
import { DIFFICULTY_LABEL, SentenceQuiz } from '../components/SentenceQuiz';
import { connectors, grammarItems, patterns, sentences, vocabItems } from '../data';
import { ConnectorQuiz, VOCAB_TYPE, VocabQuiz } from '../components/vocab/VocabQuiz';
import { PatternQuiz } from '../components/patterns/PatternQuiz';
import { usePatterns } from '../lib/patterns';
import { navigate } from '../lib/router';
import { useProgress, XP, type WrongNote } from '../lib/progress';
import { useWriting } from '../lib/writing';
import { WritingErrorNotes } from '../components/writing/WritingErrorNotes';

function findItem(note: WrongNote) {
  if (note.type === 'pattern') return patterns.find((p) => p.id === note.refId);
  if (note.type === 'vocab') return vocabItems.find((v) => v.id === note.refId);
  if (note.type === 'connector') return connectors.find((c) => c.id === note.refId);
  return note.type === 'sentence'
    ? sentences.find((s) => s.id === note.refId)
    : grammarItems.find((g) => g.id === note.refId);
}

export function WrongNotesPage({ tab }: { tab?: string }) {
  const { progress, recordAnswer, resolveWrongNote, removeWrongNote } = useProgress();
  const { state: writing } = useWriting();
  const { recordQuiz } = usePatterns();
  const writingOpen = writing.errors.filter((e) => !e.resolved).length;
  const [queue, setQueue] = useState<WrongNote[] | null>(null);
  // 데이터에서 삭제된 문제는 목록에서 제외
  const notes = progress.wrongNotes.filter((n) => findItem(n));

  if (queue) {
    return (
      <div className="page narrow">
        <QuizRunner
          items={queue}
          getKey={(n) => n.key}
          title={`Repaso · 정답 시 +${XP.retry} XP, 목록에서 삭제`}
          onExit={() => setQueue(null)}
          onResult={(note, ok) => {
            if (ok) resolveWrongNote(note);
            else if (note.type === 'pattern') recordQuiz(note.refId, false);
            else recordAnswer(note.type, note.refId, false, 0);
          }}
          renderItem={(p) => {
            const note = p.item;
            if (note.type === 'pattern') {
              const pt = patterns.find((x) => x.id === note.refId)!;
              return <PatternQuiz item={{ pattern: pt, mode: 'complete', exampleIdx: note.wrongCount % pt.examples.length }} onResult={p.onResult} onNext={p.onNext} isLast={p.isLast} />;
            }
            if (note.type === 'vocab') {
              const v = vocabItems.find((x) => x.id === note.refId)!;
              return <VocabQuiz item={v} onResult={p.onResult} onNext={p.onNext} isLast={p.isLast} />;
            }
            if (note.type === 'connector') {
              const c = connectors.find((x) => x.id === note.refId)!;
              return <ConnectorQuiz item={{ connector: c }} onResult={p.onResult} onNext={p.onNext} isLast={p.isLast} />;
            }
            if (note.type === 'sentence') {
              const s = sentences.find((x) => x.id === note.refId)!;
              return <SentenceQuiz item={s} onResult={p.onResult} onNext={p.onNext} isLast={p.isLast} />;
            }
            const g = grammarItems.find((x) => x.id === note.refId)!;
            return <GrammarQuiz item={g} onResult={p.onResult} onNext={p.onNext} isLast={p.isLast} />;
          }}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader eyebrow="Repaso" title="오답노트" subtitle="틀린 문제가 자동으로 모여요. 다시 풀어서 맞히면 목록에서 사라져요." />

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab !== 'writing'} className={`tab ${tab !== 'writing' ? 'active' : ''}`} onClick={() => navigate('notes')}>
          <strong>문제 오답 · {notes.length}</strong>
          <small>문장 배열 · 문법 · 표현 · 어휘</small>
        </button>
        <button role="tab" aria-selected={tab === 'writing'} className={`tab ${tab === 'writing' ? 'active' : ''}`} onClick={() => navigate('notes/writing')}>
          <strong>작문 오류 · {writingOpen}</strong>
          <small>첨삭에서 나온 문법 · 어휘</small>
        </button>
      </div>

      {tab === 'writing' ? (
        <WritingErrorNotes />
      ) : notes.length === 0 ? (
        <div className="card center empty">
          <p className="eyebrow">Todo en orden</p>
          <h2>오답노트가 비어 있어요</h2>
          <p className="muted">문장 배열, 문법, 표현, 단어 맞추기에서 틀린 문제와 직접 저장한 연결어가 여기에 모여요.</p>
          <div className="row-buttons">
            <button className="btn btn-primary" onClick={() => navigate('sentences')}>
              문장 배열 하러 가기
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('grammar')}>
              문법 풀러 가기
            </button>
          </div>
        </div>
      ) : (
        <>
          <button className="btn btn-primary full" onClick={() => setQueue([...notes])}>
            <Icon name="repeat" size={16} /> 전체 다시 풀기 · {notes.length}문제
          </button>
          <ul className="note-list">
            {notes.map((n) => {
              const s = n.type === 'sentence' ? sentences.find((x) => x.id === n.refId) : undefined;
              const g = n.type === 'grammar' ? grammarItems.find((x) => x.id === n.refId) : undefined;
              const pt = n.type === 'pattern' ? patterns.find((x) => x.id === n.refId) : undefined;
              const v = n.type === 'vocab' ? vocabItems.find((x) => x.id === n.refId) : undefined;
              const cn = n.type === 'connector' ? connectors.find((x) => x.id === n.refId) : undefined;
              const label = v
                ? `어휘 · ${VOCAB_TYPE[v.type].ko}`
                : cn
                  ? '연결어 · 직접 저장'
                  : pt
                    ? '표현 · Patrones'
                    : s
                      ? `문장 배열 · ${DIFFICULTY_LABEL[s.difficulty]}`
                      : `문법 · ${GRAMMAR_TYPE_LABEL[g!.type]}`;
              const text = v
                ? `${v.es.replace('___', '_____')} — ${v.ko}`
                : cn
                  ? `${cn.es} — ${cn.ko}`
                  : pt
                    ? `${pt.es} — ${pt.ko}`
                    : s
                      ? s.ko
                      : g!.wrongSentence ?? g!.question;
              return (
                <li key={n.key} className="card note-card">
                  <div className="note-info">
                    <div className="note-tags">
                      <span className="tag tag-accent">{label}</span>
                      {cn ? <span className="tag">복습 대상</span> : <span className="tag tag-red">틀린 횟수 {n.wrongCount}</span>}
                    </div>
                    <p className="note-text">{text}</p>
                    <small className="muted">{new Date(n.addedAt).toLocaleDateString('ko-KR')} 저장</small>
                  </div>
                  <div className="note-actions">
                    <button className="btn btn-primary small-btn" onClick={() => setQueue([n])}>
                      다시 풀기
                    </button>
                    <button
                      className="btn btn-ghost small-btn"
                      onClick={() => {
                        if (window.confirm('이 문제를 오답노트에서 지울까요?')) removeWrongNote(n.key);
                      }}
                    >
                      삭제
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
