import { contrast, distance, nearest } from './color'
import {
  reduce,
  slotsOf,
  viewOf,
  type Action,
  type Design,
  type Mode,
  type Node,
  type Slot,
  type TokenId,
  type View,
} from './system'

/** 색이 어디서 왔는지. 규칙이면 token이 있고, 그 요소에 직접 입힌 색이면 없다. */
export interface Source {
  id: string
  slot: Slot
  token: TokenId | null
  value: string
}

export interface Check {
  id: string
  mode: Mode
  kind: 'text' | 'edge' | 'accent'
  front: Source
  back: Source
  ratio: number
  /** WCAG AA 기준 */
  need: number
}

export interface Fix {
  source: Source
  value: string
  action: Action
}

/** 굵은 글자는 이 크기(14pt)부터 큰 글자로 보아 기준이 낮다. 굵고 커질 수 있는 글자는 제목뿐이다. */
const LARGE = 18.66

/** 테두리가 없으면 어디인지 알 수 없는 요소 */
const FIELDS = new Set<Node['type']>([
  'input',
  'textarea',
  'select',
  'number',
  'date',
  'search',
  'password',
  'file',
  'segmented',
])

/** 강조 색을 작은 글자에 쓰는 요소 */
const ACCENT_TEXT = new Set<Node['type']>(['tabs', 'breadcrumbs', 'pagination', 'steps', 'segmented'])

export const passes = (c: Check) => c.ratio >= c.need

/** 쓸 수 없는 요소는 WCAG 기준에서 빠지므로 검사하지 않는다. */
const checked = (node: Node) => !node.disabled

/** 화면의 모든 글자와, 배경만으로는 어디인지 알 수 없는 입력창 테두리, 골랐는지 알려 주는 색을 검사한다. */
export function audit({ mode, root, tokens, sizes, overrides, ownSizes }: View): Check[] {
  const checks: Check[] = []
  const visit = (node: Node, behind: Source | null) => {
    const source = (slot: Slot): Source | null => {
      const token = slotsOf(node.type)[slot]
      if (!token) return null
      const own = overrides[node.id]?.[slot]
      return { id: node.id, slot, token: own ? null : token, value: own ?? tokens[token] }
    }
    const check = (kind: Check['kind'], front: Source | null, back: Source | null, need: number) => {
      if (front && back && checked(node))
        checks.push({ id: node.id, mode, kind, front, back, need, ratio: contrast(front.value, back.value) })
    }
    const back = source('background') ?? behind
    const large = node.type === 'title' && (ownSizes[node.id]?.titleSize ?? sizes.titleSize) >= LARGE
    check('text', source('color'), back, large ? 3 : 4.5)
    if (FIELDS.has(node.type)) check('edge', source('border'), behind, 3)
    check('accent', source('accent'), back, ACCENT_TEXT.has(node.type) ? 4.5 : 3)
    for (const child of node.children ?? []) visit(child, back)
  }
  visit(root, null)
  return checks
}

const sameSource = (a: Source, b: Source) =>
  a.token ? a.token === b.token : !b.token && a.id === b.id && a.slot === b.slot

function recolor(mode: Mode, source: Source, value: string): Action {
  return source.token
    ? { type: 'setToken', mode, token: source.token, value }
    : { type: 'setOverride', mode, id: source.id, slot: source.slot, value }
}

/**
 * 문제가 생긴 모드에서 앞쪽 색이나 뒤쪽 색 하나만 바꿔서 통과시키는 방법을 가까운 색부터 돌려준다.
 * 같은 규칙을 쓰는 다른 자리까지 모두 통과해야 하므로, 하나를 고치다 다른 곳을 망가뜨리지 않는다.
 * 예시 화면 밖의 요소를 고칠 때는 roots에 함께 지켜야 할 화면을 모두 넘긴다.
 */
export function fixesFor(design: Design, issue: Check, roots: Node[] = [design.root]): Fix[] {
  const { mode } = issue
  return [issue.front, issue.back]
    .flatMap((source): Fix[] => {
      const value = nearest(source.value, (hex) => {
        const next = viewOf(reduce(design, recolor(mode, source, hex)), mode)
        return roots
          .flatMap((root) => audit({ ...next, root }))
          .every((c) => passes(c) || !(sameSource(c.front, source) || sameSource(c.back, source)))
      })
      return value ? [{ source, value, action: recolor(mode, source, value) }] : []
    })
    .sort((a, b) => distance(a.source.value, a.value) - distance(b.source.value, b.value))
}
