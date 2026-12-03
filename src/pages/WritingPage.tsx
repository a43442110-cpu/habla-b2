import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { PageHeader, ProgressBar } from '../components/common';
import { ClaudePanel } from '../components/writing/ClaudePanel';
import { PromptCard, textTypeLabel } from '../components/writing/PromptCard';
import { ModelAnswer, ReportView } from '../components/writing/ReportView';
import { WritingEditor } from '../components/writing/WritingEditor';
import { ConfirmDialog, Paragraphs, SourceBadge } from '../components/writing/WritingUI';
import { EssayDetail, EssayList, SelfEvaluation } from '../components/writing/EssayView';
import { essays, writingData } from '../data';
import { navigate } from '../lib/router';
import { XP } from '../lib/progress';
import { generatePrompt, useWriting } from '../lib/writing';
import type { WritingPrompt, WritingTaskId } from '../types';

// 라우트: writing · writing/p/<문제id>[/r/<고쳐쓸 글 id>] · writing/s/<글 id> · writing/history · writing/e[/<예시 id>]
export function WritingPage({ path }: { path: string[] }) {
  const { findPrompt } = useWriting();
  const [view, id, , revId] = path;

  if (view === 'p' && id) {
    const prompt = findPrompt(id);
    if (!prompt) return <NotFound />;
    return (
      <div className="page">
        <PageHeader eyebrow={`Expresión escrita · ${prompt.taskId === 'tarea1' ? 'Tarea 1' : 'Tarea 2'}`} title={prompt.titleKo} onBack={() => navigate('writing')} />
        <WritingEditor key={`${id}-${revId ?? ''}`} prompt={prompt} revisionOf={revId} />
      </div>
    );
  }
  if (view === 's' && id) return <SubmissionView id={id} />;
  if (view === 'history') return <HistoryView />;
  if (view === 'e') return id ? <EssayDetail key={id} id={id} /> : <EssayList />;
  return <WritingHome />;
}

function NotFound() {
  return (
    <div className="page">
      <div className="card center empty">
        <p>글이나 문제를 찾을 수 없어요.</p>
        <button className="btn btn-primary" onClick={() => navigate('writing')}>
          작문 메인으로
        </button>
      </div>
    </div>
  );
}

