import { expect, test } from './bench'

test('숫자로 너비와 높이를 정하고, 자동으로 되돌린다', async ({ bench, page }) => {
  const before = await bench.box('booking-submit')
  await bench.dimension('너비', 200)
  await bench.dimension('높이', 60)
  expect(await bench.box('booking-submit')).toMatchObject({ width: 200, height: 60 })
  await bench.reload()
  await bench.el('booking-submit').click()
  expect(await bench.box('booking-submit')).toMatchObject({ width: 200, height: 60 })

  await page.getByRole('group', { name: '너비' }).getByRole('button', { name: '자동' }).click()
  await page.getByRole('group', { name: '높이' }).getByRole('button', { name: '자동' }).click()
  const after = await bench.box('booking-submit')
  expect(after.width).toBeCloseTo(before.width)
  expect(after.height).toBe(before.height)

  await page.getByLabel(/^너비 숫자/).fill('9999')
  await expect(page.getByLabel(/^너비 숫자/)).toHaveAttribute('aria-invalid', 'true')
  await page.getByLabel(/^너비 숫자/).press('Enter')
  expect((await bench.box('booking-submit')).width).toBeCloseTo(before.width)
})

test('가장자리를 끌면 포인터를 따라오고, 한 번에 되돌아간다', async ({ bench, page }) => {
  const before = await bench.box('booking-submit')
  await bench.stretch('corner', 60, 20, () => expect(page.locator('.handles span')).toBeVisible())
  const after = await bench.box('booking-submit')
  // 화면이 가운데에 맞춰져 요소도 조금 움직이므로, 커진 크기가 아니라 가장자리의 위치를 본다.
  const right = (b: typeof before) => b.x + b.width
  const bottom = (b: typeof before) => b.y + b.height
  expect(Math.abs(right(after) - right(before) - 60)).toBeLessThanOrEqual(4)
  expect(Math.abs(bottom(after) - bottom(before) - 20)).toBeLessThanOrEqual(4)
  expect(after.height).toBeGreaterThan(before.height)
  await expect(page.getByLabel(/^너비 숫자/)).toHaveValue(String(after.width))
  // 옮기기가 함께 일어나지 않는다.
  expect(await bench.children('booking-actions')).toEqual(['booking-submit', 'booking-ask'])
  await bench.button('실행 취소').click()
  expect((await bench.box('booking-submit')).width).toBeCloseTo(before.width)
  await expect(bench.button('실행 취소')).toBeDisabled()

  await bench.stretch('right', 80, 0, () => page.keyboard.press('Escape'))
  expect((await bench.box('booking-submit')).width).toBeCloseTo(before.width)
  await expect(bench.button('실행 취소')).toBeDisabled()
})

test('가운데 놓인 카드도 가장자리가 포인터를 따라온다', async ({ bench }) => {
  await bench.el('booking').click({ position: { x: 5, y: 5 } })
  const before = await bench.box('booking')
  await bench.stretch('right', -30, 0)
  const after = await bench.box('booking')
  expect(Math.abs(after.x + after.width - (before.x + before.width - 30))).toBeLessThanOrEqual(4)
  expect(after.width).toBeLessThan(before.width)
})

test('자리보다 넓어지지 않고, 카드는 내용보다 낮아지지 않는다', async ({ bench }) => {
  await bench.el('booking-name').click()
  await bench.dimension('너비', 1000)
  const [card, name] = [await bench.box('booking'), await bench.box('booking-name')]
  expect(name.x + name.width).toBeLessThanOrEqual(card.x + card.width)

  await bench.el('booking').click({ position: { x: 5, y: 5 } })
  await bench.dimension('높이', 40)
  expect((await bench.box('booking')).height).toBeCloseTo(card.height, 0)
  await bench.dimension('높이', 400)
  expect((await bench.box('booking')).height).toBe(400)
  // 높아진 자리는 아래에 남고, 안의 요소는 늘어나지 않는다.
  expect((await bench.box('booking-name')).height).toBe(name.height)
})

test('요소 하나씩에서 정한 크기가 내 화면에도 들어간다', async ({ bench, page }) => {
  await bench.button('요소 하나씩').click()
  await bench.pick('입력', '입력창')
  await bench.dimension('너비', 480)
  expect((await bench.specimen.locator('input').boundingBox())!.width).toBe(480)
  await expect(page.locator('.usage')).toContainText('style={{ width: 480 }}')
  await bench.dimension('너비', 150)
  await bench.button('내 화면에 넣기').click()
  expect((await bench.box('input-1')).width).toBe(150)
})
