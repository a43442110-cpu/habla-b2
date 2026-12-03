// HABLA B2 콘텐츠 검수 스크립트 (프로젝트 루트를 인자로 받음)
const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const load = (f) => (fs.existsSync(path.join(root, f)) ? JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')) : null);
const L = 'A-Za-zÀ-ÿ';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const words = (t) => (t.match(/[A-Za-zÀ-ÿ0-9]+(?:['’.\-][A-Za-zÀ-ÿ0-9]+)*/g) || []).length;
const problems = [];

const P = load('src/data/patterns.json');
const ids = new Set();
for (const p of P.patterns) {
  if (ids.has(p.id)) problems.push('duplicate pattern ' + p.id);
  ids.add(p.id);
  p.examples.forEach((e, i) => {
    if (!new RegExp(`(?<![${L}])${esc(p.core)}(?![${L}])`, 'i').test(e.es)) problems.push(`${p.id} example ${i} lacks core`);
  });
}
const byCat = {};
P.patterns.forEach((p) => (byCat[p.category] = (byCat[p.category] || 0) + 1));
console.log('patterns', P.patterns.length, JSON.stringify(byCat), 'material', P.patterns.filter((p) => p.source === 'material').length);

// 패턴 사용 빈도 계산용
const matchers = P.patterns.map((p) => ({ id: p.id, res: p.match.map((m) => new RegExp(`(?<![${L}])${esc(m)}(?![${L}])`, 'i')) }));
const usedIn = (t) => matchers.filter((m) => m.res.some((r) => r.test(t))).map((m) => m.id);
const usage = {};

let oral = [];
for (const f of ['src/data/oralTasks1.json', 'src/data/oralTasks2.json', 'src/data/oralTasks3.json']) {
  const d = load(f);
  if (d) oral = oral.concat(d);
}
if (oral.length) {
  const fields = {};
  const fmt = {};
  for (const t of oral) {
    fields[t.field] = (fields[t.field] || 0) + 1;
    fmt[t.format] = (fmt[t.format] || 0) + 1;
    const w = words(t.model);
    if (t.format === 'tarea1' && (w < 150 || w > 260)) problems.push(`${t.id} monologue ${w} words`);
    if (t.format === 'tarea3' && (w < 110 || w > 220)) problems.push(`${t.id} survey answer ${w} words`);
    if (t.format === 'tarea1' && (!t.proposals || t.proposals.length < 4)) problems.push(`${t.id} proposals`);
    if (t.format === 'tarea3' && (!t.survey || !t.survey.rows.length)) problems.push(`${t.id} survey`);
    if (!t.followUps || t.followUps.length !== 4) problems.push(`${t.id} followUps`);
    for (const k of ['modelKo', 'situationKo', 'titleKo']) if (!t[k]) problems.push(`${t.id} missing ${k}`);
    (t.followUps || []).forEach((q, i) => { if (!q.aKo || !q.qKo) problems.push(`${t.id} fu${i} ko`); });
    const all = [t.model, ...(t.followUps || []).map((q) => q.a)].join(' ');
    usedIn(all).forEach((id) => (usage[id] = (usage[id] || 0) + 1));
  }
  console.log('oral', oral.length, JSON.stringify(fields), JSON.stringify(fmt));
  console.log('oral monologue words', oral.map((t) => t.id + ':' + words(t.model)).join(' '));
}

let wr = [];
for (const f of ['src/data/writing2a.json', 'src/data/writing2b.json']) {
  const d = load(f);
  if (d) wr = wr.concat(d);
}
if (wr.length) {
  const types = {};
  for (const p of wr) {
    types[p.taskId + '/' + p.textType] = (types[p.taskId + '/' + p.textType] || 0) + 1;
    const w = words(p.modelAnswer);
    if (w < 150 || w > 180) problems.push(`${p.id} model ${w} words`);
    for (const k of ['modelAnswerKo', 'purpose', 'audience', 'situationKo']) if (!p[k]) problems.push(`${p.id} missing ${k}`);
    if (!p.structure || p.structure.length < 3) problems.push(`${p.id} structure`);
    usedIn(p.modelAnswer).forEach((id) => (usage[id] = (usage[id] || 0) + 1));
  }
  console.log('writing', wr.length, JSON.stringify(types));
  console.log('writing words', wr.map((p) => p.id + ':' + words(p.modelAnswer)).join(' '));
}
const unused = P.patterns.filter((p) => !usage[p.id]).map((p) => p.id);
const top = Object.entries(usage).sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log('pattern usage top', JSON.stringify(top));
console.log('patterns never used in model answers:', unused.length, unused.join(' '));
const allIds = new Set([...oral.map((t) => t.id), ...wr.map((p) => p.id)]);
if (allIds.size !== oral.length + wr.length) problems.push('duplicate task ids');
console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'ALL OK');

// ===== 작문 심화 예시 (essays*.json) =====
let essays = [];
for (const f of ['src/data/essays1.json', 'src/data/essays2.json', 'src/data/essays3.json', 'src/data/essays4.json']) {
  const d = load(f);
  if (d) essays = essays.concat(d);
}
if (essays.length) {
  const crit = ['gramatica', 'coherencia', 'adecuacion', 'lexico', 'ortografia', 'cohesion', 'cumplimiento'];
  const eprob = [];
  for (const e of essays) {
    const plain = e.text.replace(/\[\[|\]\]/g, '');
    const w = words(plain);
    if (w < 320 || w > 390) eprob.push(`${e.id} ${w} words`);
    if ((e.text.match(/\[\[/g) || []).length !== (e.text.match(/\]\]/g) || []).length) eprob.push(`${e.id} unbalanced marks`);
    const marks = [...e.text.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]);
    const listed = e.reusable.flatMap((r) => r.marks);
    marks.forEach((m) => { if (!listed.includes(m)) eprob.push(`${e.id} mark not listed: ${m}`); });
    listed.forEach((m) => { if (!marks.includes(m)) eprob.push(`${e.id} listed but not marked: ${m}`); });
    crit.forEach((c) => { if (!e.criteria[c] || !e.criteria[c].meets || !e.criteria[c].improve) eprob.push(`${e.id} criteria ${c}`); });
    for (const k of ['textKo', 'situationKo', 'purpose', 'audience']) if (!e[k]) eprob.push(`${e.id} missing ${k}`);
  }
  const ids = new Set(essays.map((e) => e.id));
  if (ids.size !== essays.length) eprob.push('duplicate essay ids');
  console.log('essays', essays.length, essays.map((e) => e.id + ':' + words(e.text.replace(/\[\[|\]\]/g, '')) + 'w/' + e.reusable.length + 'r').join(' '));
  console.log(eprob.length ? 'ESSAY PROBLEMS:\n' + eprob.join('\n') : 'ESSAYS OK');
}

// ===== 단어 맞추기 (vocab.json) — 문장은 반드시 기존 회화·작문 원문에서 =====
const vocab = load('src/data/vocab.json');
if (vocab) {
  const vprob = [];
  const norm = (s) => s.replace(/\*\*/g, '').replace(/\[\[|\]\]/g, '').replace(/\s*\n+\s*/g, ' ').replace(/\s+/g, ' ');
  const src = {};
  const conv = load('src/data/conversation.json') || [];
  for (const t of conv) for (const q of t.questions) src['conv:' + q.id] = norm(q.answer);
  for (const e of essays) src['essay:' + e.id] = norm(e.text);
  const inSource = (id, s) => src[id] && src[id].includes(s);
  const types = ['hueco', 'sinonimo', 'expresion', 'intruso', 'verbo-prep', 'conector'];
  const count = {};
  for (const it of vocab.items) {
    count[it.type] = (count[it.type] || 0) + 1;
    if (!types.includes(it.type)) vprob.push(`${it.id} bad type`);
    if (!['oral', 'escrito'].includes(it.area)) vprob.push(`${it.id} bad area`);
    if ((it.es.match(/___/g) || []).length !== 1) vprob.push(`${it.id} needs exactly one ___`);
    if (!src[it.source]) vprob.push(`${it.id} unknown source ${it.source}`);
    else if (!inSource(it.source, it.es.replace('___', it.fill))) vprob.push(`${it.id} sentence not in ${it.source}`);
    if (it.before && !inSource(it.source, it.before)) vprob.push(`${it.id} before not in source`);
    if (it.options.length !== 4 || new Set(it.options).size !== 4) vprob.push(`${it.id} options`);
    if (!it.options.includes(it.answer)) vprob.push(`${it.id} answer not in options`);
    if (['hueco', 'expresion', 'verbo-prep', 'conector'].includes(it.type) && it.answer !== it.fill) vprob.push(`${it.id} answer != fill`);
    if (it.type === 'intruso' && (!it.options.includes(it.fill) || it.answer === it.fill)) vprob.push(`${it.id} intruso fill`);
    if (it.type === 'sinonimo' && it.options.includes(it.fill)) vprob.push(`${it.id} sinonimo shows original`);
    if (it.type === 'expresion' && !it.prompt) vprob.push(`${it.id} missing prompt`);
    it.options.filter((o) => o !== it.answer).forEach((o) => { if (!it.why || !it.why[o]) vprob.push(`${it.id} why missing: ${o}`); });
    for (const k of ['ko', 'explain', 'topic']) if (!it[k]) vprob.push(`${it.id} missing ${k}`);
    if (!it.extra || !it.extra.es || !it.extra.ko) vprob.push(`${it.id} missing extra`);
  }
  for (const c of vocab.connectors) {
    if (!inSource(c.example.source, c.example.es)) vprob.push(`${c.id} example not in ${c.example.source}`);
    for (const k of ['es', 'ko', 'func', 'tip']) if (!c[k]) vprob.push(`${c.id} missing ${k}`);
  }
  const allV = [...vocab.items.map((i) => i.id), ...vocab.connectors.map((c) => c.id)];
  if (new Set(allV).size !== allV.length) vprob.push('duplicate vocab ids');
  console.log('vocab', vocab.items.length, JSON.stringify(count), 'connectors', vocab.connectors.length);
  console.log(vprob.length ? 'VOCAB PROBLEMS:\n' + vprob.join('\n') : 'VOCAB OK');
}
