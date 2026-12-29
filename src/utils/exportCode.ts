import { CATALOG, toProps } from '../data/catalog'
import {
  COMPONENTS,
  cssVar,
  dimensionStyle,
  flatten,
  ownColor,
  ownSizeStyle,
  SIZES,
  sizeVar,
  SLOT_PROPERTY,
  slotsOf,
  TOKENS,
  tokenValue,
  type Design,
  type Node,
  type SizeId,
  type Slot,
  type TokenId,
} from './system'

export interface CodeFile {
  name: string
  code: string
}

function css(design: Design, shape: string): string {
  const variables = (Object.keys(TOKENS) as TokenId[]).map(
    (id) => `  ${cssVar(id)}: ${tokenValue(design, id)}; /* ${TOKENS[id].name} */`,
  )
  const lengths = (Object.keys(SIZES) as SizeId[]).map(
    (id) => `  ${sizeVar(id)}: ${design.sizes[id]}px; /* ${SIZES[id].name} */`,
  )
  const colors = Object.entries(COMPONENTS).flatMap(([type, { slots }]) => {
    const lines = Object.entries(slots).map(
      ([slot, token]) => `  ${SLOT_PROPERTY[slot as Slot].css}: var(${cssVar(token)});`,
    )
    return lines.length ? [`.${type} {\n${lines.join('\n')}\n}`] : []
  })
  // 첫 줄은 편집기 코드를 읽는 사람을 위한 주석이라 뺀다.
  const body = shape.replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim()
  return `/*
 * 색과 크기 규칙. 여기만 바꾸면 전체가 바뀐다.
 * light-dark()의 앞은 밝은 모드, 뒤는 어두운 모드의 색이고 기기 설정을 따른다.
 * 한 모드만 쓰려면 color-scheme을 light나 dark로 바꾼다.
 */
:root {
  color-scheme: light dark;

${variables.join('\n')}

${lengths.join('\n')}
}

/* 모양 */
body {
  margin: 0;
}
${body}
.page {
  min-height: 100dvh;
}

/* 컴포넌트가 따르는 색 규칙 */
${colors.join('\n')}
`
}

/** 편집기가 쓰는 컴포넌트 파일에 스타일만 이어 붙인다. */
const components = (kit: string) =>
  kit.replace(/ from 'react'\n/, (line) => `${line}import './design-system.css'\n`)

/** JSX에서 특별한 뜻을 갖는 글자가 있으면 문자열로 감싼다. */
const jsxText = (text: string) => (/[{}<>&'"\\]|^\s|\s$/.test(text) ? `{${JSON.stringify(text)}}` : text)
const jsxValue = (text: string) => (/["\\&\n]/.test(text) ? `{${JSON.stringify(text)}}` : `"${text}"`)

const jsxProp = (name: string, value: unknown) => {
  if (value === true) return ` ${name}`
  if (typeof value === 'string') return ` ${name}=${jsxValue(value)}`
  return ` ${name}={${list(value)}}`
}
const list = (value: unknown): string =>
  Array.isArray(value) ? `[${value.map(list).join(', ')}]` : JSON.stringify(value)

type Own = Pick<Design, 'overrides' | 'ownSizes'> & { dark: Pick<Design, 'overrides'> }

/** 이 요소에만 정한 색과 크기 */
const ownStyle = (node: Node, { overrides, dark, ownSizes }: Own): [string, string | number][] => [
  ...(Object.keys(slotsOf(node.type)) as Slot[]).flatMap((slot): [string, string][] => {
    const value = ownColor(overrides, dark.overrides, node, slot)
    return value ? [[SLOT_PROPERTY[slot].react, value]] : []
  }),
  ...Object.entries(ownSizes[node.id] ?? {}).map(([size, value]) =>
    ownSizeStyle(node.type, size as SizeId, value),
  ),
  ...dimensionStyle(node),
]
/** CSS 변수는 React의 style 타입에 없어서 알려 줘야 한다. */
const needsCast = (style: [string, unknown][]) => style.some(([name]) => name.startsWith('--'))

function write(node: Node, design: Own, indent: string): string {
  const { react, fixed = {} } = CATALOG[node.type]
  const { children, ...props } = toProps(node)
  const own = ownStyle(node, design)
  const lines = own.map(
    ([name, v]) => `${name.startsWith('--') ? `'${name}'` : name}: ${typeof v === 'string' ? `'${v}'` : v}`,
  )
  const style = own.length
    ? ` style={{ ${lines.join(', ')} }${needsCast(own) ? ' as CSSProperties' : ''}}`
    : ''
  const attributes = [fixed, props].map((p) =>
    Object.entries(p)
      .map(([k, v]) => jsxProp(k, v))
      .join(''),
  )
  const open = `${indent}<${react}${attributes[0]}${style}${attributes[1]}`
  if (node.children?.length)
    return `${open}>\n${node.children.map((c) => write(c, design, `${indent}  `)).join('\n')}\n${indent}</${react}>`
  return children ? `${open}>${jsxText(children as string)}</${react}>` : `${open} />`
}

/** 요소 하나를 쓰는 코드 */
export const usage = (node: Node) => write(node, { overrides: {}, ownSizes: {}, dark: { overrides: {} } }, '')

function screen(design: Design): string {
  const nodes = flatten(design.root)
  const used = [...new Set(nodes.map((n) => CATALOG[n.type].react))].sort()
  const cast = nodes.some((n) => needsCast(ownStyle(n, design)))
  return `${cast ? "import type { CSSProperties } from 'react'\n" : ''}import { ${used.join(', ')} } from './components'

export function Screen() {
  return (
${write(design.root, design, '    ')}
  )
}
`
}

/** shape와 kit은 편집기가 함께 쓰는 kit/components.css와 kit/components.tsx의 내용이다. */
export const exportCode = (design: Design, shape: string, kit: string): CodeFile[] => [
  { name: 'design-system.css', code: css(design, shape) },
  { name: 'components.tsx', code: components(kit) },
  { name: 'Screen.tsx', code: screen(design) },
]
