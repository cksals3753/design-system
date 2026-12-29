import { expect, test } from 'vitest'
import { exportCode } from './exportCode'
import { sample } from '../data/sample'
import { createDesign, reduce, type Design } from './system'
import { move } from './tree'

const design = createDesign(sample)
const files = (d: Design) => exportCode(d, '/* 편집기용 */\n.card { gap: 12px; }', '').map((f) => f.code)

test('바꾼 규칙은 CSS 변수 한 곳에만 나타난다', () => {
  const [css, , screen] = files(
    reduce(design, { type: 'setToken', mode: 'light', token: 'primary', value: '#123456' }),
  )
  expect(css.match(/#123456/g)).toHaveLength(1)
  expect(css).toContain('--color-primary: light-dark(#123456, #5cc4b4);')
  expect(css).toContain('color-scheme: light dark;')
  expect(css).toContain('color: var(--color-on-primary);')
  expect(css).toContain('.card { gap: 12px; }')
  expect(css).not.toContain('편집기용')
  expect(screen).not.toContain('#123456')
})

test('직접 입힌 색은 그 요소에만 style로 붙는다', () => {
  const action = {
    type: 'setOverride',
    mode: 'light',
    id: 'booking-submit',
    slot: 'border',
    value: '#aa0000',
  } as const
  const [css, , screen] = files(reduce(design, action))
  expect(css).not.toContain('#aa0000')
  expect(screen).toContain(
    `<Button style={{ borderColor: 'light-dark(#aa0000, var(--color-primary))' }}>예약하기</Button>`,
  )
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

test('컴포넌트 파일에는 편집기가 쓰는 코드가 그대로 들어가고, 강조 색은 타입을 알려 준다', () => {
  const kit = "import { useId } from 'react'\n\nexport const a = 1\n"
  expect(exportCode(design, '', kit)[1].code).toBe(
    "import { useId } from 'react'\nimport './design-system.css'\n\nexport const a = 1\n",
  )
  const root = {
    ...sample,
    children: [{ id: 'c', type: 'card', children: [{ id: 's', type: 'switch', text: '알림' }] }],
  }
  const screen = files({ ...design, root, overrides: { s: { accent: '#aa0000' } } } as Design)[2]
  expect(screen).toContain("import type { CSSProperties } from 'react'")
  expect(screen).toContain(
    "<Switch style={{ '--accent': 'light-dark(#aa0000, var(--color-primary))' } as CSSProperties}>알림</Switch>",
  )
})

test('크기 규칙은 변수로, 이 요소에만 정한 크기는 안에 든 요소로 새지 않게 적는다', () => {
  let d = reduce(design, { type: 'setSize', size: 'radius', value: 20 })
  d = reduce(d, { type: 'setOwnSize', id: 'booking', size: 'gap', value: 4 })
  d = reduce(d, { type: 'setOwnSize', id: 'booking-submit', size: 'radius', value: 0 })
  const [css, , screen] = files(d)
  expect(css).toContain('--radius: 20px;')
  expect(screen).toContain('<Card style={{ gap: 4 }}>')
  expect(screen).toContain("<Button style={{ '--radius': '0px' } as CSSProperties}>예약하기</Button>")
})

test('어두운 모드에만 입힌 색도 붙고, 두 모드가 같은 색이면 한 번만 적는다', () => {
  const own = { type: 'setOverride', id: 'booking-submit', slot: 'border', value: '#aa0000' } as const
  const dark = reduce(design, { ...own, mode: 'dark' })
  expect(files(dark)[2]).toContain("borderColor: 'light-dark(var(--color-primary), #aa0000)'")
  expect(files(reduce(dark, { ...own, mode: 'light' }))[2]).toContain("{ borderColor: '#aa0000' }")
})

test('너비와 높이는 요소에 맞는 속성으로 적는다', () => {
  let d = reduce(design, { type: 'edit', id: 'booking', content: { width: 500, height: 300 } })
  d = reduce(d, { type: 'edit', id: 'booking-submit', content: { width: 'full', height: 60 } })
  const screen = files(d)[2]
  // 카드는 좁은 화면에서 줄어들고, 내용이 늘어나면 함께 커져야 한다.
  expect(screen).toContain('<Card style={{ flexBasis: 500, minHeight: 300 }}>')
  expect(screen).toContain("<Button style={{ width: '100%', height: 60 }}>예약하기</Button>")
})
