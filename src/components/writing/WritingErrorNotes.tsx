import { useState } from 'react';
import { navigate } from '../../lib/router';
import { useWriting, type WritingErrorNote } from '../../lib/writing';
import { XP } from '../../lib/progress';
import { Icon } from '../Icon';
import { ConfirmDialog, Highlight } from './WritingUI';

const CAT_LABEL: Record<string, string> = { gramatica: '문법 (Gramática)', vocabulario: '어휘 (Vocabulario)' };

function containsWord(text: string, part: string): boolean {
  const p = part.trim().toLowerCase();
  if (!p) return false;
  const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![A-Za-zÀ-ÿ])${esc}(?![A-Za-zÀ-ÿ])`, 'i').test(text);
}

function ErrorCard({ note }: { note: WritingErrorNote }) {
  const { recordFixAttempt, deleteError } = useWriting();
  const latest = note.occurrences[note.occurrences.length - 1];
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(latest.original);
  const [result, setResult] = useState<null | 'ok' | 'same' | 'still'>(null);
  const [confirm, setConfirm] = useState(false);

  const check = () => {
    if (attempt.trim() === latest.original.trim()) return setResult('same');
    const ok = !containsWord(attempt, latest.wrong);
    setResult(ok ? 'ok' : 'still');
    recordFixAttempt(note.key, attempt, ok);
  };

  return (
    <li className={`card note-card werror ${note.resolved ? 'resolved' : ''}`}>
      <div className="note-info">
        <div className="note-tags">
          <span className="tag tag-accent">{CAT_LABEL[note.category] ?? note.category}</span>
          {note.occurrences.length > 1 && (
            <span className="tag tag-red">
              <Icon name="repeat" size={12} /> {note.occurrences.length}번 반복된 오류
            </span>
          )}
          {note.resolved && (
            <span className="tag tag-ok">
              <Icon name="check" size={12} /> 고쳐 씀
            </span>
          )}
        </div>
        <div className="diff" style={{ marginTop: 12 }}>
          <div className="diff-row before">
            <span className="diff-label">원문</span>
            <p>
              <Highlight text={latest.original} part={latest.wrong} />
            </p>
          </div>
          <div className="diff-row after">
            <span className="diff-label">수정</span>
            <p className="ci-fix">{latest.correction}</p>
          </div>
        </div>
        <p className="small explanation" style={{ marginTop: 10 }}>
          <Icon name="bulb" size={15} />
          <span>{note.explanationKo}</span>
        </p>
        {note.betterB2 && <p className="small ci-b2">B2 표현 · {note.betterB2}</p>}

        {note.occurrences.length > 1 && (
          <details className="compare">
            <summary>이전 오류와 비교 · {note.occurrences.length}번</summary>
            <ol>
              {note.occurrences.map((o, i) => (
                <li key={i}>
                  <small className="muted">
                    {new Date(o.date).toLocaleDateString('ko-KR')}
                    {i === note.occurrences.length - 1 ? ' · 최근' : ''}
                  </small>
                  <p>
                    <Highlight text={o.original} part={o.wrong} />
                  </p>
                  <button className="link-btn" onClick={() => navigate(`writing/s/${o.submissionId}`)}>
                    그 글 보기 <Icon name="arrowRight" size={13} />
                  </button>
                </li>
              ))}
            </ol>
          </details>
        )}

        {open && (
          <div className="fix-box">
            <label className="small">
              <strong>틀린 부분을 고쳐서 다시 써 보세요</strong>
            </label>
            <textarea className="fix-input" value={attempt} onChange={(e) => { setAttempt(e.target.value); setResult(null); }} lang="es" spellCheck={false} />
            {result === 'ok' && <p className="ok-text">잘 고쳤어요 · +{XP.writingFix} XP. 수정 예시와 비교해 보세요: {latest.correction}</p>}
            {result === 'still' && <p className="error-text">아직 '{latest.wrong}'이(가) 남아 있어요. 설명을 다시 읽고 고쳐 보세요.</p>}
            {result === 'same' && <p className="error-text">원문과 똑같아요. 틀린 부분을 바꿔 주세요.</p>}
            <button className="btn btn-primary small-btn" onClick={check}>
              확인
            </button>
          </div>
        )}
      </div>
      <div className="note-actions">
        <button className="btn btn-primary small-btn" onClick={() => setOpen(!open)}>
          {open ? '닫기' : '다시 써 보기'}
        </button>
        <button className="btn btn-ghost small-btn" onClick={() => setConfirm(true)}>
          삭제
        </button>
      </div>
      <ConfirmDialog
        open={confirm}
        title="이 오류를 지울까요?"
        message={<p>오답노트에서 이 오류와 반복 기록이 모두 지워져요.</p>}
        confirmLabel="삭제"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => deleteError(note.key)}
      />
    </li>
  );
}

const lastDate = (e: WritingErrorNote) => e.occurrences[e.occurrences.length - 1]?.date ?? '';

export function WritingErrorNotes() {
  const { state } = useWriting();
  // 페이지를 연 시점의 순서를 고정 (고쳐 써도 카드가 다른 곳으로 튀지 않도록)
  // 순서: 안 고친 것 → 반복 횟수 많은 것 → 최근 것
  const [order] = useState(() =>
    [...state.errors]
      .sort((a, b) => Number(a.resolved) - Number(b.resolved) || b.occurrences.length - a.occurrences.length || lastDate(b).localeCompare(lastDate(a)))
      .map((e) => e.key),
  );
  const rank = (e: WritingErrorNote) => {
    const i = order.indexOf(e.key);
    return i < 0 ? -1 : i;
  };
  const sorted = [...state.errors].sort((a, b) => rank(a) - rank(b));
  const openCount = state.errors.filter((e) => !e.resolved).length;

  if (state.errors.length === 0) {
    return (
      <div className="card center empty">
        <p className="eyebrow">Sin errores</p>
        <h2>작문 오류가 아직 없어요</h2>
        <p className="muted">작문 첨삭에서 발견된 문법·어휘 오류가 여기에 저장돼요.</p>
        <button className="btn btn-primary" onClick={() => navigate('writing')}>
          작문하러 가기
        </button>
      </div>
    );
  }
  return (
    <>
      <p className="muted small">
        남은 오류 {openCount}개 · 같은 오류를 다시 틀리면 하나로 모여서 '반복된 오류'로 표시되고, 이전 기록과 비교할 수 있어요.
      </p>
      <ul className="note-list">
        {sorted.map((n) => (
          <ErrorCard key={n.key} note={n} />
        ))}
      </ul>
    </>
  );
}
