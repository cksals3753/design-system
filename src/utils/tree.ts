import type { ComponentType, Node } from './system'

/** 끼워 넣을 자리. index는 옮기는 요소를 뺀 나머지 형제 사이의 순서다. */
export interface Place {
  parent: string
  index: number
}

const isContainer = (type: ComponentType) => type === 'page' || type === 'card' || type === 'row'

/** 화면에는 카드만, 묶음에는 낱개 요소만 들어간다. */
export function accepts(parent: ComponentType, child: ComponentType): boolean {
  if (child === 'page') return false
  if (parent === 'page') return child === 'card'
  if (parent === 'card') return child !== 'card'
  if (parent === 'row') return !isContainer(child)
  return false
}

export function find(root: Node, id: string): Node | undefined {
  if (root.id === id) return root
  for (const child of root.children ?? []) {
    const found = find(child, id)
    if (found) return found
  }
}

export function placeOf(root: Node, id: string): Place | undefined {
  const index = root.children?.findIndex((c) => c.id === id) ?? -1
  if (index >= 0) return { parent: root.id, index }
  for (const child of root.children ?? []) {
    const place = placeOf(child, id)
    if (place) return place
  }
}

export const samePlace = (a?: Place | null, b?: Place | null) =>
  a?.parent === b?.parent && a?.index === b?.index

/** 바뀐 부모만 새로 만든다. 나머지는 같은 객체라 React가 다시 그리지 않는다. */
function edit(root: Node, id: string, change: (children: Node[]) => Node[]): Node {
  if (root.id === id) return { ...root, children: change(root.children ?? []) }
  if (!root.children) return root
  const children = root.children.map((c) => edit(c, id, change))
  return children.some((c, i) => c !== root.children![i]) ? { ...root, children } : root
}

/** 옮길 수 없거나 제자리면 받은 트리를 그대로 돌려준다. */
export function move(root: Node, id: string, to: Place): Node {
  const node = find(root, id)
  const from = placeOf(root, id)
  if (!node || !from || samePlace(from, to) || find(node, to.parent)) return root
  const parent = find(root, to.parent)
  if (!parent || !accepts(parent.type, node.type)) return root
  const without = edit(root, from.parent, (list) => list.filter((c) => c.id !== id))
  return edit(without, to.parent, (list) => list.toSpliced(to.index, 0, node))
}

export function insert(root: Node, node: Node, to: Place): Node {
  const parent = find(root, to.parent)
  if (!parent || !accepts(parent.type, node.type)) return root
  return edit(root, to.parent, (list) => list.toSpliced(to.index, 0, node))
}

/** 화면 자체는 지울 수 없다. */
export function remove(root: Node, id: string): Node {
  const from = placeOf(root, id)
  return from ? edit(root, from.parent, (list) => list.filter((c) => c.id !== id)) : root
}

export function update(root: Node, id: string, change: Partial<Node>): Node {
  const from = placeOf(root, id)
  if (!from) return root
  return edit(root, from.parent, (list) => list.map((c) => (c.id === id ? { ...c, ...change } : c)))
}

/** 요소가 들어갈 수 있는 모든 자리를 화면에서 읽는 순서로 나열한다. */
export function placesFor(root: Node, id: string): Place[] {
  const node = find(root, id)
  if (!node) return []
  const visit = (parent: Node): Place[] => {
    const children = (parent.children ?? []).filter((c) => c.id !== id)
    const here = (index: number) => (accepts(parent.type, node.type) ? [{ parent: parent.id, index }] : [])
    return [...children.flatMap((c, i) => [...here(i), ...visit(c)]), ...here(children.length)]
  }
  return visit(root)
}

/** 끌지 않고 한 자리씩 옮길 때 쓴다. 카드 끝에 닿으면 다음 카드로 넘어간다. */
export function neighbor(root: Node, id: string, step: 1 | -1): Place | undefined {
  const places = placesFor(root, id)
  const at = places.findIndex((p) => samePlace(p, placeOf(root, id)))
  return at < 0 ? undefined : places[at + step]
}
