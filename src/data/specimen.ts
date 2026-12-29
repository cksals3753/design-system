import { CATALOG, cleanLines } from './catalog'
import { COMPONENTS, flatten, type ComponentType, type Content, type Node } from '../utils/system'
import { accepts, type Place } from '../utils/tree'

export type PaletteType = Exclude<ComponentType, 'page'>
export type SpecimenType = Exclude<PaletteType, 'card' | 'row'>

const contents = <T extends ComponentType>(types: T[]) =>
  Object.fromEntries(types.map((type) => [type, CATALOG[type].content])) as Record<T, Content>

/** 화면에 새로 넣을 수 있는 요소와 처음 내용 */
export const PALETTE = contents(
  (Object.keys(COMPONENTS) as ComponentType[]).filter((type): type is PaletteType => type !== 'page'),
)
/** 하나씩 써 볼 수 있는 요소. 담기만 하는 요소는 빠진다. */
export const SPECIMENS = contents(
  (Object.keys(PALETTE) as PaletteType[]).filter(
    (type): type is SpecimenType => CATALOG[type].group !== '배치',
  ),
)

/** 한 줄에 하나씩 적은 내용. 빈 줄은 뺀다. */
export const parseOptions = (type: ComponentType, text: string) =>
  cleanLines(
    type,
    text
      .split('\n')
      .map((o) => o.trim())
      .filter(Boolean),
  )

export const toNode = (type: SpecimenType, content: Content): Node => ({
  id: `specimen-${type}`,
  type,
  ...content,
})

/** 대비를 잴 때는 카드 위에 놓인 것으로 본다. */
export const onCard = (node: Node): Node => ({
  id: 'specimen-page',
  type: 'page',
  children: [{ id: 'specimen-card', type: 'card', children: [node] }],
})

function unusedId(root: Node, type: ComponentType): string {
  const used = new Set(flatten(root).map((n) => n.id))
  let n = 1
  while (used.has(`${type}-${n}`)) n++
  return `${type}-${n}`
}

/**
 * 고른 요소 바로 뒤에, 고른 것이 담는 요소면 그 안의 끝에 넣는다.
 * 낱개 요소는 화면에 바로 놓을 수 없어서, 카드가 하나도 없으면 카드에 담아 넣는다.
 */
export function place(
  root: Node,
  path: Node[],
  type: ComponentType,
  content: Content,
): { node: Node; to: Place; id: string } {
  const node: Node = { id: unusedId(root, type), type, ...content }
  for (let i = path.length - 1; i >= 0; i--) {
    const parent = path[i]
    if (!accepts(parent.type, type)) continue
    const children = parent.children ?? []
    const index = i + 1 < path.length ? children.indexOf(path[i + 1]) + 1 : children.length
    return { node, to: { parent: parent.id, index }, id: node.id }
  }
  const last = root.children?.at(-1)
  if (last) return { node, to: { parent: last.id, index: last.children?.length ?? 0 }, id: node.id }
  const card: Node = { id: unusedId(root, 'card'), type: 'card', children: [node] }
  return { node: card, to: { parent: root.id, index: 0 }, id: node.id }
}
