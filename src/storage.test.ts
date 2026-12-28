import { expect, test } from 'vitest'
import { sample } from './sample'
import { parse, serialize } from './storage'
import { createDesign, reduce, type Design } from './system'

const design = createDesign(sample)
const change = (edit: (d: Design & Record<string, unknown>) => void) => {
  const data = JSON.parse(serialize(design)) as { design: Design & Record<string, unknown> }
  edit(data.design)
  return parse(JSON.stringify(data))
}

test('저장한 디자인을 그대로 되살린다', () => {
  let d = reduce(design, { type: 'setToken', token: 'primary', value: '#123456' })
  d = reduce(d, { type: 'setOverride', id: 'pickup-body', slot: 'color', value: '#222222' })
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
