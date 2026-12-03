import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ProgressProvider } from './lib/progress';
import { WritingProvider } from './lib/writing';
import { PatternProvider } from './lib/patterns';
// 글꼴은 앱 안에 포함되어 인터넷 없이도 표시됩니다. (실패해도 styles.css의 대체 글꼴로 표시)
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/noto-serif-kr/500.css';
import '@fontsource/noto-serif-kr/600.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProgressProvider>
      <WritingProvider>
        <PatternProvider>
          <App />
        </PatternProvider>
      </WritingProvider>
    </ProgressProvider>
  </StrictMode>,
);
