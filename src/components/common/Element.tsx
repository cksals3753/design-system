import { memo, type ComponentType, type CSSProperties } from 'react'
import { CATALOG, toProps } from '../../data/catalog'
import * as kit from '../../kit/components'
import {
  cssVar,
  dimensionStyle,
  ownColor,
  ownSizeStyle,
  SLOT_PROPERTY,
  slotsOf,
  type Node,
  type Overrides,
  type OwnSizes,
  type SizeId,
  type Slot,
  type TokenId,
} from '../../utils/system'

interface Props {
  node: Node
  /** 요소 하나에만 입힌 색 */
  overrides?: Overrides
  darkOverrides?: Overrides
  ownSizes?: OwnSizes
  selected?: string
  affected?: ReadonlySet<string>
  /** 대비가 부족한 요소 */
  issues?: ReadonlySet<string>
  /** 직접 입력해 볼 수 있게 한다. 만드는 화면에서는 눌러서 고르기만 한다. */
  live?: boolean
}

/** 내보내는 컴포넌트(kit/components.tsx)로 그대로 그린다. 그래서 편집기와 내보낸 코드가 달라지지 않는다. */
function ElementView(all: Props) {
  const { node, overrides, darkOverrides, ownSizes, selected, affected, issues, live } = all
  const style: Record<string, string | number> = {}
  for (const [slot, token] of Object.entries(slotsOf(node.type)) as [Slot, TokenId][])
    style[SLOT_PROPERTY[slot].react] =
      ownColor(overrides, darkOverrides, node, slot) ?? `var(${cssVar(token)})`
  for (const [size, value] of Object.entries(ownSizes?.[node.id] ?? {}) as [SizeId, number][]) {
    const [name, own] = ownSizeStyle(node.type, size, value)
    style[name] = own
  }
  for (const [name, value] of dimensionStyle(node)) style[name] = value
  const props = {
    'data-id': node.id,
    'data-selected': node.id === selected || undefined,
    'data-affected': affected?.has(node.id) || undefined,
    'data-issue': issues?.has(node.id) || undefined,
    style: style as CSSProperties,
  }
  const { group, react, fixed, typed } = CATALOG[node.type]
  if (group === '배치')
    return (
      <div {...props} className={node.type}>
        {node.children?.map((child) => (
          <Element key={child.id} {...all} node={child} />
        ))}
      </div>
    )
  const Component = kit[react] as ComponentType<Record<string, unknown>>
  const { children, ...rest } = toProps(node)
  return (
    <Component
      // 처음 값은 만들 때 한 번만 읽히므로, 바뀌면 새로 만든다.
      key={JSON.stringify([node.value, node.options])}
      {...fixed}
      {...rest}
      {...(typed && !live && { readOnly: true })}
      {...props}
    >
      {children}
    </Component>
  )
}

/** 안에서 자식을 그릴 때도 memo로 감싼 이쪽을 쓰도록 함수와 이름을 다르게 둔다. */
export const Element = memo(ElementView)
