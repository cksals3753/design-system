import type { Page } from '@playwright/test'
import { expect, test } from './bench'

/** 화면에 실제로 칠해진 색으로 대비를 다시 계산해, 기준에 못 미치는 요소를 찾는다. */
const failingOnScreen = (page: Page) =>
  page.evaluate(() => {
    const rgb = (s: string) => s.match(/[\d.]+/g)!.map(Number)
    const luminance = (c: number[]) =>
      c
        .slice(0, 3)
        .map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
    const contrast = (a: number[], b: number[]) => {
      const [x, y] = [luminance(a), luminance(b)]
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
    }
    const behind = (e: Element | null): number[] => {
      const c = rgb(getComputedStyle(e!).backgroundColor)
      return c.length < 4 || c[3] > 0 ? c : behind(e!.parentElement)
    }
    return [...document.querySelectorAll<HTMLElement>('.canvas [data-id]:not(.page, .card, .row)')]
      .filter((e) => {
        const s = getComputedStyle(e)
        const large = parseFloat(s.fontSize) >= 18.66 && Number(s.fontWeight) >= 700
        return (
          contrast(rgb(s.color), behind(e)) < (large ? 3 : 4.5) ||
          (e.matches('input') && contrast(rgb(s.borderTopColor), behind(e.parentElement)) < 3)
        )
      })
      .map((e) => e.dataset.id)
  })
const marked = (page: Page) =>
  page.locator('.canvas [data-issue]').evaluateAll((list) => list.map((e) => (e as HTMLElement).dataset.id))

for (const mode of ['밝은 모드', '어두운 모드'])
  test(`${mode}: 대비 경고가 실제로 칠해진 색과 맞고, 제안을 누르면 모두 풀린다`, async ({ bench, page }) => {
    if (mode === '어두운 모드') await bench.toggleDark()
    expect(await failingOnScreen(page)).toEqual([])
    // 밝은 모드에서는 너무 밝고, 어두운 모드에서는 너무 어두운 색
    await bench.color('배경', mode === '밝은 모드' ? '#ffd400' : '#1d3a36')
    await expect(bench.issues).not.toHaveCount(0)
    expect(await marked(page)).toEqual(await failingOnScreen(page))
    await page.locator('.summary button').click()
    await page.locator('.fix', { hasText: '주요 색’ 규칙' }).first().click()
    await expect(bench.issues).toHaveCount(0)
    expect(await failingOnScreen(page)).toEqual([])
  })

test('색은 모드마다 따로 바뀌고, 보고 있지 않은 모드의 문제도 알린다', async ({ bench, page }) => {
  const body = bench.el('booking-body')
  await body.click()
  await bench.toggleDark()
  await bench.color('글자', '#3a4643')
  await bench.toggleDark()
  await expect(body).toHaveCSS('color', 'rgb(90, 104, 101)')

  await page.getByRole('button', { name: '어두운 모드에서 대비 부족 2곳 보기' }).click()
  await expect(bench.issues).toHaveCount(2)

  // 되돌린 색이 다른 모드의 것이면 그 모드를 보여 준다.
  await bench.toggleDark()
  await bench.button('실행 취소').click()
  await expect(bench.button('어두운 모드')).toHaveAttribute('aria-pressed', 'true')
  await expect(body).toHaveCSS('color', 'rgb(163, 177, 173)')
})

test('이 요소만 바꾼 색과 크기는 다른 요소로 새지 않고, 규칙으로 되돌릴 수 있다', async ({ bench, page }) => {
  const [submit, other] = [bench.el('booking-submit'), bench.el('pickup-submit')]
  await bench.scope('이 요소만')
  await bench.color('배경', '#112233')
  await bench.size('기본 모서리', 0)
  await expect(submit).toHaveCSS('background-color', 'rgb(17, 34, 51)')
  await expect(other).toHaveCSS('background-color', 'rgb(11, 107, 97)')
  await expect(submit).toHaveCSS('border-radius', '0px')
  await expect(other).toHaveCSS('border-radius', '8px')
  await page.getByRole('button', { name: '‘기본 모서리’ 규칙으로 되돌리기' }).click()
  await expect(submit).toHaveCSS('border-radius', '8px')

  await bench.el('booking').click({ position: { x: 5, y: 5 } })
  await bench.size('요소 간격', 30)
  await expect(bench.el('booking')).toHaveCSS('gap', '30px')
  await expect(bench.el('booking-actions')).toHaveCSS('gap', '12px')
})

test('크기 규칙은 함께 바뀌고, 범위를 벗어난 값은 쓰지 않으며, 새로고침해도 남는다', async ({
  bench,
  page,
}) => {
  await bench.size('기본 모서리', 20)
  for (const id of ['booking-submit', 'booking-name', 'pickup-submit'])
    await expect(bench.el(id)).toHaveCSS('border-radius', '20px')
  await page.getByLabel(/^기본 모서리 숫자/).fill('999')
  await expect(page.getByLabel(/^기본 모서리 숫자/)).toHaveAttribute('aria-invalid', 'true')
  await expect(bench.el('booking-submit')).toHaveCSS('border-radius', '20px')
  await bench.reload()
  await expect(bench.el('booking-submit')).toHaveCSS('border-radius', '20px')
})
