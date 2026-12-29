import { expect, test } from './bench'

test.beforeEach(({ bench }) => bench.button('요소 하나씩').click())

test('버튼과 입력 요소를 직접 써 본다', async ({ bench, page }) => {
  const { specimen, readout } = bench
  await specimen.locator('button').dblclick()
  await expect(readout).toHaveText('2번 눌렀어요.')

  await bench.pick('입력', '입력창')
  await specimen.locator('input').fill('hello')
  await expect(readout).toHaveText('지금 값: hello')

  await bench.pick('입력', '셀렉트')
  await specimen.locator('select').selectOption('오후 2시')
  await expect(readout).toHaveText('지금 값: 오후 2시')

  await bench.pick('입력', '스위치')
  await specimen.getByRole('switch').click()
  await expect(readout).toHaveText('켰어요.')

  await bench.pick('입력', '숫자 조절')
  await specimen.locator('button').last().click()
  await expect(readout).toHaveText('지금 값: 3')

  await bench.pick('입력', '비밀번호')
  await specimen.locator('input').fill('abcd')
  await expect(readout).toHaveText('4자를 입력했어요.')

  // 색을 바꿔도 고른 값은 남는다.
  await bench.pick('입력', '라디오')
  await specimen.getByText('접시').click()
  await bench.color('강조', '#aa2200')
  await expect(readout).toHaveText('지금 값: 접시')
  await expect(specimen.locator('fieldset')).toHaveCSS('accent-color', 'rgb(170, 34, 0)')
  await page.locator('.settings textarea').fill('하나\n둘')
  await expect(specimen.locator('label')).toHaveText(['하나', '둘'])
  await expect(page.locator('.usage')).toContainText('options={["하나", "둘"]}')
})

test('메뉴는 고르거나 Esc를 누르거나 바깥을 누르면 닫힌다', async ({ bench, page }) => {
  await bench.pick('펼침', '메뉴')
  const open = bench.specimen.locator('button').first()
  const items = bench.specimen.locator('li')
  await open.click()
  await items.nth(1).locator('button').click()
  await expect(items).toHaveCount(0)
  await expect(bench.readout).toHaveText('누른 곳: 친구에게 보내기')
  await open.click()
  await expect(items).toHaveCount(3)
  await page.keyboard.press('Escape')
  await expect(items).toHaveCount(0)
  await open.click()
  await expect(items).toHaveCount(3)
  await page.mouse.click(20, 500)
  await expect(items).toHaveCount(0)
})

test('대화 창, 말풍선, 접이식, 탭이 움직인다', async ({ bench }) => {
  const { specimen } = bench
  await bench.pick('펼침', '대화 창')
  await specimen.locator('button').first().click()
  await expect(specimen.locator('dialog')).toBeVisible()
  await specimen.locator('form button').click()
  await expect(specimen.locator('dialog')).toBeHidden()

  await bench.pick('펼침', '말풍선')
  await expect(specimen.locator('[role=tooltip]')).toBeHidden()
  await specimen.locator('button').hover()
  await expect(specimen.locator('[role=tooltip]')).toBeVisible()

  await bench.pick('펼침', '접이식')
  await specimen.locator('summary').click()
  await expect(specimen.locator('details')).toHaveAttribute('open')

  await bench.pick('이동', '탭')
  await specimen.getByRole('button', { name: '후기' }).click()
  await expect(specimen.locator('[aria-current]')).toHaveText('후기')
})
