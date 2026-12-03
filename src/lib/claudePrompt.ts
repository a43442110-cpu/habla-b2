// "Claude 첨삭"용 요청문 만들기 + 답변(JSON) 읽기
// API 키 없이, 사용자가 직접 Claude 채팅에 붙여넣고 답을 다시 붙여넣는 방식입니다.
import type { CorrectionCategory, CorrectionItem, CorrectionReport, WritingPrompt } from '../types';
import { writingData } from '../data';

const TEXT_TYPE_KO: Record<string, string> = {
  'carta-director': '신문 편집장에게 보내는 독자 투고 편지 (carta al director)',
  'carta-organismo': '관공서에 보내는 편지 (carta a un organismo oficial)',
  'carta-reclamacion': '항의 편지·메일 (carta de reclamación)',
  'carta-motivacion': '지원 동기 편지·메일 (carta de motivación)',
  'carta-solicitud': '정보 요청 편지·메일 (carta de solicitud)',
  circular: '메모를 바탕으로 한 공지문 (circular)',
  resena: '리뷰·비평 (reseña / crítica, 제목으로 시작)',
  blog: '블로그 글 (entrada de blog, 제목으로 시작)',
  articulo: '기사·포럼 글 (artículo / mensaje en un foro, 제목으로 시작)',
};

const isArticleType = (t: string) => t === 'resena' || t === 'blog' || t === 'articulo';

