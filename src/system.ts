import { find, insert, move, remove, update, type Place } from './tree'

/** 디자인 시스템의 규칙. 화면과 무관한 순수 데이터와 계산만 둔다. */

export const TOKENS = {
  primary: { name: '주요 색', value: '#0b6b61' },
  onPrimary: { name: '주요 색 위 글자', value: '#ffffff' },
  canvas: { name: '화면 배경', value: '#e9eeec' },
  surface: { name: '카드 배경', value: '#ffffff' },
  text: { name: '본문 글자', value: '#1b2624' },
  muted: { name: '보조 글자', value: '#5a6865' },
  border: { name: '카드 테두리', value: '#b9c5c1' },
  field: { name: '입력창 테두리', value: '#788682' },
} as const

export type TokenId = keyof typeof TOKENS
export type Tokens = Record<TokenId, string>

export type Slot = 'background' | 'color' | 'border' | 'accent'
export const SLOT_NAMES: Record<Slot, string> = {
  background: '배경',
  color: '글자',
  border: '테두리',
  accent: '강조',
}
export const SLOT_PROPERTY = {
  background: { css: 'background', react: 'background' },
  color: { css: 'color', react: 'color' },
  border: { css: 'border-color', react: 'borderColor' },
  // 상속되는 속성이라 바깥 요소에 주면 안의 라디오나 체크박스에 닿는다.
  accent: { css: 'accent-color', react: 'accentColor' },
} as const satisfies Record<Slot, { css: string; react: string }>

/** 컴포넌트의 각 부분이 어떤 규칙을 따르는지. 색 값을 직접 적지 않는다. */
export const COMPONENTS = {
  page: { name: '화면', slots: { background: 'canvas' } },
  card: { name: '카드', slots: { background: 'surface', border: 'border' } },
  row: { name: '묶음', slots: {} },
  title: { name: '제목', slots: { color: 'text' } },
  body: { name: '본문', slots: { color: 'muted' } },
  link: { name: '강조 글자', slots: { color: 'primary' } },
  input: { name: '입력창', slots: { background: 'surface', color: 'text', border: 'field' } },
  primaryButton: {
    name: '주요 버튼',
    slots: { background: 'primary', color: 'onPrimary', border: 'primary' },
  },
  secondaryButton: {
    name: '보조 버튼',
    slots: { background: 'surface', color: 'primary', border: 'primary' },
  },
  textarea: { name: '여러 줄 입력', slots: { background: 'surface', color: 'text', border: 'field' } },
  select: { name: '셀렉트', slots: { background: 'surface', color: 'text', border: 'field' } },
  radio: { name: '라디오', slots: { color: 'text', accent: 'primary' } },
  checkbox: { name: '체크박스', slots: { color: 'text', accent: 'primary' } },
  slider: { name: '슬라이더', slots: { color: 'text', accent: 'primary' } },
} as const satisfies Record<string, { name: string; slots: Partial<Record<Slot, TokenId>> }>

export type ComponentType = keyof typeof COMPONENTS

export interface Node {
  id: string
  type: ComponentType
  text?: string
  /** 셀렉트와 라디오에서 고를 수 있는 것 */
  options?: string[]
  disabled?: boolean
  children?: Node[]
}

/** 요소마다 고칠 수 있는 내용 */
export type Content = Pick<Node, 'text' | 'options' | 'disabled'>

/** 규칙을 벗어나 요소 하나에만 직접 입힌 색 */
export type Overrides = Record<string, Partial<Record<Slot, string>>>

export interface Design {
  root: Node
  tokens: Tokens
  overrides: Overrides
}

export type Action =
  | { type: 'setToken'; token: TokenId; value: string }
  | { type: 'setOverride'; id: string; slot: Slot; value: string }
  | { type: 'clearOverride'; id: string; slot: Slot }
  | { type: 'move'; id: string; to: Place }
  | { type: 'add'; node: Node; to: Place }
  | { type: 'remove'; id: string }
  | { type: 'edit'; id: string; content: Content }
  | { type: 'reset'; to: Design }

export const createDesign = (root: Node): Design => ({
  root,
  tokens: Object.fromEntries(Object.entries(TOKENS).map(([id, t]) => [id, t.value])) as Tokens,
  overrides: {},
})

export function reduce(design: Design, action: Action): Design {
  switch (action.type) {
    case 'setToken':
      if (design.tokens[action.token] === action.value) return design
      return { ...design, tokens: { ...design.tokens, [action.token]: action.value } }
    case 'setOverride': {
      if (design.overrides[action.id]?.[action.slot] === action.value) return design
      const own = { ...design.overrides[action.id], [action.slot]: action.value }
      return { ...design, overrides: { ...design.overrides, [action.id]: own } }
    }
    case 'clearOverride': {
      const own = { ...design.overrides[action.id] }
      delete own[action.slot]
      const overrides = { ...design.overrides, [action.id]: own }
      if (!Object.keys(own).length) delete overrides[action.id]
      return { ...design, overrides }
    }
    case 'reset':
      return action.to
    case 'add': {
      const root = insert(design.root, action.node, action.to)
      return root === design.root ? design : { ...design, root }
    }
    case 'edit':
      return { ...design, root: update(design.root, action.id, action.content) }
    case 'remove': {
      const node = find(design.root, action.id)
      const root = remove(design.root, action.id)
      if (!node || root === design.root) return design
      const overrides = { ...design.overrides }
      for (const { id } of flatten(node)) delete overrides[id]
      return { ...design, root, overrides }
    }
    case 'move': {
      const root = move(design.root, action.id, action.to)
      return root === design.root ? design : { ...design, root }
    }
  }
}

/** onPrimary → --color-on-primary */
export const cssVar = (token: TokenId) => `--color-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`

/** 규칙을 CSS 변수로 내려보낼 때 쓰는 style */
export const variablesOf = (tokens: Tokens) =>
  Object.fromEntries(Object.entries(tokens).map(([id, value]) => [cssVar(id as TokenId), value]))

export const slotsOf = (type: ComponentType): Partial<Record<Slot, TokenId>> => COMPONENTS[type].slots

export function flatten(node: Node): Node[] {
  return [node, ...(node.children ?? []).flatMap(flatten)]
}

/** 루트부터 이 요소까지의 경로 */
export function pathTo(root: Node, id: string): Node[] {
  if (root.id === id) return [root]
  for (const child of root.children ?? []) {
    const path = pathTo(child, id)
    if (path.length) return [root, ...path]
  }
  return []
}

/** 이 규칙을 바꾸면 실제로 색이 바뀌는 요소. 따로 색을 입힌 부분은 빠진다. */
export function affectedBy(root: Node, overrides: Overrides, token: TokenId): string[] {
  return flatten(root)
    .filter((n) =>
      Object.entries(slotsOf(n.type)).some(([slot, t]) => t === token && !overrides[n.id]?.[slot as Slot]),
    )
    .map((n) => n.id)
}

/** #abc, abc, #aabbcc를 #aabbcc로 맞춘다. 색이 아니면 null */
export function parseHex(input: string): string | null {
  const hex = input.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{6}$/.test(hex)) return `#${hex}`
  if (/^[0-9a-f]{3}$/.test(hex)) return `#${[...hex].map((c) => c + c).join('')}`
  return null
}
