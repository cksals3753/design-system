import {
  COMPONENTS,
  DIMENSION,
  createDesign,
  flatten,
  hasDimensions,
  parseHex,
  SIZES,
  sizesOf,
  slotsOf,
  type Colors,
  type Design,
  type Node,
  type Overrides,
  type OwnSizes,
  type SizeId,
  type Slot,
  type TokenId,
} from './system'
import { cleanLines } from '../data/catalog'
import { accepts } from './tree'

const KEY = 'token-bench'
const VERSION = 1

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const size = (id: SizeId, v: unknown) =>
  typeof v === 'number' && Number.isInteger(v) && v >= SIZES[id].min && v <= SIZES[id].max ? v : undefined

const color = (v: unknown) => (typeof v === 'string' ? parseHex(v) : null)

const isDimension = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) >= DIMENSION.min && (v as number) <= DIMENSION.max

function readNode(v: unknown, parent?: Node): Node | null {
  if (!isRecord(v) || typeof v.id !== 'string' || typeof v.type !== 'string') return null
  if (!Object.hasOwn(COMPONENTS, v.type)) return null
  const node: Node = { id: v.id, type: v.type as Node['type'] }
  if (parent ? !accepts(parent.type, node.type) : node.type !== 'page') return null
  if (typeof v.text === 'string') node.text = v.text
  if (Array.isArray(v.options))
    node.options = cleanLines(
      node.type,
      v.options.filter((o) => typeof o === 'string'),
    )
  if (typeof v.value === 'number') node.value = v.value
  if (v.disabled === true) node.disabled = true
  if (hasDimensions(node.type)) {
    if (v.width === 'full' || isDimension(v.width)) node.width = v.width
    if (isDimension(v.height)) node.height = v.height
  }
  if (Array.isArray(v.children)) {
    const children = v.children.map((c) => readNode(c, node))
    if (children.includes(null)) return null
    node.children = children as Node[]
  }
  return node
}

/** 한 모드의 색. 어두운 모드가 없던 때 저장한 내용이면 처음 색을 쓴다. */
function readColors(saved: Record<string, unknown>, base: Colors, nodes: Node[]): Colors {
  const tokens = { ...base.tokens }
  if (isRecord(saved.tokens))
    for (const id of Object.keys(tokens) as TokenId[]) tokens[id] = color(saved.tokens[id]) ?? tokens[id]
  const overrides: Overrides = {}
  if (isRecord(saved.overrides))
    for (const node of nodes) {
      const own = saved.overrides[node.id]
      if (!isRecord(own)) continue
      for (const slot of Object.keys(slotsOf(node.type)) as Slot[]) {
        const value = color(own[slot])
        if (value) overrides[node.id] = { ...overrides[node.id], [slot]: value }
      }
    }
  return { tokens, overrides }
}

export const serialize = (design: Design) => JSON.stringify({ version: VERSION, design })

/**
 * 저장된 내용은 예전 버전이거나 손상됐을 수 있어 그대로 믿지 않는다.
 * 구조가 깨졌으면 null, 빠진 규칙은 기본값으로 채우고 알 수 없는 색과 크기는 버린다.
 */
export function parse(text: string): Design | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(data) || data.version !== VERSION || !isRecord(data.design)) return null
  const saved = data.design
  const root = readNode(saved.root)
  if (!root) return null
  const nodes = flatten(root)
  if (new Set(nodes.map((n) => n.id)).size !== nodes.length) return null

  const base = createDesign(root)
  const sizes = { ...base.sizes }
  if (isRecord(saved.sizes))
    for (const id of Object.keys(sizes) as SizeId[]) sizes[id] = size(id, saved.sizes[id]) ?? sizes[id]

  const ownSizes: OwnSizes = {}
  if (isRecord(saved.ownSizes))
    for (const node of nodes) {
      const own = saved.ownSizes[node.id]
      if (!isRecord(own)) continue
      for (const id of sizesOf(node.type)) {
        const value = size(id, own[id])
        if (value !== undefined) ownSizes[node.id] = { ...ownSizes[node.id], [id]: value }
      }
    }
  return {
    root,
    ...readColors(saved, base, nodes),
    sizes,
    ownSizes,
    dark: readColors(isRecord(saved.dark) ? saved.dark : {}, base.dark, nodes),
  }
}

export function load(): Design | null {
  try {
    const text = localStorage.getItem(KEY)
    return text ? parse(text) : null
  } catch {
    return null
  }
}

/** 저장 공간이 막혀 있거나 가득 차면 false */
export function save(design: Design): boolean {
  try {
    localStorage.setItem(KEY, serialize(design))
    return true
  } catch {
    return false
  }
}
