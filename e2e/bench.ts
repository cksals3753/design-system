import { test as base, expect, type Page } from '@playwright/test'

/** 편집기를 사람이 쓰는 순서대로 다루는 도구 */
export class Bench {
  constructor(readonly page: Page) {}

  el(id: string) {
    return this.page.locator(`[data-id="${id}"]`)
  }
  button(name: string) {
    return this.page.getByRole('button', { name, exact: true })
  }
  /** 써보는 요소를 누르거나 입력한 결과 */
  get readout() {
    return this.page.locator('.readout')
  }
  get specimen() {
    return this.page.locator('.specimen')
  }
  get issues() {
    return this.page.locator('.canvas [data-issue]')
  }

  async open() {
    await this.page.goto('/')
    await expect(this.el('booking-submit')).toBeVisible()
  }
  /** 자동 저장이 끝난 뒤 다시 연다. */
  async reload() {
    await this.page.waitForTimeout(500)
    await this.page.reload()
    await expect(this.page.locator('.canvas')).toBeVisible()
  }

  /** 종류를 고른 뒤 목록에서 요소를 누른다. */
  async pick(group: string, name: string) {
    await this.page.locator('.groups').getByRole('button', { name: group, exact: true }).click()
    await this.page
      .locator('.picker button')
      .filter({ hasText: new RegExp(`^(\\+ )?${name}$`) })
      .click()
  }

  async scope(name: '규칙 전체' | '이 요소만') {
    await this.page.locator('.scope label', { hasText: name }).click()
  }
  async color(slot: string, hex: string) {
    const field = this.page.getByLabel(`${slot} 색 코드`)
    await field.fill(hex)
    await field.press('Enter')
  }
  async size(rule: string, px: number) {
    const field = this.page.getByLabel(new RegExp(`^${rule} 숫자`))
    await field.fill(String(px))
    await field.press('Enter')
  }
  async dimension(axis: '너비' | '높이', px: number) {
    const field = this.page.getByLabel(new RegExp(`^${axis} 숫자`))
    await field.fill(String(px))
    await field.press('Enter')
  }
  /** 고른 요소의 가장자리를 끈다. */
  async stretch(edge: 'right' | 'bottom' | 'corner', x: number, y: number, beforeDrop?: () => Promise<void>) {
    const box = (await this.page.locator(`.handles [data-edge=${edge}]`).boundingBox())!
    const from: [number, number] = [box.x + box.width / 2, box.y + box.height / 2]
    await this.drag(from, [from[0] + x, from[1] + y], beforeDrop)
  }
  async box(id: string) {
    return (await this.el(id).boundingBox())!
  }
  async toggleDark() {
    await this.button('어두운 모드').click()
  }

  children(id: string) {
    return this.el(id).evaluate((e) => [...e.children].map((c) => (c as HTMLElement).dataset.id))
  }

  /** 요소 안의 위치. 0은 왼쪽이나 위, 1은 오른쪽이나 아래 */
  async at(id: string, x = 0.5, y = 0.5): Promise<[number, number]> {
    const box = (await this.el(id).boundingBox())!
    return [box.x + box.width * x, box.y + box.height * y]
  }
  async drag(from: [number, number], to: [number, number], beforeDrop?: () => Promise<void>) {
    const { mouse } = this.page
    await mouse.move(...from)
    await mouse.down()
    await mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 })
    await mouse.move(...to, { steps: 4 })
    // 놓을 자리는 다음 프레임에 정해진다.
    await this.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    await beforeDrop?.()
    await mouse.up()
  }

  async exported() {
    await this.button('코드 내보내기').click()
    const dialog = this.page.locator('dialog.export')
    const files: Record<string, string> = {}
    for (const name of ['design-system.css', 'components.tsx', 'Screen.tsx']) {
      await dialog.getByRole('button', { name }).click()
      files[name] = (await dialog.locator('pre').textContent())!
    }
    await dialog.getByRole('button', { name: '닫기' }).click()
    return files
  }
}

/** 편집기를 열어 두고, 끝날 때 브라우저에 오류가 없었는지 확인한다. */
export const test = base.extend<{ bench: Bench }>({
  bench: async ({ page }, provide) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    const bench = new Bench(page)
    await bench.open()
    await provide(bench)
    expect(errors).toEqual([])
  },
})

export { expect }
