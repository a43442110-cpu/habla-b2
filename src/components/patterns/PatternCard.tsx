import type { Pattern } from '../../types';
import { patternCategories, patterns } from '../../data';
import { usePatterns } from '../../lib/patterns';
import { XP } from '../../lib/progress';
import { navigate } from '../../lib/router';
import { Icon } from '../Icon';
import { SourceBadge } from '../writing/WritingUI';

const L = 'A-Za-zÀ-ÿ';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 예문 속 핵심 구절 강조
function ExampleText({ text, core }: { text: string; core: string }) {
  const m = new RegExp(`(?<![${L}])${esc(core)}(?![${L}])`, 'i').exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      {text.slice(0, m.index)}
      <span className="pattern-hl static">{m[0]}</span>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

export function categoryLabel(id: string) {
  const c = patternCategories.find((x) => x.id === id);
  return c ? `${c.ko} · ${c.es}` : id;
}

// 학습 카드 7항목: 패턴, 뜻, 사용 상황, 문법 구조, 예문 2개, 회화 활용, 작문 활용
export function PatternCard({ pattern, compactHeader }: { pattern: Pattern; compactHeader?: boolean }) {
  const { state, toggleFavorite, markLearned } = usePatterns();
  const fav = state.favorites.includes(pattern.id);
  const learned = state.learned.includes(pattern.id);
  return (
    <article className="card pattern-card">
      <div className="pc-head">
        <p className="eyebrow">{categoryLabel(pattern.category)}</p>
        <div className="pc-head-actions">
          <SourceBadge source={pattern.source} />
          <button type="button" className={`fav-btn ${fav ? 'on' : ''}`} onClick={() => toggleFavorite(pattern.id)} aria-pressed={fav} aria-label={fav ? '즐겨찾기 해제' : '즐겨찾기'}>
            <Icon name="star" size={18} className={fav ? 'filled' : ''} />
          </button>
        </div>
      </div>
      <h2 className={`pc-es ${compactHeader ? 'small' : ''}`}>{pattern.es}</h2>
      <p className="pc-ko">{pattern.ko}</p>

      <dl className="pc-rows">
        <div>
          <dt>사용 상황</dt>
          <dd>{pattern.usage}</dd>
        </div>
        <div>
          <dt>문법 구조</dt>
          <dd className="pc-structure">{pattern.structure}</dd>
        </div>
        <div>
          <dt>예문</dt>
          <dd>
            <ol className="pc-examples">
              {pattern.examples.map((e) => (
                <li key={e.es}>
                  <p className="pc-ex-es">
                    <ExampleText text={e.es} core={pattern.core} />
                  </p>
                  <p className="muted small">{e.ko}</p>
                </li>
              ))}
            </ol>
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="mic" size={14} /> 회화에서
          </dt>
          <dd>{pattern.oral}</dd>
        </div>
        <div>
          <dt>
            <Icon name="pen" size={14} /> 작문에서
          </dt>
          <dd>{pattern.written}</dd>
        </div>
      </dl>

      <button className={`btn ${learned ? 'btn-ghost' : 'btn-primary'} full`} onClick={() => markLearned(pattern.id)} disabled={learned}>
        <Icon name="check" size={16} />
        {learned ? '학습 완료한 표현이에요' : `이 표현 학습 완료 · +${XP.patternLearned} XP`}
      </button>
    </article>
  );
}

// 모범답안의 하이라이트를 눌렀을 때 뜨는 카드
export function PatternModal() {
  const { openId, openPattern } = usePatterns();
  if (!openId) return null;
  const pattern = patterns.find((p) => p.id === openId);
  if (!pattern) return null;
  return (
    <div className="modal-backdrop" onClick={() => openPattern(null)}>
      <div className="pattern-modal pop-in" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn modal-close" onClick={() => openPattern(null)} aria-label="닫기">
          <Icon name="x" />
        </button>
        <PatternCard pattern={pattern} compactHeader />
        <button
          className="text-btn"
          onClick={() => {
            openPattern(null);
            navigate('patterns');
          }}
        >
          표현 메뉴에서 전체 보기 <Icon name="arrowRight" size={14} />
        </button>
      </div>
    </div>
  );
}
