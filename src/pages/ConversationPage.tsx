import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { PageHeader, ProgressBar } from '../components/common';
import { PatternParagraphs, PatternText, UsedPatterns } from '../components/patterns/PatternText';
import { oralTasks, topics } from '../data';
import { navigate } from '../lib/router';
import { useProgress, XP } from '../lib/progress';
import type { ConversationQuestion, OralFollowUp, OralTask } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

// ===== 기존 주제별 질문 =====
function QuestionCard({ q, index }: { q: ConversationQuestion; index: number }) {
  const [open, setOpen] = useState(false);
  const { progress, markConversationViewed } = useProgress();
  const viewed = progress.viewedConversation.includes(q.id);

  const toggle = () => {
    if (!open) markConversationViewed(q.id);
    setOpen(!open);
  };

  return (
    <article className="card question-card">
      <div className="q-head">
        <p className="eyebrow">Pregunta {pad(index + 1)}</p>
        {viewed && (
          <span className="done-badge">
            <Icon name="check" size={14} /> 학습함
          </span>
        )}
      </div>
      <p className="q-es">{q.prompt}</p>
      <p className="muted">{q.promptKo}</p>
      <p className="tip">
        <Icon name="mic" size={16} />
        <span>답을 보기 전에 1~2분 동안 소리 내어 먼저 말해 보세요.</span>
      </p>

      <button className={`btn ${open ? 'btn-ghost' : 'btn-primary'}`} onClick={toggle}>
        {open ? '답변 접기' : `답변 보기${viewed ? '' : ` · +${XP.conversation} XP`}`}
      </button>

      {open && (
        <div className="answer-panel pop-in">
          <h3>Respuesta modelo · 모범답안</h3>
          <p className="answer-es">
            <PatternText text={q.answer} />
          </p>
          <h3>Traducción · 한국어 번역</h3>
          <p className="answer-ko">{q.answerKo}</p>
          <h3>Expresiones clave · 핵심 B2 표현</h3>
          <ul className="expr-list">
            {q.keyExpressions.map((e) => (
              <li key={e.es}>
                <strong className="key-expr">{e.es}</strong>
                <span>{e.ko}</span>
              </li>
            ))}
          </ul>
          <UsedPatterns texts={[q.answer]} />
        </div>
      )}
    </article>
  );
}

// ===== DELE 실전 회화 =====
const FU_LABEL: Record<OralFollowUp['type'], string> = {
  opinion: '의견',
  reason: '근거',
  example: '예시',
  proscons: '장단점',
  solution: '해결책',
};

function SpeakingTimer({ targetMin, targetMax }: { targetMin: number; targetMax: number }) {
  const [running, setRunning] = useState(false);
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);
  const inRange = sec >= targetMin * 60 && sec <= targetMax * 60;
  return (
    <div className={`speak-timer ${inRange ? 'ok' : ''}`}>
      <span className="timer">
        <Icon name="clock" size={16} /> {pad(Math.floor(sec / 60))}:{pad(sec % 60)}
      </span>
      <span className="muted small">
        목표 {targetMin}–{targetMax}분
      </span>
      <button className="btn btn-ghost small-btn" onClick={() => setRunning(!running)}>
        {running ? '멈춤' : sec ? '계속' : '말하기 시작'}
      </button>
      {sec > 0 && !running && (
        <button className="text-btn" onClick={() => setSec(0)}>
          다시
        </button>
      )}
    </div>
  );
}

function FollowUpCard({ fu, index }: { fu: OralFollowUp; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="fu-item">
      <div className="fu-q">
        <span className="tag tag-accent">
          {pad(index + 1)} · {FU_LABEL[fu.type]}
        </span>
        <p className="fu-es">{fu.q}</p>
        <p className="muted small">{fu.qKo}</p>
      </div>
      <button className="text-btn" onClick={() => setOpen(!open)}>
        {open ? '답변 접기' : '모범 답변 보기'} <Icon name={open ? 'x' : 'arrowRight'} size={13} />
      </button>
      {open && (
        <div className="fu-a pop-in">
          <p>
            <PatternText text={fu.a} />
          </p>
          <p className="muted small">{fu.aKo}</p>
        </div>
      )}
    </li>
  );
}

