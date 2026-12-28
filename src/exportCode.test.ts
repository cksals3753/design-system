import { expect, test } from 'vitest'
import { exportCode } from './exportCode'
import { sample } from './sample'
import { createDesign, reduce, type Design } from './system'
import { move } from './tree'

const design = createDesign(sample)
const files = (d: Design) => exportCode(d, '/* 편집기용 */\n.card { gap: 12px; }').map((f) => f.code)

test('바꾼 규칙은 CSS 변수 한 곳에만 나타난다', () => {
  const [css, , screen] = files(reduce(design, { type: 'setToken', token: 'primary', value: '#123456' }))
  expect(css.match(/#123456/g)).toHaveLength(1)
  expect(css).toContain('--color-primary: #123456;')
  expect(css).toContain('color: var(--color-on-primary);')
  expect(css).toContain('.card { gap: 12px; }')
  expect(css).not.toContain('편집기용')
  expect(screen).not.toContain('#123456')
})

test('직접 입힌 색은 그 요소에만 style로 붙는다', () => {
  const action = { type: 'setOverride', id: 'booking-submit', slot: 'border', value: '#aa0000' } as const
  const [css, , screen] = files(reduce(design, action))
  expect(css).not.toContain('#aa0000')
  expect(screen).toContain(`<Button style={{ borderColor: '#aa0000' }}>예약하기</Button>`)
})

test('옮긴 순서가 반영되고, 쓰는 컴포넌트만 가져온다', () => {
  const root = move(sample, 'pickup', { parent: 'page', index: 0 })
  const [, , screen] = files({ ...design, root })
  expect(screen.indexOf('작품 찾아가기')).toBeLessThan(screen.indexOf('물레 수업 예약'))
  const only = files(createDesign({ id: 'p', type: 'page', children: [{ id: 'c', type: 'card' }] }))[2]
  expect(only).toContain(`import { Card, Page } from './components'`)
  expect(only).toContain('<Card />')
})

test('JSX에서 특별한 글자는 문자열로 감싼다', () => {
  const text = `{a} < "b" & 'c'`
  const root = { id: 'p', type: 'page', children: [{ id: 'c', type: 'card', children: [] }] } as const
  const children = [
    { id: 't', type: 'title', text },
    { id: 'i', type: 'input', text },
  ] as const
  const code = files(
    createDesign({ ...root, children: [{ ...root.children[0], children: [...children] }] }),
  )[2]
  expect(code).toContain(`<Title>{${JSON.stringify(text)}}</Title>`)
  expect(code).toContain(`placeholder={${JSON.stringify(text)}}`)
})
