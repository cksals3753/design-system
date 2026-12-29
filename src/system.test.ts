import { expect, test } from 'vitest'
import { sample } from './sample'
import { affectedBy, flatten, createDesign, parseHex, pathTo, reduce } from './system'

const initialDesign = createDesign(sample)

test('규칙을 바꾸면 그 규칙을 쓰는 요소가 모두 영향을 받는다', () => {
  expect(affectedBy(initialDesign, 'primary')).toEqual([
    'booking-submit',
    'booking-ask',
    'pickup-state',
    'pickup-submit',
  ])
  const next = reduce(initialDesign, { type: 'setToken', token: 'primary', value: '#112233' })
  expect(next.tokens.primary).toBe('#112233')
  expect(next.overrides).toEqual({})
  expect(initialDesign.tokens.primary).not.toBe('#112233')
})

test('직접 색을 입힌 요소는 규칙에서 빠지고, 되돌리면 다시 따른다', () => {
  const id = 'pickup-state'
  const own = reduce(initialDesign, { type: 'setOverride', id, slot: 'color', value: '#ff0000' })
  expect(own.tokens).toEqual(initialDesign.tokens)
  expect(affectedBy(own, 'primary')).not.toContain(id)
  const back = reduce(own, { type: 'clearOverride', id, slot: 'color' })
  expect(back.overrides).toEqual({})
  expect(affectedBy(back, 'primary')).toContain(id)
})

test('한 부분만 직접 바꾸면 나머지 부분은 규칙을 계속 따른다', () => {
  const own = reduce(initialDesign, {
    type: 'setOverride',
    id: 'booking-submit',
    slot: 'background',
    value: '#ff0000',
  })
  expect(affectedBy(own, 'primary')).toContain('booking-submit')
})

test('요소 id는 겹치지 않고, 경로는 루트부터 이어진다', () => {
  const ids = flatten(sample).map((n) => n.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(pathTo(sample, 'booking-submit').map((n) => n.type)).toEqual([
    'page',
    'card',
    'row',
    'primaryButton',
  ])
  expect(pathTo(sample, 'none')).toEqual([])
})

test('색 코드를 여섯 자리로 맞추고, 색이 아니면 거절한다', () => {
  expect(parseHex(' #ABC ')).toBe('#aabbcc')
  expect(parseHex('0b6b61')).toBe('#0b6b61')
  for (const bad of ['', '#12', 'red', '#12345g']) expect(parseHex(bad)).toBeNull()
})

test('크기 규칙도 함께 바뀌는 요소를 알고, 이 요소에만 정하면 빠진다', () => {
  expect(affectedBy(initialDesign, 'gap')).toEqual(['booking', 'booking-actions', 'pickup', 'pickup-actions'])
  const own = reduce(initialDesign, { type: 'setOwnSize', id: 'booking', size: 'gap', value: 0 })
  expect(affectedBy(own, 'gap')).toEqual(['booking-actions', 'pickup', 'pickup-actions'])
  expect(reduce(own, { type: 'clearOwnSize', id: 'booking', size: 'gap' })).toEqual(initialDesign)
  expect(reduce(own, { type: 'remove', id: 'booking' }).ownSizes).toEqual({})
  expect(reduce(initialDesign, { type: 'setSize', size: 'gap', value: 12 })).toBe(initialDesign)
})