function OralTaskView({ task }: { task: OralTask }) {
  const { progress, markOralTaskDone } = useProgress();
  const [showModel, setShowModel] = useState(false);
  const [showKo, setShowKo] = useState(false);
  const done = progress.viewedConversation.includes(task.id);
  const idx = oralTasks.indexOf(task);
  const next = oralTasks[idx + 1];
  const isT1 = task.format === 'tarea1';

  return (
    <div className="page narrow">
      <PageHeader
        eyebrow={`Expresión oral · Prueba 4 · ${isT1 ? 'Tarea 1' : 'Tarea 3'} · ${task.field}`}
        title={task.titleKo}
        subtitle={task.title}
        onBack={() => navigate('conversation')}
      />

      <section className="card">
        <p className="eyebrow">Situación</p>
        <p className="oral-situation">{task.situation}</p>
        <details className="ko-details">
          <summary>상황 한국어 번역</summary>
          <p>{task.situationKo}</p>
        </details>

        {isT1 && task.proposals && (
          <>
            <h3 className="small-h">Propuestas · 제안</h3>
            <ol className="proposal-list">
              {task.proposals.map((p) => (
                <li key={p.es}>
                  <span>{p.es}</span>
                  <small className="muted">{p.ko}</small>
                </li>
              ))}
            </ol>
            <p className="notice">
              <Icon name="info" size={16} />
              <span>
                <strong>교재 지시문:</strong> 제안 중 <strong>최소 4개</strong>의 장단점을 <strong>3~4분</strong> 동안 말해요. 왜 좋은(나쁜) 해결책인지, 어떤 단점이 있는지,{' '}
                <strong>누구에게 이득이고 누구에게 손해인지</strong>, 다른 문제를 일으키지 않는지 말해 보세요. 이후 면접관과 대화해요.
              </span>
            </p>
          </>
        )}

        {!isT1 && task.survey && (
          <>
            <h3 className="small-h">Encuesta · 설문 결과</h3>
            <p className="survey-q">
              {task.survey.question} <small className="muted">{task.survey.questionKo}</small>
            </p>
            <table className="survey-table">
              <tbody>
                {task.survey.rows.map((r) => (
                  <tr key={r.label}>
                    <td>
                      {r.label}
                      <small className="muted"> · {r.labelKo}</small>
                    </td>
                    <td className="num">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">설문 수치는 연습용으로 앱에서 만든 가상 데이터예요.</p>
            <p className="notice">
              <Icon name="info" size={16} />
              <span>
                <strong>교재 팁:</strong> 가장 높은 수치와 가장 낮은 수치부터 보세요. 면접관은 보통 "¿Qué dato te ha llamado más la atención?"으로 시작해요. 면접관에게 되묻는 등 대화에 적극적으로 참여하면 점수에 유리해요.
              </span>
            </p>
          </>
        )}

        <SpeakingTimer targetMin={isT1 ? 3 : 2} targetMax={isT1 ? 4 : 3} />
      </section>

      <section className="card model-card">
        <p className="eyebrow">{isT1 ? 'Monólogo modelo' : 'Respuesta modelo'}</p>
        <h2>{isT1 ? '모범 독백' : '모범 답변'}</h2>
        {!showModel ? (
          <>
            <p className="muted">먼저 직접 말해 본 다음 모범답안과 비교해 보세요.</p>
            <button className="btn btn-primary" onClick={() => setShowModel(true)}>
              모범답안 보기
            </button>
          </>
        ) : (
          <div className="pop-in">
            <div className="model-es">
              <PatternParagraphs text={task.model} />
            </div>
            <button className="text-btn" onClick={() => setShowKo(!showKo)}>
              {showKo ? '번역 숨기기' : '전체 한국어 번역 보기'}
            </button>
            {showKo && (
              <div className="model-ko">
                {task.modelKo.split('\n').map((l, i) => (l.trim() ? <p key={i}>{l}</p> : <div key={i} className="para-gap" />))}
              </div>
            )}
            <UsedPatterns texts={[task.model, ...task.followUps.map((f) => f.a)]} />
          </div>
        )}
      </section>

      <section className="card">
        <p className="eyebrow">Conversación con el entrevistador</p>
        <h2>면접관의 꼬리 질문</h2>
        <ul className="fu-list">
          {task.followUps.map((fu, i) => (
            <FollowUpCard key={i} fu={fu} index={i} />
          ))}
        </ul>
      </section>

      <button className={`btn ${done ? 'btn-ghost' : 'btn-success'} full`} onClick={() => markOralTaskDone(task.id)} disabled={done}>
        <Icon name="check" size={16} />
        {done ? '학습 완료한 문제예요' : `이 문제 학습 완료 · +${XP.oralTask} XP`}
      </button>
      {next && (
        <div className="row-buttons">
          <button className="btn btn-ghost" onClick={() => navigate(`conversation/t/${next.id}`)}>
            다음 문제: {next.titleKo} <Icon name="arrowRight" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

// 라우트: conversation · conversation/<주제 id> · conversation/t/<실전 문제 id>
export function ConversationPage({ path }: { path: string[] }) {
  const { progress } = useProgress();
  const [a, b] = path;
  const [field, setField] = useState<string>('all');

  if (a === 't' && b) {
    const task = oralTasks.find((t) => t.id === b);
    if (task) return <OralTaskView key={task.id} task={task} />;
  }

  const topic = topics.find((t) => t.id === a);
  if (topic) {
    return (
      <div className="page narrow">
        <PageHeader
          eyebrow={`Expresión oral · ${topic.nameEs}`}
          title={topic.name}
          subtitle="DELE B2 말하기 문제예요. 먼저 말해 보고, 모범답안과 핵심 표현으로 확인하세요."
          onBack={() => navigate('conversation')}
        />
        <div className="stack">
          {topic.questions.map((q, i) => (
            <QuestionCard key={q.id} q={q} index={i} />
          ))}
        </div>
      </div>
    );
  }

  const fields = [...new Set(oralTasks.map((t) => t.field))];
  const shown = field === 'all' ? oralTasks : oralTasks.filter((t) => t.field === field);
  const doneOral = oralTasks.filter((t) => progress.viewedConversation.includes(t.id)).length;

  return (
    <div className="page">
      <PageHeader eyebrow="Expresión oral" title="회화" subtitle="DELE B2 Prueba 4 형식의 실전 문제와 주제별 질문으로 말하기를 연습해요." />

      <section className="home-section first">
        <div className="section-head">
          <div>
            <p className="eyebrow">Prueba 4 · Tarea 1 · Tarea 3</p>
            <h2>DELE 실전 회화</h2>
            <p className="muted small">
              Tarea 1: 해결책들의 장단점 독백 · Tarea 3: 설문 결과로 대화. 완료할 때마다 +{XP.oralTask} XP
            </p>
          </div>
          <span className="num muted">
            {doneOral} / {oralTasks.length} 완료
          </span>
        </div>
        <ProgressBar value={doneOral} max={oralTasks.length} />
        <div className="filter-row">
          <button className={`chip-btn ${field === 'all' ? 'on' : ''}`} onClick={() => setField('all')}>
            전체 {oralTasks.length}
          </button>
          {fields.map((f) => (
            <button key={f} className={`chip-btn ${field === f ? 'on' : ''}`} onClick={() => setField(f)}>
              {oralTasks.find((t) => t.field === f)?.fieldKo}
            </button>
          ))}
        </div>
        <div className="topic-grid">
          {shown.map((t) => {
            const done = progress.viewedConversation.includes(t.id);
            return (
              <button key={t.id} className="topic-card" onClick={() => navigate(`conversation/t/${t.id}`)}>
                <span className="topic-index">
                  {t.field} · {t.format === 'tarea1' ? 'Tarea 1' : 'Tarea 3'}
                </span>
                <strong>{t.titleKo}</strong>
                <small>{t.title}</small>
                <span className="card-foot">
                  <span>{t.format === 'tarea1' ? '제안 평가 독백' : '설문 대화'}</span>
                  {done && (
                    <span className="done-badge">
                      <Icon name="check" size={13} /> 완료
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Preguntas por temas</p>
            <h2>주제별 질문</h2>
            <p className="muted small">주제를 골라 짧은 질문에 답해 보세요. 답변을 처음 볼 때마다 +{XP.conversation} XP</p>
          </div>
        </div>
        <div className="topic-grid">
          {topics.map((t, i) => {
            const done = t.questions.filter((q) => progress.viewedConversation.includes(q.id)).length;
            return (
              <button key={t.id} className="topic-card" onClick={() => navigate(`conversation/${t.id}`)}>
                <span className="topic-index">{pad(i + 1)}</span>
                <strong>{t.name}</strong>
                <small>{t.nameEs}</small>
                <ProgressBar value={done} max={t.questions.length} />
                <span className="card-foot">
                  <span>
                    {done} / {t.questions.length} 문제
                  </span>
                  {done === t.questions.length && <span>완료</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
