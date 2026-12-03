// 작문 자동 점검 (규칙 기반, 무료·오프라인)
// 자주 하는 실수만 찾아내므로 모든 오류를 잡지는 못합니다. 정밀 첨삭은 Claude 첨삭을 이용하세요.
import { writingRules as R } from '../data';
import type { CorrectionItem, CorrectionReport, TaskCheck, WritingBullet, WritingPrompt } from '../types';

const WORD_RE = /[A-Za-zÀ-ÿ0-9]+(?:['’.\-][A-Za-zÀ-ÿ0-9]+)*/g;

export function countWords(text: string): number {
  return text.match(WORD_RE)?.length ?? 0;
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?:;])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 스페인어 글자도 단어 경계로 인식하는 패턴
const L = 'A-Za-zÀ-ÿ';
function wordRe(words: string[], flags = 'gi'): RegExp {
  return new RegExp(`(?<![${L}])(${words.map(escapeRe).join('|')})(?![${L}])`, flags);
}

function keepCase(original: string, replacement: string): string {
  return original[0] && original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()
    ? replacement[0].toUpperCase() + replacement.slice(1)
    : replacement;
}

export function bulletCovered(text: string, bullet: WritingBullet): boolean {
  const lower = text.toLowerCase();
  return bullet.keywords.some((k) => lower.includes(k.toLowerCase()));
}

export function usedConnectors(text: string) {
  const lower = text.toLowerCase();
  return R.connectors.filter((c) => new RegExp(`(?<![${L}])${escapeRe(c.es)}(?![${L}])`, 'i').test(lower));
}

// 편지(carta-*)는 인사·맺음말, 리뷰·블로그·기사는 제목, 공지문은 인사를 확인해요
const isLetter = (prompt: WritingPrompt) => prompt.textType.startsWith('carta');
const isArticle = (prompt: WritingPrompt) => ['resena', 'blog', 'articulo'].includes(prompt.textType);

const GREETING_HINT: Record<string, string> = {
  'carta-director': 'Señor director:',
  'carta-organismo': 'Estimado Sr. + 성: / Estimada concejala:',
  'carta-reclamacion': 'Estimados señores: / Señor director:',
  'carta-motivacion': 'Estimado equipo de + 회사명:',
  'carta-solicitud': 'Estimada Sra. + 성:',
  circular: 'Estimados compañeros: / Estimados vecinos:',
};

// ---------- 규칙별 검사 ----------
type Finder = (sentence: string, prompt: WritingPrompt) => CorrectionItem[];

const findSubjunctive: Finder = (s) => {
  const verbs = Object.keys(R.indicativeToSubjunctive);
  // 트리거와 동사 사이에 올 수 있는 단어(주어·대명사 등) 최대 3개. que/si/cuando/porque가 나오면 다른 절이므로 멈춤
  const fillers = `(?:(?!(?:que|si|cuando|porque|donde|como)(?![${L}]))[a-záéíóúñ]+\\s+){0,3}?`;
  const re = new RegExp(
    `(?<![${L}])(${R.subjunctiveTriggers.map(escapeRe).join('|')})\\s+(?:que\\s+)${fillers}(${verbs.map(escapeRe).join('|')})(?![${L}])`,
    'gi',
  );
  const out: CorrectionItem[] = [];
  for (const m of s.matchAll(re)) {
    const trigger = m[1];
    const verb = m[2];
    // "ojalá" 외에는 que가 필요 / "para que"만 해당 (para + 명사 오탐 방지)
    const fixed = keepCase(verb, R.indicativeToSubjunctive[verb.toLowerCase()]);
    const phrase = m[0];
    const fixedPhrase = phrase.replace(new RegExp(`(?<![${L}])${escapeRe(verb)}(?![${L}])\\s*$`), fixed);
    out.push({
      category: 'gramatica',
      ruleId: 'subjuntivo',
      original: s,
      wrong: verb,
      correction: s.replace(phrase, fixedPhrase),
      explanationKo: `'${trigger} que' 뒤에는 접속법(subjuntivo)을 써야 해요. ${verb} → ${fixed}. 필요·바람·감정·부정적 의견·목적(para que)을 나타내는 표현 뒤에 주어가 바뀌면 접속법이 와요.`,
      betterB2: `Es fundamental que + 접속법 / Me parece necesario que + 접속법`,
    });
  }
  return out;
};

const findIndicativeAfterBelief: Finder = (s) => {
  const inverse: Record<string, string> = {};
  for (const [ind, sub] of Object.entries(R.indicativeToSubjunctive)) inverse[sub] = ind;
  const re = new RegExp(
    `(?<![${L}])(?<!no\\s)(creo|pienso|opino|considero|estoy seguro de|estoy segura de|es evidente|es obvio|es cierto|es verdad)\\s+que\\s+(?:(?:[a-záéíóúñ]+)\\s+){0,2}?(${Object.keys(inverse).map(escapeRe).join('|')})(?![${L}])`,
    'gi',
  );
  const out: CorrectionItem[] = [];
  for (const m of s.matchAll(re)) {
    const verb = m[2];
    const fixed = keepCase(verb, inverse[verb.toLowerCase()]);
    out.push({
      category: 'gramatica',
      ruleId: 'indicativo-opinion',
      original: s,
      wrong: verb,
      correction: s.replace(m[0], m[0].replace(new RegExp(`${escapeRe(verb)}$`), fixed)),
      explanationKo: `긍정의 의견·확신 표현('${m[1]} que') 뒤에는 직설법을 써요. ${verb} → ${fixed}. 부정형(No creo que...)일 때만 접속법이 와요.`,
      betterB2: 'Estoy convencido/a de que + 직설법 / No creo que + 접속법',
    });
  }
  return out;
};

const findSiConditional: Finder = (s) => {
  const out: CorrectionItem[] = [];
  const cond = Object.keys(R.conditionalToSubjunctive);
  const fut = Object.keys(R.futureToPresent);
  const re = new RegExp(`(?<![${L}])si\\s+(?:(?:yo|tú|él|ella|nosotros|ellos|ellas|usted|ustedes|no|se|lo|la|le|me|nos)\\s+){0,2}(${[...cond, ...fut].map(escapeRe).join('|')})(?![${L}])`, 'gi');
  for (const m of s.matchAll(re)) {
    const verb = m[1];
    const isCond = cond.includes(verb.toLowerCase());
    const fixed = keepCase(verb, isCond ? R.conditionalToSubjunctive[verb.toLowerCase()] : R.futureToPresent[verb.toLowerCase()]);
    out.push({
      category: 'gramatica',
      ruleId: isCond ? 'si-condicional' : 'si-futuro',
      original: s,
      wrong: verb,
      correction: s.replace(m[0], m[0].replace(new RegExp(`${escapeRe(verb)}$`), fixed)),
      explanationKo: isCond
        ? `si 조건절에는 조건법(${verb})을 쓸 수 없어요. 현재 사실의 반대를 가정할 때는 'Si + 접속법 과거, 조건법': ${fixed}.`
        : `si 조건절에는 미래형(${verb})을 쓰지 않아요. 실현 가능한 조건은 'Si + 직설법 현재, 미래형': ${fixed}.`,
      betterB2: isCond ? 'Si + 접속법 과거, 조건법 (Si tuviera tiempo, iría...)' : 'Si + 현재, 미래 (Si no se toman medidas, ...cerrarán)',
    });
  }
  return out;
};

const findAccents: Finder = (s) => {
  const out: CorrectionItem[] = [];
  const re = wordRe(Object.keys(R.accentWords));
  for (const m of s.matchAll(re)) {
    const fixed = keepCase(m[1], R.accentWords[m[1].toLowerCase()]);
    out.push({
      category: 'gramatica',
      ruleId: `acento-${m[1].toLowerCase()}`,
      original: s,
      wrong: m[1],
      correction: s.replace(m[1], fixed),
      explanationKo: `철자(악센트) 오류예요. ${m[1]} → ${fixed}. 교재의 좋은 편지 조건에도 '문법·철자의 정확성(corrección ortográfica)'이 있어요.`,
    });
  }
  const reCion = new RegExp(`(?<![${L}])([${L}]+)(c|s)ion(?![${L}])`, 'gi');
  for (const m of s.matchAll(reCion)) {
    const fixed = `${m[1]}${m[2]}ión`;
    out.push({
      category: 'gramatica',
      ruleId: 'acento-cion',
      original: s,
      wrong: m[0],
      correction: s.replace(m[0], fixed),
      explanationKo: `-ción / -sión으로 끝나는 단수 명사에는 악센트가 필요해요. ${m[0]} → ${fixed} (복수형 -ciones에는 악센트 없음).`,
    });
  }
  return out;
};

const findVocabulary: Finder = (s) => {
  const out: CorrectionItem[] = [];
  for (const m of s.matchAll(wordRe(Object.keys(R.muyAdjectives)))) {
    const alt = R.muyAdjectives[m[1].toLowerCase()];
    out.push({
      category: 'vocabulario',
      ruleId: `muy-${m[1].toLowerCase()}`,
      original: s,
      wrong: m[1],
      correction: s.replace(m[1], alt.split(' / ')[0]),
      explanationKo: `틀린 표현은 아니지만 'muy + 형용사'를 반복하면 단조로워요. B2에서는 한 단어로 강한 의미를 가진 형용사를 쓰면 좋아요.`,
      betterB2: alt,
    });
  }
  for (const m of s.matchAll(wordRe(Object.keys(R.vagueWords)))) {
    const alt = R.vagueWords[m[1].toLowerCase()];
    out.push({
      category: 'vocabulario',
      ruleId: 'cosa',
      original: s,
      wrong: m[1],
      correction: s.replace(m[1], alt.split(' / ')[0]),
      explanationKo: `'cosa(s)'는 너무 막연한 단어예요. 교재의 관공서 편지 조건인 '간결하고 정확한 어휘(vocabulario conciso)'를 위해 구체적인 명사를 써 보세요.`,
      betterB2: alt,
    });
  }
  return out;
};

const findFormality: Finder = (s, prompt) => {
  if (!isLetter(prompt)) return [];
  const out: CorrectionItem[] = [];
  const hola = s.match(new RegExp(`^(hola|querido|querida)(?![${L}])[^:\\n]*`, 'i'));
  if (hola) {
    out.push({
      category: 'vocabulario',
      ruleId: 'saludo-informal',
      original: s,
      wrong: hola[1],
      correction: prompt.textType === 'carta-director' ? 'Señor director:' : 'Estimado Sr. + 성:',
      explanationKo: `격식 있는 편지에 '${hola[1]}'는 너무 친근한 인사예요. 교재 모델은 'Sr. director:', 'Estimado Sr. + 성:', 'Muy Sr. mío:'를 써요.`,
      betterB2: 'Señor director: / Estimado Sr. García:',
    });
  }
  const tu = s.match(new RegExp(`(?<![${L}])(tú|tienes|puedes|sabes|quieres|contigo|te)(?![${L}])`, 'i'));
  if (tu) {
    out.push({
      category: 'estructura',
      ruleId: 'tuteo',
      original: s,
      wrong: tu[1],
      correction: '(usted 형태로 바꿔 쓰기)',
      explanationKo: `편지 받는 사람에게 tú 형태('${tu[1]}')를 쓴 것 같아요. 교재의 관공서 편지 조건은 '격식체(estilo formal)'이므로 usted 형태(le, su, puede...)를 쓰세요.`,
      betterB2: 'Le escribo para... / Le agradezco... / ¿Podría usted...?',
    });
  }
  return out;
};

const findLongSentence: Finder = (s) => {
  const n = countWords(s);
  if (n <= 40) return [];
  return [
    {
      category: 'estructura',
      ruleId: 'frase-larga',
      original: s,
      wrong: `한 문장에 ${n}단어`,
      correction: '마침표로 두세 문장으로 나누기',
      explanationKo: '문장이 너무 길어요. 교재의 관공서 편지 조건에 \'짧은 문장(frases cortas)\'과 \'명확하고 정돈된 설명\'이 있어요.',
      betterB2: 'Además, ... / Por otro lado, ... 로 새 문장 시작하기',
    },
  ];
};

const FINDERS: Finder[] = [findSubjunctive, findIndicativeAfterBelief, findSiConditional, findAccents, findVocabulary, findFormality, findLongSentence];

// ---------- 글 전체 검사 ----------
function wholeTextChecks(text: string, prompt: WritingPrompt): CorrectionItem[] {
  const out: CorrectionItem[] = [];
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  // 메일 머리(Para:, De:, Asunto:)는 건너뛰고 본문 첫 줄을 봐요
  const bodyLines = lines.filter((l) => !/^(para|de|asunto)\s*:/i.test(l));
  const first = bodyLines[0] ?? '';

  // 리뷰·블로그·기사: 인사 대신 제목 확인 (교재: 짧고 직접적인 제목으로 시작)
  if (isArticle(prompt)) {
    const titleLine = lines[0] ?? '';
    const looksLikeTitle = !!titleLine && countWords(titleLine) <= 12 && !/[.:,]$/.test(titleLine);
    if (!looksLikeTitle) {
      out.push({
        category: 'estructura',
        ruleId: 'sin-titulo',
        original: titleLine || '(첫 줄)',
        wrong: '제목 없음',
        correction: '첫 줄에 짧은 제목 쓰기 (예: Una receta para recordar)',
        explanationKo: '교재(Reseña_blog): 리뷰·블로그 글은 짧고 직접적인 제목으로 시작해야 해요. 주어진 제목을 그대로 쓰지 말고 조금 바꾸세요.',
      });
    }
  }

  // 인사 뒤 콜론
  const greet = first.match(new RegExp(`^(?:hola,?\\s+)?(señor|señora|sr\\.?|sra\\.?|estimad[oa]s?|muy señor|muy señora|querid[oa]s?|hola)(?![${L}]).*`, 'i'));
  if (!isArticle(prompt) && greet && !first.endsWith(':')) {
    out.push({
      category: 'estructura',
      ruleId: 'saludo-dos-puntos',
      original: first,
      wrong: first.endsWith(',') ? ',' : '(콜론 없음)',
      correction: first.replace(/[,.]?\s*$/, ':'),
      explanationKo: '교재: "¡¡IMPORTANTE!! Detrás del saludo se ponen siempre DOS PUNTOS." 스페인어 편지의 인사 뒤에는 쉼표가 아니라 콜론(:)을 써요.',
    });
  }
  if (!isArticle(prompt) && !greet) {
    out.push({
      category: 'estructura',
      ruleId: 'sin-saludo',
      original: first || '(첫 줄)',
      wrong: '인사말 없음',
      correction: GREETING_HINT[prompt.textType] ?? 'Estimados señores:',
      explanationKo: '첫 줄에 인사말(encabezamiento)이 없어요. 교재 모델은 모두 인사말 + 콜론으로 시작해요.',
    });
  }

  // 맺음말과 서명
  if (isLetter(prompt)) {
    const closing = /(atentamente|un (cordial )?saludo|reciba un cordial saludo|le doy las gracias|le agradezco|quedo a la espera)/i.test(text);
    if (!closing) {
      out.push({
        category: 'estructura',
        ruleId: 'sin-despedida',
        original: lines[lines.length - 1] ?? '',
        wrong: '맺음말 없음',
        correction: 'Le doy las gracias de antemano por su atención. / Atentamente,',
        explanationKo: '교재 모델은 감사 인사(Agradecer)나 맺음말(Atentamente,) 뒤에 이름(Identificación)으로 끝나요.',
      });
    }
  }

  // 문단
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim());
  if (countWords(text) > 60 && paragraphs.length < 3) {
    out.push({
      category: 'estructura',
      ruleId: 'parrafos',
      original: '(글 전체)',
      wrong: `문단 ${paragraphs.length}개`,
      correction: '인사 / 자기소개·문제 제시 / 설명 / 제안 / 맺음말로 문단 나누기 (빈 줄로 구분)',
      explanationKo: '문단 구분이 거의 없어요. 교재 모델처럼 구성 단계마다 문단을 나누면 \'정돈된 설명\'이 돼요.',
    });
  }

  // 접속사
  const used = usedConnectors(text);
  const groups = new Set(used.map((c) => c.group));
  if (used.length < 3) {
    const suggestions = R.connectors.filter((c) => !groups.has(c.group)).slice(0, 5);
    out.push({
      category: 'conectores',
      ruleId: 'pocos-conectores',
      original: '(글 전체)',
      wrong: used.length ? `사용한 연결어: ${used.map((c) => c.es).join(', ')}` : '연결어 거의 없음',
      correction: '문단 첫머리와 문장 사이에 연결어 추가하기',
      explanationKo: `연결어가 ${used.length}개뿐이에요. 생각과 논거를 정리해서(ordenar bien las ideas y argumentos) 보여 주려면 다양한 연결어가 필요해요.`,
      betterB2: suggestions.map((c) => `${c.es} (${c.ko})`).join(' · '),
    });
  }
  const pero = text.match(wordRe(['pero']))?.length ?? 0;
  if (pero >= 3) {
    out.push({
      category: 'conectores',
      ruleId: 'pero-repetido',
      original: '(글 전체)',
      wrong: `pero ${pero}번`,
      correction: '일부를 sin embargo / no obstante / ahora bien 으로 바꾸기',
      explanationKo: '같은 연결어를 반복하면 단조로워 보여요.',
      betterB2: 'Sin embargo, ... / No obstante, ... / Ahora bien, ...',
    });
  }
  const opinion = text.match(wordRe(['creo que', 'pienso que']))?.length ?? 0;
  if (opinion >= 3) {
    out.push({
      category: 'conectores',
      ruleId: 'opinion-repetida',
      original: '(글 전체)',
      wrong: `creo que / pienso que ${opinion}번`,
      correction: '의견 표현 다양화하기',
      explanationKo: '의견을 말하는 표현이 반복돼요.',
      betterB2: 'Desde mi punto de vista, ... / A mi juicio, ... / Considero que... / Estoy convencido/a de que...',
    });
  }
  return out;
}

