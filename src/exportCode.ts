import {
  COMPONENTS,
  cssVar,
  flatten,
  TOKENS,
  SLOT_PROPERTY,
  type ComponentType,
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
  textarea: { name: 'Textarea' },
  select: { name: 'Select' },
  radio: { name: 'RadioGroup' },
  checkbox: { name: 'Checkbox' },
  slider: { name: 'Slider' },
}

const TAGS = [
  ['Page', 'main', 'page'],
  ['Card', 'div', 'card'],
  ['Row', 'div', 'row'],
  ['Title', 'h2', 'title'],
  ['Body', 'p', 'body'],
  ['Emphasis', 'p', 'link'],
  ['Input', 'input', 'input'],
  ['Textarea', 'textarea', 'textarea'],
]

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
  return `import { useId, type ComponentProps } from 'react'
import './design-system.css'

${simple.join('\n\n')}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary'
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button type="button" {...props} className={\`\${variant}Button \${className}\`} />
}

interface SelectProps extends ComponentProps<'select'> {
  options: string[]
}

export function Select({ options, className = '', style, ...props }: SelectProps) {
  return (
    <div className={\`select \${className}\`} style={style}>
      <select {...props}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  )
}

interface RadioGroupProps extends ComponentProps<'fieldset'> {
  label: string
  options: string[]
}

export function RadioGroup({ label, options, name, className = '', ...props }: RadioGroupProps) {
  const id = useId()
  return (
    <fieldset {...props} className={\`radio \${className}\`}>
      <legend>{label}</legend>
      {options.map((option) => (
        <label key={option}>
          <input type="radio" name={name ?? id} value={option} />
          {option}
        </label>
      ))}
    </fieldset>
  )
}

export function Checkbox({ children, className = '', style, ...props }: ComponentProps<'input'>) {
  return (
    <label className={\`checkbox \${className}\`} style={style}>
      <input {...props} type="checkbox" />
      {children}
    </label>
  )
}

export function Slider({ children, className = '', style, ...props }: ComponentProps<'input'>) {
  return (
    <label className={\`slider \${className}\`} style={style}>
      {children}
      <input {...props} type="range" />
    </label>
  )
}
`
}

/** JSX에서 특별한 뜻을 갖는 글자가 있으면 문자열로 감싼다. */
const jsxText = (text: string) => (/[{}<>&'"\\]|^\s|\s$/.test(text) ? `{${JSON.stringify(text)}}` : text)
const jsxValue = (text: string) => (/["\\&\n]/.test(text) ? `{${JSON.stringify(text)}}` : `"${text}"`)

function write(node: Node, overrides: Overrides, indent: string): string {
  const { name, props = '' } = REACT[node.type]
  const own = Object.entries(overrides[node.id] ?? {})
  const style = own.length
    ? ` style={{ ${own.map(([slot, v]) => `${SLOT_PROPERTY[slot as Slot].react}: '${v}'`).join(', ')} }}`
    : ''
  const open = `${indent}<${name}${props}${style}${node.disabled ? ' disabled' : ''}`
  const text = node.text ?? ''
  const options = `options={[${(node.options ?? []).map((o) => JSON.stringify(o)).join(', ')}]}`
  if (node.type === 'input' || node.type === 'textarea')
    return `${open} aria-label=${jsxValue(text)} placeholder=${jsxValue(text)} />`
  if (node.type === 'select') return `${open} aria-label=${jsxValue(text)} ${options} />`
  if (node.type === 'radio') return `${open} label=${jsxValue(text)} ${options} />`
  if (node.children?.length)
    return `${open}>\n${node.children.map((c) => write(c, overrides, `${indent}  `)).join('\n')}\n${indent}</${name}>`
  return text ? `${open}>${jsxText(text)}</${name}>` : `${open} />`
}

/** 요소 하나를 쓰는 코드 */
export const usage = (node: Node) => write(node, {}, '')

function screen({ root, overrides }: Design): string {
  const used = [...new Set(flatten(root).map((n) => REACT[n.type].name))].sort()
  return `import { ${used.join(', ')} } from './components'

export function Screen() {
  return (
${write(root, overrides, '    ')}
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
