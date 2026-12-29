import { expect, test, type Bench } from './bench'

/**
 * Element는 그릴 때마다 style 객체를 새로 만든다.
 * 그래서 React가 DOM에 적어 둔 props의 style이 다른 객체로 바뀐 요소가 다시 렌더링된 요소다.
 */
async function rendered(bench: Bench, change: () => Promise<void>) {
  const read = (compare: boolean) =>
    bench.page.evaluate((compare) => {
      const store = window as unknown as { styles: Map<string, unknown> }
      const now = new Map(
        [...document.querySelectorAll<HTMLElement>('.canvas [data-id]')].map((el) => {
          const key = Object.keys(el).find((k) => k.startsWith('__reactProps$'))
          if (!key) throw new Error('React가 props를 적어 두는 이름이 바뀌었다')
          return [el.dataset.id!, (el as unknown as Record<string, { style: unknown }>)[key].style]
        }),
      )
      const changed = compare
        ? [...now].filter(([id, s]) => store.styles.get(id) !== s).map(([id]) => id)
        : []
      store.styles = now
      return changed
    }, compare)
  await read(false)
  await change()
  return read(true)
}

test('내용을 고치면 그 요소와 조상만 다시 렌더링한다', async ({ bench, page }) => {
  const text = page.getByLabel('글자', { exact: true }).first()
  const ids = await rendered(bench, async () => {
    await text.fill('신청하기')
    await expect(bench.el('booking-submit')).toHaveText('신청하기')
  })
  expect(ids).toEqual(['page', 'booking', 'booking-actions', 'booking-submit'])
})

test('규칙을 바꾸면 모습만 바뀌고 아무것도 다시 렌더링하지 않는다', async ({ bench }) => {
  const radius = () => bench.el('booking-submit').evaluate((el) => getComputedStyle(el).borderRadius)
  const field = bench.page.getByLabel(/^기본 모서리 숫자/)
  // 칸에 들어가면 함께 바뀔 요소가 표시되므로, 그 뒤부터 잰다.
  await field.focus()
  const ids = await rendered(bench, async () => {
    await field.fill('20')
    await expect.poll(radius).toBe('20px')
  })
  expect(ids).toEqual([])
})
