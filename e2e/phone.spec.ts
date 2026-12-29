import type { Page } from '@playwright/test'
import { expect, test } from './bench'

test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true })

const overflow = (page: Page, selector: string) =>
  page.locator(selector).evaluate((e) => e.scrollWidth - e.clientWidth)

test('가장 큰 글자와 여백에서도 모든 요소가 옆으로 넘치지 않는다', async ({ bench, page }) => {
  test.setTimeout(60_000)
  await bench.size('기본 글자 크기', 20)
  await bench.el('booking').click({ position: { x: 5, y: 5 } })
  await bench.size('카드 여백', 48)
  expect(await overflow(page, 'html')).toBe(0)
  expect(await overflow(page, '.canvas')).toBe(0)

  await bench.button('요소 하나씩').click()
  const groups = page.locator('.groups button')
  const items = page.locator('.picker button')
  const wide: string[] = []
  let count = 0
  for (let g = 0; g < (await groups.count()); g++) {
    await groups.nth(g).click()
    for (let i = 0; i < (await items.count()); i++, count++) {
      await items.nth(i).click()
      if ((await overflow(page, '.bench .page')) > 0) wide.push((await items.nth(i).textContent())!)
    }
  }
  expect(count).toBe(47)
  expect(wide).toEqual([])
})

test('컴퓨터에서 넓게 정한 크기도 휴대폰 너비에 맞게 줄어든다', async ({ bench, page }) => {
  await bench.el('booking').click({ position: { x: 5, y: 5 } })
  await bench.dimension('너비', 900)
  await bench.el('booking-name').click()
  await bench.dimension('너비', 900)
  expect(await overflow(page, '.canvas')).toBe(0)
  const [card, name] = [await bench.box('booking'), await bench.box('booking-name')]
  expect(card.width).toBeLessThanOrEqual(320)
  expect(name.x + name.width).toBeLessThanOrEqual(card.x + card.width)
})

test('패널을 접고 펴고, 넣은 요소가 가려지지 않는다', async ({ bench, page }) => {
  const bar = page.locator('.panel-bar')
  const canvas = page.locator('.canvas')
  const before = (await canvas.boundingBox())!.height
  await bar.click()
  await expect(bar).toHaveAttribute('aria-expanded', 'false')
  expect((await canvas.boundingBox())!.height).toBeGreaterThan(before)
  await bar.click()
  await bench.pick('버튼', '주요 버튼')
  await expect(canvas.locator('[data-selected]')).toBeInViewport({ ratio: 1 })
})

test('밀면 화면이 넘어가고, 고른 요소를 끌 때만 옮겨지며, 손잡이로 크기를 바꾼다', async ({
  bench,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 })
  const client = await page.context().newCDPSession(page)
  const touch = async (from: [number, number], to: [number, number]) => {
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number }[]) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await send('touchStart', [{ x: from[0], y: from[1] }])
    for (let i = 1; i <= 10; i++) {
      const [x, y] = [0, 1].map((k) => from[k] + ((to[k] - from[k]) * i) / 10)
      await send('touchMove', [{ x, y }])
      await page.waitForTimeout(16)
    }
    await page.waitForTimeout(80)
    await send('touchEnd', [])
  }
  const canvas = page.locator('.canvas')
  const order = await bench.children('booking')
  await touch([200, 330], [200, 200])
  await expect.poll(() => canvas.evaluate((e) => e.scrollTop)).toBeGreaterThan(50)
  expect(await bench.children('booking')).toEqual(order)

  await canvas.evaluate((e) => e.scrollTo(0, 0))
  await bench.el('booking-title').tap()
  await touch(await bench.at('booking-title'), await bench.at('booking-name', 0.5, 0.8))
  await expect.poll(async () => (await bench.children('booking'))[2]).toBe('booking-title')

  // 손잡이를 끌면 화면이 넘어가거나 요소가 옮겨지지 않고 크기만 바뀐다.
  await canvas.evaluate((e) => e.scrollTo(0, 0))
  await bench.el('booking-name').tap()
  const before = await bench.box('booking-name')
  const handle = (await page.locator('.handles [data-edge=right]').boundingBox())!
  const from: [number, number] = [handle.x + handle.width / 2, handle.y + handle.height / 2]
  await touch(from, [from[0] - 100, from[1]])
  await expect.poll(async () => (await bench.box('booking-name')).width).toBeLessThan(before.width - 90)
  expect(await canvas.evaluate((e) => e.scrollTop)).toBe(0)
  expect((await bench.children('booking'))[2]).toBe('booking-title')
})
