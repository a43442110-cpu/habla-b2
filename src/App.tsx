import { Icon, type IconName } from './components/Icon';
import { Logo } from './components/Logo';
import { ProgressBar } from './components/common';
import { navigate, useHashRoute } from './lib/router';
import { levelInfo, useProgress } from './lib/progress';
import { HomePage } from './pages/HomePage';
import { ConversationPage } from './pages/ConversationPage';
import { SentenceGamePage } from './pages/SentenceGamePage';
import { GrammarPage } from './pages/GrammarPage';
import { WrongNotesPage } from './pages/WrongNotesPage';
import { WritingPage } from './pages/WritingPage';
import { useWriting } from './lib/writing';
import { PatternsPage } from './pages/PatternsPage';
import { VocabPage } from './pages/VocabPage';
import { BackupPage } from './pages/BackupPage';
import { PatternModal } from './components/patterns/PatternCard';

// short = 휴대폰 하단 메뉴용 짧은 이름 (8개가 한 줄에 들어가도록)
const NAV: { path: string; label: string; short: string; icon: IconName }[] = [
  { path: '', label: '홈', short: '홈', icon: 'home' },
  { path: 'conversation', label: '회화', short: '회화', icon: 'chat' },
  { path: 'sentences', label: '문장 배열', short: '배열', icon: 'blocks' },
  { path: 'grammar', label: '문법', short: '문법', icon: 'book' },
  { path: 'vocab', label: '어휘', short: '어휘', icon: 'cards' },
  { path: 'writing', label: '작문', short: '작문', icon: 'pen' },
  { path: 'patterns', label: '표현', short: '표현', icon: 'quote' },
  { path: 'notes', label: '오답노트', short: '오답', icon: 'notebook' },
];

export default function App() {
  const route = useHashRoute();
  const [section, param] = route.split('/');
  const { progress, toasts } = useProgress();
  const lv = levelInfo(progress.xp);
  const { state: writing } = useWriting();
  const notesCount = progress.wrongNotes.length + writing.errors.filter((e) => !e.resolved).length;

  let page;
  switch (section) {
    case 'conversation':
      page = <ConversationPage path={route.split('/').slice(1)} />;
      break;
    case 'sentences':
      page = <SentenceGamePage key={param ?? 'menu'} difficulty={param} />;
      break;
    case 'grammar':
      page = <GrammarPage key={param ?? 'menu'} type={param} />;
      break;
    case 'writing':
      page = <WritingPage path={route.split('/').slice(1)} />;
      break;
    case 'vocab':
      page = <VocabPage key={param ?? 'quiz'} tab={param} />;
      break;
    case 'backup':
      page = <BackupPage />;
      break;
    case 'patterns':
      page = <PatternsPage key={param ?? 'list'} id={param} />;
      break;
    case 'notes':
      page = <WrongNotesPage key={param ?? 'quiz'} tab={param} />;
      break;
    default:
      page = <HomePage />;
  }

  return (
    <div className="app">
      <nav className="sidebar" aria-label="메인 메뉴">
        <button className="side-brand" onClick={() => navigate('')}>
          <Logo size={40} />
          <span className="side-brand-text">
            <strong>HABLA B2</strong>
            <small>DELE B2 Español</small>
          </span>
        </button>
        <p className="nav-caption">Menu</p>
        {NAV.map((n) => (
          <button
            key={n.path}
            className={`nav-item ${section === n.path || (!section && n.path === '') ? 'active' : ''}`}
            onClick={() => navigate(n.path)}
            aria-current={section === n.path || (!section && n.path === '') ? 'page' : undefined}
          >
            <span className="nav-icon">
              <Icon name={n.icon} size={19} />
            </span>
            <span className="nav-label">{n.label}</span>
            <span className="nav-short">{n.short}</span>
            {n.path === 'notes' && notesCount > 0 && <span className="nav-badge">{notesCount}</span>}
          </button>
        ))}
        <div className="side-level">
          <div className="side-level-top">
            <strong>Lv. {lv.level}</strong>
            <span>{progress.xp} XP</span>
          </div>
          <ProgressBar value={lv.current} max={lv.needed} />
          <small className="muted small">{lv.title}</small>
          <button className="link-btn small side-backup" onClick={() => navigate('backup')}>
            <Icon name="save" size={13} /> 기록 옮기기 · 백업
          </button>
        </div>
      </nav>

      <main className="main">{page}</main>

      <PatternModal />

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.kind}`}>
            <Icon name={t.kind === 'level' ? 'award' : 'star'} size={16} />
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
