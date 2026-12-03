import { Icon, type IconName } from '../components/Icon';
import { ProgressBar } from '../components/common';
import { allQuestions, grammarItems, oralTasks, patterns, sentences, vocabItems, writingData } from '../data';
import { usePatterns } from '../lib/patterns';
import { navigate } from '../lib/router';
import { DAILY_GOAL, currentStreak, dateKey, levelInfo, useProgress } from '../lib/progress';
import { useWriting } from '../lib/writing';
import { percent } from '../lib/utils';

const SHORTCUTS: { path: string; icon: IconName; es: string; title: string; desc: string }[] = [
  { path: 'conversation', icon: 'chat', es: 'Expresión oral', title: '회화', desc: 'DELE 실전 회화 30개 + 주제별 질문' },
  { path: 'grammar', icon: 'book', es: 'Gramática', title: '문법', desc: '객관식 · 빈칸 · 동사 활용 · 오류 수정' },
  { path: 'sentences', icon: 'blocks', es: 'Ordenar frases', title: '문장 배열', desc: '단어 카드로 스페인어 문장 완성하기' },
  { path: 'vocab', icon: 'cards', es: 'Vocabulario', title: '어휘', desc: '회화·작문 문장으로 단어 맞추기 + 연결어' },
  { path: 'writing', icon: 'pen', es: 'Expresión escrita', title: '작문', desc: 'Tarea 1 · 2 쓰기와 첨삭 · 심화 예시 24편' },
  { path: 'patterns', icon: 'quote', es: 'Patrones B2', title: '표현', desc: '시험에 바로 쓰는 B2 문장 패턴 66개' },
  { path: 'backup', icon: 'save', es: 'Copia de seguridad', title: '기록 옮기기', desc: 'PC ↔ 아이폰 학습 기록 백업·불러오기' },
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días';
  if (h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export function HomePage() {
  const { progress } = useProgress();
  const { state: writing } = useWriting();
  const { state: patternState } = usePatterns();
  const writingDone = writingData.prompts.filter((p) => writing.submissions.some((s) => s.promptId === p.id)).length;
  const lv = levelInfo(progress.xp);
  const todayXp = progress.xpByDate[dateKey()] ?? 0;
  const streak = currentStreak(progress);
  const goalDone = todayXp >= DAILY_GOAL;

  // 날짜마다 바뀌는 오늘의 회화 질문
  const dayNumber = Math.floor(new Date(dateKey()).getTime() / 86_400_000);
  const today = allQuestions[dayNumber % allQuestions.length];

  const sections = [
    { label: '회화', es: 'Expresión oral', done: progress.viewedConversation.length, total: allQuestions.length + oralTasks.length },
    { label: '문장 배열', es: 'Ordenar frases', done: progress.solvedSentences.length, total: sentences.length },
    { label: '문법', es: 'Gramática', done: progress.solvedGrammar.length, total: grammarItems.length },
    { label: '어휘', es: 'Vocabulario', done: progress.solvedVocab.length, total: vocabItems.length },
    { label: '작문', es: 'Expresión escrita', done: writingDone, total: writingData.prompts.length },
    { label: '표현', es: 'Patrones', done: patternState.learned.length, total: patterns.length },
  ];
  const doneAll = sections.reduce((s, x) => s + x.done, 0);
  const totalAll = sections.reduce((s, x) => s + x.total, 0);
  const dateLabel = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="page home">
      <header className="home-hero">
        <div>
          <p className="eyebrow">HABLA B2 · Preparación DELE B2</p>
          <h1>
            {greeting()}, <em>hoy también.</em>
          </h1>
          <p>DELE B2 시험을 준비하는 학습자를 위한 스페인어 학습 공간이에요. 오늘의 목표부터 차분히 시작해 볼까요?</p>
        </div>
        <div className="hero-meta">
          <div className="hero-stat">
            <strong>{streak}</strong>
            <span>
              <Icon name="flame" size={13} /> 연속 학습
            </span>
          </div>
          <div className="hero-stat">
            <strong>{progress.xp}</strong>
            <span>
              <Icon name="star" size={13} /> Total XP
            </span>
          </div>
        </div>
      </header>

      <section className="card today">
        <div className="today-goal">
          <p className="eyebrow">Today · {dateLabel}</p>
          <h2>오늘의 학습 목표</h2>
          <div className="goal-number">
            <strong>{Math.min(todayXp, DAILY_GOAL)}</strong>
            <span>/ {DAILY_GOAL} XP</span>
          </div>
          <ProgressBar value={todayXp} max={DAILY_GOAL} />
          <p className="goal-caption">
            {goalDone ? (
              <span className="goal-done">
                <Icon name="check" size={16} /> 오늘 목표를 달성했어요. ¡Enhorabuena!
              </span>
            ) : (
              `목표까지 ${DAILY_GOAL - todayXp} XP 남았어요. 문제를 풀면 XP가 쌓여요.`
            )}
          </p>
          <div className="goal-stats">
            <div>
              <strong>{todayXp}</strong>
              <small>오늘 얻은 XP</small>
            </div>
            <div>
              <strong>{streak}일</strong>
              <small>연속 학습</small>
            </div>
            <div>
              <strong>Lv.{lv.level}</strong>
              <small>{lv.title}</small>
            </div>
          </div>
        </div>

        <div className="today-pick">
          <p className="eyebrow">Recomendado · {today.topic.nameEs}</p>
          <h2>오늘의 추천 학습</h2>
          <p className="pick-es">{today.question.prompt}</p>
          <p className="pick-ko">{today.question.promptKo}</p>
          <div className="row-buttons">
            <button className="btn btn-primary" onClick={() => navigate(`conversation/${today.topic.id}`)}>
              이 질문 연습하기 <Icon name="arrowRight" size={16} />
            </button>
            {progress.wrongNotes.length > 0 && (
              <button className="btn btn-ghost" onClick={() => navigate('notes')}>
                오답 {progress.wrongNotes.length}개 복습
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Progreso</p>
            <h2>전체 학습 진행률</h2>
          </div>
        </div>
        <div className="card progress-overview">
          <div className="overall-figure">
            <strong>
              {percent(doneAll, totalAll)}
              <small>%</small>
            </strong>
            <p className="num">
              {doneAll} / {totalAll} 학습 완료
            </p>
            <div className="level-line">
              <div className="sp-head">
                <span>Lv.{lv.level} → {lv.level + 1}</span>
                <span className="num">{lv.needed - lv.current} XP 남음</span>
              </div>
              <ProgressBar value={lv.current} max={lv.needed} />
            </div>
          </div>
          <ul className="section-progress">
            {sections.map((s) => (
              <li key={s.label}>
                <div className="sp-head">
                  <span>
                    {s.label} <span className="muted small">{s.es}</span>
                  </span>
                  <span className="num">
                    {s.done} / {s.total}
                  </span>
                </div>
                <ProgressBar value={s.done} max={s.total} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Estudiar</p>
            <h2>학습 바로가기</h2>
          </div>
        </div>
        <ul className="shortcut-list">
          {SHORTCUTS.map((m) => (
            <li key={m.path}>
              <button className="shortcut" onClick={() => navigate(m.path)}>
                <span className="shortcut-icon">
                  <Icon name={m.icon} size={20} />
                </span>
                <span className="shortcut-body">
                  <span className="eyebrow">{m.es}</span>
                  <strong>{m.title}</strong>
                  <small>{m.desc}</small>
                </span>
                <span className="shortcut-arrow">
                  <Icon name="arrowRight" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