function taskChecks(text: string, prompt: WritingPrompt): { checks: TaskCheck[]; items: CorrectionItem[] } {
  const words = countWords(text);
  const checks: TaskCheck[] = [];
  const items: CorrectionItem[] = [];
  const inRange = words >= prompt.minWords && words <= prompt.maxWords;
  checks.push({
    requirement: `단어 수 ${prompt.minWords}–${prompt.maxWords}`,
    met: inRange,
    commentKo: `현재 ${words}단어. ${inRange ? '범위 안이에요.' : words < prompt.minWords ? `${prompt.minWords - words}단어 더 필요해요.` : `${words - prompt.maxWords}단어 줄여야 해요.`}`,
  });
  if (!inRange) {
    items.push({
      category: 'tarea',
      ruleId: 'palabras',
      original: '(글 전체)',
      wrong: `${words}단어`,
      correction: `${prompt.minWords}–${prompt.maxWords}단어로 맞추기`,
      explanationKo: '자료의 모든 작문 문제는 단어 수를 150–180으로 정해 두었어요.',
    });
  }
  for (const b of prompt.bullets) {
    const ok = bulletCovered(text, b);
    checks.push({
      requirement: `${b.es} (${b.ko})`,
      met: ok,
      commentKo: ok ? '관련 표현이 보여요. 충분히 설명했는지 직접 확인해 보세요.' : '관련 내용을 찾지 못했어요.',
    });
    if (!ok) {
      items.push({
        category: 'tarea',
        ruleId: `bullet-${b.es}`,
        original: '(글 전체)',
        wrong: `빠진 항목: ${b.ko}`,
        correction: b.es,
        explanationKo: '문제에 제시된 항목을 모두 다뤄야 해요. (자동 점검은 핵심 단어로만 판단하므로, 다른 표현으로 썼다면 무시해도 돼요.)',
      });
    }
  }
  return { checks, items };
}

