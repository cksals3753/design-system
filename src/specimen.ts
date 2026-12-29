import { flatten, type ComponentType, type Content, type Node } from './system'
import { accepts, type Place } from './tree'

/** 하나씩 써 볼 수 있는 요소. 색은 만드는 화면과 같은 규칙을 따른다. */
export const SPECIMENS = {
  primaryButton: { text: '예약하기' },
  secondaryButton: { text: '문의하기' },
  input: { text: '이름' },
  textarea: { text: '요청 사항' },
  select: { text: '수업 시간', options: ['오전 10시', '오후 2시', '저녁 7시'] },
  radio: { text: '만들 그릇', options: ['컵', '접시', '화병'] },
  checkbox: { text: '앞치마를 빌릴게요' },
  slider: { text: '그릇 크기' },
} satisfies Partial<Record<ComponentType, Content>>

export type SpecimenType = keyof typeof SPECIMENS

export const isSpecimen = (type: ComponentType): type is SpecimenType => Object.hasOwn(SPECIMENS, type)

/** 화면에 새로 넣을 수 있는 요소와 처음 내용 */
export const PALETTE = {
  ...SPECIMENS,
  title: { text: '제목' },
  body: { text: '설명을 적어 주세요.' },
  link: { text: '강조할 글자' },
  row: {},
  card: {},
} satisfies Partial<Record<ComponentType, Content>>

export type PaletteType = keyof typeof PALETTE

/** 한 줄에 하나씩 적은 선택지. 빈 줄과 겹치는 줄은 뺀다. */
export const parseOptions = (text: string) => [
  ...new Set(
    text
      .split('\n')
      .map((o) => o.trim())
      .filter(Boolean),
  ),
]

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
