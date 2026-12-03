import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // 상대 경로로 빌드: GitHub Pages(https://아이디.github.io/저장소이름/)처럼 하위 주소에서도 열려요
  base: './',
  server: {
    port: 5173,
    // 같은 와이파이의 휴대폰에서도 접속할 수 있도록 허용
    host: true,
  },
});