function WritingHome() {
  const { state, addCustomPrompt } = useWriting();
  const [taskId, setTaskId] = useState<WritingTaskId>('tarea1');
  const task = writingData.tasks.find((t) => t.id === taskId)!;
  const builtIn = writingData.prompts;
  const doneIds = new Set(state.submissions.map((s) => s.promptId));
  const doneBuiltIn = builtIn.filter((p) => doneIds.has(p.id)).length;
  const reviewedCount = state.submissions.filter((s) => s.reviewed.auto || s.reviewed.ai).length;

  const prompts = builtIn.filter((p) => p.taskId === taskId);
  const custom = state.customPrompts.filter((p) => p.taskId === taskId);

  const makeNew = () => {
    const p = generatePrompt(taskId, state.customPrompts.map((c) => c.title));
    addCustomPrompt(p);
    navigate(`writing/p/${p.id}`);
  };

  const renderPrompt = (p: WritingPrompt) => {
    const count = state.submissions.filter((s) => s.promptId === p.id).length;
    const hasDraft = !!state.drafts[p.id];
    return (
      <button key={p.id} className="writing-prompt-item" onClick={() => navigate(`writing/p/${p.id}`)}>
        <div>
          <p className="eyebrow plain" style={{ margin: 0 }}>
            {textTypeLabel(p.textType)} · {p.topic}
          </p>
          <strong>{p.title}</strong>
          <small className="muted">{p.titleKo}</small>
        </div>
        <div className="wp-status">
          {count > 0 && (
            <span className="done-badge">
              <Icon name="check" size={14} /> {count}회 완료
            </span>
          )}
          {hasDraft && (
            <span className="draft-badge">
              <Icon name="edit" size={13} /> 작성 중
            </span>
          )}
          <span className="go">
            쓰기 <Icon name="arrowRight" size={15} />
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Expresión escrita · Prueba 3"
        title="작문"
        subtitle="DELE B2 작문을 직접 쓰고, 첨삭을 받고, 모범답안으로 복습해요."
      />

      <div className="two-col">
        <section className="card">
          <p className="eyebrow">Progreso</p>
          <h2>작문 진행률</h2>
          <div className="sp-head">
            <span>기본 문제 완료</span>
            <span className="num">
              {doneBuiltIn} / {builtIn.length}
            </span>
          </div>
          <ProgressBar value={doneBuiltIn} max={builtIn.length} />
          <div className="mini-stats">
            <div>
              <strong>{state.submissions.length}</strong>
              <small>작성한 글</small>
            </div>
            <div>
              <strong>{reviewedCount}</strong>
              <small>첨삭 확인</small>
            </div>
            <div>
              <strong>{state.errors.filter((e) => !e.resolved).length}</strong>
              <small>남은 작문 오류</small>
            </div>
          </div>
          <p className="muted small num">
            XP · 작성 완료 +{XP.writingComplete} · 첨삭 확인 +{XP.writingReview} · 오류 고쳐 쓰기 +{XP.writingFix}
          </p>
          <div className="row-buttons left">
            <button className="btn btn-ghost" onClick={() => navigate('writing/history')}>
              <Icon name="file" size={16} /> 작문 기록
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('notes/writing')}>
              <Icon name="notebook" size={16} /> 작문 오답노트
            </button>
          </div>
        </section>

        <section className="card">
          <p className="eyebrow">El examen</p>
          <h2>{writingData.examInfo.title}</h2>
          <ul className="fact-list">
            {writingData.examInfo.facts.map((f) => (
              <li key={f.label}>
                <span className="fact-label">{f.label}</span>
                <span>{f.value}</span>
                <SourceBadge source={f.source} />
              </li>
            ))}
          </ul>
          <h3 className="small-h">자료에 나온 작문 주제</h3>
          <div className="chip-wrap">
            {writingData.materialTopics.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </div>
        </section>
      </div>

      <button className="card essay-banner" onClick={() => navigate('writing/e')}>
        <div>
          <p className="eyebrow">Modelos · 심화 학습</p>
          <h2>작문 심화 예시 {essays.length}편</h2>
          <p className="muted small">
            교육 · 환경 · 기술 · 사회 · 건강 · 직업 · 관광 · 문화 · 약 350단어 · 전체 한국어 번역 · <mark className="essay-hl">보라색 형광펜</mark> 재사용 표현 · 7개 기준 분석
          </p>
        </div>
        <span className="go">
          읽기 <Icon name="arrowRight" size={16} />
        </span>
      </button>

      <div className="tabs" role="tablist" style={{ marginTop: 44 }}>
        {writingData.tasks.map((t) => (
          <button key={t.id} role="tab" aria-selected={taskId === t.id} className={`tab ${taskId === t.id ? 'active' : ''}`} onClick={() => setTaskId(t.id)}>
            <strong>{t.name}</strong>
            <small>{t.subtitle}</small>
          </button>
        ))}
      </div>

      <section className="card">
        <p className="eyebrow">{task.name} · Instrucciones</p>
        <h2>{task.subtitle}</h2>
        {task.notice && (
          <p className="notice">
            <Icon name="info" size={16} />
            <span>{task.notice}</span>
          </p>
        )}
        <ul className="fact-list">
          {task.facts.map((f) => (
            <li key={f.label}>
              <span className="fact-label">{f.label}</span>
              <span>{f.value}</span>
              <SourceBadge source={f.source} />
            </li>
          ))}
        </ul>

        {task.guides.map((g) => (
          <details key={g.id} className="guide">
            <summary>
              <Icon name="list" size={17} /> {g.title} <small className="muted">{g.titleEs}</small>
            </summary>
            <ol className="guide-steps">
              {g.steps.map((s) => (
                <li key={s.titleEs}>
                  <div className="gs-head">
                    <strong>
                      {s.title} <small className="muted">{s.titleEs}</small>
                    </strong>
                    <SourceBadge source={s.source} />
                  </div>
                  <p className="small">{s.desc}</p>
                  {s.examples.map((ex) => (
                    <p key={ex} className="example">
                      {ex}
                    </p>
                  ))}
                </li>
              ))}
            </ol>
          </details>
        ))}

        {task.checklists.map((c) => (
          <details key={c.title} className="guide">
            <summary>
              <Icon name="check" size={17} /> {c.title} <SourceBadge source={c.source} />
            </summary>
            <ol className="check-items">
              {c.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ol>
            {c.note && <p className="muted small">{c.note}</p>}
          </details>
        ))}
        {task.checklists.length === 0 && (
          <p className="muted small" style={{ marginTop: 14 }}>
            이 과제에 대한 교재의 평가 체크리스트는 자료에 없어요. 공식 채점 기준표도 자료에는 포함되어 있지 않아요.
          </p>
        )}
      </section>

      <div className="section-head" style={{ marginTop: 44 }}>
        <div>
          <p className="eyebrow">Práctica</p>
          <h2>{task.name} 연습 문제</h2>
          <p className="muted small">자료와 같은 유형으로 새로 만든 문제예요 (교재 문제를 그대로 복사하지 않았어요).</p>
        </div>
      </div>
      <div className="writing-prompt-list">{prompts.map(renderPrompt)}</div>

      <button className="btn btn-primary full" onClick={makeNew}>
        <Icon name="shuffle" size={16} /> {task.name} 새 문제 만들기
      </button>

      {custom.length > 0 && (
        <>
          <div className="section-head" style={{ marginTop: 40 }}>
            <div>
              <p className="eyebrow">Mis temas</p>
              <h2>내가 만든 새 문제</h2>
            </div>
          </div>
          <div className="writing-prompt-list">{custom.map(renderPrompt)}</div>
        </>
      )}
    </div>
  );
}

function SubmissionView({ id }: { id: string }) {
  const { state, findPrompt, markReviewed, deleteSubmission } = useWriting();
  const sub = state.submissions.find((s) => s.id === id);
  const [tab, setTab] = useState<'ai' | 'auto'>(sub?.aiReport ? 'ai' : 'auto');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const aiCreated = sub?.aiReport?.createdAt;
  // Claude 첨삭을 새로 불러오면 그 탭으로 이동
  useEffect(() => {
    if (aiCreated) setTab('ai');
  }, [aiCreated]);
  const prompt = sub ? findPrompt(sub.promptId) : undefined;
  if (!sub || !prompt) return <NotFound />;

  const current = tab === 'ai' && sub.aiReport ? 'ai' : 'auto';
  const report = current === 'ai' ? sub.aiReport! : sub.autoReport;
  const reviewed = sub.reviewed[current];

  return (
    <div className="page narrow">
      <PageHeader eyebrow="Corrección" title="첨삭 결과" subtitle={`${prompt.title} · ${prompt.titleKo}`} onBack={() => navigate('writing')} />

      <details className="card my-text">
        <summary>
          <Icon name="file" size={17} />
          내가 쓴 글 <span className="muted small num">{sub.wordCount}단어 · {new Date(sub.createdAt).toLocaleString('ko-KR')}</span>
          {sub.revisionOf && <span className="tag">고쳐 쓴 글</span>}
        </summary>
        <PromptCard prompt={prompt} />
        <div className="my-text-body">
          <Paragraphs text={sub.text} />
        </div>
      </details>

      {sub.aiReport && (
        <div className="tabs" style={{ marginTop: 24 }}>
          <button className={`tab ${current === 'ai' ? 'active' : ''}`} onClick={() => setTab('ai')}>
            <strong>Claude 첨삭</strong>
            <small>정밀 첨삭</small>
          </button>
          <button className={`tab ${current === 'auto' ? 'active' : ''}`} onClick={() => setTab('auto')}>
            <strong>자동 점검</strong>
            <small>규칙 기반</small>
          </button>
        </div>
      )}
      {!sub.aiReport && (
        <p className="notice">
          <Icon name="info" size={16} />
          <span>
            지금 보이는 결과는 앱의 <strong>자동 점검</strong>(규칙 기반)이에요. 자주 하는 실수만 찾아요. 아래 <strong>Claude 첨삭</strong>을 받으면 모든 오류를 자세히 고쳐 주고, 내 글 방향을 살린 모범답안도 받을 수 있어요.
          </span>
        </p>
      )}

      <ReportView report={report} />

      <button className="btn btn-success full" onClick={() => markReviewed(sub.id, current)} disabled={reviewed}>
        <Icon name="check" size={16} />
        {reviewed ? '첨삭 확인 완료' : `첨삭 내용을 모두 확인했어요 · +${XP.writingReview} XP`}
      </button>

      <SelfEvaluation submission={sub} />

      <ModelAnswer prompt={prompt} aiReport={sub.aiReport} />

      <ClaudePanel prompt={prompt} submission={sub} />

      <div className="row-buttons">
        <button className="btn btn-primary" onClick={() => navigate(`writing/p/${prompt.id}/r/${sub.id}`)}>
          <Icon name="edit" size={16} /> 첨삭 보고 고쳐 쓰기
        </button>
        <button className="btn btn-ghost" onClick={() => navigate('writing/history')}>
          작문 기록
        </button>
        <button className="btn btn-ghost" onClick={() => setConfirmDelete(true)}>
          <Icon name="trash" size={16} /> 이 글 삭제
        </button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="이 글을 삭제할까요?"
        message={<p>글과 첨삭 결과가 지워지고 되돌릴 수 없어요. (작문 오답노트에 저장된 오류는 남아요.)</p>}
        confirmLabel="삭제"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteSubmission(sub.id);
          navigate('writing/history');
        }}
      />
    </div>
  );
}

