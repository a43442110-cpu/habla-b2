import type { WritingPrompt } from '../../types';
import { bulletCovered } from '../../lib/writingCheck';
import { Icon } from '../Icon';

const TYPE_LABEL: Record<string, string> = {
  'carta-director': '독자 투고 편지',
  'carta-organismo': '관공서 편지',
  'carta-reclamacion': '항의 편지',
  'carta-motivacion': '지원 동기 편지',
  'carta-solicitud': '요청 편지',
  circular: '공지문 (circular)',
  resena: '리뷰·비평',
  blog: '블로그 글',
  articulo: '기사·포럼 글',
};

export function textTypeLabel(t: string) {
  return TYPE_LABEL[t] ?? t;
}

// 문제(상황·메모·항목) 표시. text를 주면 항목 충족 여부를 실시간 표시
export function PromptCard({ prompt, text }: { prompt: WritingPrompt; text?: string }) {
  return (
    <div className="card prompt-card">
      <p className="eyebrow">
        {prompt.taskId === 'tarea1' ? 'Tarea 1' : 'Tarea 2'} · {textTypeLabel(prompt.textType)}
      </p>
      <div className="note-tags">
        <span className="tag">{prompt.topic}</span>
        {prompt.generated && (
          <span className="tag tag-accent">
            <Icon name="shuffle" size={12} /> 새로 만든 문제
          </span>
        )}
      </div>
      <h2 className="prompt-title">{prompt.title}</h2>
      <p className="prompt-situation">{prompt.situation}</p>
      {(prompt.purpose || prompt.audience) && (
        <dl className="purpose-box">
          {prompt.purpose && (
            <div>
              <dt>작성 목적</dt>
              <dd>{prompt.purpose}</dd>
            </div>
          )}
          {prompt.audience && (
            <div>
              <dt>작성 대상</dt>
              <dd>{prompt.audience}</dd>
            </div>
          )}
        </dl>
      )}
      <ul className="bullet-list">
        {prompt.bullets.map((b) => {
          const ok = text !== undefined && bulletCovered(text, b);
          return (
            <li key={b.es} className={ok ? 'covered' : ''}>
              <span className="bullet-mark">{ok ? <Icon name="check" size={15} /> : <span>—</span>}</span>
              <span>
                {b.es} <small className="muted">{b.ko}</small>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="muted small">
        Número de palabras: entre {prompt.minWords} y {prompt.maxWords}.
      </p>
      <details className="ko-details">
        <summary>문제 한국어 요약</summary>
        <p>{prompt.situationKo}</p>
      </details>
      {prompt.structure && prompt.structure.length > 0 && (
        <details className="ko-details">
          <summary>글의 구성 가이드 ({prompt.structure.length}단계)</summary>
          <ol className="structure-list">
            {prompt.structure.map((s) => (
              <li key={s.title}>
                <strong>{s.title}</strong>
                <span className="muted small">{s.desc}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
      {prompt.notes && prompt.notes.length > 0 && (
        <div className="notes-box">
          <strong>{prompt.notesTitle ?? '메모'}</strong>
          <ul>
            {prompt.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
      {text !== undefined && <p className="muted small">체크 표시는 핵심 단어로 자동 추정한 것이에요. 충분히 썼는지는 직접 확인하세요.</p>}
    </div>
  );
}