const CATEGORY_KO: Record<string, string> = {
  gramatica: '문법',
  vocabulario: '어휘',
  estructura: '구조',
  conectores: '연결어',
  tarea: '과제 수행',
};

export function runAutoCheck(text: string, prompt: WritingPrompt): CorrectionReport {
  const items: CorrectionItem[] = [];
  const seen = new Set<string>();
  for (const s of splitSentences(text)) {
    for (const f of FINDERS) {
      for (const item of f(s, prompt)) {
        const k = `${item.ruleId}|${item.original}|${item.wrong}`;
        if (!seen.has(k)) {
          seen.add(k);
          items.push(item);
        }
      }
    }
  }
  items.push(...wholeTextChecks(text, prompt));
  const { checks, items: taskItems } = taskChecks(text, prompt);
  items.push(...taskItems);

  const counts: Record<string, number> = {};
  for (const i of items) counts[i.category] = (counts[i.category] ?? 0) + 1;
  const used = usedConnectors(text);
  const strengths: string[] = [];
  const words = countWords(text);
  if (words >= prompt.minWords && words <= prompt.maxWords) strengths.push('단어 수가 권장 범위 안이에요.');
  if (used.length >= 3) strengths.push(`연결어를 ${used.length}개 사용했어요: ${used.map((c) => c.es).join(', ')}`);
  const met = checks.filter((c) => c.met).length;
  if (met === checks.length) strengths.push('문제의 모든 항목과 관련된 표현이 보여요.');
  if (!counts.gramatica) strengths.push('자동 점검에서 찾은 문법 실수가 없어요.');

  const improvements = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, n]) => `${CATEGORY_KO[cat]}: ${n}개 지적 사항을 확인하세요.`);

  return {
    source: 'auto',
    createdAt: new Date().toISOString(),
    items,
    taskCheck: checks,
    summaryKo:
      items.length === 0
        ? '자동 점검에서 문제를 찾지 못했어요. 자동 점검은 자주 하는 실수만 찾으므로, 더 정확한 평가는 Claude 첨삭을 받아 보세요.'
        : `자동 점검에서 ${items.length}개의 지적 사항을 찾았어요 (과제 항목 ${met}/${checks.length} 충족). 자동 점검은 규칙 기반이라 모든 오류를 찾지 못하고 가끔 잘못 지적할 수도 있어요. 정밀한 첨삭은 Claude 첨삭을 이용하세요.`,
    strengths,
    improvements,
  };
}
