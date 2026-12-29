import { expect, test } from 'vitest'
import { commit, redo, start, undo } from './history'
import { sample } from '../data/sample'
import { flatten } from './system'
import { find, move, neighbor, placeOf, placesFor } from './tree'

const ids = (parent: string, root = sample) => find(root, parent)!.children!.map((c) => c.id)

test('같은 카드 안에서 순서를 바꾼다', () => {
  const next = move(sample, 'booking-title', { parent: 'booking', index: 2 })
  expect(ids('booking', next).slice(0, 3)).toEqual(['booking-body', 'booking-name', 'booking-title'])
  expect(ids('booking')[0]).toBe('booking-title')
})

test('다른 카드로 옮기고, 관계없는 부분은 같은 객체로 둔다', () => {
  const next = move(sample, 'booking-name', { parent: 'pickup', index: 1 })
  expect(ids('pickup', next)[1]).toBe('booking-name')
  expect(ids('booking', next)).not.toContain('booking-name')
  expect(find(next, 'pickup-actions')).toBe(find(sample, 'pickup-actions'))
  const swapped = move(sample, 'pickup', { parent: 'page', index: 0 })
  expect(ids('page', swapped)).toEqual(['pickup', 'booking'])
  expect(find(swapped, 'booking')).toBe(find(sample, 'booking'))
})

test('받을 수 없는 자리와 제자리는 문서를 바꾸지 않는다', () => {
  const same = placeOf(sample, 'booking-body')!
  expect(move(sample, 'booking-body', same)).toBe(sample)
  expect(move(sample, 'booking-body', { parent: 'page', index: 0 })).toBe(sample)
  expect(move(sample, 'booking', { parent: 'pickup', index: 0 })).toBe(sample)
  expect(move(sample, 'booking', { parent: 'booking-actions', index: 0 })).toBe(sample)
  expect(move(sample, 'booking-actions', { parent: 'pickup-actions', index: 0 })).toBe(sample)
  expect(move(sample, 'page', { parent: 'booking', index: 0 })).toBe(sample)
})

test('한 자리씩 옮기면 모든 자리를 거쳐 다음 카드까지 간다', () => {
  let root = sample
  const visited = [placeOf(root, 'booking-title')]
  for (let to = neighbor(root, 'booking-title', 1); to; to = neighbor(root, 'booking-title', 1)) {
    root = move(root, 'booking-title', to)
    visited.push(placeOf(root, 'booking-title'))
    expect(flatten(root)).toHaveLength(flatten(sample).length)
  }
  expect(visited).toEqual(placesFor(sample, 'booking-title'))
  expect(visited.at(-1)?.parent).toBe('pickup')
})

test('이어진 변경은 실행 취소 한 번으로 묶고, 시간이 뜨거나 대상이 다르면 나눈다', () => {
  let h = start(0)
  h = commit(h, 1, 1000, 'a')
  h = commit(h, 2, 1100, 'a')
  h = commit(h, 3, 5000, 'a')
  h = commit(h, 4, 5100, 'b')
  h = commit(h, 4, 5200, 'b')
  expect(h.past).toEqual([0, 2, 3])
  h = undo(undo(h))
  expect(h.present).toBe(2)
  expect(redo(h).present).toBe(3)
  // 되돌린 직후의 변경은 앞의 변경과 묶이지 않고, 다시 실행할 것도 사라진다.
  h = commit(h, 9, 5150, 'a')
  expect([h.past, h.present, h.future]).toEqual([[0, 2], 9, []])
})

test('이동은 이어서 해도 한 번씩 따로 되돌린다', () => {
  let h = start('a')
  h = commit(h, 'b', 0)
  h = commit(h, 'c', 1)
  expect(undo(h).present).toBe('b')
})
