import { expect, test } from 'vitest'
import { audit, fixesFor, passes, type Check } from './audit'
import { contrast, distance, nearest } from './color'
import { sample } from '../data/sample'
import { createDesign, reduce, viewOf, type Design, type Mode } from './system'

const design = createDesign(sample)
const failing = (d: Design, mode: Mode = 'light') => audit(viewOf(d, mode)).filter((c) => !passes(c))
const checkOf = (d: Design, id: string, kind: Check['kind'] = 'text') =>
  audit(viewOf(d, 'light')).find((c) => c.id === id && c.kind === kind)!

test('대비가 WCAG에서 알려진 값과 같다', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
  expect(contrast('#ffffff', '#ffffff')).toBe(1)
  // 흰 배경에서 통과와 실패가 갈리는 회색
  expect(contrast('#767676', '#ffffff')).toBeGreaterThan(4.5)
  expect(contrast('#777777', '#ffffff')).toBeLessThan(4.5)
})

test('처음 규칙은 모두 통과하고, 글자와 입력창 테두리를 빠짐없이 검사한다', () => {
  expect(failing(design)).toEqual([])
  expect(failing(design, 'dark')).toEqual([])
  expect(audit(viewOf(design, 'dark')).length).toBe(audit(viewOf(design, 'light')).length)
  expect(audit(viewOf(design, 'light')).filter((c) => c.kind === 'text')).toHaveLength(10)
  expect(audit(viewOf(design, 'light')).filter((c) => c.kind === 'edge')).toHaveLength(2)
})

test('제안한 색은 그 규칙을 쓰는 모든 자리에서 통과한다', () => {
  const yellow = reduce(design, { type: 'setToken', mode: 'light', token: 'primary', value: '#ffd400' })
  expect(new Set(failing(yellow).map((c) => c.id)).size).toBe(4)
  const fix = fixesFor(yellow, checkOf(yellow, 'pickup-state')).find((f) => f.source.token === 'primary')!
  expect(failing(reduce(yellow, fix.action))).toEqual([])
  // 여전히 노란 계열이다: 파랑이 가장 약하다.
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fix.value.slice(i, i + 2), 16))
  expect(Math.min(r, g)).toBeGreaterThan(b)
})

test('다른 자리를 망가뜨리는 색은 제안하지 않는다', () => {
  // 배경이 중간 밝기면, 흰 글자를 얹는 주요 색을 밝게 할 수도 없고 배경과 멀어질 만큼 어둡게 할 수도 없다.
  let d = reduce(design, { type: 'setToken', mode: 'light', token: 'surface', value: '#4a4a4a' })
  d = reduce(d, { type: 'setToken', mode: 'light', token: 'primary', value: '#808080' })
  const fixes = fixesFor(d, checkOf(d, 'pickup-state'))
  expect(fixes.some((f) => f.source.token === 'primary')).toBe(false)
})

test('직접 입힌 색은 규칙 대신 그 요소만 고친다', () => {
  const id = 'pickup-body'
  const d = reduce(design, { type: 'setOverride', mode: 'light', id, slot: 'color', value: '#eeeeee' })
  const [fix] = fixesFor(d, checkOf(d, id)).filter((f) => f.source.slot === 'color')
  expect(fix.action).toMatchObject({ type: 'setOverride', mode: 'light', id })
  const fixed = reduce(d, fix.action)
  expect(failing(fixed)).toEqual([])
  expect(fixed.tokens).toEqual(design.tokens)
})

test('조건을 만족하는 가장 가까운 색을 찾고, 없으면 null', () => {
  const ok = (hex: string) => contrast(hex, '#ffffff') >= 4.5
  const found = nearest('#8a8a8a', ok)!
  expect(contrast(found, '#ffffff')).toBeLessThan(4.7)
  expect(distance('#8a8a8a', found)).toBeLessThan(distance('#8a8a8a', '#000000'))
  expect(nearest('#8a8a8a', () => false)).toBeNull()
})

test('제목이 작아지면 일반 글자 기준으로 검사한다', () => {
  const need = (d: Design) => checkOf(d, 'booking-title').need
  expect(need(design)).toBe(3)
  expect(need(reduce(design, { type: 'setSize', size: 'titleSize', value: 18 }))).toBe(4.5)
  const own = { type: 'setOwnSize', id: 'booking-title', size: 'titleSize', value: 14 } as const
  expect(need(reduce(design, own))).toBe(4.5)
  expect(checkOf(reduce(design, own), 'pickup-title').need).toBe(3)
})

test('어두운 모드의 문제는 어두운 모드의 색만 고쳐서 푼다', () => {
  const d = reduce(design, { type: 'setToken', mode: 'dark', token: 'muted', value: '#3a4643' })
  expect(failing(d)).toEqual([])
  const issue = failing(d, 'dark')[0]
  expect(issue.mode).toBe('dark')
  const fixed = reduce(d, fixesFor(d, issue)[0].action)
  expect(failing(fixed, 'dark')).toEqual([])
  expect(fixed.tokens).toBe(design.tokens)
})
