import { memo, type CSSProperties } from 'react'
import { cssVar, SLOT_PROPERTY, slotsOf, type Node, type Overrides, type Slot, type TokenId } from './system'

interface Props {
  node: Node
  overrides?: Overrides
  selected?: string
  affected?: ReadonlySet<string>
  /** 대비가 부족한 요소 */
  issues?: ReadonlySet<string>
  /** 직접 입력해 볼 수 있게 한다. 만드는 화면에서는 눌러서 고르기만 한다. */
  live?: boolean
}

export const Element = memo(function Element(all: Props) {
  const { node, overrides, selected, affected, issues, live } = all
  const { text, options = [], disabled } = node
  const style: CSSProperties = {}
  for (const [slot, token] of Object.entries(slotsOf(node.type)) as [Slot, TokenId][])
    style[SLOT_PROPERTY[slot].react] = overrides?.[node.id]?.[slot] ?? `var(${cssVar(token)})`
  const props = {
    'data-id': node.id,
    'data-selected': node.id === selected || undefined,
    'data-affected': affected?.has(node.id) || undefined,
    'data-issue': issues?.has(node.id) || undefined,
    className: node.type,
    style,
  }
  switch (node.type) {
    case 'primaryButton':
    case 'secondaryButton':
      return (
        <button type="button" disabled={disabled} {...props}>
          {text}
        </button>
      )
    case 'input':
      return <input {...props} disabled={disabled} readOnly={!live} placeholder={text} aria-label={text} />
    case 'textarea':
      return <textarea {...props} disabled={disabled} readOnly={!live} placeholder={text} aria-label={text} />
    case 'select':
      return (
        <div {...props}>
          <select disabled={disabled} aria-label={text}>
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      )
    case 'radio':
      return (
        <fieldset {...props} disabled={disabled}>
          <legend>{text}</legend>
          {options.map((o) => (
            <label key={o}>
              <input type="radio" name={node.id} value={o} />
              {o}
            </label>
          ))}
        </fieldset>
      )
    case 'checkbox':
      return (
        <label {...props}>
          <input type="checkbox" disabled={disabled} />
          {text}
        </label>
      )
    case 'slider':
      return (
        <label {...props}>
          {text}
          <input type="range" disabled={disabled} />
        </label>
      )
    case 'title':
      return <h2 {...props}>{text}</h2>
    case 'body':
    case 'link':
      return <p {...props}>{text}</p>
    default:
      return (
        <div {...props}>
          {node.children?.map((child) => (
            <Element key={child.id} {...all} node={child} />
          ))}
        </div>
      )
  }
})
