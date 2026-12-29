import { expect, test } from './bench'

const BOOKING = ['booking-title', 'booking-body', 'booking-name', 'booking-phone', 'booking-actions']

test('빈 화면에서 요소를 넣고 고치고 지우고, 새로고침해도 남는다', async ({ bench, page }) => {
  await bench.button('빈 화면으로').click()
  await bench.button('요소 하나씩').click()
  await bench.pick('입력', '체크박스')
  await page.locator('.settings [type=text]').fill('약관에 동의해요')
  await bench.button('내 화면에 넣기').click()
  await expect(bench.el('checkbox-1')).toHaveText('약관에 동의해요')

  await bench.pick('버튼', '주요 버튼')
  await page.locator('.settings [type=text]').fill('가입하기')
  await bench.pick('입력', '라디오')
  expect(await bench.children('card-1')).toEqual(['checkbox-1', 'primaryButton-1', 'radio-1'])

  // 만드는 화면에서는 값이 바뀌지 않고 고르기만 된다.
  await bench.el('checkbox-1').click()
  await expect(bench.el('checkbox-1')).toHaveAttribute('data-selected')
  await expect(bench.el('checkbox-1').locator('input')).not.toBeChecked()

  await bench.el('radio-1').click({ position: { x: 5, y: 5 } })
  await page.keyboard.press('Delete')
  await expect(bench.el('radio-1')).toHaveCount(0)

  await bench.reload()
  expect(await bench.children('card-1')).toEqual(['checkbox-1', 'primaryButton-1'])
  await expect(bench.el('primaryButton-1')).toHaveText('가입하기')
})

test('끌어서 카드 안팎으로 옮기고, 실행 취소로 되돌린다', async ({ bench, page }) => {
  await bench.drag(await bench.at('booking-title'), await bench.at('booking-name', 0.5, 0.8))
  await expect
    .poll(() => bench.children('booking'))
    .toEqual(['booking-body', 'booking-name', 'booking-title', 'booking-phone', 'booking-actions'])
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => bench.children('booking')).toEqual(BOOKING)

  await bench.drag(await bench.at('booking-phone'), await bench.at('pickup-title', 0.4, 0.2))
  await expect.poll(() => bench.children('pickup')).toContain('booking-phone')
  await bench.drag(await bench.at('booking', 0.02), await bench.at('pickup', 0.9))
  await expect.poll(() => bench.children('page')).toEqual(['pickup', 'booking'])
})

test('Esc를 누르거나 놓을 수 없는 곳에 놓으면 제자리로 돌아간다', async ({ bench, page }) => {
  await bench.drag(await bench.at('booking-title'), await bench.at('pickup-body'), async () => {
    await expect(page.locator('.line')).toBeVisible()
    await page.keyboard.press('Escape')
  })
  await bench.drag(await bench.at('booking-title'), [20, 20])
  expect(await bench.children('booking')).toEqual(BOOKING)
  await expect(page.locator('.line, [data-dragging]')).toHaveCount(0)
})

test('키보드로도 옮길 수 있다', async ({ bench, page }) => {
  await bench.el('booking-phone').click()
  await page.keyboard.press('Alt+ArrowUp')
  await expect.poll(async () => (await bench.children('booking'))[2]).toBe('booking-phone')
})
