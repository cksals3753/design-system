import { memo, type CSSProperties } from 'react'
import { useDrag } from './useDrag'
import type { Place } from './tree'
import { cssVar, slotsOf, type Design, type Node, type Overrides, type Slot, type TokenId } from './system'

interface Props {
  design: Design
  selected: string
  affected: ReadonlySet<string>
  /** 대비가 부족한 요소 */
  issues: ReadonlySet<string>
  onSelect: (id: string) => void
  onMove: (id: string, to: Place) => void
}

/**
 * 규칙은 CSS 변수로 한 번만 내려보내고 컴포넌트는 변수 이름만 안다.
 * 그래서 규칙을 바꿔도 컴포넌트는 다시 렌더링되지 않고 브라우저가 색만 바꾼다.
 */
export function Canvas({ design, selected, affected, issues, onSelect, onMove }: Props) {
  const drag = useDrag(design.root, (id, to) => {
    onSelect(id)
    onMove(id, to)
  })
  const variables = Object.fromEntries(
    Object.entries(design.tokens).map(([id, v]) => [cssVar(id as TokenId), v]),
  )
  const pick = (target: EventTarget) => {
    const id = (target as Element).closest<HTMLElement>('[data-id]')?.dataset.id
    if (id) onSelect(id)
  }
  return (
    <main
      className="canvas"
      style={variables}
      aria-label="예시 화면"
      onPointerDown={(e) => {
        // 아래에서 기본 동작을 막으면 입력칸의 포커스가 남으므로 직접 풀어 준다.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        drag.onPointerDown(e)
      }}
      // 끄는 동안 글자가 선택되지 않게 한다.
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => pick(e.target)}
      onFocus={(e) => pick(e.target)}
    >
      <Element
        node={design.root}
        overrides={design.overrides}
        selected={selected}
        affected={affected}
        issues={issues}
      />
      {drag.line && <div className="line" style={drag.line} />}
    </main>
  )
}

interface ElementProps {
  node: Node
  overrides: Overrides
  selected: string
  affected: ReadonlySet<string>
  issues: ReadonlySet<string>
}

const Element = memo(function Element({ node, overrides, selected, affected, issues }: ElementProps) {
  const style: CSSProperties = {}
  for (const [slot, token] of Object.entries(slotsOf(node.type))) {
    const value = overrides[node.id]?.[slot as Slot] ?? `var(${cssVar(token)})`
    style[slot === 'border' ? 'borderColor' : (slot as 'background' | 'color')] = value
  }
  const props = {
    'data-id': node.id,
    'data-selected': node.id === selected || undefined,
    'data-affected': affected.has(node.id) || undefined,
    'data-issue': issues.has(node.id) || undefined,
    className: node.type,
    style,
  }
  switch (node.type) {
    case 'primaryButton':
    case 'secondaryButton':
      return (
        <button type="button" {...props}>
          {node.text}
        </button>
      )
    case 'input':
      return <input {...props} readOnly placeholder={node.text} aria-label={node.text} />
    case 'title':
      return <h2 {...props}>{node.text}</h2>
    case 'body':
    case 'link':
      return <p {...props}>{node.text}</p>
    default:
      return (
        <div {...props}>
          {node.children?.map((child) => (
            <Element
              key={child.id}
              node={child}
              overrides={overrides}
              selected={selected}
              affected={affected}
              issues={issues}
            />
          ))}
        </div>
      )
  }
})
