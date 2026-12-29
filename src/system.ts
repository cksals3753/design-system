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

/** 색처럼 여러 요소가 함께 따르는 크기. 단위는 px */
export const SIZES = {
  radius: { name: '기본 모서리', label: '모서리', value: 8, min: 0, max: 24 },
  cardRadius: { name: '카드 모서리', label: '모서리', value: 12, min: 0, max: 32 },
  gap: { name: '요소 간격', label: '간격', value: 12, min: 0, max: 32 },
  padding: { name: '카드 여백', label: '안쪽 여백', value: 24, min: 8, max: 48 },
  fontSize: { name: '기본 글자 크기', label: '글자 크기', value: 15, min: 12, max: 20 },
  titleSize: { name: '제목 크기', label: '글자 크기', value: 21, min: 14, max: 40 },
} as const

export type SizeId = keyof typeof SIZES
export type Sizes = Record<SizeId, number>
/** 색이든 크기든 여러 요소가 함께 따르는 규칙 */
export type RuleId = TokenId | SizeId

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

const ROUND = new Set<ComponentType>([
  ...(['primaryButton', 'secondaryButton', 'dangerButton', 'input', 'textarea', 'select'] as const),
  ...(['segmented', 'number', 'date', 'search', 'password', 'file', 'code', 'image'] as const),
  ...(['infoAlert', 'successAlert', 'warningAlert', 'dangerAlert', 'skeleton'] as const),
  ...(['pagination', 'accordion', 'menu', 'tooltip', 'modal'] as const),
])

/** 이 컴포넌트가 따르는 크기 규칙 */
export function sizesOf(type: ComponentType): SizeId[] {
  if (type === 'page' || type === 'divider') return []
  if (type === 'card') return ['cardRadius', 'gap', 'padding']
  if (type === 'row') return ['gap']
  if (type === 'title') return ['titleSize']
  const sizes: SizeId[] = ROUND.has(type) ? ['radius'] : []
  if (type === 'modal') sizes.push('cardRadius')
  if (type !== 'skeleton') sizes.push('fontSize')
  return sizes
}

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

/** 규칙을 벗어나 요소 하나에만 정한 크기 */
export type OwnSizes = Record<string, Partial<Sizes>>

export interface Design {
  root: Node
  tokens: Tokens
  sizes: Sizes
  overrides: Overrides
  ownSizes: OwnSizes
}

export type Action =
  | { type: 'setToken'; token: TokenId; value: string }
  | { type: 'setOverride'; id: string; slot: Slot; value: string }
  | { type: 'clearOverride'; id: string; slot: Slot }
  | { type: 'setSize'; size: SizeId; value: number }
  | { type: 'setOwnSize'; id: string; size: SizeId; value: number }
  | { type: 'clearOwnSize'; id: string; size: SizeId }
  | { type: 'move'; id: string; to: Place }
  | { type: 'add'; node: Node; to: Place }
  | { type: 'remove'; id: string }
  | { type: 'edit'; id: string; content: Content }
  | { type: 'reset'; to: Design }

export const createDesign = (root: Node): Design => ({
  root,
  tokens: Object.fromEntries(Object.entries(TOKENS).map(([id, t]) => [id, t.value])) as Tokens,
  sizes: Object.fromEntries(Object.entries(SIZES).map(([id, s]) => [id, s.value])) as Sizes,
  overrides: {},
  ownSizes: {},
})

/** 요소 하나에만 정한 값을 지운다. 남은 것이 없으면 그 요소의 자리도 없앤다. */
function without<T extends object>(all: Record<string, T>, id: string, key: keyof T): Record<string, T> {
  const own = { ...all[id] }
  delete own[key]
  const next = { ...all, [id]: own }
  if (!Object.keys(own).length) delete next[id]
  return next
}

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
    case 'clearOverride':
      return { ...design, overrides: without(design.overrides, action.id, action.slot) }
    case 'setSize':
      if (design.sizes[action.size] === action.value) return design
      return { ...design, sizes: { ...design.sizes, [action.size]: action.value } }
    case 'setOwnSize': {
      if (design.ownSizes[action.id]?.[action.size] === action.value) return design
      const own = { ...design.ownSizes[action.id], [action.size]: action.value }
      return { ...design, ownSizes: { ...design.ownSizes, [action.id]: own } }
    }
    case 'clearOwnSize':
      return { ...design, ownSizes: without(design.ownSizes, action.id, action.size) }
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
      const ownSizes = { ...design.ownSizes }
      for (const { id } of flatten(node)) {
        delete overrides[id]
        delete ownSizes[id]
      }
      return { ...design, root, overrides, ownSizes }
    }
    case 'move': {
      const root = move(design.root, action.id, action.to)
      return root === design.root ? design : { ...design, root }
    }
  }
}

/** onPrimary → --color-on-primary */
export const cssVar = (token: TokenId) => `--color-${kebab(token)}`
/** cardRadius → --card-radius */
export const sizeVar = (size: SizeId) => `--${kebab(size)}`
const kebab = (id: string) => id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

/**
 * 크기를 요소 하나에만 정할 때 쓰는 React style.
 * 담는 요소에 변수로 주면 안에 든 요소까지 바뀌므로 속성을 직접 준다.
 */
export function ownSizeStyle(type: ComponentType, size: SizeId, value: number): [string, string | number] {
  if (type === 'card' || type === 'row') return [size === 'cardRadius' ? 'borderRadius' : size, value]
  return [sizeVar(size), `${value}px`]
}

/** 규칙을 CSS 변수로 내려보낼 때 쓰는 style */
export const variablesOf = ({ tokens, sizes }: Pick<Design, 'tokens' | 'sizes'>) =>
  Object.fromEntries([
    ...Object.entries(tokens).map(([id, value]) => [cssVar(id as TokenId), value]),
    ...Object.entries(sizes).map(([id, value]) => [sizeVar(id as SizeId), `${value}px`]),
  ]) as Record<string, string>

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

/** 이 규칙을 바꾸면 실제로 모습이 바뀌는 요소. 따로 정한 부분은 빠진다. */
export function affectedBy(
  { root, overrides, ownSizes }: Pick<Design, 'root' | 'overrides' | 'ownSizes'>,
  rule: RuleId,
): string[] {
  return flatten(root)
    .filter(
      (n) =>
        Object.entries(slotsOf(n.type)).some(([slot, t]) => t === rule && !overrides[n.id]?.[slot as Slot]) ||
        sizesOf(n.type).some((size) => size === rule && ownSizes[n.id]?.[size] === undefined),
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
