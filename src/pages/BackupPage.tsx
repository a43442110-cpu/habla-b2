import { useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/common';
import { ConfirmDialog } from '../components/writing/WritingUI';
import {
  backupText,
  createBackup,
  downloadBackup,
  parseBackup,
  restoreBackup,
  summarize,
  undoAvailable,
  undoRestore,
  type BackupFile,
  type BackupSummary,
} from '../lib/backup';

function SummaryList({ s }: { s: BackupSummary }) {
  return (
    <ul className="fact-list backup-summary">
      <li>
        <span className="fact-label">XP</span>
        <span className="num">{s.xp}</span>
      </li>
      <li>
        <span className="fact-label">오답노트</span>
        <span className="num">{s.wrongNotes}개</span>
      </li>
      <li>
        <span className="fact-label">작성한 글</span>
        <span className="num">{s.submissions}개</span>
      </li>
      <li>
        <span className="fact-label">학습한 표현</span>
        <span className="num">{s.learnedPatterns}개</span>
      </li>
    </ul>
  );
}

// 라우트: backup — 다른 기기로 학습 기록 옮기기
export function BackupPage() {
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [showText, setShowText] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const current = summarize(createBackup());
  const undo = undoAvailable();

  const tryLoad = (raw: string) => {
    setError('');
    try {
      setPending(parseBackup(raw));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(backupText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // 클립보드를 쓸 수 없는 환경: 텍스트를 직접 보여 주고 길게 눌러 복사하게 해요
      setShowText(true);
    }
  };

  return (
    <div className="page narrow">
      <PageHeader
        eyebrow="Copia de seguridad"
        title="기록 옮기기"
        subtitle="학습 기록은 기기마다 따로 저장돼요. 한 기기에서 내보내고 다른 기기에서 불러오면 기록을 옮길 수 있어요."
      />

      <section className="card">
        <p className="eyebrow">1 · Exportar</p>
        <h2>지금 기기의 기록 내보내기</h2>
        <SummaryList s={current} />
        <div className="row-buttons left">
          <button className="btn btn-primary" onClick={downloadBackup}>
            <Icon name="save" size={16} /> 파일로 저장
          </button>
          <button className="btn btn-ghost" onClick={copy}>
            <Icon name="copy" size={16} /> {copied ? '복사했어요' : '텍스트로 복사'}
          </button>
        </div>
        <p className="muted small">
          <strong>추천:</strong> PC에서 ‘텍스트로 복사’ → 카카오톡 ‘나와의 채팅’이나 메모에 붙여넣기 → 아이폰에서 그 텍스트를 복사해 아래 칸에 붙여넣기. 파일은 아이폰 ‘파일’ 앱이나 AirDrop으로도 옮길 수 있어요.
        </p>
        {showText && (
          <textarea className="backup-text" readOnly value={backupText()} onFocus={(e) => e.currentTarget.select()} aria-label="백업 텍스트" />
        )}
      </section>

      <section className="card" style={{ marginTop: 24 }}>
        <p className="eyebrow">2 · Importar</p>
        <h2>다른 기기의 기록 불러오기</h2>
        <p className="notice">
          <Icon name="alert" size={16} />
          <span>
            불러오면 이 기기의 기록이 <strong>백업 내용으로 바뀌어요</strong> (합쳐지지 않아요). 바로 전 기록은 한 번 되돌릴 수 있게 보관해 둬요.
          </span>
        </p>
        <textarea
          className="backup-text"
          placeholder="복사한 백업 텍스트를 여기에 붙여넣으세요"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          aria-label="백업 텍스트 붙여넣기"
        />
        <div className="row-buttons left">
          <button className="btn btn-primary" disabled={!pasted.trim()} onClick={() => tryLoad(pasted)}>
            붙여넣은 텍스트로 불러오기
          </button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            <Icon name="file" size={16} /> 백업 파일 선택
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json,text/plain"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) tryLoad(await f.text());
            }}
          />
        </div>
        {error && <p className="backup-error">{error}</p>}
        {undo && (
          <button className="btn btn-ghost full" style={{ marginTop: 14 }} onClick={undoRestore}>
            <Icon name="repeat" size={16} /> 마지막 불러오기 되돌리기 (불러오기 전 기록 XP {summarize(undo).xp})
          </button>
        )}
      </section>

      <ConfirmDialog
        open={!!pending}
        title="이 기록으로 바꿀까요?"
        message={
          pending && (
            <>
              <p className="small muted">백업 날짜: {pending.exportedAt ? new Date(pending.exportedAt).toLocaleString('ko-KR') : '알 수 없음'}</p>
              <SummaryList s={summarize(pending)} />
              <p className="small">
                지금 기록(XP {current.xp})은 이 내용으로 바뀌어요. 바로 전 기록은 ‘되돌리기’로 한 번 복구할 수 있어요.
              </p>
            </>
          )
        }
        confirmLabel="불러오기"
        onCancel={() => setPending(null)}
        onConfirm={() => pending && restoreBackup(pending)}
      />
    </div>
  );
}
