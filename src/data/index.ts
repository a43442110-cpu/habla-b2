// JSON 학습 데이터를 불러와 앱에서 쓰기 좋게 내보내는 파일입니다.
// 문제를 추가·수정하려면 이 폴더의 .json 파일만 고치면 됩니다.
import conversationJson from './conversation.json';
import sentencesJson from './sentences.json';
import grammarJson from './grammar.json';
import writingJson from './writing.json';
import writingRulesJson from './writingRules.json';
import writing2aJson from './writing2a.json';
import writing2bJson from './writing2b.json';
import patternsJson from './patterns.json';
import oralTasks1Json from './oralTasks1.json';
import oralTasks2Json from './oralTasks2.json';
import oralTasks3Json from './oralTasks3.json';
import type {
  GrammarItem,
  OralTask,
  PatternData,
  SentenceItem,
  Topic,
  WritingData,
  WritingPrompt,
  WritingRules,
} from '../types';

const writingBase = writingJson as unknown as WritingData;
// 기본 작문 문제 5개 + 새 작문 문제 20개 (Tarea 1: writing2a, Tarea 2: writing2b)
export const writingData: WritingData = {
  ...writingBase,
  prompts: [
    ...writingBase.prompts,
    ...(writing2aJson as unknown as WritingPrompt[]),
    ...(writing2bJson as unknown as WritingPrompt[]),
  ],
};
export const writingRules = writingRulesJson as unknown as WritingRules;

export const patternData = patternsJson as unknown as PatternData;
export const patterns = patternData.patterns;
export const patternCategories = patternData.categories;

// DELE 실전 회화 30개
export const oralTasks: OralTask[] = [
  ...(oralTasks1Json as unknown as OralTask[]),
  ...(oralTasks2Json as unknown as OralTask[]),
  ...(oralTasks3Json as unknown as OralTask[]),
];

export const topics = conversationJson as unknown as Topic[];
export const sentences = sentencesJson as unknown as SentenceItem[];
export const grammarItems = grammarJson as unknown as GrammarItem[];

export const allQuestions = topics.flatMap((topic) =>
  topic.questions.map((question) => ({ topic, question })),
);

// 단어 맞추기 · 자주 나오는 연결어 (모든 문장은 회화 모범답안과 작문 예시에서 가져옴)
import vocabJson from './vocab.json';
import essays1Json from './essays1.json';
import essays2Json from './essays2.json';
import essays3Json from './essays3.json';
import essays4Json from './essays4.json';
import writingCriteriaJson from './writingCriteria.json';
import type { Essay, VocabData, WritingCriterion } from '../types';

export const vocabData = vocabJson as unknown as VocabData;
export const vocabItems = vocabData.items;
export const connectors = vocabData.connectors;

// 작문 심화 예시 24개 (8개 분야 × 3) · 7개 평가 기준
export const essays: Essay[] = [
  ...(essays1Json as unknown as Essay[]),
  ...(essays2Json as unknown as Essay[]),
  ...(essays3Json as unknown as Essay[]),
  ...(essays4Json as unknown as Essay[]),
];
export const writingCriteria = writingCriteriaJson as unknown as WritingCriterion[];
