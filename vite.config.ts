import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages는 /design-system/ 아래에 올라가므로 파일을 상대 경로로 부른다.
export default defineConfig({
  base: './',
  plugins: [react()],
  // light-dark()를 아는 브라우저. 예전 문법으로 바꾸면 화면에서 모드를 바꿀 때 색이 따라오지 않는다.
  build: { cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'] },
})
