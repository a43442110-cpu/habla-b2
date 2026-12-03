// 모범답안 속 문장 패턴을 찾아내는 도구 (자동 하이라이트용)
import { patterns } from '../data';

const L = 'A-Za-zÀ-ÿ';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 긴 구절부터 찾아야 'por un lado'가 'por'보다 먼저 잡혀요
const phrases = patterns
  .flatMap((p) => p.match.map((m) => ({ id: p.id, phrase: m })))
  .sort((a, b) => b.phrase.length - a.phrase.length);

const re = new RegExp(`(?<![${L}])(${phrases.map((x) => esc(x.phrase)).join('|')})(?![${L}])`, 'gi');
const byPhrase = new Map(phrases.map((x) => [x.phrase.toLowerCase(), x.id]));

export interface Segment {
  text: string;
  patternId?: string;
}

// 텍스트를 '일반 글자'와 '패턴 구절' 조각으로 나눕니다
export function splitByPatterns(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ text: text.slice(last, idx) });
    out.push({ text: m[0], patternId: byPhrase.get(m[0].toLowerCase()) });
    last = idx + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

// 텍스트에 쓰인 패턴 id 목록 (처음 나온 순서, 중복 없이)
export function patternsIn(...texts: string[]): string[] {
  const ids: string[] = [];
  for (const t of texts) {
    for (const s of splitByPatterns(t.replace(/\*\*/g, ''))) {
      if (s.patternId && !ids.includes(s.patternId)) ids.push(s.patternId);
    }
  }
  return ids;
}
