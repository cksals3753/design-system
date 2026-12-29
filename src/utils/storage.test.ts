import { expect, test } from 'vitest'
import { sample } from '../data/sample'
import { parse, serialize } from './storage'
import { createDesign, reduce, type Design } from './system'

const design = createDesign(sample)
const change = (edit: (d: Design & Record<string, unknown>) => void) => {
  const data = JSON.parse(serialize(design)) as { design: Design & Record<string, unknown> }
  edit(data.design)
  return parse(JSON.stringify(data))
}

test('저장한 디자인을 그대로 되살린다', () => {
  let d = reduce(design, { type: 'setToken', mode: 'light', token: 'primary', value: '#123456' })
  d = reduce(d, { type: 'setOverride', mode: 'light', id: 'pickup-body', slot: 'color', value: '#222222' })
  d = reduce(d, { type: 'move', id: 'booking-name', to: { parent: 'pickup', index: 0 } })
  expect(parse(serialize(d))).toEqual(d)
})

test('구조가 깨진 내용은 쓰지 않는다', () => {
  for (const bad of [
    '',
    '{',
    'null',
    '[]',
    '{"version":1}',
    serialize(design).replace('"version":1', '"version":9'),
  ])
    expect(parse(bad)).toBeNull()
  expect(change((d) => (d.root.children![0].type = 'toString' as never))).toBeNull()
  expect(change((d) => (d.root.children![1].id = 'booking'))).toBeNull()
  expect(change((d) => d.root.children!.push({ id: 'x', type: 'title' }))).toBeNull()
})

test('빠진 규칙은 기본값으로 채우고 색이 아닌 값은 버린다', () => {
  const d = change((s) => {
    delete (s.tokens as Partial<Design['tokens']>).field
    s.tokens.text = 'url(evil)'
    s.overrides = { 'booking-submit': { color: 'red', background: '#ABC' }, gone: { color: '#000000' } }
  })!
  expect(d.tokens).toEqual(design.tokens)
  expect(d.overrides).toEqual({ 'booking-submit': { background: '#aabbcc' } })
})

test('크기도 되살리고, 규칙에 없거나 범위를 벗어난 값은 버린다', () => {
  let d = reduce(design, { type: 'setSize', size: 'radius', value: 0 })
  d = reduce(d, { type: 'setOwnSize', id: 'booking', size: 'padding', value: 40 })
  expect(parse(serialize(d))).toEqual(d)
  // 크기 규칙이 없던 때 저장한 내용
  const old = change((s) => {
    delete (s as Partial<Design>).sizes
    delete (s as Partial<Design>).ownSizes
  })
  expect(old).toEqual(design)
  const bad = change((s) => {
    s.sizes = { ...s.sizes, gap: 9999, radius: 'url(x)' as never }
    s.ownSizes = { booking: { padding: -5, titleSize: 20 } }
  })!
  expect(bad).toEqual(design)
})

test('어두운 모드의 색도 되살리고, 없던 때 저장한 내용에는 처음 색을 넣는다', () => {
  let d = reduce(design, { type: 'setToken', mode: 'dark', token: 'primary', value: '#abcdef' })
  d = reduce(d, { type: 'setOverride', mode: 'dark', id: 'pickup-body', slot: 'color', value: '#eeeeee' })
  expect(parse(serialize(d))).toEqual(d)
  expect(change((s) => delete (s as Partial<Design>).dark)).toEqual(design)
  expect(change((s) => (s.dark.tokens.primary = 'url(evil)'))).toEqual(design)
})

test('너비와 높이도 되살리고, 쓸 수 없는 값은 버린다', () => {
  let d = reduce(design, { type: 'edit', id: 'booking', content: { width: 'full', height: 400 } })
  d = reduce(d, { type: 'edit', id: 'booking-name', content: { width: 200 } })
  expect(parse(serialize(d))).toEqual(d)
  const bad = change((s) => {
    Object.assign(s.root, { width: 300 })
    Object.assign(s.root.children![0], { width: 'url(x)', height: 5 })
    Object.assign(s.root.children![1], { width: 99999, height: 10.5 })
  })
  expect(bad).toEqual(design)
})
