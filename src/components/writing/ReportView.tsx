import type { CorrectionCategory, CorrectionReport, WritingPrompt } from '../../types';
import { Icon } from '../Icon';
import { Highlight, Paragraphs } from './WritingUI';
import { PatternParagraphs, UsedPatterns } from '../patterns/PatternText';

export const CATEGORY_INFO: { id: CorrectionCategory; title: string; es: string }[] = [
  { id: 'gramatica', title: '문법 오류', es: 'Gramática' },
  { id: 'vocabulario', title: '어휘 및 표현', es: 'Vocabulario' },
  { id: 'estructura', title: '문장 구조', es: 'Estructura' },
  { id: 'conectores', title: '접속사 및 논리적 연결', es: 'Conectores' },
  { id: 'tarea', title: '과제 요구사항 충족', es: 'Cumplimiento de la tarea' },
];

export function ReportView({ report }: { report: CorrectionReport }) {
  return (
    <div className="report">
      {CATEGORY_INFO.map((cat, idx) => {
        const items = report.items.filter((i) => i.category === cat.id);
        return (
          <section key={cat.id} className="card report-section">
            <div className="report-cat">
              <div className="report-cat-title">
                <span className="cat-no">{String(idx + 1).padStart(2, '0')}</span>
                <strong>{cat.title}</strong>
                <small>{cat.es}</small>
              </div>
              <span className={`count-pill ${items.length ? 'has' : ''}`}>
                {items.length ? (
                  `${items.length}개 지적`
                ) : (
                  <>
                    <Icon name="check" size={14} /> 문제 없음
                  </>
                )}
              </span>
            </div>

            {cat.id === 'tarea' && report.taskCheck.length > 0 && (
              <ul className="task-check">
                {report.taskCheck.map((t, i) => (
                  <li key={i} className={t.met ? 'met' : 'unmet'}>
                    <span className="bullet-mark">
                      <Icon name={t.met ? 'check' : 'x'} size={15} />
                    </span>
                    <div>
                      <strong>{t.requirement}</strong>
                      <p className="muted small">{t.commentKo}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {items.map((item, i) => (
              <article key={i} className="correction-item">
                <div className="diff">
                  <div className="diff-row before">
                    <span className="diff-label">원문</span>
                    <p>
                      <Highlight text={item.original} part={item.wrong} />
                    </p>
                  </div>
                  <div className="diff-row after">
                    <span className="diff-label">수정</span>
                    <p className="ci-fix">{item.correction}</p>
                  </div>
                </div>
                <div className="ci-meta">
                  <span className="diff-label">틀린 부분</span>
                  <p className="ci-wrong">{item.wrong}</p>
                </div>
                <div className="ci-meta">
                  <span className="diff-label">설명</span>
                  <p>{item.explanationKo}</p>
                </div>
                {item.betterB2 && (
                  <div className="ci-meta">
                    <span className="diff-label">B2 표현</span>
                    <p className="ci-b2">{item.betterB2}</p>
                  </div>
                )}
              </article>
            ))}
          </section>
        );
      })}

      <section className="card summary-card">
        <p className="eyebrow">Evaluación general</p>
        <h2>전체 평가</h2>
        <p>{report.summaryKo}</p>
        {report.strengths.length > 0 && (
          <>
            <h4>잘한 점</h4>
            <ul>
              {report.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </>
        )}
        {report.improvements.length > 0 && (
          <>
            <h4>개선할 점</h4>
            <ul>
              {report.improvements.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

export function ModelAnswer({ prompt, aiReport }: { prompt: WritingPrompt; aiReport?: CorrectionReport }) {
  const fromAi = !!aiReport?.modelAnswer;
  const answer = aiReport?.modelAnswer ?? prompt.modelAnswer;
  const answerKo = fromAi ? aiReport?.modelAnswerKo : prompt.modelAnswerKo;
  const templates = aiReport?.templates?.length ? aiReport.templates : prompt.templates;

  return (
    <section className="card model-card">
      <p className="eyebrow">Texto modelo</p>
      <h2>B2 모범답안</h2>
      {!answer ? (
        <p className="muted">
          이 문제(새로 만든 문제)에는 미리 준비된 모범답안이 없어요. 아래 'Claude 첨삭'을 받으면 내 글의 주장과 방향을 살린 모범답안이 만들어져요.
        </p>
      ) : (
        <>
          <p className="muted small">
            {fromAi
              ? 'Claude가 내 글의 주장과 방향을 유지해서 만든 모범답안이에요.'
              : '앱에 준비된 기본 모범답안이에요. 내 글의 주장·방향을 반영한 모범답안은 Claude 첨삭을 받으면 만들어져요.'}
          </p>
          <div className="model-es">
            <PatternParagraphs text={answer} />
          </div>
          <UsedPatterns texts={[answer]} />
          {answerKo && (
            <>
              <h3>Traducción · 전체 한국어 번역</h3>
              <div className="model-ko">
                <Paragraphs text={answerKo} />
              </div>
            </>
          )}
        </>
      )}
      {templates && templates.length > 0 && (
        <>
          <h3>Plantillas · 재활용 표현과 문장 템플릿</h3>
          <ul className="expr-list">
            {templates.map((t) => (
              <li key={t.es}>
                <strong className="key-expr">{t.es}</strong>
                <span>{t.ko}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
