import { CATALOG, toProps } from './catalog'
import {
  COMPONENTS,
  cssVar,
  flatten,
  TOKENS,
  SLOT_PROPERTY,
  type Design,
  type Node,
  type Overrides,
  type Slot,
  type TokenId,
} from './system'

export interface CodeFile {
  name: string
  code: string
}

function css({ tokens }: Design, shape: string): string {
  const variables = (Object.keys(TOKENS) as TokenId[]).map(
    (id) => `  ${cssVar(id)}: ${tokens[id]}; /* ${TOKENS[id].name} */`,
  )
  const colors = Object.entries(COMPONENTS).flatMap(([type, { slots }]) => {
    const lines = Object.entries(slots).map(
      ([slot, token]) => `  ${SLOT_PROPERTY[slot as Slot].css}: var(${cssVar(token)});`,
    )
    return lines.length ? [`.${type} {\n${lines.join('\n')}\n}`] : []
  })
  // 첫 줄은 편집기 코드를 읽는 사람을 위한 주석이라 뺀다.
  const body = shape.replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim()
  return `/* 색 규칙. 여기만 바꾸면 전체가 바뀐다. */
:root {
${variables.join('\n')}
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

function write(node: Node, overrides: Overrides, indent: string): string {
  const { react, fixed = {} } = CATALOG[node.type]
  const { children, ...props } = toProps(node)
  const own = Object.entries(overrides[node.id] ?? {}).map(([slot, v]) => {
    const name = SLOT_PROPERTY[slot as Slot].react
    return `${name.startsWith('--') ? `'${name}'` : name}: '${v}'`
  })
  // CSS 변수는 React의 style 타입에 없어서 알려 줘야 한다.
  const cast = overrides[node.id]?.accent ? ' as CSSProperties' : ''
  const style = own.length ? ` style={{ ${own.join(', ')} }${cast}}` : ''
  const attributes = [fixed, props].map((p) =>
    Object.entries(p)
      .map(([k, v]) => jsxProp(k, v))
      .join(''),
  )
  const open = `${indent}<${react}${attributes[0]}${style}${attributes[1]}`
  if (node.children?.length)
    return `${open}>\n${node.children.map((c) => write(c, overrides, `${indent}  `)).join('\n')}\n${indent}</${react}>`
  return children ? `${open}>${jsxText(children as string)}</${react}>` : `${open} />`
}

/** 요소 하나를 쓰는 코드 */
export const usage = (node: Node) => write(node, {}, '')

function screen({ root, overrides }: Design): string {
  const nodes = flatten(root)
  const used = [...new Set(nodes.map((n) => CATALOG[n.type].react))].sort()
  const cast = nodes.some((n) => overrides[n.id]?.accent)
  return `${cast ? "import type { CSSProperties } from 'react'\n" : ''}import { ${used.join(', ')} } from './components'

export function Screen() {
  return (
${write(root, overrides, '    ')}
  )
}
`
}

/** shape와 kit은 편집기가 함께 쓰는 components.css와 kit.tsx의 내용이다. */
export const exportCode = (design: Design, shape: string, kit: string): CodeFile[] => [
  { name: 'design-system.css', code: css(design, shape) },
  { name: 'components.tsx', code: components(kit) },
  { name: 'Screen.tsx', code: screen(design) },
]
