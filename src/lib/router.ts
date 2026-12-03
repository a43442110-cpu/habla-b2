// 주소창의 # 뒤 부분으로 화면을 바꾸는 아주 간단한 라우터입니다.
// 예: #/conversation/salud → 회화 > 건강 주제
import { useEffect, useState } from 'react';

function readHash(): string {
  return window.location.hash.replace(/^#\/?/, '');
}

export function useHashRoute(): string {
  const [route, setRoute] = useState(readHash);
  useEffect(() => {
    const onChange = () => {
      setRoute(readHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function navigate(path: string) {
  window.location.hash = '/' + path;
}
