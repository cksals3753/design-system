import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages는 /design-system/ 아래에 올라가므로 파일을 상대 경로로 부른다.
export default defineConfig({ base: './', plugins: [react()] })
