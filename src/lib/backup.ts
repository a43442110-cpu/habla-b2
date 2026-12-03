// 학습 기록 백업·복원: PC ↔ 아이폰처럼 다른 기기로 기록을 옮길 때 사용합니다.
// LocalStorage의 세 가지 기록을 그대로 하나의 JSON 파일(또는 텍스트)로 묶어요.

export const BACKUP_KEYS = ['habla-b2-progress-v1', 'habla-b2-writing-v1', 'habla-b2-patterns-v1'] as const;
// 복원하기 직전의 기록을 여기에 한 번 보관해서 되돌릴 수 있게 해요.
const UNDO_KEY = 'habla-b2-before-restore';

export interface BackupFile {
  app: 'habla-b2';
  version: 1;
  exportedAt: string;
  data: Partial<Record<(typeof BACKUP_KEYS)[number], string>>;
}

export interface BackupSummary {
  exportedAt?: string;
  xp: number;
  wrongNotes: number;
  submissions: number;
  learnedPatterns: number;
}

export function createBackup(): BackupFile {
  const data: BackupFile['data'] = {};
  for (const k of BACKUP_KEYS) {
    const v = localStorage.getItem(k);
    if (v !== null) data[k] = v;
  }
  return { app: 'habla-b2', version: 1, exportedAt: new Date().toISOString(), data };
}

export function backupText(): string {
  return JSON.stringify(createBackup());
}

function safeParse(s: string | undefined | null): Record<string, unknown> | null {
  if (!s) return null;
  try {
    const v = JSON.parse(s);
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}

export function summarize(b: Pick<BackupFile, 'data' | 'exportedAt'>): BackupSummary {
  const p = safeParse(b.data['habla-b2-progress-v1']) as { xp?: number; wrongNotes?: unknown[] } | null;
  const w = safeParse(b.data['habla-b2-writing-v1']) as { submissions?: unknown[] } | null;
  const t = safeParse(b.data['habla-b2-patterns-v1']) as { learned?: unknown[] } | null;
  return {
    exportedAt: b.exportedAt,
    xp: typeof p?.xp === 'number' ? p.xp : 0,
    wrongNotes: Array.isArray(p?.wrongNotes) ? p.wrongNotes.length : 0,
    submissions: Array.isArray(w?.submissions) ? w.submissions.length : 0,
    learnedPatterns: Array.isArray(t?.learned) ? t.learned.length : 0,
  };
}

// 파일·텍스트를 읽어 올바른 HABLA B2 백업인지 확인합니다. 잘못되면 오류 메시지를 던져요.
export function parseBackup(raw: string): BackupFile {
  let obj: unknown;
  try {
    obj = JSON.parse(raw.trim());
  } catch {
    throw new Error('백업 내용을 읽을 수 없어요. 복사한 텍스트가 잘리지 않았는지 확인해 주세요.');
  }
  const b = obj as Partial<BackupFile>;
  if (!b || b.app !== 'habla-b2' || b.version !== 1 || !b.data || typeof b.data !== 'object') {
    throw new Error('HABLA B2 백업 파일이 아니에요.');
  }
  const data: BackupFile['data'] = {};
  for (const k of BACKUP_KEYS) {
    const v = b.data[k];
    if (v === undefined) continue;
    if (typeof v !== 'string' || safeParse(v) === null) throw new Error('백업 파일의 일부가 손상되었어요.');
    data[k] = v;
  }
  if (Object.keys(data).length === 0) throw new Error('백업 파일에 학습 기록이 없어요.');
  return { app: 'habla-b2', version: 1, exportedAt: b.exportedAt ?? '', data };
}

// 복원: 지금 기록을 되돌리기용으로 보관한 뒤 덮어쓰고, 화면을 새로 불러와요.
export function restoreBackup(b: BackupFile) {
  localStorage.setItem(UNDO_KEY, backupText());
  for (const k of BACKUP_KEYS) {
    const v = b.data[k];
    if (v !== undefined) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  }
  window.location.reload();
}

export function undoAvailable(): BackupFile | null {
  const raw = localStorage.getItem(UNDO_KEY);
  if (!raw) return null;
  try {
    return parseBackup(raw);
  } catch {
    return null;
  }
}

export function undoRestore() {
  const prev = undoAvailable();
  if (!prev) return;
  for (const k of BACKUP_KEYS) {
    const v = prev.data[k];
    if (v !== undefined) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  }
  localStorage.removeItem(UNDO_KEY);
  window.location.reload();
}

export function downloadBackup() {
  const blob = new Blob([backupText()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  a.href = url;
  a.download = `habla-b2-기록-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
