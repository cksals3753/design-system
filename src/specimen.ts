import type { ComponentType, Node } from './system'

/** 하나씩 써 볼 수 있는 요소. 색은 예시 화면과 같은 규칙을 따른다. */
export const SPECIMENS = {
  primaryButton: { text: '예약하기' },
  secondaryButton: { text: '문의하기' },
  input: { text: '이름' },
  textarea: { text: '요청 사항' },
  select: { text: '수업 시간', options: '오전 10시\n오후 2시\n저녁 7시' },
  radio: { text: '만들 그릇', options: '컵\n접시\n화병' },
  checkbox: { text: '앞치마를 빌릴게요' },
  slider: { text: '그릇 크기' },
} as const satisfies Partial<Record<ComponentType, Setting>>

export type SpecimenType = keyof typeof SPECIMENS

/** 써 보며 바꾸는 값. 선택지는 한 줄에 하나씩 적은 그대로 둔다. */
export interface Setting {
  text: string
  options?: string
  disabled?: boolean
}

export function toNode(type: SpecimenType, { text, options, disabled }: Setting): Node {
  const lines = options?.split('\n').map((o) => o.trim())
  return {
    id: `specimen-${type}`,
    type,
    text,
    ...(lines && { options: [...new Set(lines.filter(Boolean))] }),
    ...(disabled && { disabled }),
  }
}

/** 대비를 잴 때는 카드 위에 놓인 것으로 본다. */
export const onCard = (node: Node): Node => ({
  id: 'specimen-page',
  type: 'page',
  children: [{ id: 'specimen-card', type: 'card', children: [node] }],
})