export function buildClaudePrompt(prompt: WritingPrompt, text: string): string {
  const task = writingData.tasks.find((t) => t.id === prompt.taskId);
  const guideId = prompt.textType === 'articulo' ? 'blog' : prompt.textType;
  const guide = task?.guides.find((g) => g.id === guideId) ?? task?.guides[0];
  const extra = [
    isArticleType(prompt.textType) ? '- 짧고 직접적인 제목으로 시작 (주어진 제목을 그대로 쓰지 않기)' : '- 인사말 뒤에는 반드시 콜론(:)',
    prompt.purpose ? `- 작성 목적: ${prompt.purpose}` : '',
    prompt.audience ? `- 작성 대상: ${prompt.audience}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const checklist = task?.checklists.flatMap((c) => c.items) ?? [];
  return `당신은 DELE B2 스페인어 작문 첨삭 선생님입니다. 아래 학생의 글을 첨삭해 주세요.

## 과제 정보
- 과제: ${task?.name ?? ''} · ${TEXT_TYPE_KO[prompt.textType]}
- 단어 수: ${prompt.minWords}–${prompt.maxWords} palabras
- 문제:
${prompt.situation}
${prompt.bullets.map((b) => `  • ${b.es}`).join('\n')}
${prompt.notes?.length ? `- 제공된 메모:\n${prompt.notes.map((n) => `  • ${n}`).join('\n')}` : ''}

## 학생이 공부한 교재의 기준 (평가에 참고)
- 구성: ${guide?.steps.map((s) => s.titleEs).join(' → ') ?? ''}
${extra}
${checklist.length ? `- 좋은 글의 특징: ${checklist.join(', ')}` : ''}

## 학생의 글
"""
${text}
"""

## 요청 사항
1. 오류를 다음 5개 범주로 나누어 찾아 주세요: gramatica(문법), vocabulario(어휘·표현), estructura(문장 구조·글 구성·격식), conectores(접속사·논리적 연결), tarea(과제 요구사항 충족).
2. 각 오류마다: 원문 문장(original), 틀린 부분(wrong), 올바르게 고친 문장(correction), 한국어 설명(explanationKo), B2 수준의 더 자연스러운 표현(betterB2)을 써 주세요.
3. 과제의 각 항목을 충족했는지 taskCheck에 써 주세요.
4. 전체 평가(summaryKo), 잘한 점(strengths), 개선할 점(improvements)을 한국어로 써 주세요.
5. 모범답안(modelAnswer)을 써 주세요:
   - 학생의 원래 주장과 글의 방향을 최대한 유지
   - ${prompt.minWords}–${prompt.maxWords} 단어
   - C1 수준의 어려운 단어를 남발하지 말고, 시험에서 외워서 쓸 수 있는 자연스러운 B2 표현 사용
   - 문단 사이에는 \\n\\n 사용
6. 모범답안 전체의 한국어 번역(modelAnswerKo)과, 다른 글에도 재활용할 수 있는 표현·문장 템플릿 5~8개(templates)를 써 주세요.

## 출력 형식
설명 없이 아래 형식의 JSON만 \`\`\`json 코드 블록 하나로 출력해 주세요.
\`\`\`json
{
  "items": [
    { "category": "gramatica", "original": "", "wrong": "", "correction": "", "explanationKo": "", "betterB2": "" }
  ],
  "taskCheck": [ { "requirement": "", "met": true, "commentKo": "" } ],
  "summaryKo": "",
  "strengths": [""],
  "improvements": [""],
  "modelAnswer": "",
  "modelAnswerKo": "",
  "templates": [ { "es": "", "ko": "" } ]
}
\`\`\``;
}

const CATEGORIES: CorrectionCategory[] = ['gramatica', 'vocabulario', 'estructura', 'conectores', 'tarea'];

function str(v: unknown): string {
  return typeof v === 'string' ? v : v == null ? '' : String(v);
}

function normalizeCategory(v: unknown): CorrectionCategory {
  const s = str(v)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  if (s.startsWith('gram')) return 'gramatica';
  if (s.startsWith('voc') || s.startsWith('lex')) return 'vocabulario';
  if (s.startsWith('estr') || s.startsWith('struc')) return 'estructura';
  if (s.startsWith('con')) return s.startsWith('cump') ? 'tarea' : 'conectores';
  if (s.startsWith('tar') || s.startsWith('cump') || s.startsWith('task')) return 'tarea';
  return CATEGORIES.includes(s as CorrectionCategory) ? (s as CorrectionCategory) : 'gramatica';
}

// Claude의 답변에서 JSON을 찾아 첨삭 결과로 바꿉니다. 실패하면 오류 메시지를 던집니다.
export function parseClaudeResponse(raw: string): CorrectionReport {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('JSON을 찾지 못했어요. Claude의 답변 전체를 복사해서 붙여넣어 주세요.');
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(body.slice(start, end + 1));
  } catch {
    throw new Error('JSON 형식이 올바르지 않아요. 답변이 중간에 잘리지 않았는지 확인해 주세요.');
  }
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: CorrectionItem[] = rawItems
    .filter((i): i is Record<string, unknown> => !!i && typeof i === 'object')
    .map((i) => ({
      category: normalizeCategory(i.category),
      original: str(i.original),
      wrong: str(i.wrong),
      correction: str(i.correction),
      explanationKo: str(i.explanationKo ?? i.explanation),
      betterB2: str(i.betterB2) || undefined,
    }));
  const arr = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
  const taskCheck = Array.isArray(data.taskCheck)
    ? data.taskCheck
        .filter((t): t is Record<string, unknown> => !!t && typeof t === 'object')
        .map((t) => ({ requirement: str(t.requirement), met: t.met === true, commentKo: str(t.commentKo) }))
    : [];
  const templates = Array.isArray(data.templates)
    ? data.templates
        .filter((t): t is Record<string, unknown> => !!t && typeof t === 'object')
        .map((t) => ({ es: str(t.es), ko: str(t.ko) }))
        .filter((t) => t.es)
    : [];
  if (!items.length && !str(data.summaryKo) && !str(data.modelAnswer)) {
    throw new Error('첨삭 내용이 비어 있어요. 요청문을 다시 복사해서 Claude에게 보내 주세요.');
  }
  return {
    source: 'ai',
    createdAt: new Date().toISOString(),
    items,
    taskCheck,
    summaryKo: str(data.summaryKo),
    strengths: arr(data.strengths),
    improvements: arr(data.improvements),
    modelAnswer: str(data.modelAnswer) || undefined,
    modelAnswerKo: str(data.modelAnswerKo) || undefined,
    templates,
  };
}
