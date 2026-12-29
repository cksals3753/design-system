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
  success: { name: '성공 색', value: '#1d6b3a' },
  warning: { name: '주의 색', value: '#855600' },
  danger: { name: '위험 색', value: '#b3261e' },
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
  // 요소마다 쓰는 자리가 달라서(막대, 고른 탭, 별) 변수로 내려보내고 모양 파일에서 쓴다.
  accent: { css: '--accent', react: '--accent' },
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
  dangerButton: { name: '위험 버튼', slots: { background: 'surface', color: 'danger', border: 'danger' } },
  textButton: { name: '글자 버튼', slots: { color: 'primary' } },
  anchor: { name: '링크', slots: { color: 'primary' } },
  switch: { name: '스위치', slots: { color: 'text', accent: 'primary' } },
  segmented: {
    name: '선택 버튼',
    slots: { background: 'surface', color: 'text', border: 'field', accent: 'primary' },
  },
  number: { name: '숫자 조절', slots: { background: 'surface', color: 'text', border: 'field' } },
  date: { name: '날짜', slots: { background: 'surface', color: 'text', border: 'field' } },
  search: { name: '검색창', slots: { background: 'surface', color: 'text', border: 'field' } },
  password: { name: '비밀번호', slots: { background: 'surface', color: 'text', border: 'field' } },
  file: { name: '파일 첨부', slots: { background: 'surface', color: 'text', border: 'field' } },
  rating: { name: '별점', slots: { color: 'text', accent: 'primary' } },
  list: { name: '목록', slots: { color: 'text', accent: 'primary' } },
  quote: { name: '인용', slots: { color: 'muted', accent: 'primary' } },
  code: { name: '코드', slots: { background: 'canvas', color: 'text' } },
  badge: { name: '배지', slots: { background: 'primary', color: 'onPrimary' } },
  tags: { name: '태그', slots: { color: 'text', border: 'field' } },
  avatar: { name: '프로필', slots: { background: 'primary', color: 'onPrimary' } },
  image: { name: '이미지 자리', slots: { background: 'canvas', color: 'muted', border: 'border' } },
  divider: { name: '구분선', slots: { border: 'border' } },
  table: { name: '표', slots: { background: 'surface', color: 'text', border: 'border' } },
  stat: { name: '숫자 강조', slots: { color: 'muted', accent: 'primary' } },
  infoAlert: { name: '안내', slots: { background: 'surface', color: 'primary', border: 'primary' } },
  successAlert: { name: '성공', slots: { background: 'surface', color: 'success', border: 'success' } },
  warningAlert: { name: '주의', slots: { background: 'surface', color: 'warning', border: 'warning' } },
  dangerAlert: { name: '오류', slots: { background: 'surface', color: 'danger', border: 'danger' } },
  progress: { name: '진행 막대', slots: { color: 'text', border: 'field', accent: 'primary' } },
  spinner: { name: '로딩', slots: { color: 'muted', border: 'border', accent: 'primary' } },
  skeleton: { name: '로딩 자리', slots: { background: 'border' } },
  tabs: { name: '탭', slots: { color: 'muted', border: 'border', accent: 'primary' } },
  breadcrumbs: { name: '경로', slots: { color: 'muted', accent: 'primary' } },
  pagination: { name: '페이지 번호', slots: { color: 'text', border: 'border', accent: 'primary' } },
  steps: { name: '단계', slots: { color: 'muted', border: 'field', accent: 'primary' } },
  accordion: { name: '접이식', slots: { background: 'surface', color: 'text', border: 'border' } },
  menu: { name: '메뉴', slots: { background: 'surface', color: 'text', border: 'field' } },
  tooltip: { name: '말풍선', slots: { background: 'surface', color: 'text', border: 'field' } },
  modal: { name: '대화 창', slots: { background: 'surface', color: 'text', border: 'field' } },
} as const satisfies Record<string, { name: string; slots: Partial<Record<Slot, TokenId>> }>

export type ComponentType = keyof typeof COMPONENTS

export interface Node {
  id: string
  type: ComponentType
  text?: string
  /** 선택지, 목록 항목, 표의 행처럼 여러 줄로 적는 내용 */
  options?: string[]
  /** 진행률이나 별 개수 같은 숫자 */
  value?: number
  disabled?: boolean
  children?: Node[]
}

/** 요소마다 고칠 수 있는 내용 */
export type Content = Pick<Node, 'text' | 'options' | 'value' | 'disabled'>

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
