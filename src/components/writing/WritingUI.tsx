// 작문 화면에서 함께 쓰는 작은 UI 조각들
import type { ReactNode } from 'react';
import type { SourceTag } from '../../types';

export function SourceBadge({ source }: { source: SourceTag }) {
  return source === 'material' ? (
    <span className="src-badge src-material" title="study-materials 교재 사진에서 확인한 내용">
      교재 자료
    </span>
  ) : (
    <span className="src-badge src-app" title="자료에 없어서 앱에서 만든 내용">
      앱 제작
    </span>
  );
}

function findPart(text: string, part: string): number {
  if (!part) return -1;
  // 단어 단위로 먼저 찾고 (Espero 안의 'es'를 잘못 칠하지 않도록), 없으면 부분 문자열로 찾기
  const esc = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?<![A-Za-zÀ-ÿ])${esc}(?![A-Za-zÀ-ÿ])`, 'i').exec(text);
  return m ? m.index : text.toLowerCase().indexOf(part.toLowerCase());
}

// 원문에서 틀린 부분을 강조
export function Highlight({ text, part }: { text: string; part: string }) {
  const idx = findPart(text, part);
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="wrong-mark">{text.slice(idx, idx + part.length)}</mark>
      {text.slice(idx + part.length)}
    </>
  );
}

export function Paragraphs({ text }: { text: string }) {
  return (
    <div className="paragraphs">
      {text.split(/\n/).map((line, i) => (line.trim() ? <p key={i}>{line}</p> : <div key={i} className="para-gap" />))}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal card pop-in" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <div className="modal-body">{message}</div>
        <div className="row-buttons">
          <button className="btn btn-ghost" onClick={onCancel} autoFocus>
            취소
          </button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function WordCounter({ count, min, max }: { count: number; min: number; max: number }) {
  const status = count < min ? 'under' : count > max ? 'over' : 'ok';
  const pct = Math.min(100, Math.round((count / (max * 1.15)) * 100));
  return (
    <div className={`word-counter wc-${status}`}>
      <div className="wc-top">
        <strong>{count}</strong>
        <span>palabras · 권장 {min}–{max}</span>
        <span className="wc-status">
          {status === 'under' ? `${min - count}단어 더` : status === 'over' ? `${count - max}단어 초과` : '권장 범위 안'}
        </span>
      </div>
      <div className="wc-track">
        <div className="wc-range" style={{ left: `${(min / (max * 1.15)) * 100}%`, width: `${((max - min) / (max * 1.15)) * 100}%` }} />
        <div className="wc-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
