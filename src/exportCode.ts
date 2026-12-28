import {
  COMPONENTS,
  cssVar,
  flatten,
  TOKENS,
  type ComponentType,
  type Design,
  type Node,
  type Slot,
  type TokenId,
} from './system'

export interface CodeFile {
  name: string
  code: string
}

const PROPERTY: Record<Slot, [css: string, react: string]> = {
  background: ['background', 'background'],
  color: ['color', 'color'],
  border: ['border-color', 'borderColor'],
}

/** 편집기의 요소가 어떤 React 컴포넌트가 되는지 */
const REACT: Record<ComponentType, { name: string; props?: string }> = {
  page: { name: 'Page' },
  card: { name: 'Card' },
  row: { name: 'Row' },
  title: { name: 'Title' },
  body: { name: 'Body' },
  link: { name: 'Emphasis' },
  input: { name: 'Input' },
  primaryButton: { name: 'Button' },
  secondaryButton: { name: 'Button', props: ' variant="secondary"' },
}

const TAGS = [
  ['Page', 'main', 'page'],
  ['Card', 'div', 'card'],
  ['Row', 'div', 'row'],
  ['Title', 'h2', 'title'],
  ['Body', 'p', 'body'],
  ['Emphasis', 'p', 'link'],
  ['Input', 'input', 'input'],
]

function css({ tokens }: Design, shape: string): string {
  const variables = (Object.keys(TOKENS) as TokenId[]).map(
    (id) => `  ${cssVar(id)}: ${tokens[id]}; /* ${TOKENS[id].name} */`,
  )
  const colors = Object.entries(COMPONENTS).flatMap(([type, { slots }]) => {
    const lines = Object.entries(slots).map(
      ([slot, token]) => `  ${PROPERTY[slot as Slot][0]}: var(${cssVar(token)});`,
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

function components(): string {
  const simple = TAGS.map(
    ([
      name,
      tag,
      className,
    ]) => `export function ${name}({ className = '', ...props }: ComponentProps<'${tag}'>) {
  return <${tag} {...props} className={\`${className} \${className}\`} />
}`,
  )
  return `import type { ComponentProps } from 'react'
import './design-system.css'

${simple.join('\n\n')}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary'
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button type="button" {...props} className={\`\${variant}Button \${className}\`} />
}
`
}

/** JSX에서 특별한 뜻을 갖는 글자가 있으면 문자열로 감싼다. */
const jsxText = (text: string) => (/[{}<>&'"\\]|^\s|\s$/.test(text) ? `{${JSON.stringify(text)}}` : text)
const jsxValue = (text: string) => (/["\\&\n]/.test(text) ? `{${JSON.stringify(text)}}` : `"${text}"`)

function screen({ root, overrides }: Design): string {
  const write = (node: Node, indent: string): string => {
    const { name, props = '' } = REACT[node.type]
    const own = Object.entries(overrides[node.id] ?? {})
    const style = own.length
      ? ` style={{ ${own.map(([slot, v]) => `${PROPERTY[slot as Slot][1]}: '${v}'`).join(', ')} }}`
      : ''
    const open = `${indent}<${name}${props}${style}`
    const text = node.text ?? ''
    if (node.type === 'input') return `${open} aria-label=${jsxValue(text)} placeholder=${jsxValue(text)} />`
    if (node.children?.length)
      return `${open}>\n${node.children.map((c) => write(c, `${indent}  `)).join('\n')}\n${indent}</${name}>`
    return text ? `${open}>${jsxText(text)}</${name}>` : `${open} />`
  }
  const used = [...new Set(flatten(root).map((n) => REACT[n.type].name))].sort()
  return `import { ${used.join(', ')} } from './components'

export function Screen() {
  return (
${write(root, '    ')}
  )
}
`
}

/** shape는 편집기와 함께 쓰는 components.css의 내용이다. */
export const exportCode = (design: Design, shape: string): CodeFile[] => [
  { name: 'design-system.css', code: css(design, shape) },
  { name: 'components.tsx', code: components() },
  { name: 'Screen.tsx', code: screen(design) },
]
