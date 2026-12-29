import { expect, test } from 'vitest'
import { audit, fixesFor, passes } from '../utils/audit'
import { exportCode, usage } from '../utils/exportCode'
import { sample } from './sample'
import { onCard, PALETTE, parseOptions, place, SPECIMENS, toNode, type SpecimenType } from './specimen'
import { parse, serialize } from '../utils/storage'
import {
  createDesign,
  flatten,
  pathTo,
  reduce,
  viewOf,
  type Design,
  type Mode,
  type Node,
} from '../utils/system'
import { find, placeOf } from '../utils/tree'

const design = createDesign(sample)
const types = Object.keys(SPECIMENS) as SpecimenType[]
const checksOf = (d: typeof design, type: SpecimenType, mode: Mode = 'light') =>
  audit({ ...viewOf(d, mode), root: onCard(toNode(type, SPECIMENS[type])) }).filter(
    (c) => c.id === `specimen-${type}`,
  )

test('처음 규칙에서는 모든 요소가 대비 기준을 통과한다', () => {
  for (const type of types) {
    const checks = checksOf(design, type)
    // 글자가 없는 구분선과 로딩 자리만 검사할 것이 없다.
    expect(checks.length > 0, type).toBe(type !== 'divider' && type !== 'skeleton')
    expect(checks.every(passes), type).toBe(true)
    expect(checksOf(design, type, 'dark').every(passes), `${type} dark`).toBe(true)
  }
  expect(checksOf(design, 'radio').map((c) => c.kind)).toEqual(['text', 'accent'])
  expect(checksOf(design, 'select').map((c) => c.kind)).toEqual(['text', 'edge'])
})

test('제안한 색은 써 보는 요소와 예시 화면 모두에서 통과한다', () => {
  const pale = reduce(design, { type: 'setToken', mode: 'light', token: 'primary', value: '#ffd400' })
  const accent = checksOf(pale, 'radio').find((c) => c.kind === 'accent')!
  expect(passes(accent)).toBe(false)
  const roots = [onCard(toNode('radio', SPECIMENS.radio)), sample]
  const fix = fixesFor(pale, accent, roots).find((f) => f.source.token === 'primary')!
  const fixed = reduce(pale, fix.action)
  expect(roots.flatMap((root) => audit({ ...viewOf(fixed, 'light'), root })).every(passes)).toBe(true)
})

test('빈 줄은 빼고, 고르는 요소의 선택지만 겹치지 않게 한다', () => {
  expect(parseOptions('list', '빨강\n\n빨강')).toEqual(['빨강', '빨강'])
  expect(parseOptions('select', '빨강\n\n 파랑 \n빨강\n')).toEqual(['빨강', '파랑'])
})

test('요소 하나를 쓰는 코드를 만든다', () => {
  const code = (type: SpecimenType, extra = {}) => usage(toNode(type, { ...SPECIMENS[type], ...extra }))
  expect(code('secondaryButton', { disabled: true })).toBe(
    '<Button variant="secondary" disabled>문의하기</Button>',
  )
  expect(code('radio')).toBe('<RadioGroup label="만들 그릇" options={["컵", "접시", "화병"]} />')
  expect(code('checkbox')).toBe('<Checkbox>앞치마를 빌릴게요</Checkbox>')
  expect(code('progress', { value: 500 })).toBe('<Progress label="가마 굽기" value={100} />')
  expect(code('table', { options: ['가 | 나', '1|2'] })).toBe('<Table rows={[["가", "나"], ["1", "2"]]} />')
  expect(code('divider')).toBe('<Divider />')
})

const add = (d: Design, selected: string, type: keyof typeof PALETTE) => {
  const { node, to, id } = place(d.root, pathTo(d.root, selected), type, PALETTE[type])
  return { design: reduce(d, { type: 'add', node, to }), id }
}
const empty: Node = { id: 'page', type: 'page', children: [] }

test('새 요소는 고른 요소 바로 뒤에, 담는 요소를 골랐으면 그 안에 들어간다', () => {
  const after = add(design, 'booking-name', 'checkbox')
  expect(placeOf(after.design.root, after.id)).toEqual({ parent: 'booking', index: 3 })
  const inRow = add(after.design, 'booking-submit', 'secondaryButton')
  expect(placeOf(inRow.design.root, inRow.id)).toEqual({ parent: 'booking-actions', index: 1 })
  const inCard = add(design, 'pickup', 'select')
  expect(placeOf(inCard.design.root, inCard.id)).toEqual({ parent: 'pickup', index: 4 })
  // 묶음 안에는 묶음을, 카드 안에는 카드를 넣을 수 없어 바깥으로 나간다.
  const row = add(design, 'booking-submit', 'row')
  expect(placeOf(row.design.root, row.id)).toEqual({ parent: 'booking', index: 5 })
  const card = add(design, 'booking-submit', 'card')
  expect(placeOf(card.design.root, card.id)).toEqual({ parent: 'page', index: 1 })
})

test('빈 화면에서 시작해 모든 요소를 넣어도 id가 겹치지 않는다', () => {
  let d = createDesign(empty)
  let selected = 'page'
  for (const type of [...Object.keys(PALETTE), 'checkbox', 'checkbox'] as (keyof typeof PALETTE)[])
    ({ design: d, id: selected } = add(d, selected, type))
  const ids = flatten(d.root).map((n) => n.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(find(d.root, 'primaryButton-1')).toBeDefined()
  expect(find(d.root, 'checkbox-3')).toBeDefined()
  expect(parse(serialize(d))).toEqual(d)
})

test('요소를 지우면 직접 입힌 색도 함께 없어지고, 화면은 지울 수 없다', () => {
  const own = {
    type: 'setOverride',
    mode: 'light',
    id: 'booking-submit',
    slot: 'color',
    value: '#111111',
  } as const
  const next = reduce(reduce(design, own), { type: 'remove', id: 'booking' })
  expect(find(next.root, 'booking-title')).toBeUndefined()
  expect(next.overrides).toEqual({})
  expect(reduce(design, { type: 'remove', id: 'page' })).toBe(design)
})

test('고친 내용은 저장과 코드에 그대로 남는다', () => {
  const { design: added, id } = add(design, 'booking-name', 'select')
  const content = { text: '도자기', options: ['컵', '접시'], disabled: true }
  const d = reduce(added, { type: 'edit', id, content })
  expect(parse(serialize(d))).toEqual(d)
  expect(exportCode(d, '', '')[2].code).toContain(
    '<Select disabled label="도자기" options={["컵", "접시"]} />',
  )
})
