import { useEffect, useRef, useState } from 'react';
import type { WritingPrompt } from '../../types';
import { navigate } from '../../lib/router';
import { useWriting } from '../../lib/writing';
import { countWords } from '../../lib/writingCheck';
import { XP } from '../../lib/progress';
import { Icon } from '../Icon';
import { ConfirmDialog, WordCounter } from './WritingUI';
import { PromptCard } from './PromptCard';

const ACCENTS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'];

function formatTime(sec: number) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export function WritingEditor({ prompt, revisionOf }: { prompt: WritingPrompt; revisionOf?: string }) {
  const { state, saveDraft, clearDraft, submit } = useWriting();
  const draft = state.drafts[prompt.id];
  const revisionSource = revisionOf ? state.submissions.find((s) => s.id === revisionOf) : undefined;
  const [text, setText] = useState(() => draft?.text ?? revisionSource?.text ?? '');
  const [savedAt, setSavedAt] = useState<string | null>(draft?.updatedAt ?? null);
  const [dialog, setDialog] = useState<null | 'reset' | 'short'>(null);
  const [seconds, setSeconds] = useState(0);
  const lastSaved = useRef(draft?.text ?? '');
  const ta = useRef<HTMLTextAreaElement>(null);
  const words = countWords(text);

  // 타이머 (교재: Anote el tiempo que ha tardado)
  useEffect(() => {
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, []);

  const doSave = () => {
    saveDraft(prompt.id, text, revisionOf);
    lastSaved.current = text;
    setSavedAt(new Date().toISOString());
  };

  // 자동 임시 저장 (입력을 멈추고 1초 후)
  useEffect(() => {
    if (text === lastSaved.current) return;
    const t = window.setTimeout(doSave, 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const insertChar = (ch: string) => {
    const el = ta.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + ch + text.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + 1, start + 1);
    });
  };

  const doSubmit = () => {
    const id = submit(prompt, text, revisionOf);
    lastSaved.current = '';
    navigate(`writing/s/${id}`);
  };

  const requestSubmit = () => {
    if (words < prompt.minWords || words > prompt.maxWords) setDialog('short');
    else doSubmit();
  };

  const dirty = text !== lastSaved.current;

  return (
    <div className="editor-layout">
      <PromptCard prompt={prompt} text={text} />

      <div className="card editor-card">
        {revisionSource && (
          <p className="revision-note">
            <Icon name="edit" size={15} />
            {new Date(revisionSource.createdAt).toLocaleDateString('ko-KR')}에 쓴 글을 고쳐 쓰는 중이에요. 첨삭을 참고해서 고쳐 보세요.
          </p>
        )}
        <div className="editor-toolbar">
          <WordCounter count={words} min={prompt.minWords} max={prompt.maxWords} />
          <div className="timer" title="교재: 걸린 시간을 적어 보세요 (두 과제 합계 80분)">
            <Icon name="clock" size={16} /> {formatTime(seconds)}
          </div>
        </div>
        <textarea
          ref={ta}
          className="writing-area"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            prompt.textType === 'resena' || prompt.textType === 'blog' || prompt.textType === 'articulo'
              ? '(짧은 제목)\n\nQueridos lectores, …'
              : prompt.textType === 'carta-director'
                ? 'Señor director:\n\n…'
                : prompt.textType === 'circular'
                  ? 'Estimados compañeros:\n\n…'
                  : prompt.textType === 'carta-reclamacion'
                    ? 'Estimados señores:\n\n…'
                    : 'Estimado/a Sr./Sra. …:\n\n…'
          }
          spellCheck={false}
          lang="es"
          autoCapitalize="sentences"
          aria-label="스페인어 작문 입력"
        />
        <div className="editor-foot">
          <div className="accent-row">
            {ACCENTS.map((ch) => (
              <button type="button" key={ch} className="accent-btn" onClick={() => insertChar(ch)} aria-label={`${ch} 입력`}>
                {ch}
              </button>
            ))}
          </div>
          <p className="muted small save-status">
            <Icon name="save" size={14} />
            {savedAt
              ? `${dirty ? '저장 대기 중 · ' : ''}임시 저장됨 ${new Date(savedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`
              : '입력하면 자동으로 임시 저장돼요.'}
          </p>
          <div className="editor-actions">
            <button className="btn btn-ghost" onClick={() => setDialog('reset')} disabled={!text}>
              초기화
            </button>
            <button className="btn btn-ghost" onClick={doSave} disabled={!text}>
              임시 저장
            </button>
            <button className="btn btn-primary" onClick={requestSubmit} disabled={words < 20}>
              작성 완료 · 첨삭 받기 <span className="num">+{XP.writingComplete} XP</span>
            </button>
          </div>
          {words < 20 && <p className="muted small">20단어 이상 쓰면 제출할 수 있어요.</p>}
        </div>
      </div>

      <ConfirmDialog
        open={dialog === 'reset'}
        title="글을 초기화할까요?"
        message={<p>작성 중인 글과 임시 저장본이 모두 지워지고 되돌릴 수 없어요.</p>}
        confirmLabel="초기화"
        danger
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setText('');
          lastSaved.current = '';
          clearDraft(prompt.id);
          setSavedAt(null);
          setDialog(null);
        }}
      />
      <ConfirmDialog
        open={dialog === 'short'}
        title="권장 단어 수를 벗어났어요"
        message={
          <p>
            지금 {words}단어예요 (권장 {prompt.minWords}–{prompt.maxWords}). 그래도 제출하고 첨삭을 받을까요?
          </p>
        }
        confirmLabel="그래도 제출"
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null);
          doSubmit();
        }}
      />
    </div>
  );
}
