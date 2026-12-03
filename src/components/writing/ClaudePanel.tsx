import { useState } from 'react';
import type { WritingPrompt } from '../../types';
import { buildClaudePrompt, parseClaudeResponse } from '../../lib/claudePrompt';
import { useWriting, type WritingSubmission } from '../../lib/writing';
import { Icon } from '../Icon';

// API 키 없이 Claude 채팅을 이용하는 첨삭: 요청문 복사 → Claude에 붙여넣기 → 답변을 다시 붙여넣기
export function ClaudePanel({ prompt, submission }: { prompt: WritingPrompt; submission: WritingSubmission }) {
  const { setAiReport } = useWriting();
  const [copied, setCopied] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(!submission.aiReport);
  const request = buildClaudePrompt(prompt, submission.text);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(request);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setShowPrompt(true); // 복사가 막힌 환경에서는 직접 선택해서 복사
    }
  };

  const load = () => {
    try {
      const report = parseClaudeResponse(answer);
      setAiReport(submission.id, report);
      setAnswer('');
      setError('');
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : '불러오지 못했어요.');
    }
  };

  if (!open) {
    return (
      <button className="btn btn-ghost full" onClick={() => setOpen(true)}>
        <Icon name="sparkle" size={16} /> Claude 첨삭 다시 받기
      </button>
    );
  }

  return (
    <section className="card claude-panel">
      <p className="eyebrow">Corrección detallada</p>
      <h2>Claude 첨삭 받기</h2>
      <p className="muted small">
        API 키나 유료 연결 없이, 내 Claude 채팅 계정으로 정밀 첨삭을 받는 방법이에요. 내 글은 내가 직접 붙여넣는 Claude 채팅에만 전달돼요.
      </p>
      <ol className="steps">
        <li>
          <strong>요청문 복사</strong>
          <div className="row-buttons left">
            <button className="btn btn-primary" onClick={copy}>
              <Icon name={copied ? 'check' : 'copy'} size={16} />
              {copied ? '복사됐어요' : '첨삭 요청문 복사'}
            </button>
            <button className="btn btn-ghost" onClick={() => setShowPrompt(!showPrompt)}>
              {showPrompt ? '요청문 숨기기' : '요청문 보기'}
            </button>
          </div>
          {showPrompt && <textarea className="prompt-preview" readOnly value={request} onFocus={(e) => e.target.select()} />}
        </li>
        <li>
          <strong>Claude 채팅에 붙여넣고 보내기</strong>
          <p className="muted small">
            <a href="https://claude.ai/new" target="_blank" rel="noreferrer">
              claude.ai 새 채팅 열기 <Icon name="external" size={13} />
            </a>{' '}
            · 이 앱을 만든 Claude Code 대화창에 붙여넣어도 돼요.
          </p>
        </li>
        <li>
          <strong>Claude의 답변 전체를 복사해서 아래에 붙여넣기</strong>
          <textarea
            className="answer-paste"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={'```json\n{ "items": [ ... ] }\n```'}
            aria-label="Claude 답변 붙여넣기"
          />
          {error && (
            <p className="error-text">
              <Icon name="alert" size={14} /> {error}
            </p>
          )}
          <div>
            <button className="btn btn-primary" onClick={load} disabled={!answer.trim()}>
              첨삭 결과 불러오기
            </button>
          </div>
        </li>
      </ol>
    </section>
  );
}
