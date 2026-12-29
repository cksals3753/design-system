import { expect, test } from 'vitest'
import { audit, fixesFor, passes } from './audit'
import { usage } from './exportCode'
import { sample } from './sample'
import { onCard, SPECIMENS, toNode, type SpecimenType } from './specimen'
import { createDesign, reduce } from './system'

const design = createDesign(sample)
const types = Object.keys(SPECIMENS) as SpecimenType[]
const checksOf = (d: typeof design, type: SpecimenType) =>
  audit({ ...d, root: onCard(toNode(type, SPECIMENS[type])) }).filter((c) => c.id === `specimen-${type}`)

test('처음 규칙에서는 모든 요소가 대비 기준을 통과한다', () => {
  for (const type of types) {
    const checks = checksOf(design, type)
    expect(checks.length, type).toBeGreaterThan(0)
    expect(checks.every(passes), type).toBe(true)
  }
  expect(checksOf(design, 'radio').map((c) => c.kind)).toEqual(['text', 'accent'])
  expect(checksOf(design, 'select').map((c) => c.kind)).toEqual(['text', 'edge'])
})

test('제안한 색은 써 보는 요소와 예시 화면 모두에서 통과한다', () => {
  const pale = reduce(design, { type: 'setToken', token: 'primary', value: '#ffd400' })
  const accent = checksOf(pale, 'radio').find((c) => c.kind === 'accent')!
  expect(passes(accent)).toBe(false)
  const roots = [onCard(toNode('radio', SPECIMENS.radio)), sample]
  const fix = fixesFor(pale, accent, roots).find((f) => f.source.token === 'primary')!
  const fixed = reduce(pale, fix.action)
  expect(roots.flatMap((root) => audit({ ...fixed, root })).every(passes)).toBe(true)
})

test('선택지는 빈 줄과 겹치는 줄을 뺀다', () => {
  expect(toNode('select', { text: '색', options: '빨강\n\n 파랑 \n빨강\n' }).options).toEqual([
    '빨강',
    '파랑',
  ])
})

test('요소 하나를 쓰는 코드를 만든다', () => {
  const code = (type: SpecimenType, extra = {}) => usage(toNode(type, { ...SPECIMENS[type], ...extra }))
  expect(code('secondaryButton', { disabled: true })).toBe(
    '<Button variant="secondary" disabled>문의하기</Button>',
  )
  expect(code('radio')).toBe('<RadioGroup label="만들 그릇" options={["컵", "접시", "화병"]} />')
  expect(code('checkbox')).toBe('<Checkbox>앞치마를 빌릴게요</Checkbox>')
})
