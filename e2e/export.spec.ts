import { execFile } from 'node:child_process'
import { cp, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import react from '@vitejs/plugin-react'
import { build, preview } from 'vite'
import { expect, test, type Bench } from './bench'

/** 요소를 종류마다 카드 하나에 모두 넣는다. */
async function addEverything(bench: Bench) {
  await bench.button('빈 화면으로').click()
  const groups = (await bench.page.locator('.groups button').allTextContents()).filter((g) => g !== '배치')
  let count = 0
  for (const group of groups) {
    if (count) await bench.pick('배치', '카드')
    await bench.page.locator('.groups').getByRole('button', { name: group, exact: true }).click()
    const items = bench.page.locator('.picker button')
    for (let i = 0; i < (await items.count()); i++, count++) await items.nth(i).click()
  }
  return count
}

const select = (bench: Bench, id: string) => bench.el(id).click({ position: { x: 3, y: 3 } })

const CASES: Record<string, (bench: Bench) => Promise<void>> = {
  '처음 규칙 그대로': async () => {},
  '크기를 많이 바꾼 뒤': async (bench) => {
    await select(bench, 'card-1')
    await bench.size('카드 모서리', 28)
    await bench.size('요소 간격', 6)
    await bench.size('카드 여백', 34)
    await select(bench, 'title-1')
    await bench.size('제목 크기', 32)
    await select(bench, 'select-1')
    await bench.size('기본 글자 크기', 18)
    await bench.size('기본 모서리', 20)
    await bench.scope('이 요소만')
    await bench.size('기본 모서리', 0)
  },
  '너비와 높이를 바꾼 뒤': async (bench) => {
    await select(bench, 'card-1')
    await bench.dimension('너비', 520)
    await bench.dimension('높이', 420)
    for (const [id, width, height] of [
      ['primaryButton-1', 180, 60],
      ['input-1', 200, 36],
      ['menu-1', 220, 52],
      ['image-1', 160, 160],
      ['body-1', 120, 80],
    ] as const) {
      await select(bench, id)
      await bench.dimension('너비', width)
      await bench.dimension('높이', height)
    }
    await select(bench, 'badge-1')
    await bench.button('가득').click()
  },
  '어두운 모드의 색을 바꾼 뒤': async (bench) => {
    await bench.toggleDark()
    await select(bench, 'title-1')
    await bench.color('글자', '#ffe9b0')
    await bench.scope('이 요소만')
    await select(bench, 'body-1')
    await bench.color('글자', '#ff9ecb')
    await select(bench, 'switch-1')
    await bench.color('강조', '#ffb000')
  },
}

for (const [name, change] of Object.entries(CASES))
  test(`내보낸 코드를 빌드하면 편집기와 똑같이 보인다: ${name}`, async ({ bench, page, browser }, info) => {
    test.setTimeout(60_000)
    const viewport = { width: 1220, height: 2600 }
    await page.setViewportSize(viewport)
    expect(await addEverything(bench)).toBeGreaterThanOrEqual(47)
    await change(bench)

    // 받은 파일 세 개를 새 프로젝트에 넣고 타입을 검사한 뒤 빌드한다.
    const root = info.outputPath('exported')
    await mkdir(path.join(root, 'src'), { recursive: true })
    for (const [file, code] of Object.entries(await bench.exported()))
      await writeFile(path.join(root, 'src', file), code)
    await writeFile(
      path.join(root, 'src/main.tsx'),
      "import { createRoot } from 'react-dom/client'\nimport { Screen } from './Screen'\n\ncreateRoot(document.getElementById('root')!).render(<Screen />)\n",
    )
    await cp('index.html', path.join(root, 'index.html'))
    await writeFile(
      path.join(root, 'tsconfig.json'),
      JSON.stringify({ extends: path.resolve('tsconfig.json'), include: ['src'] }),
    )
    await promisify(execFile)('npx', ['tsc', '--noEmit', '-p', root])
    await build({ root, configFile: false, logLevel: 'warn', plugins: [react()] })
    const server = await preview({ root, configFile: false, preview: { port: 0, host: '127.0.0.1' } })

    try {
      const still = '.spinner i, .skeleton { animation: none !important }'
      // 같은 그림도 놓인 위치에 따라 가장자리가 달라져서, 편집기의 화면을 내보낸 화면과 같은 자리에 채운다.
      await page.addStyleTag({
        content: `${still}
          .canvas { position: fixed; inset: 0; z-index: 9 }
          .canvas [data-id] { outline: none !important }
          .handles { display: none }`,
      })
      const editor = await page.screenshot()

      const colorScheme = (await page.locator('.canvas').evaluate((e) => getComputedStyle(e).colorScheme)) as
        'light' | 'dark'
      const out = await browser.newPage({ colorScheme, viewport })
      const { port } = server.httpServer.address() as { port: number }
      await out.goto(`http://127.0.0.1:${port}`)
      await expect(out.locator('.page')).toBeVisible()
      await out.addStyleTag({ content: still })
      // 저장해 둔 그림이 아니라 방금 찍은 편집기 화면과 비교한다.
      const picture = `${info.testId}.png`
      const expected = info.snapshotPath(picture)
      await mkdir(path.dirname(expected), { recursive: true })
      await writeFile(expected, editor)
      const result = await out.screenshot()
      // 눈에 띄는 차이는 한 픽셀도 없어야 한다.
      expect(result).toMatchSnapshot(picture, { maxDiffPixels: 0, threshold: 0.1 })
      // 색이 한 단계만 달라져도 넓게 바뀌므로 잡힌다. 가장자리를 그리는 방식의 작은 차이만 넘긴다.
      expect(result).toMatchSnapshot(picture, { maxDiffPixels: 200, threshold: 0 })
      await out.close()
    } finally {
      await server.close()
    }
  })
