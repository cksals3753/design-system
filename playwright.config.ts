import { defineConfig } from '@playwright/test'

const PORT = 4173
const ci = !!process.env.CI

/** 배포할 때와 똑같이 빌드한 결과를 검사한다. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // 비교할 그림은 검사할 때마다 새로 찍으므로 저장소에 두지 않는다.
  snapshotPathTemplate: 'test-results/expected/{arg}{ext}',
  forbidOnly: ci,
  // 한 번 더 해서 통과해도 '불안정'으로 표시되고, 실패한 과정은 기록으로 남는다.
  retries: ci ? 1 : 0,
  workers: ci ? undefined : 4,
  reporter: ci ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // 내 컴퓨터에서는 설치된 Chrome을, GitHub에서는 Playwright가 받은 Chromium을 쓴다.
    channel: ci ? undefined : 'chrome',
    viewport: { width: 1200, height: 760 },
    // 기기 설정이 어두워도 결과가 달라지지 않게 고정한다.
    colorScheme: 'light',
    trace: 'on-first-retry',
  },
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
  },
})