function HistoryView() {
  const { state, findPrompt } = useWriting();
  return (
    <div className="page">
      <PageHeader eyebrow="Historial" title="작문 기록" subtitle={`지금까지 쓴 글 ${state.submissions.length}개`} onBack={() => navigate('writing')} />
      {state.submissions.length === 0 ? (
        <div className="card center empty">
          <p className="eyebrow">Sin textos</p>
          <h2>아직 작성한 글이 없어요</h2>
          <button className="btn btn-primary" onClick={() => navigate('writing')}>
            작문 시작하기
          </button>
        </div>
      ) : (
        <ul className="note-list">
          {state.submissions.map((s) => {
            const p = findPrompt(s.promptId);
            const errors = (s.aiReport ?? s.autoReport).items.length;
            return (
              <li key={s.id} className="card note-card">
                <div className="note-info">
                  <div className="note-tags">
                    <span className="tag tag-accent">{p?.taskId === 'tarea2' ? 'Tarea 2' : 'Tarea 1'}</span>
                    <span className="tag">{s.wordCount}단어</span>
                    <span className="tag">{s.aiReport ? 'Claude 첨삭' : '자동 점검'}</span>
                    {s.revisionOf && <span className="tag">고쳐 쓴 글</span>}
                  </div>
                  <p className="note-text">{p ? `${p.title} · ${p.titleKo}` : '(삭제된 문제)'}</p>
                  <small className="muted">
                    {new Date(s.createdAt).toLocaleString('ko-KR')} · 지적 {errors}개 {s.reviewed.auto || s.reviewed.ai ? '· 확인함' : ''}
                  </small>
                </div>
                <div className="note-actions">
                  <button className="btn btn-primary small-btn" onClick={() => navigate(`writing/s/${s.id}`)}>
                    첨삭 보기
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
